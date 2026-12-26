// Progress log shown on /roadmap/, newest first. Each entry covers the FreeMix
// commits since the previous site sync, in plain words.
export interface Update {
  date: string;
  /** Short commit range in the FreeMix repository, `from..to`. */
  range: string;
  title: string;
  items: string[];
}

export const UPDATES: Update[] = [
  {
    date: '2026-12-26',
    range: '45d55f5..c1f7846',
    title: 'Smoother guests, and first steps on the graphics card',
    items: [
      'Lost guest video is sent again and paced, SIP calls can carry video, and guests and phones share the same return pictures.',
      'A separate Vulkan program draws two-layer scenes and matches the CPU picture. Metal and VideoToolbox passed their tests on an Apple M5.',
      'Saving the show moved off the thread that draws it, so a slow disk no longer holds up the picture in normal use.',
      'Finished recordings export to ProRes MOV or VP9 WebM. HAP and DXV clips play, and WebM keeps its transparency.',
      'Work began on tools for live visuals: a clip deck, a beat clock, shader effects and lighting output, all offline for now.',
    ],
  },
  {
    date: '2026-12-25',
    range: 'ae7fdf1..45d55f5',
    title: 'FreeMix is now written in Blood',
    items: [
      'The whole product was ported from Rust to Blood, and the Rust code was removed. The old native studio went with it. A new one for macOS is in progress.',
      'Browser guests join over WebRTC, and OMT runs in both directions with its own VMX codec.',
      'Scripts run as sandboxed WebAssembly, 10-bit video reaches the recording, and saves survive a crash.',
      'Low-latency HLS, mixer strip groups and a true-peak limiter arrived.',
      'AI agents can operate a show through the Model Context Protocol, read-only until you grant more.',
    ],
  },
  {
    date: '2026-12-17',
    range: '32f8840..abe8415',
    title: 'Two multiviews, autosave and recovery, richer titles',
    items: [
      'Shows get two independent multiview layouts, each with labels, tally borders, clocks and audio meters, and each can go fullscreen on any display. Clicking a tile sends that input to Preview.',
      'The daemon autosaves the show on a timer and, after a crash, restores the newest usable autosave. Projects can be appended into the current show, and missing media is relinked by matching file contents, with progress and cancel. Studio can now export, append, relink and open project bundles on the daemon’s machine, and switch the running show to another project when nothing is live.',
      'Titles gain text outlines, shadows and auto-fit, and can play as stingers. Crawls are edited in full from the title editor, and data titles can read HTML tables and RSS or Atom feeds, show local or web images, and format dates for any time zone.',
      'Slow-motion replays keep their sound, replay angles carry live audio, and a blur effect joins the layer effects.',
    ],
  },
  {
    date: '2026-11-09',
    range: '90cec13..32f8840',
    title: 'Secondary mixes in Studio, alias effects and live data titles',
    items: [
      'Studio has a Secondary Mixes dialog. Each mix gets its own T-bar, fade to black, overlays and stingers, and its audio follows it to the outputs it feeds.',
      'Alias inputs can carry their own effects, opacity and mask, edited from the input tile. Any input can be frozen from its tile and saved as a still image, and audio stays in step with video delays.',
      'Titles can fill their fields from data rows fetched over HTTPS on a schedule. Studio previews a row before applying it.',
      'Operators can turn on safe-area guides, which are saved with the show, and interlaced sources can be deinterlaced with motion-adaptive filtering.',
    ],
  },
  {
    date: '2026-11-05',
    range: '678f41c..90cec13',
    title: 'Secondary mixes, four routed outputs and live freeze',
    items: [
      'Shows can build secondary mixes, each with its own preview and program, cuts and transitions, and feed them to any of four logical outputs. Each output picks its own source, overlays or multiview grid.',
      'Any input can be frozen on its current frame and resumed, or given a video delay. Inputs can also reuse a cropped part of another input or the live Program and Preview feeds.',
      'Per-track WAV recordings now carry broadcast metadata and measured loudness. Studio edits recorder track maps and watches the files as they grow, and interrupted MP4 recordings recover more reliably.',
      'Replay event lists can be edited in Studio and driven from the command line, with replay angles and speeds on console keys. Spreadsheets in XLSX and ODS format can feed titles and tickers, and PTZ cameras on a VISCA serial connection now work too.',
    ],
  },
  {
    date: '2026-11-02',
    range: '8497393..678f41c',
    title: 'Scoreboards, shared show clocks and a vMix-compatible API',
    items: [
      'Scoreboards gain sport presets, team rosters, a shot clock and tenths-of-a-second clocks, and tickers can crawl or roll in either direction with a logo and colour per item.',
      'Shows can define named production clocks that titles, cue steps and scripts all read and run, with drop-frame timecode at 29.97 and 59.94.',
      'The daemon now answers vMix-style TCP commands and state queries on the local machine, so tools built for vMix can cut, fade, run overlays, start recording and read input state on FreeMix.',
      'PTZ cameras on VISCA over IP can be switched by preset as if each preset were an input, settings export to a file and import with a preview of what will change, and aux buses get their own effects chains, also editable from the browser operator page.',
      'Behind the scenes, the daemon’s code was split into smaller modules and reached the size target set by last week’s architecture review.',
    ],
  },
  {
    date: '2026-10-30',
    range: '37d6b66..8497393',
    title: 'Plugin chains in the mixer and a full replay multiview',
    items: [
      'Every audio strip and the Master bus can now run an ordered chain of plugins: the native engine renders FreeMix’s reference trim, polarity and soft-clip processors with latency compensation, the command line sends a chain, and Studio’s FX window reads and edits it.',
      'The Replay panel shows every recorded angle of a cued event, up to eight, in one adaptive multiview composed by the engine.',
      'The roadmap now ranks the structural work found by an architecture review ahead of new breadth: moving frame realization onto its own media thread and splitting the daemon into library crates.',
    ],
  },
  {
    date: '2026-10-30',
    range: '775eb1a..37d6b66',
    title: 'Open network video, aux buses and no licensed SDKs',
    items: [
      'FreeMix now speaks OMT, the open media transport, through its own implementation: it publishes Program to the network, reads omt:// sources as inputs and finds them automatically. With this, FreeMix drops NDI, VST3 and every other licensed vendor SDK from its plans; capture cards, outputs and plugins will plug in through FreeMix’s own open SDKs instead.',
      'The mixer gains aux buses A to G alongside Master, with their own meters and a Buses window in Studio for sends and output routing.',
      'Replay inputs can be A/B linked on one transport and run playlists of events with per-entry speed, and Studio shows replay storage health and the recording time left. Reel exports wait for still-recording segments to close.',
    ],
  },
  {
    date: '2026-10-27',
    range: 'c9e426c..775eb1a',
    title: 'Replay with sound, MIDI control and key profiles',
    items: [
      'Instant replays now record and play their source audio, a cued replay can be jogged frame by frame, and a finished replay can hand Program back to the live source on its own.',
      'Highlight reels gain dissolves between clips, a music bed, recorded audio and a free-space check before exporting a web-ready MP4.',
      'Studio can drive console actions from a MIDI controller, and keyboard layouts come as key profiles, with FreeMix and vMix styles built in and .fmkeys import and export.',
      'Health alerts can be acknowledged and silenced from Studio, the command line or the web operator page, and each show can set its own alert rules. The operator page also gains per-strip Program meters.',
      'A deinterlace layer effect and feathered garbage mattes join the video tools.',
    ],
  },
  {
    date: '2026-10-26',
    range: '64afb29..c9e426c',
    title: 'Instant replay and highlight reels',
    items: [
      'Instant replay works end to end: up to four inputs record into rolling segment files, an operator marks or captures the last 5, 10 or 20 events, and any angle plays back through a Replay input from a new Replay panel in Studio or from the command line. Replay audio, A/B linking and jog or shuttle are still to come.',
      'Highlight reels of up to 64 clips, each with its own trims and 25 to 100 percent speed, are edited in the Replay panel and exported to an H.264 MP4 with progress and cancel.',
      'Studio’s health strip now also warns about network trouble, sources drifting out of sync and encoders running out of headroom.',
      'Project shortcuts can be scoped to a single Studio tool window or pop-out.',
    ],
  },
  {
    date: '2026-10-22',
    range: 'afe5b41..64afb29',
    title: 'Pro audio, new input types and a browser title editor',
    items: [
      'Every audio strip and the Master bus now have their own FX chain: EQ with a curve view, gate, compressor, expander, limiter and a sample-accurate delay, plus EBU R128 loudness and true-peak meters. Live cameras and capture devices are drift-corrected to the show clock, so sound and picture stay in sync over long shows.',
      'New inputs: media lists that play gaplessly with shuffle, loop and their own transitions, still images and slideshows, PDFs and slide decks with presenter notes, and screen or window capture with its audio, including Wayland on Linux.',
      'Keying gains key/fill and alpha keys, light wrap, polygon garbage mattes, a perceptual chroma key and one-click auto key from the input’s own picture.',
      'Phones and tablets now pair with the show over a TLS web gateway on the venue network. From the browser, a graphics operator can edit titles at /titles, and the operator page can adjust strip FX, reset loudness and fire shortcuts.',
      'Project shortcuts can use chords, mouse buttons and OSC, target whatever is on Preview or Program, and export as .fmshortcuts files. Studio’s health strip shows the engine’s CPU, GPU and alerts.',
    ],
  },
  {
    date: '2026-10-19',
    range: '1c841b0..afe5b41',
    title: 'See what a cue does before you press GO',
    items: [
      'The Cues panel now spells out, step by step, what firing the standby cue will do, including waits, follow-on cues and scripts, and flags any step the server would refuse as the show stands. Hovering a cue shows the same preview, and Preview on PVW puts its shot on Preview first.',
      'An armed cue’s countdown never goes below zero, and the Studio top bar drops detail on narrow windows instead of overlapping.',
      'Commands several operators send at once now share one disk write: with four clients cutting together, journal writes fell from 48 to 12 and every cut was acknowledged in about 185 ms instead of 290 ms.',
      'When the native frame loop runs behind, a late frame still waits for its clip audio and title animation, so audio keeps playing.',
    ],
  },
];
