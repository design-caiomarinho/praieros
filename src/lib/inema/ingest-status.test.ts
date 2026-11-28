import { describe, expect, it } from 'vitest';
import type { RunOutcome } from './ingest-run.ts';
import {
  displayedFailureSince,
  NO_FAILURES,
  nextIngestStatus,
  salvadorDay,
} from './ingest-status.ts';

const BAY = 'BAÍA DE TODOS-OS-SANTOS';
const day1 = new Date('2026-11-28T17:00:00Z');
const day2 = new Date('2026-11-29T17:00:00Z');

const ok: RunOutcome = {
  fatal: null,
  regions: [
    { region: 'SALVADOR', status: 'unchanged', file: 'a.json' },
    { region: BAY, status: 'unchanged', file: 'b.json' },
  ],
};
const pageDown: RunOutcome = {
  fatal: null,
  regions: [
    { region: 'SALVADOR', status: 'error', errors: ['Link não encontrado.'] },
    { region: BAY, status: 'error', errors: ['Link não encontrado.'] },
  ],
};
const onlyBayFails: RunOutcome = {
  fatal: null,
  regions: [
    { region: 'SALVADOR', status: 'written', file: 'a.json' },
    { region: BAY, status: 'error', errors: ['PDF ilegível.'] },
  ],
};

describe('salvadorDay', () => {
  it('usa o dia de Salvador, não o de UTC', () => {
    expect(salvadorDay(new Date('2026-11-29T01:30:00Z'))).toBe('2026-11-28');
  });
});

describe('nextIngestStatus', () => {
  it('leitura que continua funcionando não registra nada', () => {
    expect(nextIngestStatus(NO_FAILURES, ok, day1)).toEqual(NO_FAILURES);
  });

  it('ao começar a falhar, guarda o dia e o motivo', () => {
    expect(
      nextIngestStatus(NO_FAILURES, pageDown, day1).failing.SALVADOR,
    ).toEqual({ since: '2026-11-28', reason: 'Link não encontrado.' });
  });

  it('enquanto continua falhando, o registro não muda', () => {
    const first = nextIngestStatus(NO_FAILURES, pageDown, day1);
    const otherReason: RunOutcome = { fatal: 'HTTP 503', regions: [] };
    expect(nextIngestStatus(first, otherReason, day2)).toEqual(first);
  });

  it('falha antes das regiões vale para todas', () => {
    const status = nextIngestStatus(
      NO_FAILURES,
      { fatal: 'HTTP 503', regions: [] },
      day1,
    );
    expect(Object.keys(status.failing)).toEqual(['SALVADOR', BAY]);
  });

  it('leitura certa, mesmo sem boletim novo, limpa o registro', () => {
    const first = nextIngestStatus(NO_FAILURES, pageDown, day1);
    expect(nextIngestStatus(first, ok, day2)).toEqual(NO_FAILURES);
  });
});

describe('displayedFailureSince', () => {
  it('sem falha não há aviso', () => {
    expect(displayedFailureSince(NO_FAILURES)).toBeNull();
  });

  it('falha em Salvador gera aviso desde o primeiro dia', () => {
    expect(
      displayedFailureSince(nextIngestStatus(NO_FAILURES, pageDown, day1)),
    ).toBe('2026-11-28');
  });

  it('falha só na Baía não gera aviso', () => {
    expect(
      displayedFailureSince(nextIngestStatus(NO_FAILURES, onlyBayFails, day1)),
    ).toBeNull();
  });

  it('data inválida no arquivo não gera aviso', () => {
    expect(
      displayedFailureSince({
        schemaVersion: 1,
        failing: { SALVADOR: { since: 'ontem', reason: '' } },
      }),
    ).toBeNull();
  });
});
