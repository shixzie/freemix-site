# freemix-site

The website for [FreeMix](https://github.com/shixzie/freemix), an open live production system written in Blood.

Built with [Astro](https://astro.build) and no UI framework. The 3D venue uses [three.js](https://threejs.org), which only the home page loads, after the page can be read. Everything respects `prefers-reduced-motion`, and without WebGL a still picture stands in.

## Pages

- `/` a concert in 3D that the visitor directs. The camera moves through the venue as the page scrolls: each section names its place with `data-place`.
- `/features/` every row of the FreeMix ledger, with search and filters. `/features/#SW-001` opens one row.
- `/roadmap/` what stands before a first release, the nine phases, and recent changes

## The venue

All in `src/scripts/venue/`:

- `world.ts` the stage, band, crowd and lights. A picture of it depends only on the moment it is given, so the replay section can hold and step through one.
- `puppet.ts` the performers, `effects.ts` the shaders (beams, LED wall, crowd, confetti, flames), `looks.ts` the three light looks. The page takes its accent colour from the look.
- `stage.ts` draws the big picture and the five small ones on the camera buttons, and lowers the resolution on slow machines.
- `director.ts` connects the page to the venue: cameras, keys, faders, the replay, and the game.
- `game.ts` the rules and timing of the game. `sound.ts` plays its song from oscillators and noise.

The venue is a demo made for this site. It is not a picture of the FreeMix app, and the page says so: keep it that way.

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

## Keeping it true

`src/data/ledger.json` is generated from a FreeMix checkout (`blood/roadmap.toml`, `blood/extension.toml`, `docs/spec/feature-parity.md`, the README and git metadata). Refresh it after the ledger changes:

```sh
FREEMIX_DIR=../freemix npm run sync
```

These are written by hand, so read them again after a sync:

- `src/data/phases.ts`: what works and what is open in each phase, and the list before a first release
- `src/data/updates.ts`: "What changed recently", one entry per sync, newest first
- `src/pages/index.astro`: the measured figures and the platform table, which come from the notes of the ledger rows they link to

`public/og.png` is the picture shown when the site is shared, and `public/venue/poster.jpg` is the still behind every page. Take both again from the first screen if the venue changes.

## Deploy

The site is hosted as a Cloudflare Worker that serves the static build with [Workers static assets](https://developers.cloudflare.com/workers/static-assets/); there is no Worker script. `wrangler.jsonc` points the Worker at `dist/`, unknown paths get `404.html`, and `public/_headers` makes hashed assets cache forever.

```sh
npm run preview   # build, then serve through wrangler locally on :8787
npm run deploy    # build, then wrangler deploy (needs `npx wrangler login` once)
```

Production deploys run on [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), connected to this repository in the Cloudflare dashboard with:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Production branch: `master`

The Worker name in Cloudflare must match `name` in `wrangler.jsonc` (`freemix-site`). The site is served at [freemix.studio](https://freemix.studio): `wrangler.jsonc` declares it as a custom domain, so the first deploy creates its DNS record and certificate, which needs the `freemix.studio` zone on the same Cloudflare account. Canonical URLs default to `https://freemix.studio`; set a `SITE` build variable only to build for a different origin.
