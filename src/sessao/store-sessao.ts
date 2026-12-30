import { create } from 'zustand';
import type { MapaCompacto } from '../dados/schema-mapa';
import { lerArquivoJson, salvarArquivoJson } from '../dados/api-local';
import {
  filtrarIniciativaParaJogadores,
  filtrarMapaParaJogadores,
  OPCOES_VISAO_PADRAO,
  type CameraJogadores,
  type OpcoesVisaoJogadores,
  type PacoteSincronizacaoTV,
} from './filtro-jogadores';
import {
  aplicarDanoSwade,
  compararCartas,
  criarBaralhoSwade,
  rolarTesteSwade,
  type CartaBaralho,
  type EstadoCombateSwade,
  type LadosDado,
  type ResultadoRolagemSwade,
} from './swade-utils';

export type ModoApp = 'editor' | 'jogo';
export type FerramentaSessao = 'nenhuma' | 'regua' | 'neblina-cobrir' | 'neblina-revelar';

export type StatusSwadeToken = EstadoCombateSwade;

export interface EntradaIniciativa {
  id: string;
  nome: string;
  faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe';
  oculto?: boolean;
  carta: CartaBaralho;
}

interface SnapshotIniciativa {
  baralho: CartaBaralho[];
  curingaNaRodada: boolean;
  avisoIniciativa: string | null;
  iniciativa: EntradaIniciativa[];
  turnoAtualIdx: number;
  statusSwade: Record<string, StatusSwadeToken>;
}

export type TipoGatilho = 'porta' | 'portao' | 'ponte' | 'alavanca' | 'armadilha' | 'passagem' | 'luz';
export type AcaoGatilho = 'revelar-area' | 'destruir-objeto' | 'revelar-token' | 'mudar-luz' | 'tocar-alerta';

export interface GatilhoInterativo {
  id: string;
  mapaId: string;
  nome: string;
  tipo: TipoGatilho;
  acao: AcaoGatilho;
  alvoId: string; // ID de objeto, token, índice de neblina ou tipo de luz
  ativo: boolean;
}

export const CANAL_TV_NOME = 'castle-maps-tv';

interface EstadoSessao {
  modo: ModoApp;
  previaJogadores: boolean;
  opcoesVisao: OpcoesVisaoJogadores;
  cameraTv: CameraJogadores;
  ferramentaSessao: FerramentaSessao;
  regua: { de: [number, number]; ate: [number, number] } | null;

  baralho: CartaBaralho[];
  curingaNaRodada: boolean;
  avisoIniciativa: string | null;
  iniciativa: EntradaIniciativa[];
  turnoAtualIdx: number;
  historicoIniciativa: SnapshotIniciativa[];
  baralho3DAberto: boolean;
  mudoBaralho: boolean;
  statusSwade: Record<string, StatusSwadeToken>;
  historicoRolagens: ResultadoRolagemSwade[];

  gatilhos: GatilhoInterativo[];
  ultimoPacoteTv: PacoteSincronizacaoTV | null;

  setModo: (m: ModoApp) => void;
  setPreviaJogadores: (v: boolean) => void;
  setOpcoesVisao: (patch: Partial<OpcoesVisaoJogadores>) => void;
  setCameraTv: (patch: Partial<CameraJogadores>) => void;
  setFerramentaSessao: (f: FerramentaSessao) => void;
  setRegua: (r: { de: [number, number]; ate: [number, number] } | null) => void;
  setBaralho3DAberto: (v: boolean) => void;
  setMudoBaralho: (v: boolean) => void;

  embaralharBaralho: () => void;
  sortearIniciativa: (
    participantes: Array<{
      id: string;
      nome: string;
      faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe';
      oculto?: boolean;
    }>,
  ) => void;
  avancarTurno: () => void;
  selecionarTurno: (idx: number) => void;
  darCartaExtra: (participanteId: string) => CartaBaralho | null;
  descartarEntradaIniciativa: (participanteId: string) => void;
  novaRodadaIniciativa: () => void;
  desfazerIniciativa: () => void;
  obterStatusSwade: (tokenId: string, faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe') => StatusSwadeToken;
  atualizarStatusSwade: (
    tokenId: string,
    patch: Partial<StatusSwadeToken>,
    faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe',
  ) => void;
  aplicarDanoToken: (
    tokenId: string,
    dano: number,
    faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe',
  ) => string;
  recuperarAbaladoToken: (
    tokenId: string,
    dadoEspirito: LadosDado,
    faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe',
  ) => string;
  rolarSwade: (dado: LadosDado, mod: number, selvagem: boolean) => ResultadoRolagemSwade;

  carregarGatilhos: () => Promise<void>;
  adicionarGatilho: (g: Omit<GatilhoInterativo, 'id' | 'ativo'>) => Promise<void>;
  removerGatilho: (id: string) => Promise<void>;

  publicarParaTV: (mapa: MapaCompacto, anguloLuz: number, forcar?: boolean) => void;
}

const CAMINHO_GATILHOS = 'data/campanha/gatilhos.json';

function obterCanal(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel(CANAL_TV_NOME);
}

function statusPadraoPara(faccao?: 'aliado' | 'inimigo' | 'neutro' | 'chefe'): StatusSwadeToken {
  const cartaSelvagem = faccao === 'aliado' || faccao === 'chefe';
  return {
    cartaSelvagem,
    resistencia: 5,
    ferimentos: 0,
    fadiga: 0,
    abalado: false,
    incapacitado: false,
    bennies: cartaSelvagem ? 3 : 0,
  };
}

export const useSessaoStore = create<EstadoSessao>((set, get) => ({
  modo: 'editor',
  previaJogadores: false,
  opcoesVisao: { ...OPCOES_VISAO_PADRAO },
  cameraTv: { centro: [18, 14], zoom: 34, passoGiro: 0 },
  ferramentaSessao: 'nenhuma',
  regua: null,

  baralho: criarBaralhoSwade(),
  curingaNaRodada: false,
  avisoIniciativa: null,
  iniciativa: [],
  turnoAtualIdx: -1,
  historicoIniciativa: [],
  baralho3DAberto: false,
  mudoBaralho: false,
  statusSwade: {},
  historicoRolagens: [],

  gatilhos: [],
  ultimoPacoteTv: null,

  setModo: (modo) =>
    set({
      modo,
      previaJogadores: modo === 'editor' ? false : get().previaJogadores,
      ferramentaSessao: modo === 'editor' ? 'nenhuma' : get().ferramentaSessao,
    }),

  setPreviaJogadores: (previaJogadores) => set({ previaJogadores }),

  setOpcoesVisao: (patch) =>
    set((s) => ({ opcoesVisao: { ...s.opcoesVisao, ...patch } })),

  setCameraTv: (patch) =>
    set((s) => ({ cameraTv: { ...s.cameraTv, ...patch } })),

  setFerramentaSessao: (ferramentaSessao) =>
    set({ ferramentaSessao, regua: ferramentaSessao === 'regua' ? get().regua : null }),

  setRegua: (regua) => set({ regua }),
  setBaralho3DAberto: (baralho3DAberto) => set({ baralho3DAberto }),
  setMudoBaralho: (mudoBaralho) => set({ mudoBaralho }),

  embaralharBaralho: () => {
    const s = get();
    const snap: SnapshotIniciativa = {
      baralho: s.baralho,
      curingaNaRodada: s.curingaNaRodada,
      avisoIniciativa: s.avisoIniciativa,
      iniciativa: s.iniciativa,
      turnoAtualIdx: s.turnoAtualIdx,
      statusSwade: structuredClone(s.statusSwade),
    };
    set({
      baralho: criarBaralhoSwade(),
      curingaNaRodada: false,
      avisoIniciativa: 'Baralho embaralhado (54 cartas).',
      iniciativa: [],
      turnoAtualIdx: -1,
      historicoIniciativa: [...s.historicoIniciativa, snap].slice(-40),
    });
  },

  sortearIniciativa: (participantes) => {
    const s = get();
    const snap: SnapshotIniciativa = {
      baralho: s.baralho,
      curingaNaRodada: s.curingaNaRodada,
      avisoIniciativa: s.avisoIniciativa,
      iniciativa: s.iniciativa,
      turnoAtualIdx: s.turnoAtualIdx,
      statusSwade: structuredClone(s.statusSwade),
    };
    const { curingaNaRodada, statusSwade } = s;
    let deck = curingaNaRodada ? criarBaralhoSwade() : [...s.baralho];
    if (deck.length < participantes.length) deck = criarBaralhoSwade();

    const entradas: EntradaIniciativa[] = [];
    for (const p of participantes) {
      const carta = deck.pop();
      if (carta) {
        entradas.push({ id: p.id, nome: p.nome, faccao: p.faccao, oculto: p.oculto, carta });
      }
    }
    entradas.sort((a, b) => compararCartas(a.carta, b.carta));

    const curingas = entradas.filter((e) => e.carta.ehCuringa);
    const novoStatus = { ...statusSwade };
    let aviso: string | null = curingaNaRodada ? 'Baralho reembaralhado (Curinga na rodada anterior).' : null;

    if (curingas.length > 0) {
      const ladosPremiados = new Set(curingas.map((c) => c.faccao ?? 'aliado'));
      for (const p of participantes) {
        const lado = p.faccao ?? 'aliado';
        if (ladosPremiados.has(lado)) {
          const st = novoStatus[p.id] ?? statusPadraoPara(p.faccao);
          novoStatus[p.id] = { ...st, bennies: st.bennies + 1 };
        }
      }
      aviso = 'Curinga! +2 em testes e dano, +1 Benny para todo o lado; baralho será reembaralhado na próxima rodada.';
    }

    set({
      baralho: deck,
      curingaNaRodada: curingas.length > 0,
      avisoIniciativa: aviso,
      iniciativa: entradas,
      turnoAtualIdx: entradas.length > 0 ? 0 : -1,
      statusSwade: novoStatus,
      historicoIniciativa: [...s.historicoIniciativa, snap].slice(-40),
    });
  },

  avancarTurno: () => {
    const { iniciativa, turnoAtualIdx } = get();
    if (iniciativa.length === 0) return;
    set({ turnoAtualIdx: (turnoAtualIdx + 1) % iniciativa.length });
  },

  selecionarTurno: (idx) => {
    const { iniciativa } = get();
    if (idx < 0 || idx >= iniciativa.length) return;
    set({ turnoAtualIdx: idx });
  },

  darCartaExtra: (participanteId) => {
    const s = get();
    const alvo = s.iniciativa.find((e) => e.id === participanteId);
    if (!alvo) return null;
    const snap: SnapshotIniciativa = {
      baralho: s.baralho,
      curingaNaRodada: s.curingaNaRodada,
      avisoIniciativa: s.avisoIniciativa,
      iniciativa: s.iniciativa,
      turnoAtualIdx: s.turnoAtualIdx,
      statusSwade: structuredClone(s.statusSwade),
    };
    let deck = [...s.baralho];
    if (deck.length === 0) deck = criarBaralhoSwade();
    const nova = deck.pop()!;
    const melhor = compararCartas(nova, alvo.carta) < 0 ? nova : alvo.carta;
    const atualizadas = s.iniciativa
      .map((e) => (e.id === participanteId ? { ...e, carta: melhor } : e))
      .sort((a, b) => compararCartas(a.carta, b.carta));

    const saiuCuringa = s.curingaNaRodada || nova.ehCuringa;
    const novoStatus = { ...s.statusSwade };
    if (nova.ehCuringa) {
      const lado = alvo.faccao ?? 'aliado';
      for (const e of atualizadas) {
        if ((e.faccao ?? 'aliado') === lado) {
          const st = novoStatus[e.id] ?? statusPadraoPara(e.faccao);
          novoStatus[e.id] = { ...st, bennies: st.bennies + 1 };
        }
      }
    }

    set({
      baralho: deck,
      curingaNaRodada: saiuCuringa,
      iniciativa: atualizadas,
      statusSwade: novoStatus,
      avisoIniciativa: nova.ehCuringa
        ? `Carta extra de ${alvo.nome}: ${nova.rotulo} (Curinga! +1 Benny p/ o lado)`
        : `Carta extra de ${alvo.nome}: ${nova.rotulo} (ficou com ${melhor.rotulo})`,
      historicoIniciativa: [...s.historicoIniciativa, snap].slice(-40),
    });
    return nova;
  },

  descartarEntradaIniciativa: (participanteId) => {
    const s = get();
    if (!s.iniciativa.some((e) => e.id === participanteId)) return;
    const snap: SnapshotIniciativa = {
      baralho: s.baralho,
      curingaNaRodada: s.curingaNaRodada,
      avisoIniciativa: s.avisoIniciativa,
      iniciativa: s.iniciativa,
      turnoAtualIdx: s.turnoAtualIdx,
      statusSwade: structuredClone(s.statusSwade),
    };
    const restantes = s.iniciativa.filter((e) => e.id !== participanteId);
    set({
      iniciativa: restantes,
      turnoAtualIdx: restantes.length === 0 ? -1 : Math.min(s.turnoAtualIdx, restantes.length - 1),
      historicoIniciativa: [...s.historicoIniciativa, snap].slice(-40),
    });
  },

  novaRodadaIniciativa: () => {
    const s = get();
    const snap: SnapshotIniciativa = {
      baralho: s.baralho,
      curingaNaRodada: s.curingaNaRodada,
      avisoIniciativa: s.avisoIniciativa,
      iniciativa: s.iniciativa,
      turnoAtualIdx: s.turnoAtualIdx,
      statusSwade: structuredClone(s.statusSwade),
    };
    const reembaralhar = s.curingaNaRodada;
    set({
      baralho: reembaralhar ? criarBaralhoSwade() : s.baralho,
      curingaNaRodada: false,
      iniciativa: [],
      turnoAtualIdx: -1,
      avisoIniciativa: reembaralhar
        ? 'Nova rodada: baralho reembaralhado após Curinga (54 cartas).'
        : `Nova rodada iniciada (${s.baralho.length} cartas restantes).`,
      historicoIniciativa: [...s.historicoIniciativa, snap].slice(-40),
    });
  },

  desfazerIniciativa: () => {
    const s = get();
    if (s.historicoIniciativa.length === 0) return;
    const anterior = s.historicoIniciativa[s.historicoIniciativa.length - 1];
    set({
      ...anterior,
      historicoIniciativa: s.historicoIniciativa.slice(0, -1),
    });
  },

  obterStatusSwade: (tokenId, faccao) => get().statusSwade[tokenId] ?? statusPadraoPara(faccao),

  atualizarStatusSwade: (tokenId, patch, faccao) =>
    set((s) => {
      const atual = s.statusSwade[tokenId] ?? statusPadraoPara(faccao);
      const prox = { ...atual, ...patch };
      const maxF = prox.cartaSelvagem ? 3 : 0;
      prox.incapacitado = prox.ferimentos > maxF || prox.fadiga >= 3;
      return {
        statusSwade: { ...s.statusSwade, [tokenId]: prox },
      };
    }),

  aplicarDanoToken: (tokenId, dano, faccao) => {
    const atual = get().statusSwade[tokenId] ?? statusPadraoPara(faccao);
    const res = aplicarDanoSwade(atual, dano);
    set((s) => ({ statusSwade: { ...s.statusSwade, [tokenId]: res.proximo } }));
    return res.resumo;
  },

  recuperarAbaladoToken: (tokenId, dadoEspirito, faccao) => {
    const atual = get().statusSwade[tokenId] ?? statusPadraoPara(faccao);
    const pen = -(Math.min(3, atual.ferimentos) + Math.min(2, atual.fadiga));
    const rol = get().rolarSwade(dadoEspirito, pen, atual.cartaSelvagem);
    if (rol.sucesso) {
      set((s) => ({
        statusSwade: { ...s.statusSwade, [tokenId]: { ...atual, abalado: false } },
      }));
      return `Espírito (${rol.resultadoFinal}): recuperou-se de Abalado!`;
    }
    return `Espírito (${rol.resultadoFinal}): continua Abalado.`;
  },

  rolarSwade: (dado, mod, selvagem) => {
    const res = rolarTesteSwade(dado, mod, selvagem);
    set((s) => ({ historicoRolagens: [res, ...s.historicoRolagens].slice(0, 12) }));
    return res;
  },

  carregarGatilhos: async () => {
    try {
      const lista = await lerArquivoJson<GatilhoInterativo[]>(CAMINHO_GATILHOS);
      set({ gatilhos: Array.isArray(lista) ? lista : [] });
    } catch {
      set({ gatilhos: [] });
    }
  },

  adicionarGatilho: async (g) => {
    const novo: GatilhoInterativo = {
      ...g,
      id: `gat-${Date.now().toString(36)}`,
      ativo: false,
    };
    const lista = [...get().gatilhos, novo];
    await salvarArquivoJson(CAMINHO_GATILHOS, lista);
    set({ gatilhos: lista });
  },

  removerGatilho: async (id) => {
    const lista = get().gatilhos.filter((g) => g.id !== id);
    await salvarArquivoJson(CAMINHO_GATILHOS, lista);
    set({ gatilhos: lista });
  },

  publicarParaTV: (mapa, anguloLuz, forcar = false) => {
    const { opcoesVisao, cameraTv, ultimoPacoteTv, iniciativa, turnoAtualIdx } = get();
    if (opcoesVisao.congelado && !forcar) {
      if (ultimoPacoteTv) {
        const ch = obterCanal();
        ch?.postMessage({ tipo: 'estado-tv', pacote: { ...ultimoPacoteTv, opcoes: opcoesVisao } });
        ch?.close();
      }
      return;
    }

    const filtrado = filtrarMapaParaJogadores(mapa, opcoesVisao);
    const turnoId =
      turnoAtualIdx >= 0 && turnoAtualIdx < iniciativa.length ? iniciativa[turnoAtualIdx].id : null;
    const iniciativaTv = filtrarIniciativaParaJogadores(iniciativa, mapa, opcoesVisao, turnoId);

    const pacote: PacoteSincronizacaoTV = {
      mapa: filtrado,
      opcoes: opcoesVisao,
      camera: cameraTv,
      anguloLuz,
      iniciativa: iniciativaTv,
      timestamp: Date.now(),
    };
    set({ ultimoPacoteTv: pacote });
    const ch = obterCanal();
    ch?.postMessage({ tipo: 'estado-tv', pacote });
    ch?.close();
  },
}));
