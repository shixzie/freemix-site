# freemix-site

The website for [FreeMix](https://github.com/shixzie/freemix), an open live production system written in Blood.

Built with [Astro](https://astro.build) and no UI framework. Everything respects `prefers-reduced-motion`.

## Pages

- `/` what FreeMix is, with a working switcher and replay on stock footage
- `/features/` every row of the FreeMix ledger, with search and filters. `/features/#SW-001` opens one row.
- `/roadmap/` what stands before a first release, the nine phases, and recent changes

## Footage

The videos are free stock clips. `src/data/footage.json` lists each one with its source page and the second it starts at. To make the site's files from the downloads, put them in one folder, name each after its key (`singer.mp4`, `crew.mov`; `replay` and `band` are the same clip), and run, with ffmpeg installed:

```sh
FOOTAGE_DIR=~/clips npm run footage
```

A clip can name a `cover`, a picture laid over a part that must not show. The control room uses one to switch off its largest monitor, which carried a real news channel.

That writes four videos and their stills to `public/footage/`:

- `hero` and `desk` loop behind a section. `src/scripts/loops.ts` plays them only on screen, and one button pauses them.
- `angles` holds the switcher's six sources in one picture, so they stay in step and need one decoder. `src/scripts/switcher.ts` cuts it up.
- `replay` has a key frame on every frame, so stepping is immediate.

A section whose files are missing is left out of the build. Pexels clips are free to use on a product site, but must not suggest that the people or brands in them endorse FreeMix ([licence](https://www.pexels.com/license/)). The footage is not a picture of the FreeMix app, and the page says so: keep it that way.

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

`public/og.jpg` is the picture shown when the site is shared. Take it again from the first screen, at 1200 by 630, if that changes.

## Deploy

The site is hosted as a Cloudflare Worker that serves the static build with [Workers static assets](https://developers.cloudflare.com/workers/static-assets/). A small Worker, `worker/index.js`, answers only for the videos: Safari plays video in byte ranges, which static assets do not give. `wrangler.jsonc` points the Worker at `dist/`, unknown paths get `404.html`, and `public/_headers` makes hashed assets cache forever.

```sh
npm run preview   # build, then serve through wrangler locally on :8787
npm run deploy    # build, then wrangler deploy (needs `npx wrangler login` once)
```

Production deploys run on [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), connected to this repository in the Cloudflare dashboard with:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Production branch: `master`

The Worker name in Cloudflare must match `name` in `wrangler.jsonc` (`freemix-site`). The site is served at [freemix.studio](https://freemix.studio): `wrangler.jsonc` declares it as a custom domain, so the first deploy creates its DNS record and certificate, which needs the `freemix.studio` zone on the same Cloudflare account. Canonical URLs default to `https://freemix.studio`; set a `SITE` build variable only to build for a different origin.
