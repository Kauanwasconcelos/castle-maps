import { describe, expect, it, beforeEach } from 'vitest';
import { useEditorStore } from './store-editor';
import type { MapaCompacto } from '../dados/schema-mapa';
import { expandirMapa } from '../dados/expansor-mapa';

function mapaBase(): MapaCompacto {
  return {
    versao: 1,
    id: 'mapa-teste-editor',
    nome: 'Teste Editor',
    grupo: 'Testes',
    largura: 16,
    altura: 12,
    ambiente: { luz: 'lua', cor: '#b8cde0', nevoa: 0.2, clima: 'limpo' },
    base: 'pedra',
    areas: [],
    linhas: [],
    objetos: [],
    espalhar: [],
    tokens: [],
    entrada: [8, 6],
    marcadores: [],
    neblina: [],
  };
}

describe('Store do Editor (CRUD, terreno e desfazer/refazer)', () => {
  beforeEach(() => {
    useEditorStore.getState().iniciarEdicao('teste.json', mapaBase());
  });

  it('adiciona, move, gira, duplica, apaga objeto e desfaz/refaz corretamente', () => {
    const store = useEditorStore.getState();
    const id = store.adicionarObjeto(5, 5, 'lanterna');
    expect(id).toBeTruthy();
    expect(useEditorStore.getState().mapa?.objetos.length).toBe(1);

    useEditorStore.getState().moverSelecionados(2, -1);
    expect(useEditorStore.getState().mapa?.objetos[0].x).toBe(7);
    expect(useEditorStore.getState().mapa?.objetos[0].y).toBe(4);

    useEditorStore.getState().girarSelecionados(Math.PI / 2);
    expect(useEditorStore.getState().mapa?.objetos[0].rot).toBeCloseTo(Math.PI / 2, 2);

    useEditorStore.getState().removerSelecionados();
    expect(useEditorStore.getState().mapa?.objetos.length).toBe(0);

    // Desfazer remoção restaura objeto movido e girado
    useEditorStore.getState().desfazer();
    expect(useEditorStore.getState().mapa?.objetos.length).toBe(1);
    expect(useEditorStore.getState().mapa?.objetos[0].x).toBe(7);

    // Refazer volta a remover
    useEditorStore.getState().refazer();
    expect(useEditorStore.getState().mapa?.objetos.length).toBe(0);
  });

  it('respeita trava ao tentar mover ou apagar objeto', () => {
    useEditorStore.getState().adicionarObjeto(3, 3, 'altar');
    useEditorStore.getState().alternarTravaSelecionados();
    useEditorStore.getState().moverSelecionados(4, 4);
    useEditorStore.getState().removerSelecionados();

    const obj = useEditorStore.getState().mapa?.objetos[0];
    expect(obj).toBeDefined();
    expect(obj?.x).toBe(3);
    expect(obj?.travado).toBe(true);
  });

  it('pinta retângulo, aplica balde e altera altura do terreno', () => {
    useEditorStore.getState().setTerrenoAtivo('agua');
    useEditorStore.getState().pintarTerreno(2, 2, 4, 4);
    let exp = expandirMapa(useEditorStore.getState().mapa!);
    expect(exp.tiles[3 * 16 + 3].tipo).toBe('agua');

    useEditorStore.getState().setTerrenoAtivo('lava');
    useEditorStore.getState().aplicarBalde(3, 3);
    exp = expandirMapa(useEditorStore.getState().mapa!);
    expect(exp.tiles[2 * 16 + 2].tipo).toBe('lava');
    expect(exp.tiles[0].tipo).toBe('pedra');

    useEditorStore.getState().alterarAltura(0, 0, 2);
    exp = expandirMapa(useEditorStore.getState().mapa!);
    expect(exp.tiles[0].nivel).toBe(2);
  });

  it('mantém limite de 200 passos no histórico de desfazer', () => {
    for (let i = 0; i < 210; i++) {
      useEditorStore.getState().adicionarObjeto(i % 16, Math.floor(i / 16) % 12, 'cranio');
    }
    expect(useEditorStore.getState().passado.length).toBe(200);
  });
});
