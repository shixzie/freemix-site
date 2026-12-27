// Which videos in public/footage/ are there. A section whose footage is missing is left out.
import { existsSync } from 'node:fs';
import footage from './footage.json';

export type Footage = 'hero' | 'desk' | 'angles' | 'replay';
export const has = (name: Footage) => existsSync(`public/footage/${name}.mp4`) && existsSync(`public/footage/${name}.jpg`);
export const angles = footage.angles;
