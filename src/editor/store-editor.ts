import { create } from 'zustand';
import type { MapaCompacto } from '../dados/schema-mapa';
import { ehPecaFigurante, MAPA_PECAS } from '../dados/catalogo';
import {
  carregarPrefabsCustom,
  salvarMapaComBackup,
  salvarPrefabsCustom,
  type PrefabCustom,
} from '../dados/api-local';
import { alterarNivelTile, baldeTerreno, pintarRetanguloTerreno } from './terreno-utils';
import {
  danificarObjetoPorId,
  destruirEmArea,
  destruirObjetoPorId,
  reconstruirObjetoPorId,
  repararObjetoPorId,
  restaurarCenaObjetos,
  type ConfigDestruicaoArea,
} from './destruicao-utils';
import type { PersonagemBiblioteca } from '../dados/personagens';

export type FerramentaEditor =
  | 'selecionar'
  | 'mover'
  | 'adicionar'
  | 'parede'
  | 'pincel'
  | 'retangulo'
  | 'balde'
  | 'borracha'
  | 'subir'
  | 'baixar'
  | 'marcador'
  | 'destruir-area';

export type ObjetoMapa = MapaCompacto['objetos'][number];
export type MarcadorMapa = MapaCompacto['marcadores'][number];

const MAX_HISTORICO = 200;

interface EstadoEditor {
  arquivo: string | null;
  mapa: MapaCompacto | null;
  passado: MapaCompacto[];
  futuro: MapaCompacto[];
  ferramenta: FerramentaEditor;
  terrenoAtivo: string;
  prefabAtivo: string;
  selecionados: string[];
  tokenSelecionadoId: string | null;
  configArea: ConfigDestruicaoArea;
  clipboard: ObjetoMapa[];
  prefabsCustom: PrefabCustom[];
  sujo: boolean;
  salvando: boolean;
  ultimoSalvo: string | null;
  erroSalvar: string | null;

  iniciarEdicao: (arquivo: string, mapa: MapaCompacto) => void;
  setFerramenta: (f: FerramentaEditor) => void;
  setTerrenoAtivo: (id: string) => void;
  setPrefabAtivo: (id: string) => void;
  selecionar: (ids: string[], acumular?: boolean) => void;
  selecionarNaCaixa: (x0: number, y0: number, x1: number, y1: number) => void;

  aplicarMutacao: (fn: (m: MapaCompacto) => MapaCompacto) => void;
  desfazer: () => void;
  refazer: () => void;
  salvarAgora: () => Promise<void>;

  adicionarObjeto: (x: number, y: number, prefabOverride?: string) => string | null;
  adicionarLinhaParede: (de: [number, number], ate: [number, number]) => void;
  moverSelecionados: (dx: number, dy: number) => void;
  definirPosicaoObjeto: (id: string, x: number, y: number) => void;
  girarSelecionados: (radDelta: number) => void;
  escalarSelecionados: (fator: number) => void;
  atualizarObjeto: (id: string, patch: Partial<ObjetoMapa>) => void;
  duplicarSelecionados: () => void;
  copiarSelecionados: () => void;
  colarClipboard: () => void;
  alternarTravaSelecionados: () => void;
  agruparSelecionados: (nomeGrupo: string) => void;
  removerSelecionados: () => void;

  pintarTerreno: (x0: number, y0: number, x1: number, y1: number) => void;
  aplicarBalde: (x: number, y: number) => void;
  apagarTerreno: (x: number, y: number) => void;
  alterarAltura: (x: number, y: number, delta: number) => void;

  adicionarMarcador: (x: number, y: number, titulo: string) => void;
  atualizarMarcador: (idx: number, patch: Partial<MarcadorMapa>) => void;
  removerMarcador: (idx: number) => void;

  carregarCustom: () => Promise<void>;
  criarPrefabCustomDasSelecoes: (nome: string) => Promise<void>;
  importarPngComoPrefab: (nome: string, pngUrl: string) => Promise<void>;
  excluirPrefabCustom: (id: string) => Promise<void>;

  setConfigArea: (patch: Partial<ConfigDestruicaoArea>) => void;
  danificarSelecionados: (dano: number, ignorarResistencia?: boolean) => void;
  destruirSelecionados: () => void;
  repararSelecionados: (curaPv: number) => void;
  reconstruirSelecionados: () => void;
  aplicarDestruicaoArea: (x: number, y: number, anguloRad?: number) => void;
  restaurarCena: () => void;

  selecionarToken: (id: string | null) => void;
  colocarTokenNoMapa: (p: PersonagemBiblioteca, x?: number, y?: number) => void;
  moverToken: (id: string, dx: number, dy: number) => void;
  alternarOcultoToken: (id: string) => void;
  removerToken: (id: string) => void;

  definirOcultoFigurantes: (oculto: boolean) => void;
  removerTodosFigurantes: () => void;
}

function novoIdObjeto(prefab: string): string {
  return `${prefab}-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
}

export const useEditorStore = create<EstadoEditor>((set, get) => ({
  arquivo: null,
  mapa: null,
  passado: [],
  futuro: [],
  ferramenta: 'selecionar',
  terrenoAtivo: 'pedra',
  prefabAtivo: 'lanterna',
  selecionados: [],
  tokenSelecionadoId: null,
  configArea: {
    forma: 'circulo',
    raio: 3,
    dano: 30,
    ignorarResistencia: false,
    reacaoEmCadeia: true,
    destruirChao: false,
  },
  clipboard: [],
  prefabsCustom: [],
  sujo: false,
  salvando: false,
  ultimoSalvo: null,
  erroSalvar: null,

  iniciarEdicao: (arquivo, mapa) =>
    set({
      arquivo,
      mapa: structuredClone(mapa),
      passado: [],
      futuro: [],
      selecionados: [],
      sujo: false,
      erroSalvar: null,
    }),

  setFerramenta: (ferramenta) => set({ ferramenta }),
  setTerrenoAtivo: (terrenoAtivo) => set({ terrenoAtivo }),
  setPrefabAtivo: (prefabAtivo) => set({ prefabAtivo }),

  selecionar: (ids, acumular = false) =>
    set((s) => {
      if (!acumular) return { selecionados: ids };
      const conjunto = new Set(s.selecionados);
      for (const id of ids) {
        if (conjunto.has(id)) conjunto.delete(id);
        else conjunto.add(id);
      }
      return { selecionados: Array.from(conjunto) };
    }),

  selecionarNaCaixa: (x0, y0, x1, y1) => {
    const mapa = get().mapa;
    if (!mapa) return;
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const minY = Math.min(y0, y1);
    const maxY = Math.max(y0, y1);
    const ids = mapa.objetos
      .filter((o) => o.x >= minX && o.x <= maxX && o.y >= minY && o.y <= maxY)
      .map((o) => o.id);
    set({ selecionados: ids });
  },

  aplicarMutacao: (fn) => {
    const { mapa, passado } = get();
    if (!mapa) return;
    const proximo = fn(structuredClone(mapa));
    if (proximo === mapa) return;
    const novoPassado = [...passado, mapa].slice(-MAX_HISTORICO);
    set({ mapa: proximo, passado: novoPassado, futuro: [], sujo: true, erroSalvar: null });
  },

  desfazer: () => {
    const { mapa, passado, futuro } = get();
    if (!mapa || passado.length === 0) return;
    const anterior = passado[passado.length - 1];
    set({
      mapa: anterior,
      passado: passado.slice(0, -1),
      futuro: [mapa, ...futuro].slice(0, MAX_HISTORICO),
      sujo: true,
    });
  },

  refazer: () => {
    const { mapa, passado, futuro } = get();
    if (!mapa || futuro.length === 0) return;
    const proximo = futuro[0];
    set({
      mapa: proximo,
      passado: [...passado, mapa].slice(-MAX_HISTORICO),
      futuro: futuro.slice(1),
      sujo: true,
    });
  },

  salvarAgora: async () => {
    const { arquivo, mapa, salvando } = get();
    if (!arquivo || !mapa || salvando) return;
    set({ salvando: true, erroSalvar: null });
    try {
      await salvarMapaComBackup(arquivo, mapa);
      const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      set({ salvando: false, sujo: false, ultimoSalvo: hora });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro ao salvar mapa.';
      set({ salvando: false, erroSalvar: msg });
    }
  },

  adicionarObjeto: (x, y, prefabOverride) => {
    const { mapa, prefabAtivo, prefabsCustom, aplicarMutacao } = get();
    if (!mapa) return null;
    const cx = Math.max(0, Math.min(mapa.largura - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(mapa.altura - 1, Math.round(y)));
    const escolhido = prefabOverride ?? prefabAtivo;
    const custom = prefabsCustom.find((c) => c.id === escolhido);

    if (custom?.tipo === 'composto' && custom.partes && custom.partes.length > 0) {
      const novosIds: string[] = [];
      aplicarMutacao((m) => {
        for (const p of custom.partes!) {
          const id = novoIdObjeto(p.prefab);
          novosIds.push(id);
          m.objetos.push({
            id,
            prefab: p.prefab,
            x: Math.max(0, Math.min(m.largura - 1, cx + p.dx)),
            y: Math.max(0, Math.min(m.altura - 1, cy + p.dy)),
            rot: p.rot,
            escala: p.escala,
            estado: 'intacto',
            pv: MAPA_PECAS.get(p.prefab)?.pv ?? 20,
            notas: `Peça própria: ${custom.nome}`,
            grupo: custom.nome,
          });
        }
        return m;
      });
      set({ selecionados: novosIds });
      return novosIds[0] ?? null;
    }

    const prefabReal = MAPA_PECAS.has(escolhido) ? escolhido : 'pedestal';
    const id = novoIdObjeto(prefabReal);
    aplicarMutacao((m) => {
      m.objetos.push({
        id,
        prefab: prefabReal,
        x: cx,
        y: cy,
        rot: 0,
        escala: 1,
        estado: 'intacto',
        pv: MAPA_PECAS.get(prefabReal)?.pv ?? 20,
        notas: custom?.pngUrl ? `png:${custom.pngUrl}` : '',
      });
      return m;
    });
    set({ selecionados: [id] });
    return id;
  },

  adicionarLinhaParede: (de, ate) => {
    const { prefabAtivo, aplicarMutacao } = get();
    const prefabLinha = prefabAtivo === 'muralha' || prefabAtivo === 'parede' ? prefabAtivo : 'parede';
    aplicarMutacao((m) => {
      m.linhas.push({
        prefab: prefabLinha,
        de: [
          Math.max(0, Math.min(m.largura - 1, Math.round(de[0]))),
          Math.max(0, Math.min(m.altura - 1, Math.round(de[1]))),
        ],
        ate: [
          Math.max(0, Math.min(m.largura - 1, Math.round(ate[0]))),
          Math.max(0, Math.min(m.altura - 1, Math.round(ate[1]))),
        ],
      });
      return m;
    });
  },

  moverSelecionados: (dx, dy) => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (selecionados.includes(o.id) && !o.travado) {
          o.x = Math.max(0, Math.min(m.largura - 1, Number((o.x + dx).toFixed(2))));
          o.y = Math.max(0, Math.min(m.altura - 1, Number((o.y + dy).toFixed(2))));
        }
      }
      return m;
    });
  },

  definirPosicaoObjeto: (id, x, y) => {
    get().aplicarMutacao((m) => {
      const obj = m.objetos.find((o) => o.id === id);
      if (obj && !obj.travado) {
        obj.x = Math.max(0, Math.min(m.largura - 1, Math.round(x)));
        obj.y = Math.max(0, Math.min(m.altura - 1, Math.round(y)));
      }
      return m;
    });
  },

  girarSelecionados: (radDelta) => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (selecionados.includes(o.id) && !o.travado) {
          o.rot = Number(((o.rot + radDelta) % (Math.PI * 2)).toFixed(3));
        }
      }
      return m;
    });
  },

  escalarSelecionados: (fator) => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (selecionados.includes(o.id) && !o.travado) {
          o.escala = Math.max(0.25, Math.min(5, Number((o.escala * fator).toFixed(2))));
        }
      }
      return m;
    });
  },

  atualizarObjeto: (id, patch) => {
    get().aplicarMutacao((m) => {
      const obj = m.objetos.find((o) => o.id === id);
      if (obj) Object.assign(obj, patch);
      return m;
    });
  },

  duplicarSelecionados: () => {
    const { mapa, selecionados, aplicarMutacao } = get();
    if (!mapa || selecionados.length === 0) return;
    const novosIds: string[] = [];
    aplicarMutacao((m) => {
      const originais = m.objetos.filter((o) => selecionados.includes(o.id));
      for (const o of originais) {
        const id = novoIdObjeto(o.prefab);
        novosIds.push(id);
        m.objetos.push({
          ...structuredClone(o),
          id,
          x: Math.min(m.largura - 1, o.x + 1),
          y: Math.min(m.altura - 1, o.y + 1),
          travado: false,
        });
      }
      return m;
    });
    set({ selecionados: novosIds });
  },

  copiarSelecionados: () => {
    const { mapa, selecionados } = get();
    if (!mapa || selecionados.length === 0) return;
    const copiados = mapa.objetos.filter((o) => selecionados.includes(o.id)).map((o) => structuredClone(o));
    set({ clipboard: copiados });
  },

  colarClipboard: () => {
    const { clipboard, aplicarMutacao } = get();
    if (clipboard.length === 0) return;
    const novosIds: string[] = [];
    aplicarMutacao((m) => {
      for (const o of clipboard) {
        const id = novoIdObjeto(o.prefab);
        novosIds.push(id);
        m.objetos.push({
          ...structuredClone(o),
          id,
          x: Math.min(m.largura - 1, o.x + 1),
          y: Math.min(m.altura - 1, o.y + 1),
          travado: false,
        });
      }
      return m;
    });
    set({ selecionados: novosIds });
  },

  alternarTravaSelecionados: () => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (selecionados.includes(o.id)) o.travado = !o.travado;
      }
      return m;
    });
  },

  agruparSelecionados: (nomeGrupo) => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (selecionados.includes(o.id)) o.grupo = nomeGrupo.trim() || undefined;
      }
      return m;
    });
  },

  removerSelecionados: () => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      m.objetos = m.objetos.filter((o) => !selecionados.includes(o.id) || o.travado);
      return m;
    });
    set({ selecionados: [] });
  },

  pintarTerreno: (x0, y0, x1, y1) => {
    const { terrenoAtivo, aplicarMutacao } = get();
    aplicarMutacao((m) => pintarRetanguloTerreno(m, x0, y0, x1, y1, terrenoAtivo));
  },

  aplicarBalde: (x, y) => {
    const { terrenoAtivo, aplicarMutacao } = get();
    aplicarMutacao((m) => baldeTerreno(m, x, y, terrenoAtivo));
  },

  apagarTerreno: (x, y) => {
    get().aplicarMutacao((m) => pintarRetanguloTerreno(m, x, y, x, y, m.base, 0));
  },

  alterarAltura: (x, y, delta) => {
    get().aplicarMutacao((m) => alterarNivelTile(m, x, y, delta));
  },

  adicionarMarcador: (x, y, titulo) => {
    get().aplicarMutacao((m) => {
      m.marcadores.push({
        x: Math.max(0, Math.min(m.largura - 1, Math.round(x))),
        y: Math.max(0, Math.min(m.altura - 1, Math.round(y))),
        titulo: titulo.trim() || 'Marcador',
        nota: '',
        secreto: true,
      });
      return m;
    });
  },

  atualizarMarcador: (idx, patch) => {
    get().aplicarMutacao((m) => {
      if (m.marcadores[idx]) Object.assign(m.marcadores[idx], patch);
      return m;
    });
  },

  removerMarcador: (idx) => {
    get().aplicarMutacao((m) => {
      m.marcadores.splice(idx, 1);
      return m;
    });
  },

  carregarCustom: async () => {
    const lista = await carregarPrefabsCustom();
    set({ prefabsCustom: lista });
  },

  criarPrefabCustomDasSelecoes: async (nome) => {
    const { mapa, selecionados, prefabsCustom } = get();
    if (!mapa || selecionados.length === 0 || !nome.trim()) return;
    const alvos = mapa.objetos.filter((o) => selecionados.includes(o.id));
    if (alvos.length === 0) return;
    const base = alvos[0];
    const novo: PrefabCustom = {
      id: `custom-${Date.now().toString(36)}`,
      nome: nome.trim(),
      tipo: 'composto',
      corBase: MAPA_PECAS.get(base.prefab)?.corBase ?? '#d4af37',
      partes: alvos.map((o) => ({
        prefab: o.prefab,
        dx: o.x - base.x,
        dy: o.y - base.y,
        rot: o.rot,
        escala: o.escala,
      })),
    };
    const atualizada = [...prefabsCustom, novo];
    await salvarPrefabsCustom(atualizada);
    set({ prefabsCustom: atualizada });
  },

  importarPngComoPrefab: async (nome, pngUrl) => {
    if (!nome.trim() || !pngUrl.trim()) return;
    const novo: PrefabCustom = {
      id: `png-${Date.now().toString(36)}`,
      nome: nome.trim(),
      tipo: 'png',
      corBase: '#d4af37',
      pngUrl: pngUrl.trim(),
    };
    const atualizada = [...get().prefabsCustom, novo];
    await salvarPrefabsCustom(atualizada);
    set({ prefabsCustom: atualizada });
  },

  excluirPrefabCustom: async (id) => {
    const atualizada = get().prefabsCustom.filter((p) => p.id !== id);
    await salvarPrefabsCustom(atualizada);
    set({ prefabsCustom: atualizada });
  },

  setConfigArea: (patch) => set((s) => ({ configArea: { ...s.configArea, ...patch } })),

  danificarSelecionados: (dano, ignorarResistencia = false) => {
    const { selecionados, configArea, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      let atual = m;
      for (const id of selecionados) {
        atual = danificarObjetoPorId(atual, id, dano, ignorarResistencia, configArea.reacaoEmCadeia);
      }
      return atual;
    });
  },

  destruirSelecionados: () => {
    const { selecionados, configArea, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      let atual = m;
      for (const id of selecionados) {
        atual = destruirObjetoPorId(atual, id, configArea.reacaoEmCadeia);
      }
      return atual;
    });
  },

  repararSelecionados: (curaPv) => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      let atual = m;
      for (const id of selecionados) atual = repararObjetoPorId(atual, id, curaPv);
      return atual;
    });
  },

  reconstruirSelecionados: () => {
    const { selecionados, aplicarMutacao } = get();
    if (selecionados.length === 0) return;
    aplicarMutacao((m) => {
      let atual = m;
      for (const id of selecionados) atual = reconstruirObjetoPorId(atual, id);
      return atual;
    });
  },

  aplicarDestruicaoArea: (x, y, anguloRad = 0) => {
    const { configArea, aplicarMutacao } = get();
    aplicarMutacao((m) => destruirEmArea(m, x, y, { ...configArea, anguloRad }));
  },

  restaurarCena: () => {
    get().aplicarMutacao((m) => restaurarCenaObjetos(m));
  },

  selecionarToken: (id) => set({ tokenSelecionadoId: id, selecionados: [] }),

  colocarTokenNoMapa: (p, x, y) => {
    const { mapa, aplicarMutacao } = get();
    if (!mapa) return;
    const tx = x ?? mapa.entrada[0];
    const ty = y ?? mapa.entrada[1];
    const id = `tok-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
    aplicarMutacao((m) => {
      m.tokens.push({
        id,
        personagemId: p.id,
        nome: p.nome,
        x: Math.max(0, Math.min(m.largura - 1, Math.round(tx))),
        y: Math.max(0, Math.min(m.altura - 1, Math.round(ty))),
        faccao: p.faccao,
        oculto: p.faccao === 'inimigo' || p.faccao === 'chefe',
        imagem: p.imagem,
      });
      return m;
    });
    set({ tokenSelecionadoId: id });
  },

  moverToken: (id, dx, dy) => {
    get().aplicarMutacao((m) => {
      const tok = m.tokens.find((t) => t.id === id);
      if (tok) {
        tok.x = Math.max(0, Math.min(m.largura - 1, Math.round(tok.x + dx)));
        tok.y = Math.max(0, Math.min(m.altura - 1, Math.round(tok.y + dy)));
      }
      return m;
    });
  },

  alternarOcultoToken: (id) => {
    get().aplicarMutacao((m) => {
      const tok = m.tokens.find((t) => t.id === id);
      if (tok) tok.oculto = !tok.oculto;
      return m;
    });
  },

  removerToken: (id) => {
    get().aplicarMutacao((m) => {
      m.tokens = m.tokens.filter((t) => t.id !== id);
      return m;
    });
    set((s) => ({ tokenSelecionadoId: s.tokenSelecionadoId === id ? null : s.tokenSelecionadoId }));
  },

  definirOcultoFigurantes: (oculto) => {
    get().aplicarMutacao((m) => {
      for (const o of m.objetos) {
        if (ehPecaFigurante(o.prefab)) o.oculto = oculto;
      }
      return m;
    });
  },

  removerTodosFigurantes: () => {
    get().aplicarMutacao((m) => {
      m.objetos = m.objetos.filter((o) => !ehPecaFigurante(o.prefab));
      return m;
    });
  },
}));
