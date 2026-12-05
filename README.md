# unicook

A small static cookbook for learning a handful of dishes by heart. Each dish page shows a 3D, top-down kitchen bench with floating hands acting out every step, plus timers, scalable servings, tips and a "fix my dish" guide.

- Dishes live in `js/data/dishes/` (one file each) and are listed in `js/data/dishes.js`.
- Techniques live in `js/data/techniques.js`.
- The 3D scene is built from reusable animation pieces in `js/scene/actions.js`. Try any sequence in `lab.html`.

No build step: it's plain HTML, CSS and JavaScript modules, served by GitHub Pages. Three.js is vendored in `js/vendor/`.
