# Windows: FAILED

Commit 7f209b2cf06c0a46911e5db0c46a6a35bf5a88a4, run 52625717191, 2026-12-29T22:22:23.673Z

| Step | Result |
| --- | --- |
| deps | success |
| logic | success |
| build | success |
| appx | success |
| install | success |
| real | failure |
| flows | success |
| uninstall | success |

Real desktop check:

```json
{
  "notificationState": 6,
  "full-screen detection answers": "ok (6)",
  "display": "[{\"x\":0,\"y\":0,\"width\":1024,\"height\":768},{\"x\":0,\"y\":0,\"width\":1024,\"height\":720}]",
  "version": "1.0.0",
  "clicks pass through empty parts": "ok (1)",
  "hover shows the card": "FAILED",
  "a real click pokes the cat": "FAILED (null)",
  "the cat catches the click": "FAILED",
  "dragging moves Tokka": "FAILED (918,675 -> 918,675)",
  "dragging keeps the window size": "ok (520x410)",
  "a real click answers the check-in": "FAILED",
  "start with Windows is written": "ok",
  "and removed again": "ok",
  "crash": "electronApplication.evaluate: TypeError: Object has been destroyed\n    at tick (C:\\Users\\runneradmin\\AppData\\Local\\Programs\\tokka\\resources\\app.asar\\dist\\main\\main.cjs:1561:13)\n    at Object.advance (C:\\Users\\runneradmin\\AppData\\Local\\Programs\\tokka\\resources\\app.asar\\dist\\main\\main.cjs:1673:5)\n    at eval (eval at <anonymous> (eval at evaluate (:377:30)), <anonymous>:3:16)\n    at eval (eval at evaluate (:377:30), <anonymous>:1:46)\n    at UtilityScript.evaluate (<anonymous>:379:16)\n    at UtilityScript.<anonymous> (<anonymous>:1:47)\n    at BrowserWindow.emit (node:events:489:44)\n    at hook (D:\\a\\claude\\claude\\e2e\\windows-real.mjs:29:30)\n    at D:\\a\\claude\\claude\\e2e\\windows-real.mjs:85:30"
}
```
