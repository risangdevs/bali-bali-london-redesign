# Concept E: Indonesian food in the West End

A standalone root-site concept at `concept-e.html`, linked from `index.html`. Plain HTML, CSS and ES modules; no Next.js server or build is needed to view it.

## Direction

A warm stone temple against forest green introduces an Indonesian restaurant in London. Scrolling brings the camera closer, then dissolves the temple into a real photograph of Bali Bali's food. The introduction ends after a short scroll. The rest of the site is a normal restaurant page: food, Special Rijsttafel, family story, pre-theatre dining, location, hours and telephone booking.

The temple is an artistic introduction, not the restaurant's entrance or interior. The camera approaches the complete model without cutting through its stone geometry. It does not open like a door. The supplied temple is stylised; this concept makes no claim that it depicts a particular historical building.

The visual system uses forest `#1d302b`, warm paper `#f5f1e8`, cream `#f0e9d9`, gold `#d9ba80` and a restrained red `#7d352e`. Cormorant Garamond carries the display typography; DM Sans handles reading and practical information. Hairline rules, inset food photographs and generous spacing connect the cinematic opening to the editorial root concepts.

## Reuse from Concept D

- Local fonts in `concept-d/fonts/`, with their existing SIL OFL licence files.
- Original restaurant photography: `concept-d/images/sate.webp` and `sharing.webp`, kept at or below their native 550 × 440 display size.
- `concept-d/models/frangipani-low.glb`: Frangipani Flower by elkid, CC0 1.0. The original five petals and photographed texture form a small scroll-responsive accent beside the family story. Its 60 KB source loads only near that section on motion-enabled desktop. Existing attribution: `concept-d/models/frangipani-ATTRIBUTION.txt`; source: https://blendswap.com/blend/14800.
- The existing static `concept-d/menu/` page for menu descriptions and prices. Restaurant facts, hours and booking contact are carried over from the current root concepts; no new operational promises or prices are introduced.

The gateway, penjor and guardian from D are deliberately omitted: the supplied temple already gives the opening enough architectural detail.

## Temple preparation and runtime

`assets/concept-e/models/temple.glb` is the prepared medium model: 11,984 triangles, 2.09 MB. Low-memory desktop hints select `temple-low.glb`: 2,908 triangles, 0.62 MB. Save-data uses the poster. Both models preserve the corresponding supplied model's geometry, UVs, normals, hierarchy and materials. Original embedded textures are resized/recompressed as WebP. Preparation source: `cinematic/scripts/prepare-mandala.mjs`; statistics: `cinematic/lib/mandala-model.json`.

The temple files were supplied by the user without creator or redistribution licence information. Preparation details are recorded in `assets/concept-e/models/ATTRIBUTION.txt`.

Three.js and its GLTF loader are served locally from `assets/concept-e/vendor/` under MIT. There are no remote scripts, HDR environments, decoders or model hosts. A procedural room supplies metallic reflections. Before the first scroll input, the temple remains fixed on solid ground while a stabilized drone-style camera slowly orbits up to about nine degrees to either side and gently changes altitude, with idle rendering limited to 30 frames per second. Wheel, touch scrolling, scroll-position changes and scrolling keys release the hover over 1.25 seconds into the existing camera path. Returning to the top does not restart it. Animation pauses while hidden or out of view. After the hover ends, rendering is requested by scroll, pointer and resize events and stops while idle. Resources are disposed when motion is disabled or the breakpoint changes. Context loss retains the rendered poster and the reading page.

`assets/concept-e/main.js` owns native-scroll progress, camera sampling, responsive loading and the optional flower. `temple-hover.js` samples the camera orbit, altitude drift and release envelope. `scene.js` owns Three.js loading, lighting, rendering and disposal. `style.css` owns layout and the dissolve. `assets/navigation.js` supplies the same Escape/outside/focus dismissal used by A–C.

## Mobile and accessibility

Below 768px, no Three.js module or GLB is requested. A 46 KB temple WebP opens an ordinary scrolling page; the flower also uses a still render. There is no pinned mobile sequence. Menu, booking and calling stay available in a safe-area dock.

Reduced motion, save-data, JavaScript being unavailable, or graphics failure retain the posters automatically. Content stays in semantic HTML. A skip-introduction link, standard anchors and visible focus states allow direct access to the food and booking information. The decorative arrival scene is hidden from accessibility APIs; interactive introduction links become inert when faded out.

## Run and maintain

From the repository root:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/concept-e.html. Relative URLs also support deployment beneath a GitHub Pages project path.

If the installed Three.js version changes, `node scripts/prepare-concept-e-vendor.cjs` copies/minifies its five browser modules using the existing development dependencies in `cinematic/`. Viewing the static site does not use those dependencies. `scripts/render-concept-e.html` renders and exposes PNG poster downloads from the actual models; encode those as WebP without altering their contents.

Bookings use telephone links. This prototype neither submits reservations nor promises confirmation. Deployment uses the root site's existing GitHub Pages setup: the repository root on `main`.

## Verification

Browser checks at 1440 × 900, 390 × 844 and 320 × 568 covered desktop model loading, camera approach and dissolve, the reused flower, section anchors, mobile navigation/Escape dismissal, booking access and narrow-screen overflow. Local HTML links, cross-page fragment targets, images and CSS font paths were checked. JavaScript syntax and `git diff --check` passed. No browser console errors appeared in the checked desktop session.

The orbit update was checked at 1440 × 900 before scrolling, through the scroll handoff and after returning to the top. Before-scroll screenshots changed; settled screenshots were byte-identical across two captures. The 390 × 844 poster fallback still worked. Sampler checks covered finite bounded camera motion, a neutral start, pose and velocity continuity at release, and a fully settled end.

The grounded-camera correction was checked at 1280 × 720: the temple and contact shadow remain anchored while the camera orbits and changes altitude, then releases into scrolling. No browser warnings or errors appeared.

Reduced-motion/save-data and graphics-loss branches were inspected in source; these preferences were not changed on the user's device. Physical-device performance and screen-reader testing remain unverified.
