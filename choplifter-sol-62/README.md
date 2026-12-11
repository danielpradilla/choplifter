# Dustoff

Dustoff is an original helicopter rescue game inspired by Dan Gorlin’s 1982 *Choplifter*. It uses Phaser 4.2.1 and runs from a static web server. The game files include Phaser and the artwork.

## Play

On this Mac, open [Dustoff](http://127.0.0.1:8090/dev/choplifter-sol-62/). On another machine, serve this directory over HTTP and open its index page. If Python 3 is installed, run `python3 -m http.server 8080` from this directory and open `http://localhost:8080/`.

Use the arrow keys or WASD to fly, Space to pulse, and X to switch between side and front views. Press P or Esc to pause. The on-screen controls appear at phone widths and on touch devices.

Land at each shelter and wait for passengers to board. Land at the base to unload them and repair the helicopter. The cabin has eight seats for a total of 24 people across three shelters.

Run `node mission.test.mjs` to check flight, boarding, unloading, a crash and respawn, and the downward pulse.

## Gameplay research

The Apple II longplay shows four rescue trips with a 16-seat helicopter, then a separate run that ends in a crash. [Apple II longplay](https://www.youtube.com/watch?v=2KDxRSeDKy8)

The July 1982 *Softalk* review describes how passengers respond to landing and how rescued and lost people determine the result. [*Softalk*, July 1982](https://vintageapple.org/softalk/pdf/SOFTALK_8207_v2_n11.pdf)

*Computer Gaming World* describes the front-facing turn and the risk of staying on the ground. [*Computer Gaming World*, July–August 1982](https://mirrors.apple2.org.za/ftp.apple.asimov.net/documentation/magazines/computer_gaming_world/Computer%20Gaming%20World-1982_0708_issue5.pdf#page=32)

Dustoff adapts those mechanics to Blackpine Valley. The shelters open when you land nearby, the helicopters can take damage before a crash, and the base repairs the helicopter.

## Artwork

The built-in ImageGen tool generated [the valley backdrop](art/valley.webp). The generation prompt follows.

> Create one original pixel-art environmental background for a side-scrolling video game, a very wide panoramic landscape at approximately 2.5:1, filling the canvas edge to edge. Alpine valley at twilight, distant angular snow-streaked mountain ridges and closer near-black spruce forests, with a soft muted copper / salmon sunset band at the horizon and a deep dusk petrol-blue to indigo sky filling the upper 55% of the image. A few tiny pale stars and a very small scattered layer of long thin sunset clouds. Meticulous 16-bit pixel art, controlled limited palette, hard-edged chunky pixels, restrained dithering and hand-placed angular steps along mountain edges. Warm dusky sunlight on loftiest peaks. The main high peaks should be on the right half, the left half slightly quieter and darker to accommodate high-contrast UI overlaid later. Forest fades to dark blue toward the bottom; bottom 12% is dark forest silhouette with a level baseline. Depth from overlapping atmospheric layers. Side-on game viewpoint, panoramic distant background only. Do not draw lettering, logos, interface, frames, symbols, borders, characters, vehicles, helipads, buildings, paths, or roads. No photographic noise, no smooth shiny 3D.
