import { describe, expect, it } from 'vitest';
import type { MapaCompacto } from '../dados/schema-mapa';
import {
  filtrarIniciativaParaJogadores,
  filtrarMapaParaJogadores,
  OPCOES_VISAO_PADRAO,
} from './filtro-jogadores';
import {
  aplicarDanoSwade,
  calcularPenalidadeSwade,
  compararCartas,
  criarBaralhoSwade,
  rolarCorridaSwade,
  rolarTesteSwade,
} from './swade-utils';

function mapaComSegredos(): MapaCompacto {
  return {
    versao: 1,
    id: 'teste-segredos',
    nome: 'Sala Secreta',
    grupo: 'Sessão',
    largura: 20,
    altura: 20,
    ambiente: { luz: 'lua', cor: '#b8cde0', nevoa: 0.2, clima: 'limpo' },
    base: 'pedra',
    areas: [],
    linhas: [],
    objetos: [
      { id: 'bau-visivel', prefab: 'bau', x: 2, y: 2, rot: 0, escala: 1, estado: 'intacto', pv: 20, notas: 'Nota secreta' },
      { id: 'armadilha-oculta', prefab: 'cranio', x: 3, y: 3, rot: 0, escala: 1, estado: 'intacto', pv: 5, notas: '', oculto: true },
      { id: 'altar-neblina', prefab: 'altar', x: 12, y: 12, rot: 0, escala: 1, estado: 'intacto', pv: 50, notas: '' },
    ],
    espalhar: [],
    tokens: [
      { id: 'heroi', nome: 'Kaito', x: 2, y: 3, faccao: 'aliado', oculto: false },
      { id: 'oni-oculto', nome: 'Oni Emboscada', x: 4, y: 4, faccao: 'inimigo', oculto: true },
      { id: 'oni-neblina', nome: 'Oni na Sala', x: 12, y: 13, faccao: 'inimigo', oculto: false },
    ],
    entrada: [2, 2],
    marcadores: [
      { x: 2, y: 2, titulo: 'Entrada', nota: 'Visível', secreto: false },
      { x: 5, y: 5, titulo: 'Armadilha', nota: 'Só mestre', secreto: true },
    ],
    neblina: [{ x: 10, y: 10, l: 6, a: 6, revelada: false }],
  };
}

describe('Filtro de Visão dos Jogadores (segurança)', () => {
  it('remove tokens ocultos, objetos ocultos, marcadores secretos e tudo sob neblina', () => {
    const filtrado = filtrarMapaParaJogadores(mapaComSegredos(), OPCOES_VISAO_PADRAO);

    expect(filtrado.tokens.map((t) => t.id)).toEqual(['heroi']);
    expect(filtrado.objetos.map((o) => o.id)).toEqual(['bau-visivel']);
    expect(filtrado.objetos[0].notas).toBe('');
    expect(filtrado.marcadores.map((m) => m.titulo)).toEqual(['Entrada']);
  });

  it('revela conteúdo da sala quando a área de neblina é marcada como revelada', () => {
    const mapa = mapaComSegredos();
    mapa.neblina[0].revelada = true;
    const filtrado = filtrarMapaParaJogadores(mapa, OPCOES_VISAO_PADRAO);

    expect(filtrado.tokens.map((t) => t.id)).toEqual(['heroi', 'oni-neblina']);
    expect(filtrado.objetos.map((o) => o.id)).toEqual(['bau-visivel', 'altar-neblina']);
  });

  it('filtra iniciativa da TV removendo inimigos ocultos e tokens sob neblina', () => {
    const mapa = mapaComSegredos();
    const deck = criarBaralhoSwade();
    const entradas = [
      { id: 'heroi', nome: 'Kaito', oculto: false, carta: deck[0] },
      { id: 'oni-oculto', nome: 'Oni Emboscada', oculto: true, carta: deck[1] },
      { id: 'oni-neblina', nome: 'Oni na Sala', oculto: false, carta: deck[2] },
    ];
    const tv = filtrarIniciativaParaJogadores(entradas, mapa, OPCOES_VISAO_PADRAO, 'heroi');
    expect(tv.entradas.map((e) => e.id)).toEqual(['heroi']);
    expect(tv.turnoAtualId).toBe('heroi');
  });
});

describe('Utilitários SWADE (Baralho e Rolador)', () => {
  it('cria baralho de 54 cartas com 2 Curingas no topo da ordenação', () => {
    const baralho = criarBaralhoSwade();
    expect(baralho.length).toBe(54);
    const ordenadas = [...baralho].sort(compararCartas);
    expect(ordenadas[0].ehCuringa).toBe(true);
    expect(ordenadas[1].ehCuringa).toBe(true);
    expect(ordenadas[2].valor).toBe(14); // Ás de espadas
  });

  it('explode o dado quando tira o valor máximo e calcula ampliações', () => {
    // RNG determinístico: tira 6 (max d6 -> explode), depois 4 -> total 10; dado selvagem tira 2
    const seq = [0.99, 0.55, 0.2];
    let i = 0;
    const res = rolarTesteSwade(6, 0, true, () => seq[i++] ?? 0.5);

    expect(res.rolagensPrincipal).toEqual([6, 4]);
    expect(res.totalPrincipal).toBe(10);
    expect(res.sucesso).toBe(true);
    expect(res.ampliacoes).toBe(1);
    expect(res.falhaCritica).toBe(false);
  });

  it('aplica regra de dano SWADE: Abalado, ampliação = ferimento, já Abalado = +1 ferimento, Extra vs Selvagem', () => {
    const selvagem = {
      cartaSelvagem: true,
      resistencia: 6,
      ferimentos: 0,
      fadiga: 0,
      abalado: false,
      incapacitado: false,
      bennies: 3,
    };

    // Dano 5 < 6: sem efeito
    let r = aplicarDanoSwade(selvagem, 5);
    expect(r.proximo.abalado).toBe(false);
    expect(r.proximo.ferimentos).toBe(0);

    // Dano 6 >= 6 (0 ampliações): fica Abalado, 0 ferimentos
    r = aplicarDanoSwade(selvagem, 6);
    expect(r.proximo.abalado).toBe(true);
    expect(r.proximo.ferimentos).toBe(0);

    // Já Abalado + dano 7 (sem ampliação): +1 ferimento
    r = aplicarDanoSwade(r.proximo, 7);
    expect(r.proximo.ferimentos).toBe(1);
    expect(r.proximo.incapacitado).toBe(false);
    expect(calcularPenalidadeSwade(r.proximo)).toBe(-1);

    // Mais 3 ferimentos (total 4 > 3): Carta Selvagem fica Incapacitada
    r = aplicarDanoSwade(r.proximo, 18); // (18-6)/4 = 3 ampliações -> 4 ferimentos
    expect(r.proximo.incapacitado).toBe(true);

    // Extra com 1 ferimento já fica Incapacitado
    const extra = { ...selvagem, cartaSelvagem: false };
    const rExtra = aplicarDanoSwade(extra, 10); // 1 ampliação = 1 ferimento
    expect(rExtra.proximo.incapacitado).toBe(true);
  });

  it('calcula corrida SWADE como 6 + d6', () => {
    const c = rolarCorridaSwade(() => 0.5); // d6 = 4
    expect(c.base).toBe(6);
    expect(c.dadoCorrida).toBe(4);
    expect(c.total).toBe(10);
  });
});
