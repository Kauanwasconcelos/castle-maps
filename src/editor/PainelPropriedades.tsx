import { useState } from 'react';
import { TODAS_PECAS } from '../dados/catalogo';
import { useEditorStore } from './store-editor';
import { ControlesDestruicao } from './ControlesDestruicao';
import { PainelPersonagens } from './PainelPersonagens';
import type { MapaCompacto } from '../dados/schema-mapa';

type AbaDir = 'objeto' | 'personagens' | 'mapa' | 'marcadores';

export function PainelPropriedades() {
  const [recolhido, setRecolhido] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [aba, setAba] = useState<AbaDir>('objeto');

  const {
    mapa,
    selecionados,
    clipboard,
    moverSelecionados,
    girarSelecionados,
    escalarSelecionados,
    atualizarObjeto,
    duplicarSelecionados,
    copiarSelecionados,
    colarClipboard,
    alternarTravaSelecionados,
    agruparSelecionados,
    removerSelecionados,
    aplicarMutacao,
    atualizarMarcador,
    removerMarcador,
    definirOcultoFigurantes,
    removerTodosFigurantes,
  } = useEditorStore();

  if (!mapa) return null;

  if (recolhido) {
    return (
      <aside className="painel-lateral direito recolhido">
        <button className="btn-hud" onClick={() => setRecolhido(false)} title="Abrir propriedades">
          «
        </button>
      </aside>
    );
  }

  const objUnico =
    selecionados.length === 1 ? mapa.objetos.find((o) => o.id === selecionados[0]) ?? null : null;

  return (
    <aside className="painel-lateral direito">
      <div className="painel-cabecalho">
        <strong>Propriedades</strong>
        <button className="btn-hud" onClick={() => setRecolhido(true)} title="Recolher">
          »
        </button>
      </div>

      <div className="abas-pequenas">
        <button className={`aba-btn ${aba === 'objeto' ? 'ativa' : ''}`} onClick={() => setAba('objeto')}>
          Objeto ({selecionados.length})
        </button>
        <button
          className={`aba-btn ${aba === 'personagens' ? 'ativa' : ''}`}
          onClick={() => setAba('personagens')}
        >
          Pers. ({mapa.tokens.length})
        </button>
        <button className={`aba-btn ${aba === 'mapa' ? 'ativa' : ''}`} onClick={() => setAba('mapa')}>
          Mapa
        </button>
        <button
          className={`aba-btn ${aba === 'marcadores' ? 'ativa' : ''}`}
          onClick={() => setAba('marcadores')}
        >
          Notas ({mapa.marcadores.length})
        </button>
      </div>

      {aba === 'personagens' && <PainelPersonagens />}

      {aba === 'objeto' && (
        <div className="painel-corpo">
          {selecionados.length === 0 ? (
            <div className="painel-vazio">
              <p className="meta">Nenhum objeto selecionado. Clique em uma peça no mapa.</p>
              {clipboard.length > 0 && (
                <button className="btn-hud" onClick={colarClipboard}>
                  Colar ({clipboard.length})
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grade-acoes">
                <button className="btn-hud" onClick={() => moverSelecionados(-1, 0)}>
                  ← X
                </button>
                <button className="btn-hud" onClick={() => moverSelecionados(1, 0)}>
                  X →
                </button>
                <button className="btn-hud" onClick={() => moverSelecionados(0, -1)}>
                  ↑ Y
                </button>
                <button className="btn-hud" onClick={() => moverSelecionados(0, 1)}>
                  Y ↓
                </button>
                <button className="btn-hud" onClick={() => girarSelecionados(-Math.PI / 4)}>
                  ↺ 45°
                </button>
                <button className="btn-hud" onClick={() => girarSelecionados(Math.PI / 4)}>
                  ↻ 45°
                </button>
                <button className="btn-hud" onClick={() => escalarSelecionados(0.9)}>
                  Esc −
                </button>
                <button className="btn-hud" onClick={() => escalarSelecionados(1.1)}>
                  Esc +
                </button>
                <button className="btn-hud" onClick={duplicarSelecionados}>
                  Duplicar
                </button>
                <button className="btn-hud" onClick={copiarSelecionados}>
                  Copiar
                </button>
                <button className="btn-hud" onClick={colarClipboard} disabled={clipboard.length === 0}>
                  Colar
                </button>
                <button className="btn-hud" onClick={alternarTravaSelecionados}>
                  Travar
                </button>
                <button
                  className="btn-hud"
                  onClick={() => {
                    const g = window.prompt('Nome do grupo para seleção:');
                    if (g !== null) agruparSelecionados(g);
                  }}
                >
                  Agrupar
                </button>
                <button className="btn-hud btn-perigo" onClick={removerSelecionados}>
                  Apagar
                </button>
              </div>

              {objUnico && (
                <div className="form-props">
                  <label>
                    Peça
                    <select
                      className="hud-select"
                      value={objUnico.prefab}
                      onChange={(e) => atualizarObjeto(objUnico.id, { prefab: e.target.value })}
                    >
                      {TODAS_PECAS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="linha-campos">
                    <label>
                      X
                      <input
                        className="campo campo-pequeno"
                        type="number"
                        step={0.5}
                        value={objUnico.x}
                        onChange={(e) => atualizarObjeto(objUnico.id, { x: Number(e.target.value) })}
                      />
                    </label>
                    <label>
                      Y
                      <input
                        className="campo campo-pequeno"
                        type="number"
                        step={0.5}
                        value={objUnico.y}
                        onChange={(e) => atualizarObjeto(objUnico.id, { y: Number(e.target.value) })}
                      />
                    </label>
                  </div>

                  <div className="linha-campos">
                    <label>
                      Escala
                      <input
                        className="campo campo-pequeno"
                        type="number"
                        step={0.1}
                        min={0.25}
                        max={5}
                        value={objUnico.escala}
                        onChange={(e) =>
                          atualizarObjeto(objUnico.id, { escala: Math.max(0.25, Number(e.target.value)) })
                        }
                      />
                    </label>
                    <label>
                      PV
                      <input
                        className="campo campo-pequeno"
                        type="number"
                        min={0}
                        value={objUnico.pv}
                        onChange={(e) =>
                          atualizarObjeto(objUnico.id, { pv: Math.max(0, Number(e.target.value)) })
                        }
                      />
                    </label>
                  </div>

                  <label>
                    Estado
                    <select
                      className="hud-select"
                      value={objUnico.estado}
                      onChange={(e) =>
                        atualizarObjeto(objUnico.id, {
                          estado: e.target.value as 'intacto' | 'danificado' | 'destruido',
                        })
                      }
                    >
                      <option value="intacto">Intacto</option>
                      <option value="danificado">Danificado</option>
                      <option value="destruido">Destruído</option>
                    </select>
                  </label>

                  <label>
                    Grupo
                    <input
                      className="campo campo-pequeno"
                      value={objUnico.grupo ?? ''}
                      onChange={(e) => atualizarObjeto(objUnico.id, { grupo: e.target.value || undefined })}
                    />
                  </label>

                  <label>
                    Notas
                    <textarea
                      className="campo campo-pequeno"
                      rows={2}
                      value={objUnico.notas}
                      onChange={(e) => atualizarObjeto(objUnico.id, { notas: e.target.value })}
                    />
                  </label>

                  <label className="check-linha">
                    <input
                      type="checkbox"
                      checked={Boolean(objUnico.travado)}
                      onChange={(e) => atualizarObjeto(objUnico.id, { travado: e.target.checked })}
                    />
                    Travado (protege contra mover/apagar)
                  </label>
                </div>
              )}
            </>
          )}
          <ControlesDestruicao />
        </div>
      )}

      {aba === 'mapa' && (
        <div className="painel-corpo form-props">
          <label>
            Nome
            <input
              className="campo campo-pequeno"
              value={mapa.nome}
              onChange={(e) =>
                aplicarMutacao((m) => ({ ...m, nome: e.target.value }))
              }
            />
          </label>
          <label>
            Grupo
            <input
              className="campo campo-pequeno"
              value={mapa.grupo}
              onChange={(e) =>
                aplicarMutacao((m) => ({ ...m, grupo: e.target.value }))
              }
            />
          </label>
          <label>
            Luz
            <select
              className="hud-select"
              value={mapa.ambiente.luz}
              onChange={(e) =>
                aplicarMutacao((m) => ({
                  ...m,
                  ambiente: { ...m.ambiente, luz: e.target.value as MapaCompacto['ambiente']['luz'] },
                }))
              }
            >
              <option value="lua">Lua</option>
              <option value="sol">Sol</option>
              <option value="crepusculo">Crepúsculo</option>
              <option value="eclipse">Eclipse</option>
              <option value="subterraneo">Subterrâneo</option>
            </select>
          </label>
          <label>
            Clima
            <select
              className="hud-select"
              value={mapa.ambiente.clima}
              onChange={(e) =>
                aplicarMutacao((m) => ({
                  ...m,
                  ambiente: {
                    ...m.ambiente,
                    clima: e.target.value as MapaCompacto['ambiente']['clima'],
                  },
                }))
              }
            >
              <option value="limpo">Limpo</option>
              <option value="petalas">Pétalas</option>
              <option value="cinzas">Cinzas</option>
              <option value="brasas">Brasas</option>
              <option value="chuva">Chuva</option>
              <option value="neve">Neve</option>
            </select>
          </label>
          <label>
            Névoa ({Math.round(mapa.ambiente.nevoa * 100)}%)
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={mapa.ambiente.nevoa}
              onChange={(e) =>
                aplicarMutacao((m) => ({
                  ...m,
                  ambiente: { ...m.ambiente, nevoa: Number(e.target.value) },
                }))
              }
            />
          </label>
          <label>
            Carmesim ({Math.round(mapa.ambiente.intensidadeCarmesim ?? 70)}%)
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={mapa.ambiente.intensidadeCarmesim ?? 70}
              onChange={(e) =>
                aplicarMutacao((m) => ({
                  ...m,
                  ambiente: { ...m.ambiente, intensidadeCarmesim: Number(e.target.value) },
                }))
              }
            />
          </label>
          <label>
            Violência (incl. TV)
            <select
              className="hud-select"
              value={mapa.ambiente.violencia ?? 'moderado'}
              onChange={(e) =>
                aplicarMutacao((m) => ({
                  ...m,
                  ambiente: {
                    ...m.ambiente,
                    violencia: e.target.value as 'nenhum' | 'moderado' | 'intenso',
                  },
                }))
              }
            >
              <option value="nenhum">Nenhum</option>
              <option value="moderado">Moderado</option>
              <option value="intenso">Intenso</option>
            </select>
          </label>
          <div className="painel-secao" style={{ borderTop: '1px solid var(--borda)', paddingTop: '0.45rem' }}>
            <strong style={{ fontSize: '0.78rem', color: 'var(--dourado)' }}>Figurantes em Grupo</strong>
            <div className="grade-acoes">
              <button className="btn-hud" onClick={() => definirOcultoFigurantes(true)}>
                Ocultar Todos
              </button>
              <button className="btn-hud" onClick={() => definirOcultoFigurantes(false)}>
                Mostrar Todos
              </button>
            </div>
            <button
              className="btn-hud btn-perigo"
              onClick={() => {
                if (window.confirm('Remover todos os figurantes (moradores, soldados, feridos e corvos)?')) {
                  removerTodosFigurantes();
                }
              }}
            >
              Remover Figurantes
            </button>
          </div>
        </div>
      )}

      {aba === 'marcadores' && (
        <div className="painel-corpo">
          {mapa.marcadores.length === 0 && (
            <p className="meta">Use a ferramenta "Marcador" e clique no mapa para adicionar.</p>
          )}
          {mapa.marcadores.map((mk, idx) => (
            <div key={idx} className="cartao-nota">
              <div className="painel-cabecalho">
                <input
                  className="campo campo-pequeno"
                  value={mk.titulo}
                  onChange={(e) => atualizarMarcador(idx, { titulo: e.target.value })}
                />
                <button className="btn-x" onClick={() => removerMarcador(idx)} title="Excluir marcador">
                  ×
                </button>
              </div>
              <textarea
                className="campo campo-pequeno"
                rows={2}
                value={mk.nota}
                onChange={(e) => atualizarMarcador(idx, { nota: e.target.value })}
              />
              <label className="check-linha">
                <input
                  type="checkbox"
                  checked={mk.secreto}
                  onChange={(e) => atualizarMarcador(idx, { secreto: e.target.checked })}
                />
                Secreto ({mk.x}, {mk.y})
              </label>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
