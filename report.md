# Windows: FAILED

Commit 6d56e05987adb700d720c8c2d65bad4f4751e03a, run 52627944646, 2026-12-29T22:39:21.606Z

| Step | Result |
| --- | --- |
| deps | success |
| logic | success |
| build | success |
| appx | success |
| install | success |
| real | success |
| flows | failure |
| uninstall | success |

Real desktop check:

```json
{
  "notificationState": 6,
  "full-screen detection answers": "ok (6)",
  "display": "[{\"x\":0,\"y\":0,\"width\":1024,\"height\":768},{\"x\":0,\"y\":0,\"width\":1024,\"height\":720}]",
  "version": "1.0.0",
  "clicks pass through empty parts": "ok (1)",
  "hover shows the card": "ok",
  "a real click pokes the cat": "ok (Careful. I'm full of authority.)",
  "the cat catches the click": "ok",
  "dragging moves Tokka": "ok (918,675 -> 766,570)",
  "dragging keeps the window size": "ok (520x410)",
  "a real click answers the check-in": "ok",
  "start with Windows is written": "ok",
  "and removed again": "ok",
  "restingAnimation": "nap",
  "idle CPU under 2%": "ok (0.23% of 4 cores)"
}
```
