# Quarter Turn

[Open the interactive sculpture](https://zappurenfuro.github.io/quarter-turn/) · [Watch or download the film](https://github.com/zappurenfuro/quarter-turn/releases/tag/v1.0.0)

A galloping horse and a flying bird share the same cloud of particles. Pause on any frame, then turn the sculpture a quarter turn to see the other animal.

[![A running horse formed from copper and blue particles](docs/preview.jpg)](https://zappurenfuro.github.io/quarter-turn/)

## Controls

Drag vertically to tilt or horizontally to turn. The first direction you move in sets the axis for that drag. Use the slider or the two animal icons to line up a view. Changing the view keeps the current playback state.

Click or tap the sculpture to pause or resume. The red point helps you follow one particle through the turn. Press Space to toggle playback, 1 or 2 to choose a view, R to replay the camera sequence, or F for fullscreen. When paused, use the left and right arrow keys to step through frames.

## How it works

For each of 90 poses, the build tools sample the horse and bird in vertical strips. The two animals share a horizontal coordinate. Each particle takes its height from one animal and its depth from the other. A Three.js vertex shader samples both profiles and adds a small, consistent displacement in three dimensions. Rotating the cloud changes which pair of coordinates you see.

The interactive version is silent. The 12-second film includes an original soundtrack and holds a pose during the turns so you can follow the marked point from the hoof to the eye.

## Build

Open `docs/index.html` directly in a modern browser. It includes the motion profiles, code, and fonts, so it also works offline.

To rebuild after editing `src/main.js` or `src/view.html`, run the following with Node.js 22 and npm.

```sh
npm ci
npm run build
```

GitHub Pages serves `docs/` from the main branch. To change the underlying motion, edit `tools/shapes.py` and run `python tools/profiles.py` before rebuilding. The optional Python tools use NumPy, SciPy, aggdraw, Pillow, and OpenCV. Running `python tools/sound.py` creates the soundtrack as `music.wav`.

The distributed HTML includes the license notices for [Three.js](https://threejs.org/) and [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant).
