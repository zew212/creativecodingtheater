# Seasons Theater

Creative Coding final: four paper toy theaters, one for each season. Each one loops from day to night, and visitors can play with hand-made elements.

Plain HTML, CSS and JavaScript. No libraries and no build step.

## Files

```
index.html          lobby: the shelf with the 4 mini theaters
fall.html           one page per season
winter.html
spring.html
summer.html
css/style.css       shared: theater box, sky, sun, moon, curtains, lobby
css/fall.css ...    each season's sky colors + its elements
js/theater.js       shared: curtains, day/night loop, moon eyes, idle hint
js/fall.js ...      each season's interactions
assets/             put your drawings here (one folder per season + shared)
```

## Running it locally

Open `index.html` in a browser, or use the Live Server extension in VS Code.

To test the day/night loop quickly, add `?speed=10` to the URL, like `fall.html?speed=10`.

## Swapping in your drawings

Every element starts as a placeholder shape made in CSS. To replace one:

1. Export the drawing as a PNG with a transparent background, or as an SVG, into `assets/<season>/`.
2. Put an `<img>` inside the element's div in the HTML. For example, in `fall.html`:
   ```html
   <div class="tree" data-interactive>
       <img src="assets/fall/tree.png" alt="">
   </div>
   ```
3. In the season's CSS, delete the placeholder styles (`.trunk`, `.canopy`, and so on) and add:
   ```css
   .tree img { width: 100%; height: 100%; object-fit: contain; }
   ```

The element keeps its position, size and interactions. If a part needs to move on its own, like the moon's pupils or a flower's petals, export that part as a separate layer.

## How the day/night loop works

`theater.js` counts from `t = 0` to `t = 1` over `CYCLE_SECONDS`, which defaults to 60. As it goes, it:

- blends the sky between each season's `--day`, `--sunset`, `--night` and `--sunrise` colors
- moves the sun and moon along an arc
- sets `--night` (0 to 1), which is used for star brightness and glows
- sets `data-phase` on `<body>`, so CSS can say `body[data-phase="night"] .window { ... }`

Anything you add with `data-interactive` gets a pointer cursor, and it can be picked for the idle wiggle hint.

## Publishing (GitHub Pages)

In the repo, go to **Settings → Pages → Branch: `main` / root → Save**. A minute later, the site is live at `https://zew212.github.io/seasons-theater/`.
