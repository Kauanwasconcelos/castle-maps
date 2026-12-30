import { lazy, Suspense, useEffect, useState } from 'react';
import { useEditorStore } from '../../editor/store-editor';
import { useSessaoStore } from '../store-sessao';
import type { QualidadeCena } from '../../cena/IluminacaoCena';
import {
  tocarSomAlavanca,
  tocarSomCarta,
  tocarSomCuringa,
  tocarSomEmbaralhar,
} from './sons-steampunk';

const CenaBaralhoLazy = lazy(() =>
  import('./CenaBaralhoSteampunk').then((m) => ({ default: m.CenaBaralhoSteampunk })),
);

interface PropsPainelBaralho3D {
  qualidade: QualidadeCena;
}

export function PainelBaralho3D({ qualidade }: PropsPainelBaralho3D) {
  const mapa = useEditorStore((s) => s.mapa);
  const {
    baralho,
    iniciativa,
    turnoAtualIdx,
    avisoIniciativa,
    curingaNaRodada,
    historicoIniciativa,
    mudoBaralho,
    setBaralho3DAberto,
    setMudoBaralho,
    embaralharBaralho,
    sortearIniciativa,
    avancarTurno,
    selecionarTurno,
    darCartaExtra,
    descartarEntradaIniciativa,
    novaRodadaIniciativa,
    desfazerIniciativa,
  } = useSessaoStore();

  const [recolhido, setRecolhido] = useState(false);
  const [pulsoEmbaralhar, setPulsoEmbaralhar] = useState(0);
  const [pulsoCuringa, setPulsoCuringa] = useState(0);

  useEffect(() => {
    if (curingaNaRodada) {
      setPulsoCuringa((n) => n + 1);
      tocarSomCuringa(mudoBaralho);
    }
  }, [curingaNaRodada, mudoBaralho]);

  const participantes = () => {
    const tokens = mapa?.tokens ?? [];
    if (tokens.length > 0) {
      return tokens.map((t) => ({
        id: t.id,
        nome: t.nome,
        faccao: t.faccao,
        oculto: t.oculto,
      }));
    }
    return [
      { id: 'p1', nome: 'Grupo', faccao: 'aliado' as const, oculto: false },
      { id: 'p2', nome: 'Inimigos', faccao: 'inimigo' as const, oculto: false },
    ];
  };

  const handleEmbaralhar = () => {
    setPulsoEmbaralhar((n) => n + 1);
    tocarSomAlavanca(mudoBaralho);
    tocarSomEmbaralhar(mudoBaralho);
    embaralharBaralho();
  };

  const handleDistribuir = () => {
    tocarSomCarta(mudoBaralho);
    sortearIniciativa(participantes());
  };

  const entradaAtiva =
    turnoAtualIdx >= 0 && turnoAtualIdx < iniciativa.length ? iniciativa[turnoAtualIdx] : null;

  return (
    <>
      {recolhido && (
        <div className="baralho3d-barra-recolhida">
          <strong>Baralho 3D ({baralho.length}/54)</strong>
          {entradaAtiva && (
            <span className="meta">
              Turno: {entradaAtiva.nome} ({entradaAtiva.carta.rotulo})
            </span>
          )}
          <button className="btn-hud" onClick={() => setRecolhido(false)}>
            Expandir
          </button>
          <button className="btn-x" onClick={() => setBaralho3DAberto(false)} title="Fechar">
            ×
          </button>
        </div>
      )}

      <section
        className="baralho3d-painel"
        aria-label="Baralho 3D Steampunk de Iniciativa"
        style={{ display: recolhido ? 'none' : 'flex' }}
      >
      <div className="baralho3d-topo">
        <div className="hud-grupo">
          <strong style={{ color: 'var(--dourado)' }}>
            Baralho Steampunk SWADE ({baralho.length}/54)
          </strong>
          {avisoIniciativa && <span className="meta">{avisoIniciativa}</span>}
        </div>
        <div className="hud-grupo">
          <button
            className="btn-hud"
            onClick={() => setMudoBaralho(!mudoBaralho)}
            title="Alternar som mecânico"
          >
            {mudoBaralho ? 'Mudo' : 'Som: On'}
          </button>
          <button className="btn-hud" onClick={() => setRecolhido(true)}>
            Recolher
          </button>
          <button className="btn-x" onClick={() => setBaralho3DAberto(false)} title="Fechar">
            ×
          </button>
        </div>
      </div>

      <div className="baralho3d-canvas">
        <Suspense fallback={<div className="baralho3d-carregando">Carregando mesa steampunk...</div>}>
          <CenaBaralhoLazy
            entradas={iniciativa}
            turnoAtualIdx={turnoAtualIdx}
            cartasRestantes={baralho.length}
            qualidade={qualidade}
            pausado={recolhido}
            pulsoEmbaralhar={pulsoEmbaralhar}
            pulsoCuringa={pulsoCuringa}
            onPuxarAlavanca={handleEmbaralhar}
            onClicarBaralho={handleDistribuir}
            onClicarCarta={(idx) => {
              tocarSomCarta(mudoBaralho);
              selecionarTurno(idx);
            }}
          />
        </Suspense>
      </div>

      <div className="baralho3d-controles">
        <button className="btn-hud" onClick={handleEmbaralhar}>
          Alavanca (Embaralhar)
        </button>
        <button className="btn" onClick={handleDistribuir}>
          Distribuir
        </button>
        <button
          className="btn-hud"
          disabled={iniciativa.length === 0}
          onClick={() => {
            tocarSomCarta(mudoBaralho);
            avancarTurno();
          }}
        >
          Avançar Turno
        </button>
        <button
          className="btn-hud"
          disabled={!entradaAtiva}
          onClick={() => {
            if (!entradaAtiva) return;
            tocarSomCarta(mudoBaralho);
            const nova = darCartaExtra(entradaAtiva.id);
            if (nova?.ehCuringa) {
              setPulsoCuringa((n) => n + 1);
              tocarSomCuringa(mudoBaralho);
            }
          }}
        >
          Carta Extra
        </button>
        <button
          className="btn-hud btn-perigo"
          disabled={!entradaAtiva}
          onClick={() => {
            if (!entradaAtiva) return;
            descartarEntradaIniciativa(entradaAtiva.id);
          }}
        >
          Descartar
        </button>
        <button
          className="btn-hud"
          disabled={historicoIniciativa.length === 0}
          onClick={desfazerIniciativa}
        >
          Desfazer
        </button>
        <button
          className="btn-hud"
          onClick={() => {
            if (curingaNaRodada) {
              setPulsoEmbaralhar((n) => n + 1);
              tocarSomAlavanca(mudoBaralho);
            }
            novaRodadaIniciativa();
          }}
        >
          Nova Rodada
        </button>
      </div>
      </section>
    </>
  );
}
