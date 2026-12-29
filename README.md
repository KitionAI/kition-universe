<div align="center">

# Kition Universe

Kition Universe: a 3D star map of Kition, the open pro suite for AI. 16 kit planets, scenario galaxies, and replays of AI agents doing real work on real files.

[universe.kition.ai](https://universe.kition.ai) · [Kition](https://kition.ai)

**English** · [简体中文](docs/readme/README.zh-CN.md) · [日本語](docs/readme/README.ja-JP.md) · [한국어](docs/readme/README.ko-KR.md) · [Deutsch](docs/readme/README.de-DE.md) · [Français](docs/readme/README.fr-FR.md) · [Español](docs/readme/README.es-ES.md) · [Português](docs/readme/README.pt-BR.md) · [Tiếng Việt](docs/readme/README.vi-VN.md)

</div>

[![Kition Universe](docs/images/kits.webp)](https://universe.kition.ai)

## What it is

Kition is a set of 16 professional editors, called kits: documents, spreadsheets, slides, PDFs, images, posters, video, music, CAD, 3D scenes and more. Each kit opens real files, and each one can be driven by an AI agent through one open protocol, the Kit Harness Protocol (KHP).

Kition Universe is the place to see all of that at a glance. It answers three questions: what can each kit make, how does an AI use it, and how can you use it yourself.

## What you can do here

### Visit 16 planets, one per kit

Each kit has its own world: an ocean planet, a gas giant, a city grid, a lava world. Click a planet to see what the kit makes, then land on it and walk its city, where every building is something the kit can do.

### Watch an agent at work

Press play and see the commands an agent sends, one by one, next to the pictures the kit rendered after each step. The buildings in use light up. When it ends, copy the prompt and the setup for your own AI. These are recordings of real kit commands, not a live model.

![Watch an agent at work](docs/images/replay.webp)

### Follow one piece of work across kits

Twelve scenario galaxies show how kits combine: a business review goes from spreadsheet to report to slides to a signed PDF. A courier carries the file from planet to planet, and the finished files land on the result deck.

![Follow one piece of work across kits](docs/images/scenario.webp)

### Start from what you want to do

Type "quarterly review", "pivot" or ".psd" and fly straight there. Search covers scenarios, kits, capabilities, agent commands and file formats. It runs in your browser; nothing is sent anywhere.

![Start from what you want to do](docs/images/search.webp)

### See what others have built

Products built on the kits are planets in the Product Galaxy, each linked by light to the kits it uses. Listing is free, and every product planet is the same size.

![See what others have built](docs/images/products.webp)

### See how everything connects

From the overview, point at a scenario galaxy to see lines to the kit planets it is made of. A 60-second tour walks you through the protocol, one kit, one scenario and the products.

![See how everything connects](docs/images/overview.webp)

## The 16 kits

Each kit is one planet. Design, Mockup and Music do not have theirs yet; the design planet on the map shows the kit that is now Mockup.

| Kit | What it edits | File | Its planet |
| --- | --- | --- | --- |
| [**motion**](https://universe.kition.ai/planet/motion/) | Motion graphics | `.kmotion` | Lava world |
| [**note**](https://universe.kition.ai/planet/note/) | Markdown notes that link to each other | `.md` | Gas giant |
| [**table**](https://universe.kition.ai/planet/table/) | Structured tables with typed fields and views | `.ktable` | City world |
| [**board**](https://universe.kition.ai/planet/board/) | Whiteboards and mind maps | `.kboard` | Ocean world |
| [**photo**](https://universe.kition.ai/planet/photo/) | Layered images | `.psd` | Storm world |
| [**film**](https://universe.kition.ai/planet/film/) | Video editing | `.kfilm` | Gas giant |
| [**doc**](https://universe.kition.ai/planet/doc/) | Word-processing documents | `.docx` | Ocean world |
| [**sheet**](https://universe.kition.ai/planet/sheet/) | Spreadsheets | `.xlsx` | City world |
| [**slide**](https://universe.kition.ai/planet/slide/) | Presentations | `.kslide` | Gas giant |
| [**pdf**](https://universe.kition.ai/planet/pdf/) | PDF pages, forms and redaction | `.pdf` | Cratered rock |
| [**cad**](https://universe.kition.ai/planet/cad/) | 2D technical drawings | `.dxf` | Cratered rock |
| [**html**](https://universe.kition.ai/planet/html/) | Web pages | `.html` | Storm world |
| [**scene**](https://universe.kition.ai/planet/scene/) | 3D scenes | `.kscene` | Ocean world |
| [**design**](https://github.com/KitionAI/kition-design) | Posters, covers and social posts | `.kdesign` | Not on the map yet |
| [**mockup**](https://github.com/KitionAI/kition-mockup) | Websites and apps | `.kmockup` | Not on the map yet |
| [**music**](https://github.com/KitionAI/kition-music) | Songs and backing tracks | `.kmusic` | Not on the map yet |

## Good to know

- Nothing on the site calls an AI model. Replays are recordings of real kit commands; the pictures were rendered by the kits.
- Your progress (planets visited, replays watched) stays in your browser. There are no accounts.
- The site works without WebGL: a static map and the same content, including replays.
- Available in English and Chinese.

## Add your product or your galaxy

Built something on the kits? It can become a planet in the Product Galaxy. Have a way of working that goes through several kits? Propose a scenario galaxy. Both are free and come in through an issue form.

- [Add your product planet](https://github.com/KitionAI/kition-universe/issues/new?template=built-with-kition.yml)
- [Propose a scenario galaxy](https://github.com/KitionAI/kition-universe/issues/new?template=scenario-galaxy.yml)
- [The rules and the format](.github/CONTRIBUTING.md)

## Build and test

The site is static: Astro, three.js and one data file. To run it locally:

```bash
pnpm install
pnpm dev        # http://localhost:4330
```

How it is built, checked and deployed: [docs/development.md](docs/development.md)

## Links

- [Kition](https://kition.ai) · [GitHub](https://github.com/KitionAI/kition)
- [Kition SDK](https://github.com/KitionAI/kition-sdk) · [Developer docs](https://developer.kition.ai)
- [Kit Harness Protocol](https://universe.kition.ai/protocol/)

<!-- kition-family:begin (generated by kition-base from templates/community/repositories.json, its family; edit the data there, not this text) -->
## The Kition family

Kition is the open pro suite for AI: 16 kits, editors that people and AI agents use on the same files, and the products around them ([all repositories](https://github.com/KitionAI)).

| Product | What it is | Links |
| --- | --- | --- |
| Kition Desktop | The open pro suite for AI: 16 editors and an agent in one desktop app | [GitHub](https://github.com/KitionAI/kition) · [kition.ai](https://kition.ai) |
| Kition Showcase | Sample files for every kit | [GitHub](https://github.com/KitionAI/kition-showcase) · [kition.ai/showcase](https://kition.ai/showcase) |
| Kition SDK | Put Kition's editors in your product, and give the same files to your AI agent | [GitHub](https://github.com/KitionAI/kition-sdk) · [developer.kition.ai](https://developer.kition.ai) |
| `kition` command line | Install kits on demand and run them for your agent: `npx @kition/cli` | [developer.kition.ai](https://developer.kition.ai) · [Guide](https://github.com/KitionAI/kition-sdk/blob/main/docs/sdk/cli.md) |
| Kition One | A self-hosted team workspace built on Kition's kits, with real-time co-editing; in development | [one.kition.ai](https://one.kition.ai) |
| Kit Harness Protocol (KHP) | The open protocol by which an AI agent uses a kit | [GitHub](https://github.com/kitharness/kitharness) · [kitharness.org](https://kitharness.org) |
| Kition Base | What Kition's kits are built on: the engine contract, the data model, the protocols and the editor | [GitHub](https://github.com/KitionPkg/kition-base) |
| Kition Tessera | The design system for kits | [GitHub](https://github.com/KitionAI/kition-tessera) · [tessera.kition.ai](https://tessera.kition.ai) |
| **Kition Universe** | A 3D map of the kits and what they make | [GitHub](https://github.com/KitionAI/kition-universe) · [universe.kition.ai](https://universe.kition.ai) |
| Kition Resources | The open fonts and the recordings of instruments the editors use | [GitHub](https://github.com/KitionAI/kition-resources) |

| Product line | Kits |
| --- | --- |
| Office | [Note](https://github.com/KitionAI/kition-note) · [Table](https://github.com/KitionAI/kition-table) · [Board](https://github.com/KitionAI/kition-board) · [Doc](https://github.com/KitionAI/kition-doc) · [Sheet](https://github.com/KitionAI/kition-sheet) · [Slide](https://github.com/KitionAI/kition-slide) · [PDF](https://github.com/KitionAI/kition-pdf) · [HTML](https://github.com/KitionAI/kition-html) |
| Design | [Photo](https://github.com/KitionAI/kition-photo) · [Design](https://github.com/KitionAI/kition-design) · [Mockup](https://github.com/KitionAI/kition-mockup) |
| Media | [Film](https://github.com/KitionAI/kition-film) · [Motion](https://github.com/KitionAI/kition-motion) · [Music](https://github.com/KitionAI/kition-music) |
| Engineering | [CAD](https://github.com/KitionAI/kition-cad) · [Scene](https://github.com/KitionAI/kition-scene) |
<!-- kition-family:end -->

## License

Apache-2.0
