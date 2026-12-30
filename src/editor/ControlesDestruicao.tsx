import { useState } from 'react';
import { MAPA_PECAS } from '../dados/catalogo';
import { useEditorStore } from './store-editor';
import type { FormaArea } from './destruicao-utils';

export function ControlesDestruicao() {
  const {
    mapa,
    selecionados,
    ferramenta,
    configArea,
    setFerramenta,
    setConfigArea,
    danificarSelecionados,
    destruirSelecionados,
    repararSelecionados,
    reconstruirSelecionados,
    restaurarCena,
  } = useEditorStore();

  const [danoInput, setDanoInput] = useState(15);

  const objUnico =
    mapa && selecionados.length === 1
      ? mapa.objetos.find((o) => o.id === selecionados[0]) ?? null
      : null;
  const def = objUnico ? MAPA_PECAS.get(objUnico.prefab) : null;

  return (
    <div className="painel-secao" style={{ borderTop: '1px solid var(--borda)', paddingTop: '0.5rem' }}>
      <strong style={{ color: 'var(--dourado)', fontSize: '0.84rem' }}>Destruição & Reparo</strong>

      {selecionados.length > 0 && (
        <>
          {def && objUnico && (
            <p className="meta">
              PV: {objUnico.pv}/{def.pv} • Resist.: {def.resistencia} • Estado: {objUnico.estado}
            </p>
          )}
          <div className="linha-campos">
            <input
              className="campo campo-pequeno"
              type="number"
              min={1}
              value={danoInput}
              onChange={(e) => setDanoInput(Math.max(1, Number(e.target.value)))}
              aria-label="Valor de dano"
            />
            <button
              className="btn-hud"
              onClick={() => danificarSelecionados(danoInput, configArea.ignorarResistencia)}
            >
              Aplicar Dano
            </button>
          </div>
          <div className="grade-acoes">
            <button className="btn-hud btn-perigo" onClick={() => destruirSelecionados()}>
              Destruir
            </button>
            <button className="btn-hud" onClick={() => repararSelecionados(10)}>
              Reparar +10
            </button>
            <button className="btn-hud" onClick={() => reconstruirSelecionados()}>
              Reconstruir
            </button>
          </div>
        </>
      )}

      <div className="form-props" style={{ marginTop: '0.25rem' }}>
        <strong style={{ fontSize: '0.78rem', color: 'var(--texto)' }}>Destruição em Área</strong>
        <div className="linha-campos">
          <select
            className="hud-select"
            value={configArea.forma}
            onChange={(e) => setConfigArea({ forma: e.target.value as FormaArea })}
          >
            <option value="circulo">Círculo</option>
            <option value="cone">Cone</option>
            <option value="linha">Linha</option>
          </select>
          <input
            className="campo campo-pequeno"
            type="number"
            min={1}
            max={12}
            value={configArea.raio}
            onChange={(e) => setConfigArea({ raio: Math.max(1, Number(e.target.value)) })}
            title="Raio / alcance em quadrados"
          />
        </div>
        <div className="linha-campos">
          <label>
            Dano Área
            <input
              className="campo campo-pequeno"
              type="number"
              min={1}
              value={configArea.dano}
              onChange={(e) => setConfigArea({ dano: Math.max(1, Number(e.target.value)) })}
            />
          </label>
          <button
            className={`btn-ferramenta ${ferramenta === 'destruir-area' ? 'ativa' : ''}`}
            style={{ alignSelf: 'end' }}
            onClick={() =>
              setFerramenta(ferramenta === 'destruir-area' ? 'selecionar' : 'destruir-area')
            }
          >
            {ferramenta === 'destruir-area' ? 'Área Ativa' : 'Ativar Área'}
          </button>
        </div>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={configArea.reacaoEmCadeia}
            onChange={(e) => setConfigArea({ reacaoEmCadeia: e.target.checked })}
          />
          Reação em cadeia (barril/coluna)
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={configArea.destruirChao}
            onChange={(e) => setConfigArea({ destruirChao: e.target.checked })}
          />
          Abrir abismo no chão
        </label>
        <label className="check-linha">
          <input
            type="checkbox"
            checked={configArea.ignorarResistencia}
            onChange={(e) => setConfigArea({ ignorarResistencia: e.target.checked })}
          />
          Ignorar resistência
        </label>

        <button
          className="btn-hud"
          onClick={() => {
            if (window.confirm('Restaurar todos os objetos destruídos e abismos desta cena?')) {
              restaurarCena();
            }
          }}
        >
          Restaurar Cena
        </button>
      </div>
    </div>
  );
}
