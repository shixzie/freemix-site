# freemix-site

The website for [FreeMix](https://github.com/shixzie/freemix), an open live production system written in Blood.

Built with [Astro](https://astro.build) and no UI framework. Motion is CSS plus a little vanilla TypeScript, and everything respects `prefers-reduced-motion`.

## Pages

- `/` the landing page. Its first screen is a working switcher with Preview, Program, four transitions, a T-bar and a title key (`src/scripts/switcher.ts`). The replay demo steps through 24 frames, each one picture that holds four camera angles (`src/components/Replay.astro`, `public/replay/`).
- `/features/` every row of the FreeMix ledger, with search and filters. `/features/#SW-001` opens one row.
- `/roadmap/` what stands before a first release, the nine phases, and recent changes

The pictures in `src/assets/scenes/` and `public/replay/` are 3D renders made for this site. They are not photographs and not screenshots of FreeMix, so keep the demo labelled as a demo.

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

`public/og.png` is the picture shown when the site is shared. Take it again from the first screen, at 1200 by 630, if the design changes.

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
