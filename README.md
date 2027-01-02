<img src="assets/logo.svg" width="96" alt="">

# Tokka

A tiny, overdramatic cat for Windows. It lives above your taskbar, thinks it runs your office, and checks in on the one task you picked.

![Tokka's poses](docs/pose-sheet.png)

## Install

There is no public release yet. The installer is built by GitHub: open the **Actions** tab, choose the newest green **Windows** run, and download **Tokka-Setup** at the bottom of the page. Unzip it and run `Tokka-Setup.exe`. It installs for your user only and needs no admin rights.

The app isn't code-signed, so Windows may say it "protected your PC". Choose **More info**, then **Run anyway**.

## Use

- **Start a session.** Pick a task and press Start. Tokka checks in every 10, 20 or 30 minutes, and only during a session.
- **Answer the paw.** "I'm on it", "Done!", "Five more minutes" or "I drifted". If you say nothing for a minute it sulks, tries once more after three minutes, then lets it go.
- **Pep talks.** Now and then, halfway between two check-ins, Tokka says something encouraging. It leaves by itself, and you can switch it off in Settings.
- **Hover over Tokka** to see your current task, start or pause, add a task, throw yarn, or count fish.
- **Drag it** anywhere, on any monitor. It remembers.
- **Ctrl+Alt+T** adds a task from any app. The tray icon has Start or pause, Add task, Hide, Settings and Quit.
- **Reminders** appear on a sign, once or daily.

Tokka stays silent in full-screen apps and presentations, when the screen is locked, when you've been away for 5 minutes, in quiet hours, and while paused or hidden.

## Free and paid

Everything is unlocked for 7 days. After that the Gentle mood, the plain look, and all tasks and reminders are free. All moods and six outfits cost $7, once.

## Your data

One file: `%APPDATA%\Tokka\tokka.json`, with a backup beside it. Export or delete it in Settings. The app makes a single kind of network call: checking a licence key with Gumroad.

## For developers

```
npm ci
npx install-electron
npm start            # build and run
npm test             # logic, on a fake clock
npm run test:app     # the real app through Playwright (on Linux: scripts/test-app.sh)
npm run dist         # Windows installer, on Windows
```

| Folder | What is in it |
| --- | --- |
| `src/core` | All rules: session, tasks, reminders, silence, licence, storage. No Electron. |
| `src/cat` | The cat: poses as functions of time, and the SVG drawing. |
| `src/main`, `src/preload`, `src/renderer` | Windows, tray, and the two pages (pet and panel). |
| `src/lines.json` | Everything Tokka says. |
| `src/config.json` | Gumroad product id, buy link and price. Empty means "Shop opens soon". |
| `launch` | Clip renderer, website and launch texts. |

`node scripts/pose-sheet.mjs` redraws the pose sheet and `node scripts/icons.mjs` the icons. `node launch/clip/render.mjs` renders the clip.
