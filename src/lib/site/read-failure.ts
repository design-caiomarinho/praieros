// Falha na leitura do boletim (D4): nenhuma praia foi atualizada. As cores, os chips e os status
// continuam os da última leitura válida; só se marca a praia que tem resultado, para a ficha
// mostrar a faixa com o motivo (decisão de Caio, docs/decisions.md, sessão 44). Função pura,
// aplicada depois de R1–R4.

import type { BeachModel, SiteModel } from './build-beach-models.ts';

function flagReadFailure(beach: BeachModel): BeachModel {
  // R4 não muda: sem resultado continua só "Sem resultado".
  const hasResult =
    (beach.kind === 'current' || beach.kind === 'stale') &&
    beach.points.some((p) => p.status !== 'no-result');
  return hasResult ? { ...beach, readFailed: true } : beach;
}

export function applyReadFailure(site: SiteModel, failing: boolean): SiteModel {
  return failing
    ? { ...site, beaches: site.beaches.map(flagReadFailure) }
    : site;
}
