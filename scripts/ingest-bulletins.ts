/**
 * Ingestão agendada: busca a página do Inema, baixa os PDFs, lê, valida e grava
 * em data/bulletins/. Cada região é independente (D4 por região). Se algo falhar,
 * grava o que for válido e sai com código 1 (o workflow commita o válido e falha).
 * A falha também fica em data/ingest-status.json, para o site avisar (D4).
 *
 *   npm run bulletins:ingest
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { fetchBulletinPdfs } from '../src/lib/inema/fetch-bulletins.ts';
import { hasFailure, runIngest } from '../src/lib/inema/ingest-run.ts';
import {
  NO_FAILURES,
  nextIngestStatus,
  type IngestStatus,
} from '../src/lib/inema/ingest-status.ts';

const OUT_DIR = fileURLToPath(new URL('../data/bulletins/', import.meta.url));

const outcome = await runIngest(await fetchBulletinPdfs(), OUT_DIR);

if (outcome.fatal) console.error(`::error::${outcome.fatal}`);
for (const r of outcome.regions) {
  if (r.status === 'error') {
    for (const e of r.errors) console.error(`::error::${r.region}: ${e}`);
  } else {
    console.log(`${r.status.toUpperCase()}  ${r.region}: ${r.file}`);
  }
}
// Registro da falha (D4): só regrava quando muda (começou a falhar ou voltou).
const STATUS_FILE = fileURLToPath(
  new URL('../data/ingest-status.json', import.meta.url),
);
let previous: IngestStatus = NO_FAILURES;
try {
  const stored = JSON.parse(await readFile(STATUS_FILE, 'utf8'));
  if (stored?.failing) previous = stored;
} catch {
  // Sem arquivo (ou ilegível): considera que não havia falha.
}
const status = nextIngestStatus(previous, outcome, new Date());
if (!isDeepStrictEqual(status, previous)) {
  await writeFile(
    STATUS_FILE,
    `${JSON.stringify(status, null, 2)}
`,
  );
}

process.exit(hasFailure(outcome) ? 1 : 0);
