# Hunt behaviour

Read [GLOSSARY.md](../GLOSSARY.md) first. This file covers rules the glossary leaves out.

## Flow

Welcome, Mission, then "Kita dinner dulu ya baru muter-muter". The fixed order is dinner (Salt & Sizzle), Lot 17, then Winglok. Every Stop shows Puzzle and Pointer, Arrival, then Reveal. After Winglok's Reveal, the three Last-Stop congratulation Stages lead to the Final Boxes Total. There is no Puzzle after Winglok.

Each Stop owns the Puzzle that leads to it. The Welcome shows Puzzle 1, Stop 1's Reveal is followed by Puzzle 2, and so on.

## Welcome

Not a Stop: no Arrival, no Fallbacks. Order: a birthday greeting, then an introduction whose Start button requests location and compass permission in the same tap, the Mission intro, then Puzzle 1.

Both permissions are required. The Hunt does not advance past the Welcome while it blocks there, and the saved position stays at the Welcome until both are granted. If one or both are denied, the Welcome stays put and one short in-app alert says which access is still missing and offers Try again. Try again re-requests only the missing access. If iOS has remembered a denial and will not show another system prompt, the alert explains that she must allow access in Settings and then tap Try again. A timeout, missing sensor events, or an unsupported request API is explained as unresolved, never labelled as a denial. There is no automatic retry loop.

## Puzzle screen (top to bottom)

Boxes counter pill (floating), Puzzle text, "Need a Clue?" button, arrow, distance, "Refresh location", and the prominent "Need a Code?" action.

- Puzzles are never graded: no answer field, no wrong answers, no skip button, no solved state.
- The Clue button is always available. The Clue text shows only when she presses it, as an overlay above every other element (a card over a dimmed screen). Tapping outside the card or its close button dismisses it.
- The screen fits one iPhone viewport, with the gold disc taking the leftover height. If a long Puzzle ever overflows, the content area scrolls and "Having trouble" may sit below the fold. Every screen opens at the top; a tap never carries the previous screen's scroll position.
- If she is still stuck, he gives other clues himself, or the Code.

## Pointer

- The gold disc is always shown. Distance is the straight-line distance calculated from her GPS position, not walking or driving distance.
- Choose the display unit using the unrounded distance. Below 1,000 m, show the nearest whole metre, with halfway values rounding upward (437.5 m → "438 m"). At or above 1,000 m, show kilometres rounded to exactly one decimal place, with halfway values rounding upward and trailing zeros kept (1,000 m → "1.0 km", 1,050 m → "1.1 km"). An unrounded distance of 999.6 m therefore displays as "1000 m". Draft supporting copy over 1 km: "still a way to go".
- Below 50 m, keep showing the numeric distance until Arrival is confirmed; proximity alone must not display "You're here!". Display rounding never changes the unrounded distance used by the Arrival rule.
- Weak or inaccurate reading (accuracy worse than 100 m): the disc and last good distance stay, with the note "Weak signal. This distance may be off." (draft).
- No location at all: the disc stays with a location icon, the distance reads "On hold", and a note says "Your location isn't coming through right now." (draft). "Refresh location" and "Having trouble" stay available.
- No Maps link and no place names, ever.
- Arrow only when there is both a usable bearing and a north-referenced heading. The bearing is calculated from the last usable GPS position to the Stop, never from GPS direction of travel. The heading comes from iOS `webkitCompassHeading` (or an explicitly absolute orientation), adjusted for the visible screen's portrait/landscape rotation. With both, the arrow sits inside the disc and the distance is shown below it; without a heading the distance moves inside the disc and the arrow is gone (the "No compass" layout). Heading updates are watched only while the Puzzle is visible, cleaned up on hide, Stop change and unmount, and never stored.
- If the position coincides with the Stop, show the distance without inventing a direction.
- A reload can restore directly to a Puzzle. If location or compass access is known to be denied (from the browser's permission query or a location `PERMISSION_DENIED` error), the same recovery alert appears over the Puzzle and the Stop and Boxes count are preserved. A location timeout, weak signal or missing heading events never proves a revoked permission. When access is restored, the alert closes and the Pointer refreshes.
- Wake Lock is not used. When the app becomes visible again it fetches a fresh position immediately and shows "Updating…" in place of the distance, with the arrow dimmed, until a reading arrives. "Refresh location" does the same on demand.

## Arrival

Automatic when she is within the Stop's radius (default 50 m, optional per-Stop override) and reported accuracy is at most 50 m, on two consecutive distinct readings. Any new non-qualifying reading clears the streak, including one with accuracy worse than 100 m; that weak reading still leaves the Pointer's last good distance in place. Refresh location, visibility resume, a Stop change and Puzzle unmount also reset the streak.

On Arrival, by any route (automatic or a Fallback), she sees a short congratulation for finding the Stop. It waits for her tap, then she goes to the Reveal. It is not always a checkmark. The Arrival frame shows a gold disc with a check (the base design), a title ("You found it!", draft), the Stop's name in handwriting (the name is revealed here, and for the dinner it is the first time she sees it), and a "Continue" button. The last Stop gets a longer, more celebratory version (the last-Stop congratulation). Its final Puzzle uses the same layout as every other Puzzle.

## Code recovery

"Need a Code?" is always available on the Puzzle. The Code modal accepts only the current Stop's Code and advances to that Stop's Arrival, never directly to its Reveal. A wrong Code leaves the Hunt unchanged and shows a gentle error. The Master code opens Admin mode without advancing. There is no Photo check, Outline photo, or visible Fallback ladder.

## Reveal

Voice message, video, song (Spotify embed), or text. The play button is large and clearly labelled ("Tap to play the video"), because iOS blocks autoplay. "Continue" is always available, even if she never presses play. She may watch it later while travelling.

Each Reveal frame has a handwritten heading (draft), one card, and "Continue". Text shows the message in an outlined card. Video, Voice and Song show a large gold play disc with a label ("Tap to play the video", "Tap to play the voice message", "Tap to play the song"); Song also shows a title line (a placeholder in the design, since the Spotify embed was not drawn).

## Stops

- The Hunt uses the fixed sequence in [STOP.md](./STOP.md): Salt & Sizzle dinner, Lot 17, then Winglok.
- Each Stop must work at the hour she reaches it: reachable and safe, something lit or recognisable for the reference photo, and it does not need to be open.
- Keep the post-dinner Hunt to about 2.5 to 3 hours.

## Mission and Boxes counter

She hands out 10 to 20 prepared food boxes. The counter has +1 and -1, no target, no verification, and never gates progress. The Mission intro teaches it; after that, the counter pill floats at the top of every screen and Stage — Puzzle, Arrival, Reveal, the Fallback ladder, the heading and last-Stop Stages, and the ending — so she can add or subtract a box wherever she is. The ending screen also shows the total.

## Admin mode

On-device only, no remote control. Opened by 5 taps within 3 seconds on a fixed invisible zone at the top center of every screen and every Stage (on the Puzzle screen it sits over the Boxes counter label), then a PIN, or by typing the Master code into the Code field. The tap zone does nothing on a single tap. Shown as a modal, with no "test mode" banner. It can force Arrival, jump to any Stop, reset progress, set the Boxes count, and show the build hash and the on-device log. **Capture here** shows current lat, lng and accuracy, used on scouting visits to record each Stop's real coordinates.

## Persistence

After every change, save to `localStorage`: current screen and Boxes count. A reload returns her to exactly where she was. Home Screen and Safari storage are separate on iOS, so start the Hunt after installing to the Home Screen. Permissions are not saved as progress: the Welcome gate stops anything past it being saved, and a restored Puzzle re-checks known denials. The saved value and the `localStorage` key share one version (i.e. `vidi.hunt.v4.3`). When the saved shape changes, both change with it: a value from another version is discarded, never migrated.

## Privacy

Her location is computed on her phone and never sent anywhere. Her photos live only for one request and are not stored. Codes, the PIN and the Master code live in the app and are checked in the browser; he accepts that the page source reveals them.

## Data shape

One `stops` array in fixed Hunt order, plus the Reveals associated with those Stops.

```ts
type Stop = {
  id: string;
  name: string;               // hidden until Arrival
  lat: number;
  lng: number;
  radiusM?: number;           // overrides the 50 m default
  puzzle: { lead: string; phrase: string; clue: string };  // leads TO this Stop; `phrase` is set in handwriting
  referencePhoto: string;     // one photo, chosen to look the same by day and night
  outlineImage: string;
  code: string;
};

type Reveal =
  | { type: "text"; body: string }
  | { type: "voice" | "video"; src: string }
  | { type: "song"; spotifyUri: string };
```

## Look

Warm and playful, one high-contrast theme (readable in sun glare and at night), large type, big tap targets, the Pointer dominating the Puzzle screen. She likes whimsical and floral styles, used sparingly. Tailwind v4.

## Media

Static files up to 25 MiB each; use R2 if a file is bigger. Compress voice and video. Preload Reveals on Wi-Fi before leaving. Cache failures on video are acceptable.
