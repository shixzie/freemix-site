// The three lighting looks of the show. The page takes its accent from them too.
export interface Look { name: string; a: string; b: string; c: string; haze: string }
export const LOOKS: Look[] = [
  { name: 'Ember', a: '#ff3b14', b: '#ff9a2b', c: '#ff1d3f', haze: '#1a0705' },
  { name: 'Ice', a: '#1aa6ff', b: '#bfeaff', c: '#2447ff', haze: '#04101d' },
  { name: 'Volt', a: '#b6ff1f', b: '#fff27a', c: '#00c27a', haze: '#08130a' },
];
