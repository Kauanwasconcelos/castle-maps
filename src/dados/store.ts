import { create } from 'zustand';
import {
  carregarMapasLocais,
  criarMapaLocal,
  excluirMapaParaLixeira,
  restaurarMapaOriginal,
  salvarMapaComBackup,
  slugSeguro,
  type MapaComArquivo,
} from './api-local';
import type { MapaCompacto } from './schema-mapa';

interface EstadoApp {
  mapas: MapaComArquivo[];
  mapaAtivoArquivo: string | null;
  carregando: boolean;
  erro: string | null;
  carregarMapas: () => Promise<void>;
  selecionarMapa: (arquivo: string | null) => void;
  criarMapa: (dados: {
    nome: string;
    grupo: string;
    largura: number;
    altura: number;
    base: string;
    luz: MapaCompacto['ambiente']['luz'];
    clima: MapaCompacto['ambiente']['clima'];
  }) => Promise<MapaComArquivo>;
  renomearMapa: (arquivo: string, novoNome: string) => Promise<void>;
  alterarGrupoMapa: (arquivo: string, novoGrupo: string) => Promise<void>;
  duplicarMapa: (arquivo: string) => Promise<void>;
  excluirMapa: (arquivo: string) => Promise<void>;
  restaurarOriginal: (arquivo: string) => Promise<void>;
  atualizarMapaEmMemoria: (arquivo: string, mapa: MapaCompacto) => void;
}

export const useAppStore = create<EstadoApp>((set, get) => ({
  mapas: [],
  mapaAtivoArquivo: null,
  carregando: false,
  erro: null,

  carregarMapas: async () => {
    set({ carregando: true, erro: null });
    try {
      const mapas = await carregarMapasLocais();
      set({ mapas, carregando: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erro ao carregar mapas locais.';
      set({ erro: msg, carregando: false });
    }
  },

  selecionarMapa: (arquivo) => set({ mapaAtivoArquivo: arquivo }),

  criarMapa: async ({ nome, grupo, largura, altura, base, luz, clima }) => {
    const idBase = slugSeguro(nome);
    const id = `${idBase}-${Date.now().toString(36).slice(-4)}`;
    const novo: MapaCompacto = {
      versao: 1,
      id,
      nome: nome.trim(),
      grupo: grupo.trim() || 'Geral',
      largura,
      altura,
      ambiente: {
        luz,
        cor: luz === 'lua' ? '#ebd0d8' : luz === 'sol' ? '#fff2db' : '#c99ba8',
        nevoa: 0.2,
        clima,
        intensidadeCarmesim: 70,
      },
      base,
      areas: [],
      linhas: [],
      objetos: [],
      espalhar: [],
      tokens: [],
      entrada: [Math.floor(largura / 2), Math.floor(altura / 2)],
      marcadores: [],
      neblina: [],
    };
    const criado = await criarMapaLocal(novo);
    set((s) => ({ mapas: [...s.mapas, criado] }));
    return criado;
  },

  renomearMapa: async (arquivo, novoNome) => {
    const item = get().mapas.find((m) => m.arquivo === arquivo);
    if (!item || !novoNome.trim()) return;
    const atualizado: MapaCompacto = { ...item.mapa, nome: novoNome.trim() };
    await salvarMapaComBackup(arquivo, atualizado);
    set((s) => ({
      mapas: s.mapas.map((m) => (m.arquivo === arquivo ? { ...m, mapa: atualizado } : m)),
    }));
  },

  alterarGrupoMapa: async (arquivo, novoGrupo) => {
    const item = get().mapas.find((m) => m.arquivo === arquivo);
    if (!item || !novoGrupo.trim()) return;
    const atualizado: MapaCompacto = { ...item.mapa, grupo: novoGrupo.trim() };
    await salvarMapaComBackup(arquivo, atualizado);
    set((s) => ({
      mapas: s.mapas.map((m) => (m.arquivo === arquivo ? { ...m, mapa: atualizado } : m)),
    }));
  },

  duplicarMapa: async (arquivo) => {
    const item = get().mapas.find((m) => m.arquivo === arquivo);
    if (!item) return;
    const sufixo = Date.now().toString(36).slice(-4);
    const copia: MapaCompacto = {
      ...structuredClone(item.mapa),
      id: `${item.mapa.id}-copia-${sufixo}`,
      nome: `${item.mapa.nome} (Cópia)`,
    };
    const criado = await criarMapaLocal(copia);
    set((s) => ({ mapas: [...s.mapas, criado] }));
  },

  excluirMapa: async (arquivo) => {
    const item = get().mapas.find((m) => m.arquivo === arquivo);
    if (!item) return;
    await excluirMapaParaLixeira(item);
    set((s) => ({
      mapas: s.mapas.filter((m) => m.arquivo !== arquivo),
      mapaAtivoArquivo: s.mapaAtivoArquivo === arquivo ? null : s.mapaAtivoArquivo,
    }));
  },

  restaurarOriginal: async (arquivo) => {
    const restaurado = await restaurarMapaOriginal(arquivo);
    set((s) => ({
      mapas: s.mapas.map((m) => (m.arquivo === arquivo ? { ...m, mapa: restaurado } : m)),
    }));
  },

  atualizarMapaEmMemoria: (arquivo, mapa) =>
    set((s) => ({
      mapas: s.mapas.map((m) => (m.arquivo === arquivo ? { ...m, mapa } : m)),
    })),
}));
