import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validarMapaCompleto } from './schema-mapa';
import { expandirMapa } from './expansor-mapa';
import { resolverCaminhoSeguro } from '../../vite-plugin-local-api';

describe('Formato compacto de mapa e validador', () => {
  it('valida o mapa de teste em public/maps/templo-teste.json', () => {
    const caminho = path.resolve(process.cwd(), 'public', 'maps', 'templo-teste.json');
    const json: unknown = JSON.parse(fs.readFileSync(caminho, 'utf-8'));
    const resultado = validarMapaCompleto(json);

    expect(resultado.erros).toEqual([]);
    expect(resultado.valido).toBe(true);
    expect(resultado.mapa?.id).toBe('templo-lua-sangrenta');
  });

  it('rejeita terreno ou prefab inexistente no catálogo', () => {
    const invalido = {
      versao: 1,
      id: 'mapa-ruim',
      nome: 'Mapa Ruim',
      grupo: 'Teste',
      largura: 10,
      altura: 10,
      ambiente: { luz: 'lua', cor: '#112233', nevoa: 0.2, clima: 'limpo' },
      base: 'terreno-fantasma',
      areas: [],
      linhas: [],
      objetos: [
        { id: 'o1', prefab: 'nave-espacial', x: 2, y: 2, rot: 0, escala: 1, estado: 'intacto', pv: 10, notas: '' },
      ],
      espalhar: [],
      tokens: [],
      entrada: [1, 1],
      marcadores: [],
      neblina: [],
    };

    const res = validarMapaCompleto(invalido);
    expect(res.valido).toBe(false);
    expect(res.erros.some((e) => e.includes('terreno desconhecido'))).toBe(true);
    expect(res.erros.some((e) => e.includes('prefab desconhecido'))).toBe(true);
  });

  it('expande áreas, linhas e espalhamento de forma determinística', () => {
    const caminho = path.resolve(process.cwd(), 'public', 'maps', 'templo-teste.json');
    const res = validarMapaCompleto(JSON.parse(fs.readFileSync(caminho, 'utf-8')));
    expect(res.mapa).toBeDefined();

    const exp1 = expandirMapa(res.mapa!);
    const exp2 = expandirMapa(res.mapa!);
    expect(exp1.tiles.length).toBe(36 * 28);
    expect(exp1.instancias).toEqual(exp2.instancias);
  });
});

describe('Segurança da API local do Vite', () => {
  const base = process.cwd();

  it('permite caminhos válidos em public/maps, data e pedidos', () => {
    expect(resolverCaminhoSeguro(base, 'public/maps/templo-teste.json')).toContain('templo-teste.json');
    expect(resolverCaminhoSeguro(base, 'data/personagens/heroi.json')).toContain('heroi.json');
    expect(resolverCaminhoSeguro(base, 'pedidos/pendentes/01-mapa.md')).toContain('01-mapa.md');
  });

  it('bloqueia path traversal e pastas fora das permitidas', () => {
    expect(() => resolverCaminhoSeguro(base, '../package.json')).toThrow();
    expect(() => resolverCaminhoSeguro(base, 'public/maps/../../src/App.tsx')).toThrow();
    expect(() => resolverCaminhoSeguro(base, 'src/App.tsx')).toThrow();
    expect(() => resolverCaminhoSeguro(base, 'public/assets/foto.png')).toThrow();
  });
});
