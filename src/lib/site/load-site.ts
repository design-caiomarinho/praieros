import { loadSalvadorInputs, NOT_BEACHES } from './load-data.ts';
import { buildSiteModel } from './build-beach-models.ts';
import { applyReadFailure } from './read-failure.ts';
import { displayedFailureSince } from '../inema/ingest-status.ts';

/**
 * Lê os dados e monta o modelo do site (mesmo para a página inicial e as páginas de
 * compartilhamento). Pontos com `verified: false` só aparecem em desenvolvimento.
 */
export async function loadSite(options: { includeUnverified?: boolean } = {}) {
  const inputs = await loadSalvadorInputs();
  const model = buildSiteModel(inputs.bulletins, inputs.catalog, {
    includeUnverified: options.includeUnverified ?? import.meta.env.DEV,
    excluded: NOT_BEACHES,
    references: inputs.references,
    referenceExclude: inputs.referenceExclude,
    aliases: inputs.aliases,
    neighborhoodNames: inputs.neighborhoodNames,
  });
  // D4: com a leitura falhando, as praias com resultado aparecem como desatualizadas.
  const readFailure = displayedFailureSince(inputs.ingestStatus) !== null;
  const site = applyReadFailure(model, readFailure);
  return { ...inputs, site, readFailure };
}
