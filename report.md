# Windows: PASSED

Commit 52a5ca310b1a6ae34340d972e9f98c2620331624, run 53285069710, 2027-01-02T10:38:46.588Z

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
  "a real click pokes the cat": "ok (Rude. Do it again.)",
  "the cat catches the click": "ok",
  "dragging moves Tokka": "ok (918,675 -> 766,570)",
  "dragging keeps the window size": "ok (520x410)",
  "a real click answers the check-in": "ok",
  "start with Windows is written": "ok",
  "and removed again": "ok",
  "restingAnimation": "nap",
  "idle CPU under 2%": "ok (0.17% of 4 cores)"
}
```
