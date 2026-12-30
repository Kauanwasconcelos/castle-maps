import { TERRENOS } from './terrenos';
import { CONSTRUCOES } from './construcoes';
import { OBJETOS } from './objetos';
import { NATUREZA_HORROR } from './natureza-horror';
import { GUERRA_VIDA } from './guerra-vida';
import type { DefinicaoPeca, DefinicaoTerreno, NivelViolencia } from './tipos';

export * from './tipos';
export { TERRENOS, CONSTRUCOES, OBJETOS, NATUREZA_HORROR, GUERRA_VIDA };

export const TODAS_PECAS: readonly DefinicaoPeca[] = [
  ...CONSTRUCOES,
  ...OBJETOS,
  ...NATUREZA_HORROR,
  ...GUERRA_VIDA,
];

export function pecaPermitidaPorViolencia(
  prefab: string,
  nivel: NivelViolencia = 'moderado',
): boolean {
  const def = MAPA_PECAS.get(prefab);
  if (!def?.tagViolencia) return true;
  if (nivel === 'intenso') return true;
  if (nivel === 'moderado') return def.tagViolencia === 'moderado';
  return false;
}

export function ehPecaFigurante(prefab: string): boolean {
  return Boolean(MAPA_PECAS.get(prefab)?.ehFigurante);
}

export const MAPA_TERRENOS: ReadonlyMap<string, DefinicaoTerreno> = new Map(
  TERRENOS.map((t) => [t.id, t]),
);

export const MAPA_PECAS: ReadonlyMap<string, DefinicaoPeca> = new Map(
  TODAS_PECAS.map((p) => [p.id, p]),
);

export function ehTerrenoValido(id: string): boolean {
  return MAPA_TERRENOS.has(id);
}

export function ehPrefabValido(id: string): boolean {
  return MAPA_PECAS.has(id);
}
