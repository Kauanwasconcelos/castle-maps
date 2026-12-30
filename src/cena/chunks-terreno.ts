import type { TileExpandido } from '../dados/expansor-mapa';

export const CHUNK_TAM = 16;

export interface BlocoTerreno {
  chave: string;
  cx: number;
  cy: number;
  hash: string;
  grupos: Array<[string, TileExpandido[]]>;
}

/**
 * Divide os tiles em blocos de 16x16 com hash por bloco para atualização
 * incremental (alterar 1 tile recalcula apenas o chunk afetado) e frustum culling.
 */
export function dividirTilesEmChunks(tiles: TileExpandido[]): BlocoTerreno[] {
  const porChunk = new Map<string, { cx: number; cy: number; lista: TileExpandido[] }>();

  for (const tile of tiles) {
    const cx = Math.floor(tile.x / CHUNK_TAM);
    const cy = Math.floor(tile.y / CHUNK_TAM);
    const chave = `${cx}:${cy}`;
    let entry = porChunk.get(chave);
    if (!entry) {
      entry = { cx, cy, lista: [] };
      porChunk.set(chave, entry);
    }
    entry.lista.push(tile);
  }

  const resultado: BlocoTerreno[] = [];
  for (const [chave, { cx, cy, lista }] of porChunk.entries()) {
    const porTipo = new Map<string, TileExpandido[]>();
    let hashNum = 2166136261;

    for (const t of lista) {
      let arr = porTipo.get(t.tipo);
      if (!arr) {
        arr = [];
        porTipo.set(t.tipo, arr);
      }
      arr.push(t);
      hashNum = Math.imul(hashNum ^ (t.x + t.y * 31 + t.nivel * 997), 16777619);
      hashNum = Math.imul(hashNum ^ t.tipo.charCodeAt(0), 16777619);
    }

    resultado.push({
      chave,
      cx,
      cy,
      hash: (hashNum >>> 0).toString(36),
      grupos: Array.from(porTipo.entries()),
    });
  }

  return resultado;
}
