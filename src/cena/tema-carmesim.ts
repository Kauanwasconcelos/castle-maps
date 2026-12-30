import * as THREE from 'three';

export const INTENSIDADE_CARMESIM_PADRAO = 70;

export const PALETA_CARMESIM = {
  // Neutros (0% carmesim)
  ceuNeutro: '#141922',
  sombraNeutra: '#252a36',
  luaNeutra: '#dbe9f8',
  rimNeutro: '#8aa2c0',

  // Carmesim (100% carmesim)
  ceuCarmesim: '#29101a',
  sombraVinho: '#260d17',
  luaRosada: '#f5dce3',
  rimCarmesim: '#e64558',

  // Destaques fixos da estética
  douradoEnvelhecido: '#cfa84e',
  lanternaAmbar: '#ffb84d',
  aguaEscura: '#172533',
  aguaReflexoVermelho: '#701826',
  abismoFundo: '#120409',
  abismoBrilho: '#6b0d1e',
  pedraTint: '#59484e',
  madeiraTint: '#6b423b',
} as const;

export interface TemaCarmesimResolvido {
  fator: number; // 0..1
  ceuNevoa: string;
  sombraChao: string;
  luaPrincipal: string;
  luzBorda: string;
  intensidadeBorda: number;
  aguaCor: string;
  aguaEmissivo: string;
  aguaEmissivoInt: number;
  abismoCor: string;
  abismoEmissivo: string;
  abismoEmissivoInt: number;
  lanternaAmbar: string;
  douradoEnvelhecido: string;
}

export function lerpCorHex(corA: string, corB: string, t: number): string {
  const c1 = new THREE.Color(corA);
  const c2 = new THREE.Color(corB);
  c1.lerp(c2, THREE.MathUtils.clamp(t, 0, 1));
  return `#${c1.getHexString()}`;
}

export function resolverTemaCarmesim(intensidadePct = INTENSIDADE_CARMESIM_PADRAO): TemaCarmesimResolvido {
  const fator = THREE.MathUtils.clamp(intensidadePct, 0, 100) / 100;

  return {
    fator,
    ceuNevoa: lerpCorHex(PALETA_CARMESIM.ceuNeutro, PALETA_CARMESIM.ceuCarmesim, fator),
    sombraChao: lerpCorHex(PALETA_CARMESIM.sombraNeutra, PALETA_CARMESIM.sombraVinho, fator),
    luaPrincipal: lerpCorHex(PALETA_CARMESIM.luaNeutra, PALETA_CARMESIM.luaRosada, fator),
    luzBorda: lerpCorHex(PALETA_CARMESIM.rimNeutro, PALETA_CARMESIM.rimCarmesim, fator),
    intensidadeBorda: 0.35 + fator * 0.95,
    aguaCor: lerpCorHex('#1d4c63', PALETA_CARMESIM.aguaEscura, fator * 0.85),
    aguaEmissivo: PALETA_CARMESIM.aguaReflexoVermelho,
    aguaEmissivoInt: fator * 0.5,
    abismoCor: PALETA_CARMESIM.abismoFundo,
    abismoEmissivo: PALETA_CARMESIM.abismoBrilho,
    abismoEmissivoInt: 0.16 + fator * 0.36,
    lanternaAmbar: PALETA_CARMESIM.lanternaAmbar,
    douradoEnvelhecido: PALETA_CARMESIM.douradoEnvelhecido,
  };
}

/**
 * Aplica leve tom avermelhado apenas a pedra e madeira escuras, preservando
 * distinção entre tipos de terreno, personagens e objetos em sala iluminada.
 */
export function corTerrenoComTema(tipo: string, corBase: string, intensidadePct = INTENSIDADE_CARMESIM_PADRAO): string {
  const fator = THREE.MathUtils.clamp(intensidadePct, 0, 100) / 100;
  if (fator <= 0.01) return corBase;

  if (tipo === 'pedra') return lerpCorHex(corBase, PALETA_CARMESIM.pedraTint, fator * 0.45);
  if (tipo === 'madeira') return lerpCorHex(corBase, PALETA_CARMESIM.madeiraTint, fator * 0.4);
  if (tipo === 'agua') return lerpCorHex(corBase, PALETA_CARMESIM.aguaEscura, fator * 0.75);
  return corBase;
}
