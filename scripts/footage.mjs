// Turns downloaded stock clips into the site's videos. Needs ffmpeg.
//   FOOTAGE_DIR=~/clips npm run footage
// Each clip is named after its key in src/data/footage.json: singer.mp4, crew.mov and so on.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.env.FOOTAGE_DIR;
if (!dir) throw new Error('Set FOOTAGE_DIR to the folder with the clips.');
const { clips, angles } = JSON.parse(readFileSync('src/data/footage.json', 'utf8'));
const files = readdirSync(dir);
const out = 'public/footage';
mkdirSync(out, { recursive: true });

const file = (key) => {
  const name = files.find((f) => f.replace(/\.[^.]+$/, '') === key);
  if (!name) throw new Error(`No clip called ${key} in ${dir}`);
  return join(dir, name);
};
const input = (key, seconds) => ['-ss', String(clips[key].from), '-t', String(seconds), '-i', file(key)];
const fit = (w, h) => `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=25,setsar=1,format=yuv420p`;
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const h264 = (crf) => ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const still = (name) => ffmpeg('-i', `${out}/${name}.mp4`, '-frames:v', '1', '-q:v', '4', `${out}/${name}.jpg`);

// Full-width pictures. A clip can have a cover: a picture laid over the part that must not show.
// The end fades into the start, so the loop has no jump.
for (const [name, key] of [['hero', 'crew'], ['desk', 'desk']]) {
  const { seconds: s, cover } = clips[key];
  ffmpeg(...input(key, s + 1), ...(cover ? ['-i', `scripts/${cover}`] : []), '-filter_complex', `${cover ? '[0:v][1:v]overlay[c];[c]' : '[0:v]'}${fit(1600, 900)},split[a][b];[a]trim=1:${s + 1},setpts=PTS-STARTPTS[main];[b]trim=0:1,setpts=PTS-STARTPTS[head];[main][head]xfade=transition=fade:duration=1:offset=${s - 1}`, ...h264(24), `${out}/${name}.mp4`);
  still(name);
}

// The switcher's six angles share one video, three across and two down, so they stay in step and need one decoder.
ffmpeg(...angles.flatMap((a) => input(a.key, 12)), '-filter_complex', `${angles.map((_, i) => `[${i}:v]${fit(960, 540)}[v${i}]`).join(';')};${angles.map((_, i) => `[v${i}]`).join('')}xstack=inputs=6:layout=0_0|960_0|1920_0|0_540|960_540|1920_540:shortest=1`, ...h264(28), `${out}/angles.mp4`);
still('angles');

// Every frame of the replay is a key frame, so stepping through it is immediate.
ffmpeg(...input('replay', 6), '-vf', fit(1280, 720), ...h264(27), '-g', '1', `${out}/replay.mp4`);
still('replay');
