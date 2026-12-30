import type { MapaCompacto } from '../dados/schema-mapa';
import { expandirMapa } from '../dados/expansor-mapa';

type AreaTerreno = MapaCompacto['areas'][number];

function dentro(x: number, y: number, l: number, a: number): boolean {
  return x >= 0 && y >= 0 && x < l && y < a;
}

/** Compacta áreas se excederem 250 entradas, reconstruindo faixas horizontais mínimas (RLE). */
export function compactarAreasSeNecessario(mapa: MapaCompacto): AreaTerreno[] {
  if (mapa.areas.length <= 250) return mapa.areas;

  const { tiles, largura, altura } = expandirMapa(mapa);
  const novas: AreaTerreno[] = [];

  for (let y = 0; y < altura; y++) {
    let x = 0;
    while (x < largura) {
      const t = tiles[y * largura + x];
      if (t.tipo === mapa.base && t.nivel === 0) {
        x++;
        continue;
      }
      let fim = x + 1;
      while (
        fim < largura &&
        tiles[y * largura + fim].tipo === t.tipo &&
        tiles[y * largura + fim].nivel === t.nivel
      ) {
        fim++;
      }
      novas.push({ tipo: t.tipo, x, y, l: fim - x, a: 1, nivel: t.nivel });
      x = fim;
    }
  }
  return novas;
}

export function pintarRetanguloTerreno(
  mapa: MapaCompacto,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  tipo: string,
  nivel?: number,
): MapaCompacto {
  const minX = Math.max(0, Math.min(x0, x1));
  const minY = Math.max(0, Math.min(y0, y1));
  const maxX = Math.min(mapa.largura - 1, Math.max(x0, x1));
  const maxY = Math.min(mapa.altura - 1, Math.max(y0, y1));
  if (minX > maxX || minY > maxY) return mapa;

  const nivelFinal =
    nivel ??
    (() => {
      const { tiles } = expandirMapa(mapa);
      return tiles[minY * mapa.largura + minX]?.nivel ?? 0;
    })();

  const novaArea: AreaTerreno = {
    tipo,
    x: minX,
    y: minY,
    l: maxX - minX + 1,
    a: maxY - minY + 1,
    nivel: Math.max(-5, Math.min(10, nivelFinal)),
  };

  const atualizado: MapaCompacto = {
    ...mapa,
    areas: [...mapa.areas, novaArea],
  };
  return { ...atualizado, areas: compactarAreasSeNecessario(atualizado) };
}

export function alterarNivelTile(mapa: MapaCompacto, x: number, y: number, delta: number): MapaCompacto {
  if (!dentro(x, y, mapa.largura, mapa.altura)) return mapa;
  const { tiles } = expandirMapa(mapa);
  const atual = tiles[y * mapa.largura + x];
  if (!atual) return mapa;
  const novoNivel = Math.max(-5, Math.min(10, atual.nivel + delta));
  if (novoNivel === atual.nivel) return mapa;
  return pintarRetanguloTerreno(mapa, x, y, x, y, atual.tipo, novoNivel);
}

export function baldeTerreno(mapa: MapaCompacto, startX: number, startY: number, novoTipo: string): MapaCompacto {
  if (!dentro(startX, startY, mapa.largura, mapa.altura)) return mapa;
  const { tiles, largura, altura } = expandirMapa(mapa);
  const origem = tiles[startY * largura + startX];
  if (!origem || origem.tipo === novoTipo) return mapa;

  const tipoAlvo = origem.tipo;
  const nivelAlvo = origem.nivel;
  const visitado = new Uint8Array(largura * altura);
  const fila: [number, number][] = [[startX, startY]];
  visitado[startY * largura + startX] = 1;

  const porLinha = new Map<number, number[]>();

  while (fila.length > 0) {
    const [cx, cy] = fila.pop()!;
    const linha = porLinha.get(cy);
    if (linha) linha.push(cx);
    else porLinha.set(cy, [cx]);

    const vizinhos: [number, number][] = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1],
    ];
    for (const [nx, ny] of vizinhos) {
      if (!dentro(nx, ny, largura, altura)) continue;
      const idx = ny * largura + nx;
      if (visitado[idx]) continue;
      const t = tiles[idx];
      if (t.tipo === tipoAlvo && t.nivel === nivelAlvo) {
        visitado[idx] = 1;
        fila.push([nx, ny]);
      }
    }
  }

  const novasAreas: AreaTerreno[] = [];
  for (const [y, xs] of porLinha.entries()) {
    xs.sort((a, b) => a - b);
    let ini = xs[0];
    let prev = xs[0];
    for (let i = 1; i <= xs.length; i++) {
      if (i < xs.length && xs[i] === prev + 1) {
        prev = xs[i];
      } else {
        novasAreas.push({ tipo: novoTipo, x: ini, y, l: prev - ini + 1, a: 1, nivel: nivelAlvo });
        ini = xs[i];
        prev = xs[i];
      }
    }
  }

  const atualizado: MapaCompacto = { ...mapa, areas: [...mapa.areas, ...novasAreas] };
  return { ...atualizado, areas: compactarAreasSeNecessario(atualizado) };
}
