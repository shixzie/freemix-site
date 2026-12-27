import ledger from './ledger.json';

export type Status = 'exercised' | 'adapter' | 'blocked';

/** The ledger's own status words, in plain language. */
export const STATUS: Record<Status, { label: string; means: string }> = {
  exercised: { label: 'Works in tests', means: 'The behaviour itself runs under named tests, many of them against the built daemon.' },
  adapter: { label: 'Partly connected', means: 'The link to a device, service or other program exists, and part of the job is still missing.' },
  blocked: { label: 'Groundwork', means: 'Only the pieces it depends on are in the code.' },
};
export const STATUS_KEYS = Object.keys(STATUS) as Status[];

export const AREAS: Record<string, { key: string; label: string }> = {
  'Inputs and source management': { key: 'inputs', label: 'Inputs' },
  'Switching, composition, and video processing': { key: 'switching', label: 'Switching and picture' },
  'Titles, graphics, data, and telestration': { key: 'graphics', label: 'Titles and data' },
  Audio: { key: 'audio', label: 'Audio' },
  'Recording, replay, streaming, and outputs': { key: 'outputs', label: 'Recording and outputs' },
  'Remote guests, control, automation, and operations': { key: 'control', label: 'Guests and control' },
  'Live visuals': { key: 'visuals', label: 'Live visuals' },
};

export const features = ledger.features.map((f) => ({ ...f, status: f.status as Status, area: AREAS[f.area] }));
export type Feature = (typeof features)[number];
export const { generatedFrom, stats } = ledger;

export const count = (rows: Feature[]) =>
  Object.fromEntries(STATUS_KEYS.map((s) => [s, rows.filter((f) => f.status === s).length])) as Record<Status, number>;
export const totals = count(features);
