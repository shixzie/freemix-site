// Progress log shown on /roadmap/, newest first. Each entry covers the FreeMix
// commits since the previous site sync, in plain words. The list starts with the
// port to Blood: older entries described the Rust version, which is gone.
export interface Update {
  date: string;
  /** Short commit range in the FreeMix repository, `from..to`. */
  range: string;
  title: string;
  items: string[];
}

export const UPDATES: Update[] = [
  {
    date: '2026-12-31',
    range: 'c1f7846..ff7c141',
    title: 'Live visuals leave the ground, and Studio gets more of the show',
    items: [
      'Nine live-visual rows left groundwork. The beat clock, parameter modulation, clip deck, audio analysis and Art-Net/sACN lighting now work in tests. FFGL plug-ins, ISF shaders, projection mapping and PipeWire texture sharing are partly connected. Ableton Link is still later: it needs a licence decision.',
      'vMix’s web and TCP interfaces now map 684 of 775 functions. A take waits if Preview has changed. Studio gained replay guards, grid editing, a plugin editor button, an alert line on every page, and live controls.',
      'A Linux camera can be found again by its serial number. SRT can send HEVC. Stream credentials stay off disk during encoder startup. The tree now builds with Blood 0.0.28, protocol 2.203.',
      'On this version several earlier measurements have no fresh pass: the 11 to 54 ms control-room click, the HLS ladder on a small machine, and eight-guest capacity. The ledger says so on those rows.',
    ],
  },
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
];
