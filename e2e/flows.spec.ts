import { expect, test } from '@playwright/test';
import { catSpot, DAY, debug, launch, MIN, press, readFile, saved, SEC, type App } from './app.ts';

let a: App;
test.afterEach(async () => { const p = a?.problems ?? []; await a?.close(); expect(p, 'console errors').toEqual([]); });

/** Start a session and bring it to the first check-in, with the bubble on screen. */
async function toCheckIn(): Promise<void> {
  await a.hook((k) => { k.brain().start(); });
  await a.advance(20 * MIN);
  expect(await a.scene()).toBe('ask');
  await expect(a.pet.getByRole('button', { name: "I'm on it" })).toBeVisible();
}

test('first run: three cards, then Tokka is on duty', async () => {
  a = await launch();
  const p = await a.panel();
  await expect(p.getByRole('heading', { name: "I'm Tokka. I run this office." })).toBeVisible();
  expect(await a.hook((k) => k.windows().pet.isVisible())).toBe(false);
  await p.waitForTimeout(500); await a.shot('01-welcome', p);
  await p.getByRole('button', { name: 'Nice to meet you, boss' }).click();
  await p.getByLabel('Your first task').fill('Write the first page');
  await a.shot('02-first-task', p);
  await p.getByRole('button', { name: "That's the one" }).click();
  await p.waitForTimeout(700); await a.shot('03-ready', p);
  await p.getByRole('button', { name: 'Start', exact: true }).click();
  await expect.poll(() => a.hook((k) => [k.brain().session, k.windows().pet.isVisible(), !!k.windows().panel])).toEqual(['on', true, false]);
  await expect.poll(() => readFile(a).firstRunDone).toBe(true);
});

test('check-in: walks in, taps, "I\'m on it" sends it home', async () => {
  a = await launch({ data: saved() });
  const home = (await debug(a)).homeX;
  await toCheckIn();
  expect(Math.abs((await debug(a)).x - home)).toBeGreaterThan(100);
  await expect(a.pet.locator('#chip')).toHaveText('Write the report');
  await a.pet.waitForTimeout(450); await a.shot('04-check-in');
  await press(a, "I'm on it");
  await expect(a.pet.locator('#buttons button')).toHaveCount(0);
  await a.advance(3 * SEC);
  await expect.poll(async () => Math.round((await debug(a)).x)).toBe(home);
  expect(await a.scene()).toBe('rest');
});

test('"Five more minutes" is five silent minutes', async () => {
  a = await launch({ data: saved() });
  await toCheckIn();
  await press(a, 'Five more minutes');
  await expect.poll(() => a.scene()).toBe('nod');
  await a.advance(4 * MIN + 50 * SEC); expect(await a.scene()).toBe('rest');
  await a.advance(10 * SEC); expect(await a.scene()).toBe('ask');
});

test('"Done!" parties, adds a fish and offers the next task', async () => {
  a = await launch({ data: saved() });
  await toCheckIn();
  await press(a, 'Done!');
  await a.pet.waitForTimeout(900); await a.shot('05-party');
  await expect(a.pet.getByRole('button', { name: 'Start next' })).toBeVisible({ timeout: 8000 });
  await expect(a.pet.locator('#chip')).toHaveText('Call the bank');
  await a.pet.waitForTimeout(400); await a.shot('06-next-task');
  await press(a, 'Start next');
  await expect.poll(() => a.hook((k) => k.brain().session)).toBe('on');
  await expect.poll(() => readFile(a).fish).toBe(3);
  expect(readFile(a).tasks.map((t: { text: string }) => t.text)).toEqual(['Call the bank', 'Tidy the desk']);
});

test('"I drifted" gets a kind reply, a tiny step and two minutes', async () => {
  a = await launch({ data: saved() });
  await toCheckIn();
  await press(a, 'I drifted');
  const box = a.pet.getByLabel('One tiny step');
  await expect(box).toBeVisible();
  await box.fill('Open the document');
  await a.pet.waitForTimeout(300); await a.shot('07-drifted');
  await press(a, 'Start 2 minutes');
  await expect.poll(() => a.scene()).toBe('tiny');
  await expect(a.pet.locator('#timer')).toBeVisible({ timeout: 8000 });
  await expect(a.pet.locator('#timer')).toHaveText(/^1:5\d · Open the document$/);
  await a.shot('08-tiny-timer');
  await a.advance(2 * MIN);
  await expect(a.pet.getByRole('button', { name: 'Keep going' })).toBeVisible();
});

test('no answer: sulks, peeks, tries once more, then lets it go', async () => {
  a = await launch({ data: saved() });
  await toCheckIn();
  await a.advance(MIN); expect(await a.scene()).toBe('sulk');
  await expect(a.pet.locator('#buttons button')).toHaveCount(0);
  await a.pet.waitForTimeout(1200); await a.shot('09-sulk');
  await a.pet.waitForTimeout(2600); await a.shot('10-peek');
  await a.advance(3 * MIN); expect(await a.scene()).toBe('ask');
  await a.advance(MIN); expect(await a.scene()).toBe('rest');
});

test('stays silent for full screen, lock, idle and quiet hours', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.brain().start(); });
  await a.hook((k) => { k.test.around = { notificationState: 3, locked: false, idleSeconds: 0 }; });
  await a.advance(30 * MIN);
  expect(await a.scene()).toBe('rest');
  expect(await a.hook((k) => k.windows().pet.isVisible())).toBe(false);
  await a.hook((k) => { k.test.around = { notificationState: 5, locked: false, idleSeconds: 400 }; });
  await a.advance(10 * MIN); expect(await a.scene()).toBe('rest');
  await a.hook((k) => { k.test.around = { notificationState: 5, locked: false, idleSeconds: 0 }; });
  await a.advance(61 * SEC); expect(await a.scene()).toBe('ask');
  expect(await a.hook((k) => k.windows().pet.isVisible())).toBe(true);
});

test('reminder: holds a sign until "Got it"', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => {
    const d = new Date(Date.now() + 5 * 60_000), two = (n: number): string => String(n).padStart(2, '0');
    k.brain().addReminder({ text: 'Take the cake out of the oven', time: `${two(d.getHours())}:${two(d.getMinutes())}`, repeat: 'once' });
  });
  await a.advance(6 * MIN); expect(await a.scene()).toBe('sign');
  await expect(a.pet.getByRole('button', { name: 'Got it' })).toBeVisible();
  await a.pet.waitForTimeout(500); await a.shot('11-sign');
  await press(a, 'Got it');
  await expect.poll(() => a.scene()).toBe('rest');
  await expect.poll(() => readFile(a).reminders).toEqual([]);
});

test('play: poke, hover card, yarn, drag that is remembered', async () => {
  a = await launch({ data: saved() });
  await a.advance(8 * SEC);
  const m = a.pet.mouse;
  let c = await catSpot(a);
  await m.move(c.x, c.y);
  await expect(a.pet.locator('#card')).toBeVisible();
  await expect(a.pet.locator('#now')).toHaveText('Write the report');
  await expect(a.pet.locator('#later')).toHaveText('Later (2)');
  await a.pet.waitForTimeout(200); await a.shot('12-hover');
  await a.pet.getByRole('button', { name: 'Throw yarn' }).click();
  await expect.poll(async () => (await debug(a)).anim).toBe('chase');
  await a.pet.waitForTimeout(350); await a.shot('13-yarn');
  await expect.poll(async () => (await debug(a)).ball, { timeout: 20_000 }).toBeNull();
  await expect.poll(async () => { const d = await debug(a); return Math.round(d.x) === d.homeX; }).toBe(true);
  await m.move(5, 5);
  await a.advance(10 * SEC);
  c = await catSpot(a);
  await m.click(c.x, c.y);
  await expect.poll(() => a.scene()).toBe('say');
  const before = await a.hook((k) => k.windows().pet.getBounds());
  await m.move(c.x, c.y); await m.down();
  await m.move(c.x - 20, c.y - 20); await a.pet.waitForTimeout(150);
  expect((await debug(a)).anim).toBe('dragged');
  await m.move(c.x - 90, c.y - 90); await a.pet.waitForTimeout(250); await a.shot('14-dragged');
  await m.up();
  await expect.poll(() => a.hook((k) => k.brain().data.place)).toBeTruthy();
  const after = await a.hook((k) => k.windows().pet.getBounds());
  expect(after.x).toBeLessThan(before.x); expect(after.y).toBeLessThan(before.y);
  expect([after.width, after.height]).toEqual([before.width, before.height]);
});

test('three minutes of play in a session: the ball comes back with the task on it', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.brain().start(); for (let i = 0; i <= 18; i++) { k.brain().play('yarn'); if (i < 18) k.advance(10_000); } });
  expect(await a.scene()).toBe('ball');
  await expect(a.pet.getByRole('button', { name: 'Back to it' })).toBeVisible();
  await a.pet.waitForTimeout(500); await a.shot('15-ball');
  await press(a, 'Back to it');
  await expect.poll(() => a.scene()).toBe('nod');
});

test('tasks panel: add, edit, reorder, delete, done; survives a restart', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.menu('add'); });
  const p = await a.panel();
  const later = p.locator('#laterList .text'), now = p.locator('#current .what');
  await expect(p.getByLabel('Add a task')).toBeFocused();
  await expect(p.locator('#laterSum')).toHaveText('Later (2)');
  await expect(later.first()).toBeHidden();
  await p.keyboard.type('Buy stamps'); await p.keyboard.press('Enter');
  await expect(p.locator('#laterSum')).toHaveText('Later (3)');
  await p.locator('#laterSum').click();
  await expect(later).toHaveText(['Call the bank', 'Tidy the desk', 'Buy stamps']);
  await p.locator('#laterList li').nth(2).getByRole('button', { name: 'Move up' }).click();
  await expect(later).toHaveText(['Call the bank', 'Buy stamps', 'Tidy the desk']);
  await p.locator('#laterList li').nth(0).getByRole('button', { name: 'Move down' }).click();
  await expect(later).toHaveText(['Buy stamps', 'Call the bank', 'Tidy the desk']);
  await p.locator('#laterList li').nth(0).getByRole('button', { name: 'Make this the current task' }).click();
  await expect(now).toHaveText('Buy stamps');
  await p.locator('#current').getByRole('button', { name: 'Edit' }).click();
  await p.getByLabel('Edit task').fill('Buy ten stamps'); await p.keyboard.press('Enter');
  await expect(now).toHaveText('Buy ten stamps');
  await p.locator('#laterList li').nth(2).getByRole('button', { name: 'Delete' }).click();
  await expect(p.locator('#laterSum')).toHaveText('Later (2)');
  await a.shot('16-tasks', p);
  await p.locator('#current').getByRole('button', { name: 'Start', exact: true }).click();
  await expect(p.locator('#when')).toHaveText('Next check-in in 20 minutes.');
  await p.locator('#current').getByRole('button', { name: 'Done!' }).click();
  await expect(p.locator('#jarCount')).toHaveText('3 fish in the treat jar');
  await expect.poll(() => readFile(a).fish).toBe(3);

  const { dir, problems } = a;
  await a.close(true);
  expect(problems).toEqual([]);
  a = await launch({ dir });
  expect(await a.hook((k) => k.brain().data.tasks.map((t: { text: string }) => t.text))).toEqual(['Write the report', 'Call the bank']);
});

test('a check-in can be answered from the panel with the keyboard', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.openPanel('tasks'); });
  const p = await a.panel();
  await toCheckIn();
  await a.shot('23-panel-asking', p);
  await p.getByRole('group', { name: 'Tokka asks' }).getByRole('button', { name: "I'm on it" }).press('Enter');
  await expect.poll(() => a.scene()).toBe('nod');
});

test('reduced motion: no walking and no running animation', async () => {
  a = await launch({ data: saved(undefined, { settings: { reducedMotion: true } }) });
  await toCheckIn();
  await a.pet.waitForTimeout(600);
  const f = (await debug(a)).frames;
  await a.pet.waitForTimeout(800);
  expect((await debug(a)).frames - f).toBeLessThanOrEqual(1);
  await press(a, 'Done!');
  await a.pet.waitForTimeout(300); await a.shot('24-reduced-party');
});

test('naps again after the mouse has left', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.brain().start(); }); await a.advance(8 * SEC);
  await expect.poll(async () => (await debug(a)).anim, { timeout: 12_000 }).toBe('nap');
  const c = await catSpot(a);
  await a.pet.mouse.move(c.x, c.y + 8);
  await expect.poll(async () => (await debug(a)).anim).toBe('sit');
  await a.pet.mouse.move(4, 4);
  await expect.poll(async () => (await debug(a)).anim, { timeout: 12_000 }).toBe('nap');
});

test('pep talk: a kind line halfway, now and then, with an off switch', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.test.pep = true; k.brain().start(); });
  await a.advance(10 * MIN + 2 * SEC);
  expect(await a.scene()).toBe('say');
  await expect(a.pet.locator('#bubble')).toBeVisible();
  await a.pet.waitForTimeout(300); await a.shot('25-pep');
  await a.advance(10 * SEC);
  await expect(a.pet.locator('#bubble')).toBeHidden();
  // The next one comes while the hover card is open: the card stays.
  await a.advance(10 * MIN); await press(a, "I'm on it");
  await a.advance(9 * MIN);
  await expect.poll(async () => { const d = await debug(a); return Math.round(d.x) === d.homeX && ['sit', 'nap'].includes(d.anim); }, { timeout: 10_000 }).toBe(true);
  const c = await catSpot(a);
  await a.pet.mouse.move(c.x, c.y);
  await expect(a.pet.locator('#card')).toBeVisible();
  for (let i = 0; i < 90 && (await a.scene()) !== 'say'; i++) await a.advance(SEC);
  expect(await a.scene()).toBe('say');
  await a.pet.waitForTimeout(300);
  await expect(a.pet.locator('#card')).toBeVisible();
  await expect(a.pet.locator('#bubble')).toBeHidden();
  await a.pet.mouse.move(4, 4);
  await a.hook((k) => { k.openPanel('settings'); });
  const p = await a.panel(), pep = p.getByLabel('Pep talks');
  await expect(pep).toBeChecked();
  await pep.scrollIntoViewIfNeeded(); await a.shot('26-pep-setting', p);
  await pep.uncheck();
  await expect.poll(() => readFile(a).settings.pep).toBe(false);
});

test('reminders page', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.openPanel('reminders'); });
  const p = await a.panel();
  await p.getByLabel("Tokka's sign should say").fill('Stretch your legs');
  await p.getByLabel('At', { exact: true }).fill('23:59');
  await p.getByLabel('How often').selectOption('daily');
  await p.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(p.locator('#remList li')).toContainText(/(23:59|11:59\sPM), every day/);
  await a.shot('17-reminders', p);
  await p.getByRole('button', { name: 'Delete reminder: Stretch your legs' }).click();
  await expect(p.locator('#remList')).toHaveText('No signs to hold yet. The paw rests.');
});

test('settings: mood, outfit, size, quiet hours, export and delete', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.menu('settings'); });
  const p = await a.panel();
  await p.getByRole('radio', { name: /Pushy/ }).click();
  await p.getByRole('radio', { name: 'Crown' }).click();
  await p.getByRole('radio', { name: '10 min' }).click();
  await expect(p.getByRole('radio', { name: '10 min' })).toHaveAttribute('aria-checked', 'true');
  await a.shot('18-settings', p);
  await p.locator('#licence').scrollIntoViewIfNeeded();
  await expect(p.locator('#licence')).toContainText('Shop opens soon');
  await expect(p.locator('#licence')).toContainText('7 more days');
  await a.shot('19-settings-more', p);
  await p.getByRole('radio', { name: 'Large' }).click();
  await expect.poll(() => a.hook((k) => k.windows().pet.getBounds().height)).toBe(470);
  await a.pet.waitForTimeout(300); await a.shot('20-large-crown');
  await p.getByLabel('Quiet hours').check();
  await p.getByLabel('From').fill('00:00'); await p.getByLabel('To', { exact: true }).fill('23:59');
  await a.advance(SEC);
  expect(await a.hook((k) => k.silence())).toBe('quiet-hours');
  await expect.poll(() => readFile(a).settings).toMatchObject({ mood: 'pushy', outfit: 'crown', interval: 10, size: 'L', quiet: { on: true } });
  await p.getByRole('button', { name: 'Export' }).click();
  await expect(p.locator('#dataNote')).toHaveText('Exported.');
  await p.getByRole('button', { name: 'Delete everything' }).click();
  await p.getByRole('button', { name: 'Keep them' }).click();
  await p.getByRole('button', { name: 'Delete everything' }).click();
  await p.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(p.getByRole('heading', { name: "I'm Tokka. I run this office." })).toBeVisible();
  await expect.poll(() => readFile(a)).toMatchObject({ tasks: [], fish: 0, firstRunDone: false });
});

test('tray menu and hiding', async () => {
  a = await launch({ data: saved() });
  const labels = (): Promise<string[]> => a.hook((k) => k.labels().filter(Boolean));
  expect(await labels()).toEqual(['Start', 'Add task\tCtrl+Alt+T', 'Hide', 'Settings', 'Quit']);
  await a.hook((k) => { k.menu('toggle'); });
  await expect.poll(async () => (await labels())[0]).toBe('Pause');
  await a.hook((k) => { k.menu('hide'); });
  expect(await a.hook((k) => k.windows().pet.isVisible())).toBe(false);
  await a.pet.waitForTimeout(400);
  const f = (await debug(a)).frames;
  await a.pet.waitForTimeout(700);
  expect((await debug(a)).frames - f, 'no animation while hidden').toBeLessThanOrEqual(1);
  await a.hook((k) => { k.menu('hide'); });
  expect(await a.hook((k) => k.windows().pet.isVisible())).toBe(true);
});

test('after the trial: Gentle and plain, tasks still work, a licence unlocks it again', async () => {
  a = await launch({ data: saved(undefined, { trialStart: Date.now() - 8 * DAY, settings: { mood: 'pushy', outfit: 'robot' } }) });
  await expect.poll(() => a.hook((k) => k.brain().view().outfit)).toBe('none');
  await a.hook((k) => { k.shop.gumroadProductId = 'TEST'; k.shop.buyUrl = 'https://example.com'; });
  await a.hook((k) => { k.openPanel('settings'); });
  const p = await a.panel();
  await expect(p.getByRole('radio', { name: /Pushy/ })).toBeDisabled();
  await expect(p.getByRole('radio', { name: 'Robot suit' })).toBeDisabled();
  await a.shot('21-free', p);
  const answer = (json: object): Promise<void> => a.hook((k, j) => { k.test.post = async (url: string, body: URLSearchParams) => { k.sent = [url, body.toString()]; return { status: 200, json: j }; }; }, json);
  await answer({ success: true, purchase: { refunded: true } });
  await p.getByLabel('Licence key').fill('ABCD-1234'); await p.getByRole('button', { name: 'Unlock' }).click();
  await expect(p.locator('#licence')).toContainText('refunded');
  await answer({ success: true, purchase: { refunded: false, chargebacked: false } });
  await p.getByRole('button', { name: 'Unlock' }).click();
  await expect(p.locator('#licence')).toContainText('Key ending in 1234');
  expect(await a.hook((k) => k.sent)).toEqual(['https://api.gumroad.com/v2/licenses/verify', 'product_id=TEST&license_key=ABCD-1234']);
  await expect.poll(() => a.hook((k) => k.brain().view().outfit)).toBe('robot');
  await a.pet.waitForTimeout(300); await a.shot('22-robot');
});

test('windows are locked down', async () => {
  a = await launch({ data: saved() });
  expect(await a.pet.evaluate(() => [typeof (window as unknown as Record<string, unknown>).require, typeof (window as unknown as Record<string, unknown>).process])).toEqual(['undefined', 'undefined']);
  expect(await a.hook((k) => { const w = k.windows().pet; const p = w.webContents.getLastWebPreferences(); return [p.contextIsolation, p.nodeIntegration, p.sandbox, w.isAlwaysOnTop()]; })).toEqual([true, false, true, true]);
  const csp = await a.pet.evaluate(async () => { try { await fetch('https://example.com'); return 'reached'; } catch { return 'blocked'; } });
  expect(csp).toBe('blocked');
  a.problems.length = 0; // the blocked request above is meant to complain
});

test('survives its panel page vanishing', async () => {
  a = await launch({ data: saved() });
  await a.hook((k) => { k.openPanel('settings'); });
  await (await a.panel()).close();
  await a.advance(3 * SEC);
  await a.hook((k) => { k.openPanel('tasks'); });
  await expect((await a.panel()).getByLabel('Add a task')).toBeVisible();
});
