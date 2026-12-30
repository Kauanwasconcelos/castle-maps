import type { InstanciaObjeto, TileExpandido } from '../dados/expansor-mapa';
import { MAPA_PECAS, MAPA_TERRENOS } from '../dados/catalogo';
import { PALETA_CARMESIM } from './tema-carmesim';

export const MAX_LUZES_COM_SOMBRA = 4;

export interface FonteLuzPontual {
  id: string;
  x: number;
  y: number;
  z: number;
  cor: string;
  intensidade: number;
  distancia: number;
  tremula: boolean;
  comSombra: boolean;
}

export function extrairFontesLuz(
  instancias: InstanciaObjeto[],
  tiles: TileExpandido[],
  largura: number,
  focoX: number,
  focoZ: number,
  maxComSombra = MAX_LUZES_COM_SOMBRA,
): FonteLuzPontual[] {
  const candidatas: Omit<FonteLuzPontual, 'comSombra'>[] = [];

  for (const inst of instancias) {
    if (inst.estado === 'destruido') continue;
    const def = MAPA_PECAS.get(inst.prefab);
    if (!def?.emiteLuz) continue;

    const tx = Math.max(0, Math.min(largura - 1, Math.round(inst.x)));
    const tz = Math.max(0, Math.round(inst.y));
    const tile = tiles[tz * largura + tx];
    const alturaBase = (tile?.nivel ?? 0) * 0.45;

    const isFogo = inst.prefab === 'fogueira';
    const isCristal = inst.prefab === 'cristal';

    candidatas.push({
      id: inst.id,
      x: inst.x,
      y: alturaBase + (isFogo ? 0.9 : 1.35),
      z: inst.y,
      cor: isCristal ? '#a855f7' : isFogo ? '#ff702b' : PALETA_CARMESIM.lanternaAmbar,
      intensidade: isFogo ? 4.4 : isCristal ? 3.2 : 3.8,
      distancia: isFogo ? 10 : 8,
      tremula: !isCristal,
    });
  }

  // Amostra até 2 pontos de lava agrupados para não saturar
  let lavasAdicionadas = 0;
  for (let i = 0; i < tiles.length && lavasAdicionadas < 2; i += 7) {
    const t = tiles[i];
    if (MAPA_TERRENOS.get(t.tipo)?.id === 'lava') {
      candidatas.push({
        id: `lava-${t.x}-${t.y}`,
        x: t.x,
        y: t.nivel * 0.45 + 0.6,
        z: t.y,
        cor: '#ff4500',
        intensidade: 3.5,
        distancia: 9,
        tremula: true,
      });
      lavasAdicionadas++;
    }
  }

  const ordenadas = [...candidatas].sort((a, b) => {
    const da = (a.x - focoX) ** 2 + (a.z - focoZ) ** 2;
    const db = (b.x - focoX) ** 2 + (b.z - focoZ) ** 2;
    return da - db;
  });

  const limite = Math.min(maxComSombra, MAX_LUZES_COM_SOMBRA);
  return ordenadas.slice(0, 10).map((luz, idx) => ({
    ...luz,
    comSombra: idx < limite,
  }));
}

export function paredeEntreCameraEAlvo(
  paredeX: number,
  paredeZ: number,
  camX: number,
  camZ: number,
  alvoX: number,
  alvoZ: number,
): boolean {
  const vx = alvoX - camX;
  const vz = alvoZ - camZ;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.001) return false;

  const t = ((paredeX - camX) * vx + (paredeZ - camZ) * vz) / lenSq;
  if (t <= 0.1 || t >= 0.98) return false;

  const projX = camX + t * vx;
  const projZ = camZ + t * vz;
  const distSq = (paredeX - projX) ** 2 + (paredeZ - projZ) ** 2;
  return distSq < 2.25;
}
