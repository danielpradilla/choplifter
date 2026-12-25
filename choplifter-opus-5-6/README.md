# Cinder Run

Cinder Run is an original side-scrolling rescue game built with Phaser 4 and Vite. You fly the Heron, a ducted-fan craft, across three volcanic islands and carry stranded station crews back to a ship, the Tern.

The rules follow the rescue-shooter genre of the early 1980s. The name, setting, artwork, levels and sounds were made for this project. The artwork is drawn in code and the sounds are synthesized, so there are no asset files.

## Run

```bash
npm install
npm run dev      # development server
npm run build    # static build in dist/
npm test         # rules tests, including an autopilot run of each island
```

`dist/` uses relative paths and can be served from any folder.

## Controls

| Key | Action |
| --- | --- |
| Arrows or WASD | Fly, land and lift off |
| Space or J | Fire the gun. Holding it locks the direction the craft faces |
| X or K | Drop a charge while flying |
| P / M / Esc | Pause / mute / title screen |
| 1, 2, 3 on the title screen | Choose an island |

## Rules

- Shelters are sealed by lava crust. Three gun hits or one charge opens one.
- Crews run to a craft that has landed within 460 units. The craft has 12 seats.
- Your own shots, fast landings, enemy shots and falling rock can kill crew members.
- The hull takes three points of damage and is repaired on the Tern. Water and lava destroy the craft at once.
- You have three craft per island. Losing one loses everyone aboard.
- Danger rises by one when you leave the Tern after a delivery, up to 5. Each level adds a crawler. Skimmers appear from level 1 and seekers from level 2.
- An island is passed when at least 60% of its crew is saved.

## Files

- `src/sim.js`: rules, with no Phaser dependency
- `src/levels.js`: terrain, shelters and colors for each island
- `src/scenes.js`: title screen, play scene, HUD and input
- `src/art.js`, `src/sound.js`: drawn artwork and synthesized sound
