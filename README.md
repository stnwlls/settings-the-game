# Settings: The Game

A browser comedy game that takes place entirely inside a fictional computer’s System Settings. Change preferences, try combinations, and see how the computer responds. There are 25 achievements to discover, with optional clues if you get stuck.

**This game was built entirely by AI.** The project owner supplied the premise and creative direction. AI generated the code, visuals, and in-game writing.

## Play locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Use **Q / E** to switch categories, **← / →** to adjust a focused option, and **J** to open achievements. The game also supports touch and saves your progress in your browser.

Run `npm run build` to type-check the project and build the static site into `dist/`.

## Contribute

Open an issue for a bug, an unclear clue, or an idea for a new settings interaction. For bugs, include your browser, the setting you changed, and what you expected to happen. For a pull request, run `npm run build` and try the affected interactions with keyboard and touch where possible.
