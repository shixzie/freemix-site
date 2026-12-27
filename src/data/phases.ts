// The nine phases of the FreeMix ledger, in plain words. The rows, and how many
// of them work, come from ledger.json; `now` and `open` are condensed from the
// "remaining work" of each phase's rows and need a look after every sync.
export interface Phase { n: number; title: string; now: string; open: string }

export const PHASES: Phase[] = [
  {
    n: 1, title: 'Control protocol',
    now: 'One HTTP and WebSocket API carries every action, with roles, tokens, limits and revisions. The daemon keeps running while damaged traffic is thrown at each port.',
    open: 'An outside security review.',
  },
  {
    n: 2, title: 'Playback switcher',
    now: 'Preview and Program, movie and still playback to the exact frame, a layer designer, Program recording, and inputs that can be added while on air.',
    open: 'Two real displays, and full-rate 1080p60 on a graphics card.',
  },
  {
    n: 3, title: 'Live capture and studio core',
    now: 'Screen and camera capture, scenes with ten layers, keys, effects, stingers, eight overlays, 15 extra mixes, two multiviews, and a mixer with seven aux buses and its own processing.',
    open: 'Physical cameras, sound devices and headsets, and the heavier scenes, which are too slow without a graphics card.',
  },
  {
    n: 4, title: 'Streaming, recording and headless use',
    now: 'RTMP, SRT and HLS out, with failover and a quality ladder. Two recorders, separate camera files, a control room in the browser, and statistics with alerts.',
    open: 'Real streaming platforms, a fresh two-hour run, and phones on real Wi-Fi.',
  },
  {
    n: 5, title: 'Graphics, data and automation',
    now: 'Animated titles, scoreboards, drawing over the picture, live data from files, web and databases, cue lists, playlists, sandboxed scripts, and MIDI, OSC and Stream Deck control.',
    open: 'Real controllers and scoreboards. So far each was tested against a software stand-in.',
  },
  {
    n: 6, title: 'Guests',
    now: 'Up to eight browser guests over WebRTC, phone calls over SIP, a lobby with chat, and a return feed that leaves each person’s own voice out.',
    open: 'Safari, real phone carriers, and proof of eight-guest capacity on the current build.',
  },
  {
    n: 7, title: 'Replay',
    now: 'Camera recording for instant replay, two decks, slow motion, quad view, tagged events, and highlight reels with music and a cut list for editors.',
    open: 'Eight cameras at full rate, four-channel sound, and a storage folder for each camera.',
  },
  {
    n: 8, title: 'Professional hardware and formats',
    now: 'OMT in both directions, 10-bit video through to the recording, virtual camera and microphone on Linux, and adapter programs for USB cameras and DeckLink.',
    open: 'No capture card has been connected yet. The AJA and Bluefish444 adapters are placeholders.',
  },
  {
    n: 9, title: 'vMix compatibility and live visuals',
    now: 'vMix’s web and TCP interfaces answer 662 of 775 functions. Virtual sets, slide decks, social moderation, and pages in English and Spanish.',
    open: 'The remaining functions, and a set of tools for live visuals: shaders, clip decks, beat sync, projection mapping and lighting.',
  },
];

/** What stands between today's code and a first release. */
export const BEFORE_RELEASE = [
  { title: 'Run a live show on a graphics card', text: 'The Metal compositor passes its tests on an Apple M5 and the Vulkan one matches the CPU picture. On Linux the daemon still draws every frame on the CPU, which is too slow for heavy 1080p scenes.' },
  { title: 'Put the Mac studio in front of a person', text: 'The macOS app has a switcher window and 40 pages. Their logic is tested without a window. Nobody has operated a show with them yet.' },
  { title: 'Connect real equipment', text: 'Cameras, capture cards, control surfaces, headsets, phones and projectors have been tested with software stand-ins. Each needs a session with the real thing.' },
  { title: 'Build and test on Windows', text: 'Nothing has run on Windows so far.' },
  { title: 'Get an outside security review', text: 'The scope and every open door are written down. No one outside the project has reviewed them.' },
];
