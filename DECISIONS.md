# Decisions

Choices made where the plan left room. Newest at the bottom.

1. **Home spot.** "Leaves" means Tokka walks back to its home spot and naps there. It stays reachable for poking, dragging and yarn during a session.
2. **Current task = first in the list.** No separate selection to keep in step. "Make current" moves a task to the top.
3. **Late check-ins.** One that falls into silence is asked 1 minute after the silence ends. An open question is withdrawn when silence starts.
4. **Hide is silent.** While hidden nothing pops up. Due reminders show when Tokka is back.
5. **"Five more minutes"** also holds back reminders until the five minutes are over.
6. **Paused** holds back reminders too, as the plan lists it among the silent states.
7. **Reminder signs** stay until "Got it". After a minute they step aside for a check-in, then return.
8. **Finishing the current task ends its session** until "Start next" is pressed. No answer in 60 s means no session.
9. **A session does not survive quitting.** Tasks do. After a restart you press Start again.
10. **Full screen and lock hide the window**, not just the bubble.
11. **Free after the trial:** saved mood and outfit are kept and come back when a licence is added.
12. **Offline grace** starts at the first recheck that cannot reach Gumroad, so 30 days without opening the app costs nothing. Server errors count as offline.
13. **A wrong key** typed over a working licence does not remove the working one.
14. **Deleting my data deletes everything**, the trial start included. So it restarts the trial. Fair to honest people, and simple.
15. **Export** shows only the last four characters of the licence key.
16. **Tray menu** has exactly the five asked items. A left click on the tray icon opens the tasks.
17. **Ctrl+Alt+T** opens the tasks window with the add field focused.
18. **The font** is Grandstander (open licence, bundled). Plain text uses the Windows font.
19. **Test hooks** (`--tokka-test`) are in the shipped app so the installed app itself can be tested. They only affect the person running them.
20. **Spell-check downloads are off**, since Chromium would otherwise fetch dictionaries and break "one network call".
21. **Not code-signed.** That needs a paid certificate, so Windows SmartScreen will warn on first run.
22. **Store build** hides "Start with Windows": Store apps need a different mechanism.
- **Packaged app is tested on Linux too.** `npx electron-builder --linux dir`, then `TOKKA_EXE=release/linux-unpacked/tokka scripts/test-app.sh`. The first Windows build never started because a packaging rule left out part of koffi; this check would have caught it. A broken koffi can now only cost full-screen detection.
- **App pages are read as plain files**, not through `net.fetch`, and a page that fails to load is tried again up to three times.
- **Each flow test shard gets its own virtual screen** (`scripts/test-app.sh`), so windows and the mouse never mix.
- **The clip is silent with captions**, so no music licence is needed. The site and texts name a 30-day refund; that is a suggestion for the owner to confirm.
- **Uninstalling removes the start-up entry** but keeps the user's data file.
- **Pep talks (added 2027-01-02 at the owner's wish):** in about half of the stretches between check-ins, one short encouraging line halfway, in all three moods and in the free version. Never during silence, "Five more minutes" or a reminder; a missed one is dropped. On by default, with a switch. All lines are original: famous quotes are often credited to the wrong person.
- **Tokka looks at the cursor position about 12 times a second** while visible, because Windows does not reliably tell a see-through window that the mouse is above it. Idle CPU with this on was 0.17% in the Windows test.
