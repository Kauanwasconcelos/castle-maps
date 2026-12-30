import type { MapaCompacto } from './schema-mapa';
import { MAPA_PECAS } from './catalogo';

export interface TileExpandido {
  x: number;
  y: number;
  tipo: string;
  nivel: number;
}

export interface InstanciaObjeto {
  id: string;
  prefab: string;
  x: number;
  y: number;
  rot: number;
  escala: number;
  estado: 'intacto' | 'danificado' | 'destruido';
  pv: number;
  notas: string;
  origem: 'objeto' | 'linha' | 'espalhar';
}

export interface MapaExpandido {
  largura: number;
  altura: number;
  tiles: TileExpandido[];
  instancias: InstanciaObjeto[];
}

function mulberry32(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function expandirMapa(mapa: MapaCompacto): MapaExpandido {
  const { largura, altura, base } = mapa;
  const tiles: TileExpandido[] = new Array(largura * altura);

  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      tiles[y * largura + x] = { x, y, tipo: base, nivel: 0 };
    }
  }

  for (const area of mapa.areas) {
    for (let dy = 0; dy < area.a; dy++) {
      for (let dx = 0; dx < area.l; dx++) {
        const tx = area.x + dx;
        const ty = area.y + dy;
        if (tx >= 0 && tx < largura && ty >= 0 && ty < altura) {
          tiles[ty * largura + tx] = { x: tx, y: ty, tipo: area.tipo, nivel: area.nivel };
        }
      }
    }
  }

  const instancias: InstanciaObjeto[] = [];

  mapa.linhas.forEach((linha, idx) => {
    const [x0, y0] = linha.de;
    const [x1, y1] = linha.ate;
    const passos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    const rot = Math.atan2(y1 - y0, x1 - x0);
    const pvPadrao = MAPA_PECAS.get(linha.prefab)?.pv ?? 30;

    for (let i = 0; i <= passos; i++) {
      const t = passos === 0 ? 0 : i / passos;
      instancias.push({
        id: `linha-${idx}-${i}`,
        prefab: linha.prefab,
        x: Math.round(x0 + (x1 - x0) * t),
        y: Math.round(y0 + (y1 - y0) * t),
        rot,
        escala: 1,
        estado: 'intacto',
        pv: pvPadrao,
        notas: '',
        origem: 'linha',
      });
    }
  });

  for (const obj of mapa.objetos) {
    instancias.push({
      id: obj.id,
      prefab: obj.prefab,
      x: obj.x,
      y: obj.y,
      rot: obj.rot,
      escala: obj.escala,
      estado: obj.estado,
      pv: obj.pv,
      notas: obj.notas,
      origem: 'objeto',
    });
  }

  mapa.espalhar.forEach((esp, idx) => {
    const rng = mulberry32(esp.semente);
    const pvPadrao = MAPA_PECAS.get(esp.prefab)?.pv ?? 20;
    for (let i = 0; i < esp.qtd; i++) {
      const rx = esp.area.x + rng() * esp.area.l;
      const ry = esp.area.y + rng() * esp.area.a;
      instancias.push({
        id: `esp-${idx}-${i}`,
        prefab: esp.prefab,
        x: Number(rx.toFixed(2)),
        y: Number(ry.toFixed(2)),
        rot: Number((rng() * Math.PI * 2).toFixed(2)),
        escala: Number((0.85 + rng() * 0.3).toFixed(2)),
        estado: 'intacto',
        pv: pvPadrao,
        notas: '',
        origem: 'espalhar',
      });
    }
  });

  return { largura, altura, tiles, instancias };
}
