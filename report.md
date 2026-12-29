# Windows: PASSED

Commit 522497e0bfb8e55761bd3211ea04793e5b4e43ee, run 52630063571, 2026-12-29T22:50:18.710Z

| Step | Result |
| --- | --- |
| deps | success |
| logic | success |
| build | success |
| appx | success |
| install | success |
| real | success |
| quit | success |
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
  "hover shows the card": "ok",
  "a real click pokes the cat": "ok (My belly is a restricted area.)",
  "the cat catches the click": "ok",
  "dragging moves Tokka": "ok (918,675 -> 766,570)",
  "dragging keeps the window size": "ok (520x410)",
  "a real click answers the check-in": "ok",
  "start with Windows is written": "ok",
  "and removed again": "ok",
  "restingAnimation": "nap",
  "idle CPU under 2%": "ok (0.29% of 4 cores)"
}
```
