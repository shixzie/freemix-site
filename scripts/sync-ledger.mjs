// Regenerates src/data/ledger.json from a FreeMix checkout.
// Usage: FREEMIX_DIR=../freemix npm run sync
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse } from 'smol-toml';

const root = resolve(process.env.FREEMIX_DIR ?? '../freemix');
const read = (path) => readFileSync(join(root, path), 'utf8');
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const must = (value, what) => {
  if (!value) throw new Error(`Could not read ${what} from ${root}`);
  return value;
};

// The ledger rows carry the status, evidence and open work. Their area is the
// heading above the same ID in the specification.
const areas = new Map();
let area = '';
for (const line of read('docs/spec/feature-parity.md').split('\n')) {
  const heading = line.match(/^## (?:\d+\. )?(.+)$/);
  if (heading) area = heading[1];
  const row = line.match(/^\| ([A-Z]{2}-\d{3}) \|/);
  if (row) areas.set(row[1], area);
}
// Rows FreeMix adds beyond the vMix feature set have a file of their own.
for (const f of parse(read('blood/extension.toml')).features) areas.set(f.id, 'Live visuals');

const features = parse(read('blood/roadmap.toml')).features.map((f) => ({
  id: f.contract.id,
  phase: f.contract.phase,
  priority: f.contract.priority,
  status: f.status,
  area: must(areas.get(f.contract.id), `the area of ${f.contract.id}`),
  capability: f.capability,
  acceptance: f.acceptance,
  gap: f.gap,
  tests: f.evidence.length,
}));

const readme = read('README.md');
const sources = git('ls-files', 'blood').split('\n').filter((f) => f.endsWith('.blood'));
let lines = 0;
let tests = 0;
for (const file of sources) {
  const text = read(file);
  lines += text.split('\n').length - 1;
  tests += text.match(/^\s*test "/gm)?.length ?? 0;
}
const dirs = (path) => readdirSync(join(root, path), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).length;

const out = {
  generatedFrom: {
    commit: git('rev-parse', '--short=7', 'HEAD'),
    date: git('log', '-1', '--format=%cs'),
    protocol: must(readme.match(/currently (\d+\.\d+)/)?.[1], 'the protocol version'),
    blood: must(readme.match(/Blood toolchain (\d+\.\d+\.\d+)/)?.[1], 'the Blood version'),
  },
  stats: { packages: dirs('blood/pkgs'), programs: dirs('blood/apps'), lines, tests },
  features,
};
writeFileSync(new URL('../src/data/ledger.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log(`Wrote ${features.length} ledger rows from ${out.generatedFrom.commit}.`, out.stats);
