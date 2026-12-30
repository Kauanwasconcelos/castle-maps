import { describe, expect, it } from 'vitest';
import type { MapaCompacto } from '../dados/schema-mapa';
import {
  danificarObjetoPorId,
  destruirEmArea,
  destruirObjetoPorId,
  reconstruirObjetoPorId,
  repararObjetoPorId,
  restaurarCenaObjetos,
} from './destruicao-utils';
import { expandirMapa } from '../dados/expansor-mapa';

function criarMapaDestruicao(): MapaCompacto {
  return {
    versao: 1,
    id: 'teste-destruicao',
    nome: 'Teste Destruição',
    grupo: 'Testes',
    largura: 20,
    altura: 20,
    ambiente: { luz: 'lua', cor: '#b8cde0', nevoa: 0.2, clima: 'limpo' },
    base: 'pedra',
    areas: [],
    linhas: [],
    objetos: [
      { id: 'barril-1', prefab: 'barril', x: 5, y: 5, rot: 0, escala: 1, estado: 'intacto', pv: 12, notas: '' },
      { id: 'caixa-1', prefab: 'caixa', x: 6, y: 5, rot: 0, escala: 1, estado: 'intacto', pv: 12, notas: '' },
      { id: 'ponte-1', prefab: 'ponte', x: 10, y: 10, rot: 0, escala: 1, estado: 'intacto', pv: 40, notas: '' },
      { id: 'col-1', prefab: 'coluna', x: 15, y: 5, rot: 0, escala: 1, estado: 'intacto', pv: 45, notas: '' },
      { id: 'tel-1', prefab: 'telhado', x: 16, y: 5, rot: 0, escala: 1, estado: 'intacto', pv: 35, notas: '' },
    ],
    espalhar: [],
    tokens: [],
    entrada: [2, 2],
    marcadores: [],
    neblina: [],
  };
}

describe('Sistema de destruição e reconstrução', () => {
  it('aplica dano considerando resistência e muda estado intacto -> danificado -> destruido', () => {
    let mapa = criarMapaDestruicao();
    // Barril tem resistencia 5, pv 12. Dano 4 não passa da resistência.
    mapa = danificarObjetoPorId(mapa, 'barril-1', 4, false, false);
    expect(mapa.objetos[0].pv).toBe(12);
    expect(mapa.objetos[0].estado).toBe('intacto');

    // Dano 12 -> 12 - 5 = 7 efetivo -> pv 5 -> danificado
    mapa = danificarObjetoPorId(mapa, 'barril-1', 12, false, false);
    expect(mapa.objetos[0].pv).toBe(5);
    expect(mapa.objetos[0].estado).toBe('danificado');

    // Reparar +4 -> pv 9 -> intacto
    mapa = repararObjetoPorId(mapa, 'barril-1', 4);
    expect(mapa.objetos[0].pv).toBe(9);
    expect(mapa.objetos[0].estado).toBe('intacto');
  });

  it('dispara reação em cadeia (barril explode caixa e coluna derruba telhado)', () => {
    let mapa = criarMapaDestruicao();
    mapa = destruirObjetoPorId(mapa, 'barril-1', true);
    expect(mapa.objetos[0].estado).toBe('destruido');
    expect(mapa.objetos[1].estado).toBe('destruido');

    mapa = destruirObjetoPorId(mapa, 'col-1', true);
    expect(mapa.objetos[3].estado).toBe('destruido');
    expect(mapa.objetos[4].estado).toBe('destruido');
  });

  it('abre abismo ao destruir ponte e restaura tudo com restaurarCenaObjetos', () => {
    let mapa = criarMapaDestruicao();
    mapa = destruirObjetoPorId(mapa, 'ponte-1', false);
    expect(mapa.objetos[2].estado).toBe('destruido');
    const exp = expandirMapa(mapa);
    expect(exp.tiles[10 * 20 + 10].tipo).toBe('abismo');

    mapa = reconstruirObjetoPorId(mapa, 'ponte-1');
    expect(mapa.objetos[2].estado).toBe('intacto');
    expect(mapa.objetos[2].pv).toBe(40);

    mapa = restaurarCenaObjetos(mapa);
    expect(mapa.areas.some((a) => a.tipo === 'abismo')).toBe(false);
  });

  it('destrói múltiplos objetos em área (círculo)', () => {
    let mapa = criarMapaDestruicao();
    mapa = destruirEmArea(mapa, 5, 5, {
      forma: 'circulo',
      raio: 2.5,
      dano: 30,
      ignorarResistencia: false,
      reacaoEmCadeia: false,
      destruirChao: false,
    });
    expect(mapa.objetos[0].estado).toBe('destruido');
    expect(mapa.objetos[1].estado).toBe('destruido');
    expect(mapa.objetos[2].estado).toBe('intacto');
  });
});
