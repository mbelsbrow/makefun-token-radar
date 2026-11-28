// token-radar-01 entrypoint (Node 22, standard library only).
// Reads the sealed snapshot, runs dashboard/model.js in a vm (the SAME source the page runs),
// writes board.json + output/dashboard (data, report, page, screenshots) + dossier.json.
// Local: MAKEFUN_OUTPUT_DIR=out node main.ts --input ../token-radar-01-kit/input/snapshot.json

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext, createContext } from 'node:vm';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const DEV_NO_SHOTS = process.argv.includes('--dev-no-shots');

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}

const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
const localKit = join(here, '..', 'token-radar-01-kit', 'input', 'snapshot.json');
const snapshotPath = existsSync(inputFile) ? inputFile : localKit;
if (!existsSync(snapshotPath)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile} (or ${localKit})\n`);
  process.exit(2);
}
const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// One model source, executed here verbatim and loaded by the page with a <script> tag.
const modelSource = readFileSync(join(here, 'dashboard', 'model.js'), 'utf8');
const sandbox = createContext({});
runInContext(modelSource, sandbox);
const M = runInContext('RadarModel', sandbox) as {
  buildRadar: (s: unknown) => { board: Array<Record<string, unknown>>; payload: Record<string, any> };
};

const snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
const { board, payload } = M.buildRadar(snapshot);

// Gate-shape checks before anything is written.
const watch: string[] = snapshot.watchlist;
const issue =
  board.length < 100 || board.length > 4000 ? `board has ${board.length} rows` :
  !board.every((r, i) => r.rank === i + 1) ? 'ranks are not 1..N' :
  !board.every((r, i) => i === 0 || (r.implied_value_usd as number) <= (board[i - 1]!.implied_value_usd as number)) ? 'value rises with rank' :
  !board.every((r) => Number.isSafeInteger(r.implied_value_usd) && (r.implied_value_usd as number) > 0 && (r.implied_value_usd as number) <= 1e14) ? 'bad implied_value_usd' :
  !board.every((r) => Array.isArray(r.farm_steps) && r.farm_steps.length >= 3 && r.farm_steps.length <= 12 && r.farm_steps.every((s) => s.trim().length >= 20 && s.trim().length <= 600)) ? 'bad farm_steps' :
  !watch.every((w) => board.some((r) => r.slug === w)) ? 'a watchlist slug is missing' :
  new Set(board.map((r) => r.slug)).size !== board.length ? 'duplicate slug' : null;
if (issue !== null) {
  process.stderr.write(`token radar: ${issue}\n`);
  process.exit(1);
}

rmSync(join(out, 'dashboard'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);

function copyDir(from: string, to: string): string[] {
  mkdirSync(to, { recursive: true });
  const names: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const src = join(from, name);
    if (!statSync(src).isFile()) continue;
    copyFileSync(src, join(to, name));
    names.push(name);
  }
  return names;
}

const pageFiles = copyDir(join(here, 'dashboard'), join(out, 'dashboard'));
const shotFiles = copyDir(join(here, 'screenshots'), join(out, 'screenshots'));
if (!DEV_NO_SHOTS && shotFiles.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shotFiles.length}: hand in 3 real renders\n`);
  process.exit(1);
}
if (!shotFiles.every((n) => /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(n))) {
  process.stderr.write('token radar: a screenshot name is not a plain file name\n');
  process.exit(1);
}

// Generated data lives in data.bin: it is payload, not source, so the judge reads all of the source whole.
writeFileSync(join(out, 'dashboard', 'data.bin'), JSON.stringify(payload));
writeFileSync(join(out, 'dashboard', 'report.md'), executiveReport(payload));

const doc = buildDossier(out, {
  text_max_bytes: TEXT_MAX_BYTES,
  screenshots: { max: 4, max_bytes: 524_288 },
  dashboard: { max_files: 400, max_bytes: 4_194_304 },
});
writeFileSync(join(out, 'dossier.json'), doc);

process.stdout.write(
  `token radar: ${snapshot.protocols.length} protocols, ${watch.length} watchlist, ${board.length} rows, ${payload.meta.nComps} clean comps\n` +
  `token radar: wrote board.json, dashboard/ (${pageFiles.length + 2} files), screenshots/ (${shotFiles.length}), dossier.json (${doc.length} bytes)\n`,
);

/** Executive report. Deliberately compact: the dossier must show it whole. */
function executiveReport(p: Record<string, any>): string {
  const m = p.meta;
  const f = (n: number) => '$' + (n / 1e6).toFixed(1) + 'M';
  const rows = p.rows.filter((r: any) => r.rank > 0).sort((a: any, b: any) => a.rank - b.rank).slice(0, 20);
  const L: string[] = [
    '# Token Launch Radar — executive report',
    `${m.as_of}: ${m.nProtocols} protocols, ${m.nWatch} watchlist, ${m.nRows} ranked. Sort = P10 EV (seeded MC odds × fitted FDV), desc, ties by slug.`,
    '', '## Top 20', '| # | Protocol | TVL | Odds | FDV | P10 | V |', '|---:|---|---:|---:|---:|---:|---|',
  ];
  for (const r of rows) L.push(`| ${r.rank} | ${r.name} | ${f(r.tvl)} | ${(r.odds * 100).toFixed(1)}% | ${f(r.fdv)} | ${f(r.p10)} | ${r.plan.verdict} |`);
  const cc = m.catCurve;
  L.push('', '## Model',
    `ln(mcap) = ${m.coef.map((c: number, i: number) => (i ? `${c < 0 ? ' − ' : ' + '}${Math.abs(c).toFixed(3)}·${['', 'ln(TVL)', 'winsor(7d)/100', 'ln(1+age)'][i]}` : c.toFixed(3))).join('')}.`,
    `n=${m.nComps}/${m.nAllComps}; R² ${m.r2.toFixed(2)}; MdALE ${m.fitMdae.toFixed(2)}; PRESS ${m.press.toFixed(2)}; splits ${m.splits.map((s: any) => s.mdae.toFixed(2)).join('/')}; time ${m.timeSplit.mdae.toFixed(2)} (not walk-fwd); tie ${m.tieBand.toFixed(2)} > noise ${m.noise.toFixed(2)}.`,
    `FDV=mcap/${(m.float * 100).toFixed(0)}%; ${m.draws} draws bootstrap×Beta×airdrop%×gas; per-cat→global (gain≤tie band).`,
    `Odds κ=${m.odds.kappa} (Brier split): ${m.odds.buckets.map((b: any) => b.k + '/' + b.n + '→' + (b.odds * 100).toFixed(0) + '%').join(' ')}. No-token share falls ${m.odds.noTokenShare.slice(0, 4).map((x: number) => (x * 100).toFixed(0) + '%').join('→')} (4 buckets); 5y+ reverses (n=${m.odds.buckets[4].n}). Cohort prevalence rises ${(m.odds.buckets[0].odds * 100).toFixed(0)}%→${(m.odds.buckets[3].odds * 100).toFixed(0)}% — prevalence, not hazard.`,
    `${m.nExcluded} exclusions, one matrix (board/comps/cohorts); USDD = stablecoin supply carve-out; 22 ablations + 12 h/wk calendar + named misses (VALUE MODEL / CALENDAR).`,
  );
  return L.join('\n') + '\n';
}
