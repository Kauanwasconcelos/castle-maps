import { useEditorStore } from '../editor/store-editor';
import { useSessaoStore } from './store-sessao';

export function AbaVisaoJogadores() {
  const { mapa, aplicarMutacao, alternarOcultoToken, atualizarObjeto } = useEditorStore();
  const {
    previaJogadores,
    opcoesVisao,
    cameraTv,
    ferramentaSessao,
    setPreviaJogadores,
    setOpcoesVisao,
    setCameraTv,
    setFerramentaSessao,
  } = useSessaoStore();

  if (!mapa) return null;

  const abrirJanelaTv = () => {
    window.open(`${window.location.origin}/?tv=1`, 'castle-maps-tv', 'width=1280,height=720');
  };

  const revelarTudo = () => {
    aplicarMutacao((m) => ({
      ...m,
      neblina: m.neblina.map((n) => ({ ...n, revelada: true })),
    }));
  };

  const alternarAreaNeblina = (idx: number) => {
    aplicarMutacao((m) => {
      if (m.neblina[idx]) m.neblina[idx].revelada = !m.neblina[idx].revelada;
      return m;
    });
  };

  return (
    <div className="painel-corpo">
      <div className="grade-acoes">
        <button className="btn" onClick={abrirJanelaTv}>
          Abrir TV
        </button>
        <button
          className={`btn-ferramenta ${previaJogadores ? 'ativa' : ''}`}
          onClick={() => setPreviaJogadores(!previaJogadores)}
        >
          {previaJogadores ? 'Sair Prévia' : 'Prévia Jog.'}
        </button>
        <button
          className={`btn-ferramenta ${opcoesVisao.congelado ? 'ativa' : ''}`}
          onClick={() => setOpcoesVisao({ congelado: !opcoesVisao.congelado })}
        >
          {opcoesVisao.congelado ? 'Descongelar' : 'Congelar'}
        </button>
        <button
          className={`btn-ferramenta ${opcoesVisao.telaPreta ? 'ativa' : ''}`}
          onClick={() => setOpcoesVisao({ telaPreta: !opcoesVisao.telaPreta })}
        >
          {opcoesVisao.telaPreta ? 'Tirar Preta' : 'Tela Preta'}
        </button>
      </div>

      <button className="btn-hud" onClick={revelarTudo}>
        Revelar Toda Neblina
      </button>

      <div className="painel-secao">
        <strong>Ferramentas de Mesa</strong>
        <div className="grade-acoes">
          <button
            className={`btn-ferramenta ${ferramentaSessao === 'regua' ? 'ativa' : ''}`}
            onClick={() => setFerramentaSessao(ferramentaSessao === 'regua' ? 'nenhuma' : 'regua')}
          >
            Régua
          </button>
          <button
            className={`btn-ferramenta ${ferramentaSessao === 'neblina-cobrir' ? 'ativa' : ''}`}
            onClick={() =>
              setFerramentaSessao(
                ferramentaSessao === 'neblina-cobrir' ? 'nenhuma' : 'neblina-cobrir',
              )
            }
          >
            Cobrir Nebl.
          </button>
          <button
            className={`btn-ferramenta ${ferramentaSessao === 'neblina-revelar' ? 'ativa' : ''}`}
            onClick={() =>
              setFerramentaSessao(
                ferramentaSessao === 'neblina-revelar' ? 'nenhuma' : 'neblina-revelar',
              )
            }
          >
            Revelar Nebl.
          </button>
        </div>
      </div>

      <div className="form-props">
        <strong>Visibilidade (Jogadores)</strong>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={opcoesVisao.mostrarTokens}
            onChange={(e) => setOpcoesVisao({ mostrarTokens: e.target.checked })}
          />
          Mostrar tokens
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={opcoesVisao.mostrarNomes}
            onChange={(e) => setOpcoesVisao({ mostrarNomes: e.target.checked })}
          />
          Mostrar nomes
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={opcoesVisao.mostrarObjetos}
            onChange={(e) => setOpcoesVisao({ mostrarObjetos: e.target.checked })}
          />
          Mostrar objetos
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={opcoesVisao.mostrarPv}
            onChange={(e) => setOpcoesVisao({ mostrarPv: e.target.checked })}
          />
          Mostrar PV
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={opcoesVisao.mostrarMarcadores}
            onChange={(e) => setOpcoesVisao({ mostrarMarcadores: e.target.checked })}
          />
          Mostrar marcadores públicos
        </label>
      </div>

      <div className="painel-secao">
        <strong>Câmera da TV</strong>
        <div className="grade-acoes">
          <button
            className="btn-hud"
            onClick={() => setCameraTv({ centro: [cameraTv.centro[0] - 2, cameraTv.centro[1]] })}
          >
            ← TV
          </button>
          <button
            className="btn-hud"
            onClick={() => setCameraTv({ centro: [cameraTv.centro[0] + 2, cameraTv.centro[1]] })}
          >
            TV →
          </button>
          <button
            className="btn-hud"
            onClick={() => setCameraTv({ centro: [cameraTv.centro[0], cameraTv.centro[1] - 2] })}
          >
            ↑ TV
          </button>
          <button
            className="btn-hud"
            onClick={() => setCameraTv({ centro: [cameraTv.centro[0], cameraTv.centro[1] + 2] })}
          >
            ↓ TV
          </button>
          <button className="btn-hud" onClick={() => setCameraTv({ zoom: Math.min(80, cameraTv.zoom + 6) })}>
            Zoom +
          </button>
          <button className="btn-hud" onClick={() => setCameraTv({ zoom: Math.max(14, cameraTv.zoom - 6) })}>
            Zoom −
          </button>
          <button className="btn-hud" onClick={() => setCameraTv({ passoGiro: cameraTv.passoGiro + 1 })}>
            Girar 90°
          </button>
          <button
            className="btn-hud"
            onClick={() => setCameraTv({ centro: [mapa.largura / 2, mapa.altura / 2], zoom: 34 })}
          >
            Reset TV
          </button>
        </div>
      </div>

      <div className="painel-secao">
        <strong>Salas / Neblina ({mapa.neblina.length})</strong>
        {mapa.neblina.map((n, i) => (
          <button key={i} className="btn-hud" onClick={() => alternarAreaNeblina(i)}>
            Sala {i + 1} ({n.x},{n.y} {n.l}×{n.a}): {n.revelada ? 'Revelada' : 'Oculta'}
          </button>
        ))}
      </div>

      {mapa.tokens.length > 0 && (
        <div className="painel-secao">
          <strong>Tokens ({mapa.tokens.length})</strong>
          {mapa.tokens.map((t) => (
            <button key={t.id} className="btn-hud" onClick={() => alternarOcultoToken(t.id)}>
              {t.nome}: {t.oculto ? 'Oculto' : 'Visível'}
            </button>
          ))}
        </div>
      )}

      {mapa.objetos.length > 0 && (
        <div className="painel-secao">
          <strong>Objetos Ocultáveis</strong>
          {mapa.objetos.slice(0, 8).map((o) => (
            <button
              key={o.id}
              className="btn-hud"
              onClick={() => atualizarObjeto(o.id, { oculto: !o.oculto })}
            >
              {o.prefab} ({o.x},{o.y}): {o.oculto ? 'Oculto' : 'Visível'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
