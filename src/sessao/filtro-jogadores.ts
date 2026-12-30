import type { MapaCompacto } from '../dados/schema-mapa';
import { pecaPermitidaPorViolencia } from '../dados/catalogo';
import type { CartaBaralho } from './swade-utils';

export interface OpcoesVisaoJogadores {
  mostrarNomes: boolean;
  mostrarPv: boolean;
  mostrarMarcadores: boolean;
  mostrarObjetos: boolean;
  mostrarTokens: boolean;
  telaPreta: boolean;
  congelado: boolean;
}

export interface CameraJogadores {
  centro: [number, number];
  zoom: number;
  passoGiro: number;
}

export interface EntradaIniciativaTv {
  id: string;
  nome: string;
  carta: CartaBaralho;
}

export interface IniciativaTvPacote {
  visivel: boolean;
  turnoAtualId: string | null;
  entradas: EntradaIniciativaTv[];
}

export interface PacoteSincronizacaoTV {
  mapa: MapaCompacto | null;
  opcoes: OpcoesVisaoJogadores;
  camera: CameraJogadores;
  anguloLuz: number;
  iniciativa?: IniciativaTvPacote;
  timestamp: number;
}

export const OPCOES_VISAO_PADRAO: OpcoesVisaoJogadores = {
  mostrarNomes: true,
  mostrarPv: false,
  mostrarMarcadores: true,
  mostrarObjetos: true,
  mostrarTokens: true,
  telaPreta: false,
  congelado: false,
};

export function pontoSobNeblina(x: number, y: number, neblina: MapaCompacto['neblina']): boolean {
  for (const area of neblina) {
    if (area.revelada) continue;
    if (x >= area.x && x < area.x + area.l && y >= area.y && y < area.y + area.a) {
      return true;
    }
  }
  return false;
}

/**
 * Remove qualquer elemento oculto, secreto ou coberto por neblina antes de exibir
 * na Visão dos Jogadores ou enviar via BroadcastChannel para a janela da TV.
 */
export function filtrarMapaParaJogadores(
  mapa: MapaCompacto,
  opcoes: OpcoesVisaoJogadores,
): MapaCompacto {
  const nivelViolencia = mapa.ambiente.violencia ?? 'moderado';
  const objetosVisiveis = opcoes.mostrarObjetos
    ? mapa.objetos
        .filter(
          (o) =>
            !o.oculto &&
            !pontoSobNeblina(o.x, o.y, mapa.neblina) &&
            pecaPermitidaPorViolencia(o.prefab, nivelViolencia),
        )
        .map((o) => ({
          ...o,
          notas: '',
          pv: opcoes.mostrarPv ? o.pv : 1,
        }))
    : [];

  const tokensVisiveis = opcoes.mostrarTokens
    ? mapa.tokens
        .filter((t) => !t.oculto && !pontoSobNeblina(t.x, t.y, mapa.neblina))
        .map((t) => ({
          ...t,
          nome: opcoes.mostrarNomes ? t.nome : '',
        }))
    : [];

  const marcadoresVisiveis = opcoes.mostrarMarcadores
    ? mapa.marcadores.filter((m) => !m.secreto && !pontoSobNeblina(m.x, m.y, mapa.neblina))
    : [];

  return {
    ...mapa,
    objetos: objetosVisiveis,
    tokens: tokensVisiveis,
    marcadores: marcadoresVisiveis,
  };
}

/**
 * Filtra as cartas de iniciativa para a janela da TV:
 * inimigos/tokens ocultos ou sob neblina NUNCA são enviados.
 */
export function filtrarIniciativaParaJogadores(
  entradas: Array<{ id: string; nome: string; oculto?: boolean; carta: CartaBaralho }>,
  mapa: MapaCompacto,
  opcoes: OpcoesVisaoJogadores,
  turnoAtualId: string | null,
): IniciativaTvPacote {
  if (!opcoes.mostrarTokens) {
    return { visivel: false, turnoAtualId: null, entradas: [] };
  }

  const mapaTokens = new Map(mapa.tokens.map((t) => [t.id, t]));
  const filtradas: EntradaIniciativaTv[] = [];

  for (const e of entradas) {
    const tok = mapaTokens.get(e.id);
    if (e.oculto) continue;
    if (tok && (tok.oculto || pontoSobNeblina(tok.x, tok.y, mapa.neblina))) continue;

    filtradas.push({
      id: e.id,
      nome: opcoes.mostrarNomes ? e.nome : 'Combatente',
      carta: e.carta,
    });
  }

  const turnoVisivel =
    turnoAtualId && filtradas.some((f) => f.id === turnoAtualId) ? turnoAtualId : null;

  return {
    visivel: filtradas.length > 0,
    turnoAtualId: turnoVisivel,
    entradas: filtradas,
  };
}
