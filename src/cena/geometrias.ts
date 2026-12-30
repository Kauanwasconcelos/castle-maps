import {
  criarBlocoChanfrado,
  gerarEscombrosDestruidos,
  type NivelDetalhe,
  type ParteGeometriaHigh,
} from './geo-primitivas';
import { construirConstrucaoHigh } from './geo-construcoes';
import { construirObjetoHigh } from './geo-objetos';
import { construirNaturezaHorrorHigh } from './geo-natureza-horror';
import { construirGuerraVidaHigh } from './geo-guerra-vida';

export type { NivelDetalhe };
export type ParteGeometria = ParteGeometriaHigh;

const cachePartes = new Map<string, ParteGeometria[]>();

export function obterPartesPrefab(
  prefab: string,
  corBase: string,
  tamanho: [number, number, number],
  estado: 'intacto' | 'danificado' | 'destruido',
  nivel: NivelDetalhe = 'medio',
): ParteGeometria[] {
  const chave = `${prefab}:${estado}:${corBase}:${nivel}`;
  const existente = cachePartes.get(chave);
  if (existente) return existente;

  const partes =
    construirConstrucaoHigh(prefab, corBase, tamanho, estado, nivel) ??
    construirObjetoHigh(prefab, corBase, tamanho, estado, nivel) ??
    construirNaturezaHorrorHigh(prefab, corBase, tamanho, estado, nivel) ??
    construirGuerraVidaHigh(prefab, corBase, tamanho, estado, nivel) ??
    (estado === 'destruido'
      ? gerarEscombrosDestruidos(tamanho[0], tamanho[1], corBase)
      : [
          {
            geometria: criarBlocoChanfrado(tamanho[0], tamanho[2], tamanho[1]),
            cor: corBase,
            posicao: [0, tamanho[2] / 2, 0] as [number, number, number],
            materialPbr: 'rocha-natural' as const,
          },
        ]);

  cachePartes.set(chave, partes);
  return partes;
}
