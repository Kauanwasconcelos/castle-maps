import { create } from 'zustand';
import {
  carregarBibliotecaPersonagens,
  salvarBibliotecaPersonagens,
  type PersonagemBiblioteca,
} from '../dados/personagens';

interface EstadoPersonagens {
  personagens: PersonagemBiblioteca[];
  carregado: boolean;
  carregar: () => Promise<void>;
  criar: (dados: Omit<PersonagemBiblioteca, 'id'>) => Promise<PersonagemBiblioteca>;
  editar: (id: string, patch: Partial<Omit<PersonagemBiblioteca, 'id'>>) => Promise<void>;
  duplicar: (id: string) => Promise<void>;
  excluir: (id: string) => Promise<void>;
}

export const usePersonagensStore = create<EstadoPersonagens>((set, get) => ({
  personagens: [],
  carregado: false,

  carregar: async () => {
    const lista = await carregarBibliotecaPersonagens();
    set({ personagens: lista, carregado: true });
  },

  criar: async (dados) => {
    const novo: PersonagemBiblioteca = {
      ...dados,
      id: `pers-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    };
    const atualizada = [...get().personagens, novo];
    await salvarBibliotecaPersonagens(atualizada);
    set({ personagens: atualizada });
    return novo;
  },

  editar: async (id, patch) => {
    const atualizada = get().personagens.map((p) => (p.id === id ? { ...p, ...patch } : p));
    await salvarBibliotecaPersonagens(atualizada);
    set({ personagens: atualizada });
  },

  duplicar: async (id) => {
    const orig = get().personagens.find((p) => p.id === id);
    if (!orig) return;
    const copia: PersonagemBiblioteca = {
      ...structuredClone(orig),
      id: `pers-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      nome: `${orig.nome} (Cópia)`,
    };
    const atualizada = [...get().personagens, copia];
    await salvarBibliotecaPersonagens(atualizada);
    set({ personagens: atualizada });
  },

  excluir: async (id) => {
    const atualizada = get().personagens.filter((p) => p.id !== id);
    await salvarBibliotecaPersonagens(atualizada);
    set({ personagens: atualizada });
  },
}));
