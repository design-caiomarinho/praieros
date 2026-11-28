// Registro da falha de leitura (D4), em data/ingest-status.json. Funções puras, sem I/O.
// O arquivo só muda quando uma região começa a falhar ou volta a funcionar: numa queda longa
// não há um commit por dia.

import { REGION_LABELS, type RegionLabel } from './fetch-bulletins.ts';
import type { RunOutcome } from './ingest-run.ts';

export interface RegionFailure {
  /** Dia (AAAA-MM-DD, horário de Salvador) da primeira leitura que falhou. */
  since: string;
  /** Motivo da primeira falha, só para registro (não aparece no site). */
  reason: string;
}

export interface IngestStatus {
  schemaVersion: 1;
  /** Só as regiões que estão falhando; sem falha, fica vazio. */
  failing: Partial<Record<RegionLabel, RegionFailure>>;
}

export const NO_FAILURES: IngestStatus = { schemaVersion: 1, failing: {} };

/** Dia no fuso de Salvador, no formato AAAA-MM-DD. */
export function salvadorDay(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bahia',
  }).format(now);
}

/** Motivos das falhas desta execução, por região (falha geral vale para todas). */
function failuresOf(outcome: RunOutcome): Map<RegionLabel, string> {
  const failures = new Map<RegionLabel, string>();
  if (outcome.fatal !== null) {
    for (const region of REGION_LABELS) failures.set(region, outcome.fatal);
  }
  for (const r of outcome.regions) {
    if (r.status === 'error') failures.set(r.region, r.errors.join(' '));
  }
  return failures;
}

/**
 * Novo registro a partir do anterior e da execução. Região que continua falhando mantém a data e o
 * motivo originais; região lida com sucesso (com ou sem boletim novo, D5) sai do registro.
 */
export function nextIngestStatus(
  previous: IngestStatus,
  outcome: RunOutcome,
  now: Date,
): IngestStatus {
  const failures = failuresOf(outcome);
  const failing: IngestStatus['failing'] = {};
  for (const region of REGION_LABELS) {
    const reason = failures.get(region);
    if (reason === undefined) continue;
    failing[region] = previous.failing[region] ?? {
      since: salvadorDay(now),
      reason,
    };
  }
  return { schemaVersion: 1, failing };
}

/**
 * Desde quando o site não consegue ler o boletim que ele exibe, ou null. Só conta Salvador:
 * a Baía de Todos-os-Santos é arquivada, mas não aparece no site.
 */
export function displayedFailureSince(status: IngestStatus): string | null {
  const since = status.failing?.SALVADOR?.since;
  return since && /^\d{4}-\d{2}-\d{2}$/.test(since) ? since : null;
}
