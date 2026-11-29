import { describe, expect, it } from 'vitest';
import type {
  BeachModel,
  PointModel,
  SiteModel,
} from './build-beach-models.ts';
import { toMarkers } from './map-markers.ts';
import { toPanelData } from './panel-props.ts';
import { applyReadFailure } from './read-failure.ts';

const bulletin = { number: 39, year: 2026, issuedAt: '2026-11-20' };

const point = (
  code: string,
  status: PointModel['status'],
  stale = false,
): PointModel => ({
  code,
  location: null,
  status,
  bulletin,
  stale,
  position: { lat: -13, lng: -38.5 },
  onMap: true,
  accuracy: null,
});

const beach = (kind: BeachModel['kind'], points: PointModel[]): BeachModel => ({
  slug: 'praia',
  name: 'Praia',
  neighborhood: null,
  kind,
  points,
  worstStatus: 'unsuitable',
  shownPoints: points.length,
  improperPoints: 1,
  stalePoints: 0,
  referenceBulletin: bulletin,
  banner: 'none',
  lastAnalysisDate: null,
  notInCurrentBulletin: false,
  isReference: false,
  referencePosition: null,
});

const site = (beaches: BeachModel[]) =>
  ({ current: bulletin, beaches }) as unknown as SiteModel;

const current = beach('current', [
  point('A', 'unsuitable'),
  point('B', 'suitable'),
]);

describe('applyReadFailure', () => {
  it('sem falha, o modelo não muda', () => {
    const model = site([current]);
    expect(applyReadFailure(model, false)).toBe(model);
  });

  it('praia com resultado só é marcada: status e estado não mudam', () => {
    const [result] = applyReadFailure(site([current]), true).beaches;
    expect(result).toEqual({ ...current, readFailed: true });
  });

  it('sem resultado continua sem marca (R4)', () => {
    const never = beach('never', [point('A', 'no-result')]);
    const [result] = applyReadFailure(site([never]), true).beaches;
    expect(result).toBe(never);
  });

  it('na ficha, os chips mantêm o último resultado e a faixa aparece', () => {
    const model = { ...current, banner: 'none' as const };
    const [result] = applyReadFailure(site([model]), true).beaches;
    const panel = toPanelData(result, bulletin, new Map());
    expect(panel?.points.map((p) => p.status)).toEqual([
      'unsuitable',
      'suitable',
    ]);
    expect(panel?.notice).toBe('outdated');
  });

  it('no mapa, os marcadores são os mesmos de quando não há falha', () => {
    const failing = applyReadFailure(site([current]), true).beaches;
    expect(toMarkers(failing)).toEqual(toMarkers([current]));
  });
});
