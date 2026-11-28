// Falha na leitura do boletim (D4): nenhuma praia foi atualizada, então toda praia com resultado
// passa ao estado "desatualizado" (Figma 220:7824; decisão de Caio, docs/decisions.md, sessão 44).
// Função pura, aplicada depois de R1–R4. O resultado guardado não muda: `status` segue sendo o do
// último boletim lido; só a apresentação passa a avisar que ele está desatualizado.

import type { BeachModel, SiteModel } from './build-beach-models.ts';

function markOutdated(beach: BeachModel): BeachModel {
  // R4 não muda: sem resultado continua "Sem resultado", sem faixa de desatualizado.
  const hasResult =
    (beach.kind === 'current' || beach.kind === 'stale') &&
    beach.points.some((p) => p.status !== 'no-result');
  if (!hasResult) return beach;
  const points = beach.points.map((p) =>
    p.status === 'no-result' ? p : { ...p, stale: true },
  );
  return {
    ...beach,
    kind: 'stale',
    banner: 'outdated',
    readFailed: true,
    points,
    stalePoints: points.filter((p) => p.stale).length,
  };
}

export function applyReadFailure(site: SiteModel, failing: boolean): SiteModel {
  return failing ? { ...site, beaches: site.beaches.map(markOutdated) } : site;
}
