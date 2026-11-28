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

  it('praia com resultado passa a desatualizada, sem apagar o último resultado', () => {
    const [result] = applyReadFailure(site([current]), true).beaches;
    expect(result.kind).toBe('stale');
    expect(result.banner).toBe('outdated');
    expect(result.points.map((p) => [p.status, p.stale])).toEqual([
      ['unsuitable', true],
      ['suitable', true],
    ]);
    expect(result.referenceBulletin).toEqual(bulletin);
  });

  it('sem resultado continua sem resultado (R4)', () => {
    const never = beach('never', [point('A', 'no-result')]);
    const [result] = applyReadFailure(site([never]), true).beaches;
    expect(result).toBe(never);
  });

  it('na ficha, o chip de cada ponto vira "Desatualizado"', () => {
    const [result] = applyReadFailure(site([current]), true).beaches;
    const panel = toPanelData(result, bulletin, new Map());
    expect(panel?.points.map((p) => p.status)).toEqual([
      'outdated',
      'outdated',
    ]);
    expect(panel?.notice).toBe('outdated');
  });

  it('no mapa, o marcador vira "desatualizado" e o rótulo acessível mantém o último resultado', () => {
    const markers = toMarkers(applyReadFailure(site([current]), true).beaches);
    expect(markers[0].status).toBe('outdated');
    expect(markers[0].baseStatus).toBe('unsuitable');
    expect(markers[0].ariaLabel).toContain('último resultado: Imprópria');
  });
});
