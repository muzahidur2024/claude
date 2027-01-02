# Tokka is finished

## Get the installer

1. Open the repository on GitHub and choose the **Actions** tab.
2. Choose the newest green run of the **Windows** workflow on `claude/tokka`. (The one I checked last is [run 53285069710](https://github.com/muzahidur2024/claude/actions/runs/53285069710).)
3. At the bottom of the page, under **Artifacts**, download **Tokka-Setup** and unzip it. (GitHub needs you to be signed in, and keeps artifacts for 90 days.)
4. Run `Tokka-Setup.exe`. Windows may warn that it doesn't know the publisher: **More info**, then **Run anyway**.

**Tokka-Store** on the same page is the Store package. It can't be uploaded until it has your Partner Center identity.

## What I chose

- Electron, TypeScript and plain HTML. The cat is code-drawn SVG, so the app, clip, website and icons share one drawing.
- All rules live in `src/core` and run on a fake clock in tests. The two windows only draw.
- One data file with a backup beside it. No analytics, no update check.
- Until you add a Gumroad product, the app says "Shop opens soon" and nothing can be bought.
- The clip is silent with captions, so there is no music licence to worry about.

The rest, with reasons, is in [DECISIONS.md](DECISIONS.md).

## Known weak spots

- **Not signed.** SmartScreen will warn people until you buy a code-signing certificate or use the Store.
- **Tested on one kind of Windows machine:** GitHub's Windows Server, one screen, 100% scaling. Two monitors, 125–200% scaling, laptops with sleep, and Windows 10 and 11 themselves have not been tried by hand.
- **Real full-screen apps were not tried.** Tokka asks Windows whether one is running; the Windows test checks that Windows answers, and the silence rules are tested with made-up answers.
- **Gumroad was never contacted.** Licence checks are tested against made-up replies in Gumroad's documented format.
- **The trial can be restarted** by deleting the data file. I left it that way: it's a $7 cat.
- **The app takes about 270 MB on disk**, because Electron brings its own browser.
- **"Start with Windows" is hidden in the Store package.** The Store needs a different mechanism.
- **One rare hang I never explained.** Twice, the app didn't finish closing while the test tool was attached. It never happened in about 900 plain exits on Linux or 40 on Windows, and Quit now ends the process itself after saving.
- **No automatic updates.** People download a new installer.
- **Nobody but me has read the lines.** Whether they are funny is for people to say.

## Ten-minute test on a real PC

1. (1 min) Install. The welcome opens. Type a task and press Start.
2. (1 min) Click things beside and behind Tokka. Only the cat, its bubble and its buttons should catch the mouse.
3. (1 min) Hover over it. Try yarn, the fish and the list button. Poke it. Drag it to another place, and to a second screen if you have one.
4. (1 min) Press Ctrl+Alt+T in another app and add a task.
5. (1 min) Add a reminder for two minutes from now. A sign should appear.
6. (1 min) Open a full-screen video before the next reminder or check-in is due. Tokka should wait until you leave it.
7. (1 min) Settings: try each mood, size and outfit, sound, and reduced motion.
8. (1 min) Quit from the tray and open it again. Tasks, fish and place should be as you left them.
9. (1 min) Set check-ins to 10 minutes and keep working. When the paw comes, choose "I drifted", type a tiny step, and watch the timer.
10. (1 min) Turn on Start with Windows, restart the PC, and check that Tokka is there. Then uninstall it from Windows Settings.

## Only you can do these

- **Sell it:** make the Gumroad product with licence keys on, then put its product id and link in `src/config.json`. Push, and the workflow builds a new installer.
- **Sign it:** buy a certificate, or publish through the Microsoft Store: open a Partner Center account and put your identity in `electron-builder.yml`.
- **Check the promises:** the website and shop texts offer a 30-day refund. That was my suggestion. Change it if you don't want it.
- **Check the name:** I have not searched for trademarks on "Tokka".
- **Mailing list:** the website form says the list isn't open. Give it a form address when you have one.
- **Publish:** the website (`launch/site`), clip (`launch/clip`) and posts (`launch/texts.md`) are ready but nothing has been posted.
- **Decide who can see the code:** this repository is public, so anyone can read it.
