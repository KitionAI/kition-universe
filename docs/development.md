# Developing Kition Universe

How the site is built, run, checked and deployed. For what the site is, see the
[README](../README.md); for adding a product or a galaxy, see [CONTRIBUTING.md](../.github/CONTRIBUTING.md).

## Run

```bash
pnpm install
pnpm dev              # http://localhost:4330
pnpm build            # static site in dist/ (set SITE_URL for the real domain)
pnpm preview
pnpm check:data       # validates the data files and built replays (add --dist to scan the build)
pnpm check:links      # the same, and requests every documentation link
pnpm build:replays    # re-render agent replays through the kits (see Agent replays)
npx astro check       # types
```

`SITE_URL` drives canonical URLs, hreflang, sitemap.xml and OG URLs. The production
site is **https://universe.kition.ai**, its own site. To serve it under a path
instead, set `UNIVERSE_BASE` (for example `/universe`); every link and asset goes
through `src/lib/base.ts`.

Add `?mode=static` or `?mode=3d` to any URL to force the static map or the 3D scene.
The choice sticks for the rest of the tab session.

## Deploy to Cloudflare

This is a fully static site. Astro generates HTML, CSS, browser JavaScript,
PNG images and text files in `dist/`; Three.js runs in the browser. Production
needs no Node server, database, R2 bucket or Astro Cloudflare adapter.

`wrangler.jsonc` deploys `dist/` as **Workers Static Assets**, with directory
URLs, the generated `404.html`, and the custom domain `universe.kition.ai`.
The `kition.ai` zone must belong to the deploying Cloudflare account.

Use Node **24.22.1** (see `.node-version`) and pnpm **10.34.9**:

```bash
pnpm install --frozen-lockfile
pnpm exec wrangler login
pnpm run deploy
```

`pnpm run deploy` sets `SITE_URL=https://universe.kition.ai`, validates the site
URL and data, builds the site, checks the generated content, then uploads it. `SITE_URL` must be a public HTTPS origin;
it is required to prevent publishing SEO links pointing at localhost. For
automation, set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the runner's
secret/environment settings instead of using `wrangler login`. The token needs
Workers Scripts edit, Zone read and Workers Routes edit access for this account
and zone. Never put credentials in the repository.

To check a release locally before uploading:

```bash
SITE_URL=https://universe.kition.ai pnpm build:cloudflare
pnpm exec wrangler deploy --dry-run
pnpm exec wrangler dev --port 8787  # http://localhost:8787/
```

For automatic deploys, connect this repository to the `kition-universe` Worker
in Cloudflare Workers Builds, using:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | repository root |
| Build command | `pnpm build:cloudflare` |
| Deploy command | `pnpm exec wrangler deploy` |
| Build variable `SITE_URL` | `https://universe.kition.ai` |
| Build variable `NODE_VERSION` | `24.22.1` |
| Build variable `PNPM_VERSION` | `10.34.9` |

If you use **Cloudflare Pages** instead, the same static build works: choose
the Astro preset, build with `pnpm build:cloudflare`, set the output directory
to `dist`, and use the build variables above. Configure the domain in Pages;
`wrangler.jsonc` describes the Workers deployment, not a Pages project.

References: [Static Assets](https://developers.cloudflare.com/workers/static-assets/),
[Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/),
[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

## How it is built

- **One data file.** `data/universe.yaml` holds the star, clusters, planets,
  capabilities ("buildings"), agent commands, stations and galaxies.
  The star map, catalog, planet pages, sitemap.xml, llms.txt and OG images are
  all generated from it. Kit facts come from each kit's own repository,
  `KitionAI/kition-<kit>`, which its planet page links.
- **Astro, static output.** Pages live in `src/components/pages/*` and are
  rendered for `en` (root) and `zh` (`/zh/`). UI strings are in `src/i18n/ui.ts`.
- **Poster first, 3D second.** The star map and each planet page paint an SVG
  poster first (the LCP element, and the no-WebGL fallback with real links).
  The three.js scene is imported when the browser is idle and fades in on top.
  `src/lib/layout.ts` projects the poster with the same camera the scene opens
  with, so the swap does not jump.
- **Scenes.** `src/scripts/scene/universe.ts` (star map) and `planet.ts` (city).
  Each planet city has one signature landmark on its pole (a tower crane on cad,
  a projector tower on film), built in `signature.ts`.
- **AI and UI.** The Agent Relay connects the map to the KHP/MCP workflow;
  the Tessera station introduces the shared tokens, icons and editor components.
  Deep space is the default
  theme; a visitor's explicit light-theme choice is remembered.
- **Infinite sky.** `public/assets/space/infinite-sky.webp` is the sky (see
  [Infinite sky asset](#infinite-sky-asset)). `deepSpace.ts` renders it inside a
  camera-centred sphere with blended texture seams and fine repeated sampling. Three recycled star volumes give different
  parallax at different distances without allocating objects as the camera moves.
  Horizontal travel has no map boundary; the galaxy dock always returns to known
  destinations. The immersive-view button fills the viewport; Escape restores
  the page, scroll and background interactivity. Reduced motion freezes ambient
  drift while preserving direct navigation; image-load failure uses a dark sky
  and the procedural stars.
- **Two ways to build, one canvas.** The star map is an open canvas: drag moves
  across it, right-drag (or Shift/Ctrl + drag, two fingers on touch) turns it.
  Next to the KHP galaxy lies the Product Galaxy (`productGalaxy.ts`): the
  Kition SDK is its star, its four delivery forms (embed, script, headless,
  mcp) are rings, every product from `data/products.yaml` is a product planet of
  the same size, and light cables run back to the kit planets it uses. In the
  KHP galaxy, the empty next orbit invites a new kit (`newKit` in
  `universe.yaml`). Edge chips point at the galaxy that is off screen and fly
  you there. Layout and copy: `productGalaxy` and `newKit` in `universe.yaml`.
- **What you can make.** `data/scenarios.yaml` gives every kit three
  scenarios, drawn as holograms over its city (`scenarioArt.ts`, pure canvas)
  and listed on the planet page. Each scenario names the capabilities it uses;
  table and board link to published templates on kition.ai/templates.
  `pnpm check:data` checks that every `uses` is a real capability of the kit.
  On the star map each planet has a `look` (`surface.look` in `universe.yaml`: terra, gas, rock,
  storm, city, lava, ice, dunes) drawn by one shader from 3D noise (`planetSurface.ts`): relief,
  a day and a night side lit from the star, night lights, clouds, rings with the planet's shadow,
  moons, and its own `size` and `tilt`. The planet page's ground still uses procedural canvases. The deep-space sky is a locally hosted WebP asset.
  Bloom post-processing (`post.ts`) runs at half resolution.
- **Graceful degradation.** No WebGL, a software renderer (SwiftShader,
  llvmpipe), save-data or very low memory → static map with a "Load 3D" button.
  While running, a frame guard steps down quality (pixel ratio 1, then no bloom,
  then 30 fps). `prefers-reduced-motion` skips the warp, stops orbits and ships.
- **Accessibility.** Every 3D object has an HTML button label (Tab through
  planets, Enter to land, Esc to close panels). The star catalog (`/catalog/`)
  lists everything as a plain table.

## Make a Universe, and Explore Universes

Two pages, one component (`src/components/merge/Merge.astro`) and one script. **`/merge/`** is a game:
shoot small worlds at the middle, two of a kind become the next, up to the Sun, and two suns become a
black hole. **`/explore/`** is a journey: fly through a universe, fall into its black hole, come out in
another one, for as long as you like: it has no end. Both are in English and Chinese (`/zh/`).

**The journey is the front page of the site**, and the site is small on purpose: the navigation has the journey, the
star map (`/map/`) and kition.ai, and nothing else, because what the kits and the products are is told on kition.ai.
From the journey, **Star map** leads to the map and the Kition icon to kition.ai. The other pages (planets, catalog,
protocol, scenarios, built with) are where the map leads and stay in the sitemap. Links into the old front page with
`?galaxy=`, `?mission=`, `?replay=` or `?mode=` are sent on to the map. `/merge/` is `noindex` and in no list, and
nothing on the journey leads to it.

The rules and the physics of the game are in `src/merge/world.ts`, without any drawing, so the same seed
and the same shots always give the same game. `cosmos.ts` says what is in a universe and `trip.ts` flies
through it. `draw.ts` and its shaders paint both with our own WebGL 2 code (`gl/core.ts`), `main.ts` is
the hands and the moments in between, `text.ts` has every word.

### The journey

- **A universe is a number**, 1 to 9,999,999, and `cosmos.ts` makes everything in it from that number:
  the same number is the same universe for everyone, and it goes on in every direction, one box of space
  at a time. `/explore/?u=<number>` opens it. So a change in `cosmos.ts` changes the universes people have links
  to: once the page is in the lists, add to it, do not reorder it.
- **Fifteen kinds** (`KINDS`), each with its colours, its sizes and how `often` it comes; the numbers add
  up to 100. Five have a `law`, something the whole picture obeys: light and dark swapped, a mirror, a
  drawing, big squares, no colour. Laws are in `glsl/post.frag`.
- **No two worlds are alike.** Every universe has eight grounds of its own (`wilds`), each in its own way out
  of fourteen (`wild()` in `glsl/bake.frag`: cracked and hot, an eye, crystals, dunes, two faces, ink, lights
  of somebody, a hollow shell), with its own colours, air, shine and ring. They are painted while you are in
  the tunnel. Only now and then a world looks like one from home. Another way is one more branch there, and
  `WAYS` in `cosmos.ts`.
- **A kit's planet is rare** (`homeOf()`): one universe in nine hides one, never two, far off the way to the hole,
  and nothing on it says whose it is. `onward()` decides how often the holes lead to such a universe: as the fourth of the
  first universes, then after four to ten universes, and never to a kit you have before you have them all.
- **The signal** (`signal` in `trip.ts`) is all that gives it away: five bars and a sound, stronger when you
  turn to it and come closer. It has to change in every direction you can look, or nobody can follow it.
  The ship never goes there by itself.
- **Where each kit comes from** (`origins.ts`): beside its planet hangs a loose handful of stars. When you
  have found it, they become a figure of the oldest thing people made for the same wish: a handprint for Board, a
  clay tablet for Doc, an abacus for Sheet. A figure is a few lines on a field of 21 by 21, drawn by
  `fig.vert`; what it says is in `origins` in `text.ts`, and has to be true. The list of finds keeps those you
  have found and the number of the universe, and each leads to the page of its kit. A new kit needs a figure and its two lines in both
  languages: `pnpm check:data` fails without them.
- **Nobody has to steer.** Left alone, it looks at up to three worlds and then flies to the hole. Mouse, finger,
  arrows or WASD turn; holding a button, a finger or the space bar goes faster; a tap on something flies there.
- **Clouds and galaxies** (`glsl/gas.frag`) are solid: you fly through them. They are painted with fewer
  pixels than the rest, four at most, the nearest first.
- **One click, and the music is there.** Browsers give no sound before the first click, tap or key, and no page can change
  that, so the journey begins with one: the button, a click on the hole itself or a key starts the music and falls in
  (`depart()` and `hear()` in `main.ts`). Who switched the sound off finds it off the next time.
- **From the black hole of the map** (`/#in`; it opens once every planet has been visited) the journey begins without the title
  page. Where the browser gives no sound then, a large button asks for a tap (`#snd.ask`), any touch or key starts it,
  and until then no sound is sent (`asleep` in `sfx.ts`), or all would come at once.
- **It never ends.** The first five holes lead to the kinds in `PATH`, one more different than the other; after that every
  hole leads anywhere, first of all to kinds you have not seen.

### Both

- **It is one place, seen by one eye** (`camera.ts`). In a game the eye is straight above the board, far
  enough away that the board looks flat. Before and after a game it goes round a universe
  (`universe.ts`): on the title page of the game every released kit in orbit round a black hole, on that of the
  journey only worlds nobody knows, or, for a dare, the universe of whoever sent it; after a game, the worlds that were left on the board, each flying
  from its place to an orbit. In the middle is a black hole for those who made one, else the Sun, else
  an ember. Drag to turn, pinch or scroll to come closer, tap a world to go there.
- **Light bends round the hole** on its real path (`glsl/back.frag`), so the sky and the worlds behind it
  show as arcs. The worlds in front are drawn by `body.frag`; both share `glsl/world.glsl`. A name has to
  stand where the light of its world arrives: `bent()` in `main.ts` walks the same path as the shader, so
  change the two together.
- **The sky** is painted once, on the six sides of a cube, and so are the planets: that keeps a phone fast.
  When frames still take too long, the picture gets fewer pixels.
- **Less motion.** With the system setting for reduced motion there is no dive, no rush of stars, no
  shaking, and the sky turns only by hand.

- **The worlds are the kits.** `kits.ts` has two sets of ten, each kit with its place, its colour and
  how much of the ground takes that colour, and `src/merge/icons/` has the kits' own icons. The sets
  take turns from game to game and from universe to universe, so two games show every released kit;
  the Sun is Kition. When a kit is released, add it to a set, with its icon and its line in both
  languages: `pnpm check:data` fails until the worlds are exactly the kits in `data/universe.yaml`. The build
  rounds the numbers in the icons' paths (`shortIcon` in `scripts/short-glsl.mjs`); the files stay as they are.
- **A dare** is a link, `?g=<seed>-<set>-<score>-<best>-<worlds>` in base 36 (`share.ts`): the same game,
  with a score to beat, and the worlds that were left, one character each (30 at most). There is no server, so nobody checks that score.
- **Today's game** comes from the date on the player's own clock, one go a day.
- **The picture** of a result (`card.ts`) is drawn in the browser, 1080 by 1440, with a QR code that
  opens the same game. Nothing is uploaded.
- **Fonts.** That picture leaves the player's computer, so it never uses a font of their system. Two
  open fonts (SIL OFL) are in `src/merge/fonts/`, cut down to `chars.txt`; `pnpm check:data` fails when
  a string of the picture needs a character that is not there. To add one, put it in `chars.txt` and
  cut the font again: `pyftsubset NotoSansSC[wght].ttf --text-file=chars.txt --flavor=woff2
  --name-IDs='*' --layout-features=kern`. Their licences ship as `/assets/merge/fonts-license.txt`.
- **Nothing is borrowed without saying so.** Planets, sky, black hole and sounds are made by our own
  code; the two public domain formulas name their authors where they are used.
- **What the browser keeps** is in localStorage under `kition.merge.*`: the best score, the kits made,
  the number of games, today's score, how far the first journey got, the kits found and in which universe
  (`homes`), how long ago the last one was, and the kinds and the number of universes seen.
- **The music of the game** (`music.ts`) is our own piece for an organ, played by the browser's own sound
  engine: bars of five beats over eight chords, in another key in every universe. `sfx.swell()` says how
  full it is, from the largest world on the board. Bells and pops take their notes from the chord that
  sounds (`note()`).
- **The music of the journey** (`song.ts`) is a recording, `data/universe.mp3`. The site may play it, but
  nobody may hand the file on by itself, so git ignores it: `public/assets/merge/music-license.txt` says
  what it is, where to get it, and its checksum. It is one piece for the whole journey: a hole only
  makes it fuller and then a little softer, it never stops, jumps or begins again, and its end runs into its
  beginning. It plays as soon as the first 640 KB are there (`stream()`), and the whole recording takes over at
  the same place when it has arrived. Without the file the organ plays there
  too, by the flight and by the law of the universe: backwards, folded, unfinished.
  `pnpm check:data --dist` fails for any other recording, and `pnpm deploy` for our site when it is missing.
- `public/assets/merge/og.jpg` and `og-explore.jpg` are the pictures for links, screenshots at 1200 by 630.

`pnpm test:merge` checks the rules, then plays the built page with a mouse, a finger and the keyboard,
sends a dare and beats it, reads the code in the picture, plays today's game, flies through the sky, and
goes on the journey, alone and at the controls. It needs Chromium
once (`pnpm exec playwright install chromium`).

## Agent replays

A replay shows how an agent uses a kit: the kit commands in order, written as the KHP calls
an agent sends (`<kit>_inspect`, `<kit>_run`, `<kit>_check`), beside the pictures the kit
rendered after each group of commands. It is a recording, never a live model, and the panel says so.

- **Source.** `data/replays.yaml` pairs a kit scenario with a
  [kition-showcase](https://github.com/KitionAI/kition-showcase) sample (a list of real kit
  commands), and says where the frames fall (`upto`), what each group did (`say`) and which
  buildings it lights (`lights`, capability ids). A scenario with no honestly matching sample
  has no replay; the file's header lists those.
- **Build.** `pnpm build:replays [kit ...]` runs the first `upto` commands of the sample through
  the kit's own `showcase` example for every frame and writes `public/assets/replay/<kit>/<scenario>/`
  (`1.webp` ..., `replay.json`) and `public/assets/replay/manifest.json`. It needs the sibling
  checkouts (kition-showcase, the kit repositories, kition-fonts), each kit's runner
  (`cargo build --release -p kition-<kit>-kit --example showcase`) and `cwebp`. The output is
  committed, so building the site needs none of that. Only replays in the manifest are offered.
  A kit without a runner here takes the frames kition-showcase recorded with it
  (`kition-showcase/.trace/<kit>/<slug>/`), so each `upto` has to be a step that was recorded.
- **Where they play.** `src/components/AgentReplay.astro` and `src/scripts/replay.ts`: one panel
  per page, opened by any `data-replay="<kit>/<scenario>"` element or `?replay=<kit>/<scenario>`.
  It works without WebGL. On a planet page the buildings named in `lights` glow while their
  commands run, and a scenario's hologram shows the kit's render instead of a drawing.

## Finding your way

- **Scenario galaxies** are laid out by `form` in `src/lib/scenarioGalaxies.ts` (`lane`, `ring`,
  `binary`, `hub`; positions in `src/lib/scenarioLayout.ts`, shared with the static poster). Each
  has the kits' own planets and landmarks, a route in step order, a courier carrying the file, and
  a result deck with the kits' renders. Detail is built on first approach and unfolds on arrival.
- **Task bar and search.** `src/components/Search.astro`, `src/scripts/search.ts`, index from
  `src/lib/searchIndex.ts` (`/search/<lang>.json`): scenarios, kits, capabilities, commands, file
  formats, products. Keyword matching in the browser; no model. Open with the task bar, ⌘K or `/`.
- **Tour.** `src/scripts/tour.ts`: four stops, started by the visitor.
- **Focus before landing.** Clicking a planet opens its panel (render, replay, the scenario
  galaxies that use it, related sections); landing is the panel's button. In the overview, pointing
  at a scenario galaxy draws lines to the kit planets it is made of.
- **Progress** (localStorage only): planets landed on, replays watched, scenario galaxies visited.
- **Documentation links** (`docs` in `universe.yaml`) go to the page about that very thing, never a
  home page. `pnpm check:data` checks their shape; `pnpm check:links` also requests each one.

## Routes

| Path | What |
| --- | --- |
| `/` | Explore Universes, the journey; it also answers at `/explore/`, with `/` as its canonical address |
| `/map/` | The star map (3D canvas): Kit, Product and 12 scenario galaxies |
| `/scenarios/` | Scenario atlas, with 12 combinations of real kit capabilities |
| `/scenarios/:id/` | A focused galaxy and its kit examples and capability links |
| `/missions/` | Legacy alias for the scenario atlas |
| `/planet/{kit}/` | Planet city, scenarios, capabilities, product planets, agent commands, formats, FAQ |
| `/catalog/` | Star catalog: the whole universe as a list |
| `/protocol/` | Kit Harness Protocol |
| `/built-with/`, `/built-with/{id}/` | Built with Kition: product planets (products built on the kits) |
| `/built-with/badge/`, `/built-with/submit/` | The badge, and how to get listed |
| `/zh/...` | Chinese versions of all of the above |
| `/llms.txt`, `/sitemap.xml`, `/robots.txt`, `/og/*.png` | Generated from the data file |

## Rules this repo keeps

- Kit order is fixed: motion, note, table, board, photo, film, doc, sheet, slide, pdf,
  cad, html, scene, mockup, design, music. motion comes first. `scripts/check-data.mjs` enforces it.
- Every kit is presented the same way: no kit has a `status` or a maturity label (no Preview,
  Beta or similar), and no planet is drawn under construction. `scripts/check-data.mjs` enforces it.
- Trademarks (Photoshop, AutoCAD, ...) never appear in planet or building names, and other
  companies' product names are not used as selling copy ("a free X alternative"). File format
  names (`.psd`, `.docx`, `.ai`) are fine.
- Taglines and summaries claim only what the kit's own `features.yaml` marks `has`.
- No invented numbers, no subscriptions, ads or paywalls, no third-party KHP
  implementations that do not exist.
- Nothing on the site calls a model. Replays are recordings; search is keyword matching.

## Built with Kition

Products other people build on the kits with the Kition SDK. On the site they
are product planets (产品星球): in the Product Galaxy on the star map, on
`/built-with/` and under each planet they use.

- **Data.** `data/products.yaml`, loaded by `src/lib/products.ts`. The header
  of that file lists every field and enum. `pnpm check:data` validates it:
  required fields, unique ids, kits valid and in the fixed order, enums, dates,
  that the screenshot exists under `public/`, banned wording, and no trademark
  in a product planet name. Screenshots live in `public/assets/products/` (1600×1000 webp).
- **Rules.** Free to submit and free to list. No paid ranking, featured slots,
  prices, ads or paywalls. Order: `editors_pick` first (set by the maintainer
  only), then newest `added`. Every product planet is shown at the same size.
  Listing needs a public, working product with the "Built with Kition" badge
  linking back (products `by_kition` excepted). Never invent a product, number,
  review or user count: fields without data are not shown. Links to someone
  else's site carry `rel="nofollow ugc"` until `badge_verified` is true. A
  listing is not an endorsement; paused products keep their page but leave the
  star map and lists.
- **First-party products not released yet.** A sourced `by_kition` product that
  is not released yet uses `status: early-access`, and its `url` is the page where
  people request access. Cards, detail pages, the 3D product planet, OG images and
  `llms.txt` show an "Early access" label (抢先体验) and say it is not released yet,
  with a "Request early access" link to that page; nothing suggests it can be
  downloaded. Kition One is such a product; its entry lists all 16 kits. The home page, product galaxy,
  kit pages and `llms.txt` all use the same product data.
- **Pages.** `/built-with/` (cards, filters `?kit=&delivery=&category=`),
  `/built-with/{id}/`, `/built-with/badge/` (badge SVGs in `public/badge/`,
  plain SVG with no scripts or external fonts) and `/built-with/submit/`, all
  under `/zh/` too. Strings are in `src/i18n/builtWith.ts`. The star catalog
  lists each planet's product planets; `src/components/ProductPlanets.astro` is the
  per-planet list.
- **Submissions.** [CONTRIBUTING.md](../.github/CONTRIBUTING.md) is the spec for what others can add: a
  product planet (`.github/ISSUE_TEMPLATE/built-with-kition.yml`) or a scenario galaxy
  (`scenario-galaxy.yml`); `report-listing.yml` reports a problem. `scripts/intake.mjs`
  (`pnpm intake product|galaxy issue.md`) checks a submission against the spec and prints the
  entry to add; `.github/workflows/intake.yml` runs it on every new or edited submission and
  answers on the issue. A maintainer reviews and merges. The form links live in
  `data/universe.yaml` under `site.links` (`submit`, `galaxy`, `report`, `contributing`).
- **Product planets.** Each product is drawn as a planet in the Product Galaxy with the look,
  colour, ring and moons from its `planet:` field (defaults from its id and first kit), always
  the same size. A contributed scenario galaxy carries `by` and `added` and shows "Proposed by".

## Infinite sky asset

`public/assets/space/infinite-sky.webp`: an AI-generated 2:1 equirectangular deep-space panorama, converted to WebP (1774 × 887).

## Scenario galaxies

`src/lib/scenarioGalaxies.ts` defines twelve localized use-case galaxies. Each
references real entries in `data/scenarios.yaml`; all sixteen kits appear in at
least one combination. Add another definition to create its bilingual detail
pages, OG images, sitemap entries, cards and star-map destination automatically.

`/map/` opens the fourteen-galaxy overview (Kit, Product and twelve scenes).
The dock offers overview, Kits, Products and a scrollable scenario selector.
`?galaxy=brand-studio` focuses a destination; `/scenarios/brand-studio/` provides a
shareable page with the same galaxy and the underlying capabilities. The legacy
`?galaxy=missions&mission=brand` query maps to Brand Studio. `/missions/` remains
an alias with the scenario atlas as its canonical URL.

`scene/scenarioGalaxies.ts` draws each galaxy by its `form` (see "Finding your way").
From afar a galaxy is dust in its kits' colours and a glow; on first approach it
builds the kit worlds (the same planets as in the KHP galaxy), the route, the
courier and the result deck. Navigation reuses the infinite-space camera.
`ScenarioMapPoster.astro` preserves navigable destinations without JavaScript or
WebGL. These scenes organize documented capabilities; they do not execute AI.

English is the default at `/`, regardless of browser language. Chinese pages
live under `/zh/` and remain an explicit language-switch option. Every canonical
page has English, Chinese and English x-default alternate links.
