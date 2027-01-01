// The nine phases of the FreeMix ledger, in plain words. The rows, and how many
// of them work, come from ledger.json; `now` and `open` are condensed from the
// "remaining work" of each phase's rows and need a look after every sync.
export interface Phase { n: number; title: string; now: string; open: string }

export const PHASES: Phase[] = [
  {
    n: 1, title: 'Control protocol',
    now: 'One HTTP and WebSocket API carries every action, with roles, tokens, limits and revisions. The daemon keeps running while damaged traffic is thrown at each port. Routes that wait on the project disk run on a worker, so other requests are served meanwhile.',
    open: 'An outside security review. vMix over TCP has no sign-in, and LiveLAN and OMT can be read by anyone on their network.',
  },
  {
    n: 2, title: 'Playback switcher',
    now: 'Preview and Program, movie and still playback to the exact frame, a layer designer, Program recording, and inputs that can be added while on air. On Linux the daemon can fill two X11 displays.',
    open: 'Two real displays, Wayland output, and full-rate 1080p60. On Linux every picture that goes on air is still drawn on the CPU.',
  },
  {
    n: 3, title: 'Live capture and studio core',
    now: 'Screen and camera capture, scenes with ten layers, keys, effects, stingers, eight overlays, 15 extra mixes, two multiviews, and a mixer with seven aux buses and its own processing. An unplugged Linux camera is looked for again by its socket, name and, where it reports one, serial number.',
    open: 'Physical cameras, sound devices and headsets. Heavier scenes are too slow without a graphics card, and no person has run the GPU path on hardware.',
  },
  {
    n: 4, title: 'Streaming, recording and headless use',
    now: 'RTMP, SRT and HLS out, with failover and a quality ladder. The SRT sender can carry HEVC when the encoder supports it. Two recorders, separate camera files, a control room in the browser, and statistics with alerts. Stream credentials stay off disk during encoder startup.',
    open: 'Real streaming platforms, a two-hour run of this version, and phones on real Wi-Fi.',
  },
  {
    n: 5, title: 'Graphics, data and automation',
    now: 'Animated titles, scoreboards, drawing over the picture, live data from files, web and databases, cue lists, playlists, sandboxed scripts, and MIDI, OSC and Stream Deck control. Scripts can read Program and Preview of every mix, and a script trial does not change the show.',
    open: 'Real controllers and scoreboards. So far each was tested against a software stand-in. Browser pages still need phones, Safari and real networks.',
  },
  {
    n: 6, title: 'Guests',
    now: 'Up to eight browser guests over WebRTC, phone calls over SIP, a lobby with chat, and a return feed that leaves each person’s own voice out. Lost guest packets are sent again. Studio, the command line and agents count messages to guests together.',
    open: 'Safari, real phone carriers, and proof of eight-guest capacity on the current build.',
  },
  {
    n: 7, title: 'Replay',
    now: 'Camera recording for instant replay, two decks, slow motion, quad view, tagged events, and highlight reels with music and a cut list for editors. Each camera can keep its own storage folder and four sound channels. Studio guards linked player changes and on-air cues.',
    open: 'Sustained full-size capture from eight cameras. Eight cameras have been recorded only as tiny synthetic pictures. A slow disk can still make a deck repeat pictures while a camera records.',
  },
  {
    n: 8, title: 'Professional hardware and formats',
    now: 'OMT in both directions, 10-bit video through to the recording, virtual camera and microphone on Linux, and adapter programs for USB cameras and DeckLink. A live audio plug-in can show its own editor from Studio, the command line and the daemon.',
    open: 'No capture card has been connected yet. The AJA and Bluefish444 adapters are placeholders. The DeckLink program has met only a scripted stand-in.',
  },
  {
    n: 9, title: 'vMix compatibility and live visuals',
    now: 'vMix’s web and TCP interfaces map 684 of 775 functions; the other 91 are refused with a reason. Virtual sets, slide decks, social moderation, and pages in English, Spanish and Arabic. Of the live-visual tools, the beat clock, parameter modulation, clip deck, audio analysis and lighting work in tests. FFGL plug-ins, ISF shaders, output mapping and texture sharing are partly connected.',
    open: 'The remaining vMix functions, a comparison with a real vMix, real projectors and lighting desks, and Ableton Link, which still needs a licence decision.',
  },
];

/** What stands between today's code and a first release. */
export const BEFORE_RELEASE = [
  { title: 'Run a live show on a graphics card', text: 'On an Apple M5 the Metal compositor matched the CPU in pixel and placement tests, and Metal and Vulkan picture tests pass. On Linux the daemon still draws every picture that goes on air on the CPU, which is too slow for heavy 1080p scenes. No person has run the GPU path on hardware.' },
  { title: 'Put the Mac studio in front of a person', text: 'The macOS app has a switcher window and 40 pages. Their logic is tested without a window. Nobody has operated a show with them yet.' },
  { title: 'Connect real equipment', text: 'Cameras, capture cards, control surfaces, headsets, phones and projectors have been tested with software stand-ins. Each needs a session with the real thing.' },
  { title: 'Build and test on Windows', text: 'Nothing has run on Windows so far.' },
  { title: 'Get an outside security review', text: 'The scope and every open door are written down. No one outside the project has reviewed them.' },
];
