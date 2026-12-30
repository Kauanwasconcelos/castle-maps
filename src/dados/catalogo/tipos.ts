export type CategoriaCatalogo = 'terreno' | 'construcao' | 'objeto' | 'natureza-horror';

export type CoberturaTipo = 'nenhuma' | 'leve' | 'media' | 'pesada' | 'total';

export interface AparenciaEstados {
  intacto: string;
  danificado: string;
  destruido: string;
}

export interface DefinicaoTerreno {
  id: string;
  nome: string;
  categoria: 'terreno';
  corBase: string;
  pv: number;
  resistencia: number;
  bloqueiaMovimento: boolean;
  bloqueiaVisao: boolean;
  terrenoDificil: boolean;
  cobertura: CoberturaTipo;
  emiteLuz?: boolean;
  animado?: boolean;
  aparencia: AparenciaEstados;
}

export type NivelViolencia = 'nenhum' | 'moderado' | 'intenso';

export interface DefinicaoPeca {
  id: string;
  nome: string;
  categoria: Exclude<CategoriaCatalogo, 'terreno'>;
  tamanho: [number, number, number]; // [largura, profundidade, altura] em tiles
  corBase: string;
  pv: number;
  resistencia: number;
  bloqueiaMovimento: boolean;
  bloqueiaVisao: boolean;
  cobertura: CoberturaTipo;
  emiteLuz?: boolean;
  ehFigurante?: boolean;
  tagViolencia?: Exclude<NivelViolencia, 'nenhum'>;
  aparencia: AparenciaEstados;
}
