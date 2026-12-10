# Multiassociative Search: animated diagrams

The home page now presents three animated studies built directly on **Jared Reser’s original AIThought.com illustrations**. The source images are included unchanged; SVG overlays reveal the temporal sequence, shared activation, and recruitment.

## Animated studies

| Study | Original | Animation |
| --- | --- | --- |
| Iterative updating | Figure 14 | BCDE → CDEF → CEFG. Three concepts persist at each update; B leaves first, then D. |
| Distributed assemblies | Figure 25 | Coactive B/C/D/E assembly families in t1, then retained C/D/E and recruited F in t2. |
| Multiassociative search | Figure 27 | Simultaneous activation from B–E into the cortical field, convergence on f assemblies, and recruitment of ensemble F. |

The player includes play/pause, restart, timeline scrubbing, phase navigation, playback speed, zoom, fullscreen where supported, and an **original illustration** comparison toggle. Reduced-motion preferences start playback paused. The animations run in ordinary SVG and do not require WebGL or a remote model.

These are explanatory animations of the proposed mechanism. Their timing is schematic. In Figure 25, the two panels show different states; assemblies are highlighted in place and do not move between brains. In Figure 27, F is shown as the next update, separate from the current B/C/D/E focus of attention.

### Preserved work

The earlier 3D experience is retained at **`brain.html`**, reachable from both the header and footer. Its source, model, tests, and assets remain in this repository. The pre-animation revision is also preserved in Git history at `f129081b3591f8df01e66f5c19f49838bfe40767`.

### Gallery files

- `dist/index.html`: gallery and player interface.
- `dist/diagrams/gallery.js` and `gallery.css`: playback, timeline, captions, layout, and comparison controls.
- `dist/diagrams/memory.js`, `assemblies.js`, and `search.js`: animation overlays for the three original figures.
- `dist/diagrams/assets/`: unchanged original figures, credited to Jared Reser and linked to their AIThought.com source in the player.

## Saved 3D experiment

An interactive Three.js visualization of **Iterative Updating** and **multiassociative search**, based on the theoretical work of **Jared Reser, Ph.D.**

Explore a monochrome brain while four colored concepts remain active in working memory. Their combined associations recruit a new concept, three current concepts persist, and the next state begins.

## Experience

- Rotate, pan, and zoom a 3D brain with a lateral silhouette, distinct frontal and temporal contours, two hemispheres, branching cortical folds, a cerebellum, and a brainstem.
- Switch between **Assemblies**, where each concept has six distributed local clusters across both hemispheres, and **Ensembles**, where those same representations are grouped into whole concepts.
- Select a word or neural cluster to inspect its distributed membership.
- Observe the hold, spread, converge, and update phases.
- Pause, advance one state, change the tempo, restart, and inspect the state history.
- Choose among seven starting contexts, or choose four different concepts from a 90-concept vocabulary.
- Inspect the four numerical contributions to the leading candidate.
- Choose adaptive replacement or oldest-item replacement.
- Toggle colored pictograms, automatic orbit, and cortical visibility.
- Export the recent state history and next-candidate scores as JSON.

Brain geometry, nodes, pathways, and pulses are grayscale. Words and pictograms carry color. The layout adapts to smaller screens. A labeled interactive 2D fallback keeps the model usable if WebGL is unavailable.

## Starting examples

| Current state | First recruited concept |
| --- | --- |
| Course, Current, Wet, Bank | River |
| Red, Truck, Siren, Fire | Firefighters |
| Planet, Flower, Goddess, Beauty | Venus |
| Rhythm, Melody, Piano, Sound | Music |
| Seed, Soil, Sun, Water | Garden |
| Flour, Oven, Heat, Kitchen | Bread |
| Word, Picture, Brain, Learning | Memory |

## What the model computes

The demonstration uses a curated semantic graph. Pairwise association strength combines shared semantic features with explicit associative weights. Each inactive candidate receives a contribution from each of the four current concepts. A joint-support factor rewards convergent support; recency discounts reduce immediate returns to recently active concepts. The four displayed contributions sum to the candidate's final score.

The highest-scoring inactive concept becomes the next addition. Exactly one current concept leaves, so consecutive states share three of four concepts. Adaptive replacement considers support from the new context and age; oldest-item replacement uses a simple rolling sequence.

There is **no stored sequence of next words**, no remote model call, and no API key. The same initial state and settings produce a reproducible trajectory. A finite deterministic network can eventually repeat; this version does not implement ongoing learning.

The 3D positions, timing, and neuron counts are schematic. They are not measured anatomical word locations, a brain recording, or an empirically validated neural implementation. The four-concept capacity and single-concept update are the chosen settings for this illustration rather than a claim that all working-memory updating follows that pattern.

## Theory and visual guidance

[AIThought.com: How to Build a Thinking AI](https://aithought.com/)

The interface draws especially on figures 24–27: levels of abstraction, distributed assemblies within ensembles, the associative network, and joint convergence onto a new item. The brain silhouette follows the lateral proportions of figure 25, with an open cortical interior, a separate cerebellum and stem, and sparse branching sulci. The interactive diagram also uses the figure's repeated lettered circles to represent distributed assemblies. The procedural 3D geometry and SVG paths are original; source figures are linked rather than bundled.

## Run locally

The application is buildless. Three.js and OrbitControls are vendored, so the deployed site does not depend on an external CDN.

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` in a browser with WebGL 2 support. Serve the files over HTTP because the application uses JavaScript modules.

For the model tests:

```sh
npm test
```

Node.js 20 or newer is recommended. `npm install` is only needed to refresh the pinned Three.js dependency, not to serve the committed application.

## Files

| File | Purpose |
| --- | --- |
| `dist/index.html` | Application structure and dialogs |
| `dist/styles.css` | Responsive monochrome interface |
| `dist/main.js` | Playback, controls, state history, and fallback |
| `dist/model.js` | Inspectable multiassociative search engine |
| `dist/brain.js` | Three.js anatomy, assemblies, ensembles, and activation |
| `dist/brain-diagram.js` | Anatomical lateral outline and assembly positions for the 2D view |
| `dist/vendor/` | Pinned Three.js 0.180.0 and its MIT license |
| `tests/model.test.js` | Scientific and state-transition invariants |
| `.openai/hosting.json` | Static Sites deployment configuration |

## Verification

Seven automated tests cover valid vocabulary and presets, the article-inspired seed associations, each cue's influence, exact score accounting, 100 successive updates with three-concept overlap, reproducibility, recency discounting, and input validation. Browser checks cover playback controls, single-state updates, abstraction switching, presets, duplicate rejection, and displayed contribution values. The revised 3D anatomy has source, syntax, and geometry checks, including finite vertex coordinates and containment of all 4,860 assembly points. Its lateral proportions were inspected in a CPU projection. The cloud test browser has WebGL disabled, so live WebGL appearance has not been verified there. The updated 2D fallback has been visually inspected, including concept selection and abstraction switching.

## License

MIT, retaining the repository's original copyright notice. Three.js is distributed under its own MIT notice in `dist/vendor/THREE-LICENSE.txt`.
