import type { MapaCompacto } from '../dados/schema-mapa';
import { MAPA_PECAS } from '../dados/catalogo';
import { pintarRetanguloTerreno } from './terreno-utils';

export type FormaArea = 'circulo' | 'cone' | 'linha';

export interface ConfigDestruicaoArea {
  forma: FormaArea;
  raio: number;
  dano: number;
  ignorarResistencia: boolean;
  reacaoEmCadeia: boolean;
  destruirChao: boolean;
  anguloRad?: number;
}

export function calcularEstadoPorPv(pv: number, pvMax: number): 'intacto' | 'danificado' | 'destruido' {
  if (pv <= 0) return 'destruido';
  if (pv <= Math.ceil(pvMax * 0.5)) return 'danificado';
  return 'intacto';
}

export function calcularDanoEfetivo(danoBruto: number, resistencia: number, ignorarResistencia: boolean): number {
  if (danoBruto <= 0) return 0;
  if (ignorarResistencia) return danoBruto;
  return Math.max(0, danoBruto - resistencia);
}

function dentroDaArea(
  px: number,
  py: number,
  cx: number,
  cy: number,
  cfg: ConfigDestruicaoArea,
): boolean {
  const dx = px - cx;
  const dy = py - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > cfg.raio) return false;

  if (cfg.forma === 'circulo') return true;

  const ang = cfg.anguloRad ?? 0;
  const dirX = Math.cos(ang);
  const dirY = Math.sin(ang);

  if (cfg.forma === 'cone') {
    if (dist < 0.01) return true;
    const dot = (dx * dirX + dy * dirY) / dist;
    return dot >= Math.cos(Math.PI / 5); // cone de ~72°
  }

  // linha: projeção ao longo do vetor direção dentro de [0, raio] e distância perpendicular <= 1.0
  const proj = dx * dirX + dy * dirY;
  if (proj < -0.5 || proj > cfg.raio) return false;
  const perp = Math.abs(dx * -dirY + dy * dirX);
  return perp <= 1.1;
}

function aplicarDanoNoObjeto(
  mapa: MapaCompacto,
  objIndex: number,
  danoBruto: number,
  ignorarResistencia: boolean,
  reacaoEmCadeia: boolean,
  visitadosCadeia: Set<string>,
): MapaCompacto {
  let atual = mapa;
  const obj = atual.objetos[objIndex];
  if (!obj || obj.estado === 'destruido') return atual;

  const def = MAPA_PECAS.get(obj.prefab);
  const res = def?.resistencia ?? 4;
  const pvMax = def?.pv ?? 20;
  const efetivo = calcularDanoEfetivo(danoBruto, res, ignorarResistencia);
  if (efetivo <= 0) return atual;

  const novoPv = Math.max(0, obj.pv - efetivo);
  const novoEstado = calcularEstadoPorPv(novoPv, pvMax);
  obj.pv = novoPv;
  obj.estado = novoEstado;

  if (novoEstado === 'destruido') {
    // Destruir ponte abre abismo no tile
    if (obj.prefab === 'ponte') {
      const tx = Math.round(obj.x);
      const ty = Math.round(obj.y);
      atual = pintarRetanguloTerreno(atual, tx, ty, tx, ty, 'abismo', -2);
    }

    if (reacaoEmCadeia && !visitadosCadeia.has(obj.id)) {
      visitadosCadeia.add(obj.id);
      if (obj.prefab === 'barril') {
        // Explosão de barril em raio 2.5
        atual.objetos.forEach((viz, idx) => {
          if (viz.id !== obj.id && Math.hypot(viz.x - obj.x, viz.y - obj.y) <= 2.5) {
            atual = aplicarDanoNoObjeto(atual, idx, 25, false, true, visitadosCadeia);
          }
        });
      } else if (obj.prefab === 'coluna') {
        // Coluna derruba telhado próximo
        atual.objetos.forEach((viz, idx) => {
          if (
            viz.id !== obj.id &&
            viz.prefab === 'telhado' &&
            Math.hypot(viz.x - obj.x, viz.y - obj.y) <= 3.5
          ) {
            atual = aplicarDanoNoObjeto(atual, idx, 999, true, true, visitadosCadeia);
          }
        });
      }
    }
  }

  return atual;
}

export function danificarObjetoPorId(
  mapa: MapaCompacto,
  id: string,
  danoBruto: number,
  ignorarResistencia = false,
  reacaoEmCadeia = true,
): MapaCompacto {
  const idx = mapa.objetos.findIndex((o) => o.id === id);
  if (idx === -1) return mapa;
  return aplicarDanoNoObjeto(mapa, idx, danoBruto, ignorarResistencia, reacaoEmCadeia, new Set());
}

export function destruirObjetoPorId(
  mapa: MapaCompacto,
  id: string,
  reacaoEmCadeia = true,
): MapaCompacto {
  return danificarObjetoPorId(mapa, id, 9999, true, reacaoEmCadeia);
}

export function repararObjetoPorId(mapa: MapaCompacto, id: string, curaPv: number): MapaCompacto {
  const obj = mapa.objetos.find((o) => o.id === id);
  if (!obj) return mapa;
  const pvMax = MAPA_PECAS.get(obj.prefab)?.pv ?? 20;
  obj.pv = Math.min(pvMax, obj.pv + Math.max(1, curaPv));
  obj.estado = calcularEstadoPorPv(obj.pv, pvMax);
  return mapa;
}

export function reconstruirObjetoPorId(mapa: MapaCompacto, id: string): MapaCompacto {
  const obj = mapa.objetos.find((o) => o.id === id);
  if (!obj) return mapa;
  const pvMax = MAPA_PECAS.get(obj.prefab)?.pv ?? 20;
  obj.pv = pvMax;
  obj.estado = 'intacto';
  return mapa;
}

export function destruirEmArea(
  mapa: MapaCompacto,
  cx: number,
  cy: number,
  cfg: ConfigDestruicaoArea,
): MapaCompacto {
  let atual = mapa;
  const visitados = new Set<string>();

  for (let i = 0; i < atual.objetos.length; i++) {
    const obj = atual.objetos[i];
    if (dentroDaArea(obj.x, obj.y, cx, cy, cfg)) {
      atual = aplicarDanoNoObjeto(
        atual,
        i,
        cfg.dano,
        cfg.ignorarResistencia,
        cfg.reacaoEmCadeia,
        visitados,
      );
    }
  }

  if (cfg.destruirChao) {
    const r = Math.ceil(cfg.raio);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = Math.round(cx + dx);
        const ty = Math.round(cy + dy);
        if (
          tx >= 0 &&
          ty >= 0 &&
          tx < atual.largura &&
          ty < atual.altura &&
          dentroDaArea(tx, ty, cx, cy, cfg)
        ) {
          atual = pintarRetanguloTerreno(atual, tx, ty, tx, ty, 'abismo', -2);
        }
      }
    }
  }

  return atual;
}

export function restaurarCenaObjetos(mapa: MapaCompacto): MapaCompacto {
  for (const obj of mapa.objetos) {
    obj.pv = MAPA_PECAS.get(obj.prefab)?.pv ?? 20;
    obj.estado = 'intacto';
  }
  // Remove abismos criados por destruição de chão/ponte
  mapa.areas = mapa.areas.filter((a) => a.tipo !== 'abismo');
  return mapa;
}
