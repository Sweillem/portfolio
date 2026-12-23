# Portfolio

My portfolio as one big marble run: [ahmedsweillem.vercel.app](https://ahmedsweillem.vercel.app). Scrolling rolls the ball down clay-pipe track, past seven projects.

It is a static site with no build step. To run it, serve the folder (`python -m http.server`) and open it.

| File | What it holds |
|---|---|
| `index.html` | The words, the layout, and the code that ties scrolling to the ball |
| `run.js` | The 3D marble run: the track, each stop and the camera |
| `cpu/` | A copy of `simulator/` from [16-bit-cpu-logisim](https://github.com/Sweillem/16-bit-cpu-logisim). Copy it again after changing it there |
| `vendor/` | [three.js](https://threejs.org) 0.186, MIT licence |

Everything on the run depends only on how far the ball has rolled, so scrolling back rewinds it. Without WebGL the page shows screenshots instead.
