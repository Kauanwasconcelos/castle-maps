import { describe, expect, it } from 'vitest';
import { extrairFontesLuz, MAX_LUZES_COM_SOMBRA, paredeEntreCameraEAlvo } from './selecao-luzes';
import { dividirTilesEmChunks } from './chunks-terreno';
import { pecaPermitidaPorViolencia } from '../dados/catalogo';
import type { InstanciaObjeto, TileExpandido } from '../dados/expansor-mapa';

describe('Seleção de luzes pontuais com sombra', () => {
  it('limita no máximo 4 luzes com sombra e escolhe as mais próximas do foco', () => {
    const instancias: InstanciaObjeto[] = Array.from({ length: 7 }, (_, i) => ({
      id: `lanterna-${i}`,
      prefab: 'lanterna',
      x: i * 4,
      y: 0,
      rot: 0,
      escala: 1,
      estado: 'intacto',
      pv: 10,
      notas: '',
      origem: 'objeto',
    }));
    const tiles: TileExpandido[] = [];

    const luzes = extrairFontesLuz(instancias, tiles, 30, 12, 0);
    const comSombra = luzes.filter((l) => l.comSombra);

    expect(comSombra.length).toBe(MAX_LUZES_COM_SOMBRA);
    // Foco em x=12 -> lanterna-3 (12), lanterna-2 (8), lanterna-4 (16), lanterna-1 (4) ou lanterna-5 (20)
    expect(comSombra[0].id).toBe('lanterna-3');
  });

  it('ignora fontes de luz destruídas', () => {
    const instancias: InstanciaObjeto[] = [
      { id: 'f1', prefab: 'fogueira', x: 5, y: 5, rot: 0, escala: 1, estado: 'destruido', pv: 0, notas: '', origem: 'objeto' },
      { id: 'f2', prefab: 'fogueira', x: 6, y: 5, rot: 0, escala: 1, estado: 'intacto', pv: 15, notas: '', origem: 'objeto' },
    ];
    const luzes = extrairFontesLuz(instancias, [], 20, 5, 5);
    expect(luzes.length).toBe(1);
    expect(luzes[0].id).toBe('f2');
  });

  it('detecta parede entre a câmera e o alvo', () => {
    expect(paredeEntreCameraEAlvo(5, 5, 0, 0, 10, 10)).toBe(true);
    expect(paredeEntreCameraEAlvo(20, 0, 0, 0, 10, 10)).toBe(false);
    expect(paredeEntreCameraEAlvo(15, 15, 0, 0, 10, 10)).toBe(false);
  });

  it('divide mapa 90x70 em blocos 16x16 e altera hash só do bloco modificado', () => {
    const tiles: TileExpandido[] = [];
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        tiles.push({ x, y, tipo: 'pedra', nivel: 0 });
      }
    }
    const c1 = dividirTilesEmChunks(tiles);
    expect(c1.length).toBe(4);

    const tiles2 = tiles.map((t) => (t.x === 2 && t.y === 2 ? { ...t, tipo: 'agua' } : t));
    const c2 = dividirTilesEmChunks(tiles2);
    expect(c2.find((b) => b.chave === '0:0')?.hash).not.toBe(c1.find((b) => b.chave === '0:0')?.hash);
    expect(c2.find((b) => b.chave === '1:1')?.hash).toBe(c1.find((b) => b.chave === '1:1')?.hash);
  });

  it('aplica filtro de violência nenhum / moderado / intenso', () => {
    expect(pecaPermitidaPorViolencia('guerreiro-caido', 'nenhum')).toBe(false);
    expect(pecaPermitidaPorViolencia('guerreiro-caido', 'moderado')).toBe(false);
    expect(pecaPermitidaPorViolencia('guerreiro-caido', 'intenso')).toBe(true);
    expect(pecaPermitidaPorViolencia('mancha-sangue', 'nenhum')).toBe(false);
    expect(pecaPermitidaPorViolencia('mancha-sangue', 'moderado')).toBe(true);
    expect(pecaPermitidaPorViolencia('barricada', 'nenhum')).toBe(true);
  });
});
