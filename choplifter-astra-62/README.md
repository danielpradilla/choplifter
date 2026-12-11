# Choplifter!

A browser remake of Dan Gorlin’s 1982 Apple II rescue game, built with Phaser 3.90. Fly west to pick up hostages and bring them back east to the post office. The highest score is 64 people brought home.

Open [the local game](http://127.0.0.1:8090/dev/choplifter-astra-62/) on this Mac. Elsewhere, serve this directory with any static HTTP server. Phaser, the font and both illustrations are bundled, so play requires no network connection to a third party.

Use the arrow keys or WASD to fly, X to turn and Space to fire. P pauses. Touch flight controls appear on phones and tablets. The field manual explains boarding, opening barracks and the three enemy types.

## Gameplay references

- The [Apple II longplay by hirudov](https://www.youtube.com/watch?v=2KDxRSeDKy8) shows the opening sortie, four 16-person round trips, the perfect rescue and the three-aircraft loss sequence. Frames sampled throughout the 6:01 recording informed the timing of boarding and unloading.
- The [original Brøderbund instruction sheet, page 2](https://mirrors.apple2.org.za/ftp.apple.asimov.net/documentation/games/misc/Choplifter%20Manual.pdf#page=2) specifies barracks order, capacity, rescue scoring, casualty rules, flight orientation and the home barrier.
- The [September 1983 JoyStik guide, pp. 16–17](https://www.ataricompendium.com/archives/magazines/joystik/joystik_sep83.pdf) describes jets following the first delivery and mines following the second. The remake uses that progression with keyboard flight acceleration and a four-step turn cycle.

## Verification

With the game open in a fresh agent-browser session, run the following command using the same session. It plays a complete mission through keyboard events at a fixed simulation timestep. It then checks the crash and restart paths.

```sh
agent-browser --session choplifter-test eval --stdin < test/mission.js
```

## Artwork

The valley and title helicopter are original illustrations generated with the built-in ImageGen tool. The playfield sprites are drawn in code.

- [Valley](assets/valley.webp) — a widescreen 16-bit alpine rescue-game backdrop, sparse stars, a golden moon, layered twilight ridges and a forest above flat landing terrain.
- [Helicopter](assets/helicopter.webp) — an isolated olive-and-ochre rescue helicopter in three-quarter view, nose left, with a glass cockpit, orange tail stripe, long rotor and landing skids.
