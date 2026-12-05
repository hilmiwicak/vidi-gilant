# Testing

## Automated (the Ralph loop can run these)

Each phase ends with tests, typecheck, build, lint and Prettier (`npm run format:check`) passing. Code style is Prettier's, configured in `.prettierrc.json`; do not hand-format around it.

- Distance and bearing, meters vs km formatting
- Permission gate outcomes: both granted, one denied, both denied, unresolved versus denied, retry only the missing access, no double navigation
- Pointer bearing and heading conversion, arrow rotation including the 359°/0° boundary, 0° as a valid heading, screen rotation, and heading listener cleanup
- Arrival rule: radius, accuracy limits, two consecutive readings
- Stop state machine, fixed Stop sequence, `localStorage` restore
- A saved Hunt from another version is discarded, not migrated
- Mission intro Stage order and Boxes counter visibility throughout the Hunt
- Code, PIN and Master code checks
- Photo check Worker with a mocked model, including failure and 429 paths
- Event log queueing, retry and expiry

Do not run the real model in `npm test`.

## Visual design check (interactive, not Ralph)

Screens are designed in Pencil, then turned into React and Tailwind. The approved frames in `design/vidi-gilant.pen` are the visual source of truth. Use the Pencil browser tool to load the localhost page and capture the corresponding implemented screen, then inspect the Pencil frame and localhost screenshot together. Fix meaningful differences before calling the screen complete.

This is a manual visual comparison, not an automated test. The `.pen` file is not parsed by the app or compared by a test runner. A localhost screenshot is evidence for the current review, not a committed snapshot baseline.

## Manual (only the user's two iPhones can verify)

- Real GPS accuracy and drift, compass behaviour and permissions
- Home Screen install, and `localStorage` restoration in the installed app
- Reveal playback and the Spotify embed
- Camera capture, and the real Photo check
- Service worker update path
- The full Stop sequence: Salt & Sizzle dinner, Lot 17, then Winglok on real streets

### Permission and pointer checklist (real iPhone)

- Tap Start once and confirm both native prompts appear from that same gesture. The Hunt must not advance until both are granted.
- Deny location only, then deny compass only. Each time the Welcome stays put and the alert names the access still missing.
- Deny both. Exactly one alert appears, with the both-required copy, not two alerts in succession.
- Tap Try again after each denial. It must request only the missing access, never re-ask for one already granted, and must not navigate twice.
- Let iOS remember a denial and tap Try again: the alert explains the Settings route and does not loop or promise a native prompt the browser cannot force.
- Allow the missing access in Settings, return to Safari or the Home Screen app, and tap Try again. The Hunt continues exactly once.
- Reload a Puzzle. The Stop and Boxes count stay, and a known denial shows the same recovery alert over the Puzzle instead of resetting the Hunt.
- With a Stop due north, the arrow points up with the phone facing north and left with it facing east. Check portrait, both landscape directions, the 359°/0° boundary, and a heading of exactly 0°.
- After compass access is granted, temporarily remove heading data (cover the sensor or hold still): the Pointer falls back to the No compass layout with no permission alert, and recovers when heading data returns.

## Unverified

A desktop or simulated browser is not iOS Safari. Treat the localhost visual comparison as a design regression aid, not proof of iPhone behavior.
