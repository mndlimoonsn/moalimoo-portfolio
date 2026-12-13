# Avatar illustration notes

The personalized inline SVG is the avatar system and should remain the rendered character. Do not swap it for a static portrait image or a `.glb`/`.gltf` model. The supplied photo is a design reference for the SVG drawing; it is not a production asset.

## Existing animation contract

The SVG remains wired to the existing `portfolio/static/portfolio/js/avatar.js` and `portfolio/static/portfolio/js/themes.js` behavior:

- Keep `.avatar-character`, `.face-head`, `.eye`, `.pupil`, `.blink-lid`, and the five `.mouth-*` expression hooks.
- Keep `data-emotion` values `happy`, `sad`, `surprised`, `excited`, and `curious`.
- Keep the existing `[data-avatar]` button, label, and `aria-pressed` behavior as the theme switch.
- Preserve the SVG as its own static poster fallback; it remains visible without WebGL or animation scripts.

The avatar illustration lives directly in `templates/portfolio/home.html`. Future facial refinements should edit its SVG paths and gradients in place while preserving those hooks. Do not ship the reference photo as the avatar.
