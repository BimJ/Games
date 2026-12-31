# Welcome to My Playground & Game Lab

Hi! This repository is my personal sandbox where I experiment with code, prototype game mechanics, test new ideas, and explore the possibilities of **vibe-coding**.

## What This Repository Is About
* **Game Mechanics & Prototypes:** Testing different gameplay features, interactions, and creative game concepts just to see what works and what feels fun.
* **Code Experiments:** Trying out different approaches, structures, and solutions while learning and building things from scratch.
* **Vibe-Coding Exploration:** Pushing the boundaries of AI-assisted development to see how fast ideas can go from a rough concept to a playable prototype.

## Status & Expectations
Because this is an active testing ground, things here are experimental, evolving, and sometimes unfinished. Expect works-in-progress, rough edges, and frequent changes as new ideas take shape.

## Game Lab
The repository root contains the [Game Lab](index.html), a landing page for the game projects. Add a card there when a new game is ready to share, linking to its playable page or clearly noting if it must be run locally. The main BimJ website links to the hub at `https://bimj.github.io/Games/`.

The [A-Ninjas-Fall](A-Ninjas-Fall/) project, A Ninja’s Fall, is playable in the browser. Move with the arrow keys or A/D, and jump with Up, W, or Space. Touch controls are also available. Collect three coins to open a rift on a nearby platform, then enter it to reach the next randomly generated level. Enemies get faster on later levels; after five regular levels, survive the boss for 60 seconds and enter the rift on its platform. The second area has five vertically scrolling climbing levels, labelled 2-1 through 2-5, followed by the Bringer of Death in 2-6. Survive its attacks for 60 seconds: it launches smoke first, then after 20 seconds opens portals that move from above you to random platforms, increasing from one portal to a maximum of three. Each portal releases a damaging shadowy plume down to the platform below it. When the Bringer falls, find the chest on his platform. It opens when reached, revealing an arcane rune that blinks and bursts before the victory screen appears. Level Select starts a fresh run at the first boss, level 2-1, or the second boss. The first boss fires three slower rocket walls, each with a six-row gap at a different height, and pauses its cannon while they fire. Jump through each opening, then hide immediately behind the highlighted wall when the first boss charges its eyes. The ninja sprite is [Ninja 2D Pixel Character by miro](https://mirokaz.itch.io/ninja-2d-pixel-character), used under its own license; it is not CC0 and cannot be resold as a game asset.

The forest levels 3-1 through 3-5 feature Chrysects creatures and varied randomized routes; 3-2 through 3-5 include moving platforms. Level Select can start any of these levels, and the menu's Credits panel lists the known asset creators.

The boss graphics are [Mecha-Stone Golem by Kronovi-](https://darkpixel-kronovi.itch.io/mecha-golem-free); the platform tiles, background layers, coins, stones and grass are from [Free Swamp 2D Tileset by Craftpix](https://free-game-assets.itch.io/free-swamp-2d-tileset-pixel-art). Both have their own usage terms and are not represented as CC0. Refer to the linked licenses before reusing or redistributing these graphics.

The second boss uses Bringer of Death by [Clembod](https://clembod.itch.io/), under its own license, not CC0. Its license permits use in personal and commercial projects but prohibits redistributing or reselling the asset; see [the included license](A-Ninjas-Fall/assets/bringer-license.txt).

The regular monsters use movement animations from [Monsters Creatures Fantasy 2 by LuizMelo](https://luizmelo.itch.io/monsters-creatures-fantasy-2), released under CC0.

The rift and rune animations are from [Free Pixel Portals & Runes by Mira Forge](https://miraforge.itch.io/free-pixel-portals-and-runes); they are not CC0. The pack's license is included in [A-Ninjas-Fall/assets/rift](A-Ninjas-Fall/assets/rift/).

A Ninja’s Fall uses effects from the Free 25 Retro 8Bit Combat & UI SFX pack, released under CC0; its license is included in [A-Ninjas-Fall/assets/sfx](A-Ninjas-Fall/assets/sfx/). Music is from The Legendary Hero 64 by Edington Soundworks and is not CC0; its license is included in [A-Ninjas-Fall/assets/music](A-Ninjas-Fall/assets/music/). The second boss uses the battle music, switching to the boss-phase track when its portals begin. Use the sound button to mute or unmute both music and effects. Browsers may require a click or keypress before music can start.

Its interface uses cropped artwork from [Fantasy UI User Interface by ToffeeCraft](https://toffeecraft.itch.io/fantasy-ui-user-interaface), under its own license; the included artwork and license are in [A-Ninjas-Fall/assets/fantasy-ui](A-Ninjas-Fall/assets/fantasy-ui/).

The [Arena-3D](Arena-3D/) project, LAST KNIGHT, is a small browser-based 3D arena prototype for desktop. Move with WASD, aim with the mouse, and attack with Space or a mouse click. Kenney's CC0 knight and shield are combined with KayKit's CC0 3D skeleton and animations, pixel-art Orc sprite animations, slimes, effects, and the final dragon. KayKit's license is included in [Arena-3D/assets/kaykit](Arena-3D/assets/kaykit/); the locally supplied Orc sprite pack did not include a license file. Defeat the enemies to earn gold and buy upgrades between waves. Wave 5 is the final battle against a dragon with fire-breath, marked ground-fire, and claw-slam attacks.

A-Ninjas-Fall and TD-game have a fullscreen button where supported. Use the same button or Escape to exit fullscreen.

Realm Defense uses an English interface with Swedish difficulty labels and four worlds: Rural World, Enchanted Forest, Undead Realm and Angel Realm, each with its own supplied background, road tile and animated monsters. Choose any starting world and faction on the title screen, then complete 15 waves to unlock the option to continue to the next world. Each world starts with fresh towers, gold and lives. Starting or restarting a world creates a new route; Resume and Continue preserve the current route and game while the page stays open. The four playable peoples use the supplied tower sprites for each upgrade level, including idle, charging, attacking and cooling phases, and projectile artwork from the supplied sprite sheet. Flying enemies follow the route and require anti-air-capable towers; one boss spawns last in wave 15 of each world. The build grid stays hidden; tower sprites fit within their placement cells, and the selected tower preview indicates whether a spot is available. Right-click or press Escape to cancel tower placement. Menu pauses the game and offers Resume, New Game (restart the current world and faction), Tower Facts, Monster Facts, Credits, and Return to Title. Monster Facts shows the selected world on the title screen or the current world during a game. Each world has its own animated portal, which closes after the last enemy spawns and reopens for the next wave, and an animated base that loses lives when enemies reach it. World-specific ambience, war drums, varied tower and building sounds, wave cues and the boss warning are from Gomo Sounds; their license is included with the audio. The supplied sound pack does not include music tracks.

The tower sprite bounds in [sprites.js](TD-game/sprites.js) cover all four animation phases per level and must be updated if the tower atlases change.

Realm Defense offers Lätt (Easy), Normal (default) and Svår (Hard) on the title screen, with the chosen difficulty shown in the HUD. The central `DIFFICULTY_CONFIG` in [engine.js](TD-game/engine.js) controls exponential enemy HP growth, speed, armored-enemy armor bonuses, starting lives and gold, and kill rewards. Restart and Next World retain the current game's difficulty and reset its state; Resume keeps the existing game. Tower stats and wave compositions are the same on every difficulty, and wave bonuses remain unchanged.

Cannon, Catapult, Steam Cannon, Magma Forge and Nature Totem are ground-only, including splash, shrapnel and ground zones; all other towers can hit flying enemies. Flying enemies have 28 base HP. Upgrades cost 110% and 180% of build cost. Armor shred halves armor and adds 10% direct damage; bosses receive 40% stun duration. Each faction has one crowd-control tower: Ballista (knockback), Moonbeam (area slow), War Drum (stun) and Steam Cannon (slow zones). Elven archers use stronger poison without slow, Nature Totem uses stronger splash without root, and Tesla lightning retains 90% damage per jump without paralysis. Updated tower damage, projectile counts, crowd control and the 2.5x sunbeam cap are documented in [Tower-and-Monster-Facts.txt](TD-game/Tower-and-Monster-Facts.txt).

Realm Defense has a Volume slider in the game HUD that adjusts ambience, drums and sound effects together, including sounds already playing. Sound on/off remains a separate mute control; changing the volume does not unmute the game. The volume remains selected across new games and worlds until the page is reloaded.

The Enchanted Forest, Undead Realm and Angel Realm monster sheets use separately positioned frames; their frame coordinates in [engine.js](TD-game/engine.js) must be updated if those sheets change.

## License & Usage
You are welcome to look around, inspect the code, play the prototypes, and get inspired. However, please read the [License](LICENSE.md) before reusing anything. All code and assets are either created by me or used with explicit permission, and you may not copy or reuse the code for your own projects without asking for my approval first.
