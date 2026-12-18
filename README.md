# Break the Safe 3D

Break the Safe 3D is a browser-based, cooperative board game built with React, TypeScript, Three.js, and Vite. You play as Agent Blue alongside CPU teammates, rolling 3D dice and racing a countdown to crack the safe.

## Run locally

Use Node.js 22.12 or a newer LTS release and a browser with WebGL 2 support.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No API key is required.

## How to play

1. Pick a squad of two, three, or four agents and start a mission. You control Agent Blue; your teammates take their turns automatically.
2. Roll both dice and click a highlighted destination to move. Use tool cards to disarm traps and uncover the four safe keys while avoiding the patrol guard and dog.
3. Bring every agent back to Start / Finish and crack the safe before time runs out.

Start at **Evil Guy Complex**, then win to unlock **Meridian Treasury** and **Clockwork Citadel** in order. The timer varies by squad size and facility. Challenges, cosmetic skins, and mission history are saved in your browser. Select **Rules** in the game for the full field manual.

### Controls

| Input | Action |
| --- | --- |
| `Enter` or `Space` | Start a mission from the title screen |
| `Space` | Roll when prompted on your turn |
| `W`, `A`, `S`, `D`, or arrow keys | Move to the first reachable space when movement is available |
| `E` | End your turn |
| `Esc` | Close a dialog or pause/resume |
| `C` | Cycle camera presets |
| `L` | Toggle studio/noir lighting |
| `M` | Toggle sound during a mission |
| `H` | Toggle the action dock |
| `R` | Restart the mission |

Drag the board view to orbit the camera and scroll to zoom.

## Development

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run the TypeScript type check |
| `node --import tsx --test src/game/engine.test.ts` | Run the game-engine tests |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

The [game logic](./src/game/) handles rules, maps, CPU teammates, and progression. The [React components](./src/components/) provide the title screen and game HUD, while the [Three.js scene](./src/scene/) renders the tabletop, pieces, and dice.
