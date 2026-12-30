import { useState } from 'react';
import { useEditorStore } from '../editor/store-editor';
import { useSessaoStore } from './store-sessao';
import {
  calcularPenalidadeSwade,
  COBERTURAS_SWADE,
  MOVIMENTO_PADRAO_SWADE,
  rolarCorridaSwade,
  type LadosDado,
} from './swade-utils';

export function AbaSwade() {
  const mapa = useEditorStore((s) => s.mapa);
  const {
    baralho,
    avisoIniciativa,
    iniciativa,
    historicoRolagens,
    baralho3DAberto,
    setBaralho3DAberto,
    embaralharBaralho,
    sortearIniciativa,
    obterStatusSwade,
    atualizarStatusSwade,
    aplicarDanoToken,
    recuperarAbaladoToken,
    rolarSwade,
  } = useSessaoStore();

  const [dado, setDado] = useState<LadosDado>(8);
  const [mod, setMod] = useState(0);
  const [coberturaMod, setCoberturaMod] = useState(0);
  const [selvagem, setSelvagem] = useState(true);
  const [corridaTexto, setCorridaTexto] = useState<string | null>(null);
  const [danoInputs, setDanoInputs] = useState<Record<string, number>>({});
  const [feedbackToken, setFeedbackToken] = useState<Record<string, string>>({});

  const tokens = mapa?.tokens ?? [];
  const modTotal = mod + coberturaMod;

  return (
    <div className="painel-corpo">
      <div className="painel-secao">
        <strong>Iniciativa (Baralho: {baralho.length}/54)</strong>
        <div className="grade-acoes">
          <button
            className="btn"
            onClick={() =>
              sortearIniciativa(
                tokens.length > 0
                  ? tokens.map((t) => ({
                      id: t.id,
                      nome: t.nome,
                      faccao: t.faccao,
                      oculto: t.oculto,
                    }))
                  : [
                      { id: 'p1', nome: 'Grupo', faccao: 'aliado', oculto: false },
                      { id: 'p2', nome: 'Inimigos', faccao: 'inimigo', oculto: false },
                    ],
              )
            }
          >
            Sortear Cartas
          </button>
          <button className="btn-hud" onClick={embaralharBaralho}>
            Embaralhar
          </button>
        </div>
        <button
          className={`btn-ferramenta ${baralho3DAberto ? 'ativa' : ''}`}
          onClick={() => setBaralho3DAberto(!baralho3DAberto)}
        >
          {baralho3DAberto ? 'Fechar Baralho 3D' : 'Abrir Baralho 3D Steampunk'}
        </button>

        {avisoIniciativa && <p className="meta" style={{ color: 'var(--dourado)' }}>{avisoIniciativa}</p>}

        {iniciativa.map((item, idx) => (
          <div
            key={item.id}
            className="cartao-nota"
            style={{ borderColor: item.carta.ehCuringa ? 'var(--dourado)' : undefined }}
          >
            <div className="painel-cabecalho">
              <span>
                {idx + 1}. {item.nome}
              </span>
              <strong>{item.carta.rotulo}</strong>
            </div>
            {item.carta.ehCuringa && (
              <span className="meta">
                Age quando quiser • +2 em testes e dano • +1 Benny p/ o lado
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="painel-secao">
        <strong>Rolador SWADE (Alvo 4 • Explosão)</strong>
        <div className="linha-campos">
          <select
            className="hud-select"
            value={dado}
            onChange={(e) => setDado(Number(e.target.value) as LadosDado)}
          >
            {[4, 6, 8, 10, 12].map((d) => (
              <option key={d} value={d}>
                d{d}
              </option>
            ))}
          </select>
          <input
            className="campo campo-pequeno"
            type="number"
            value={mod}
            onChange={(e) => setMod(Number(e.target.value))}
            title="Modificador"
          />
        </div>
        <select
          className="hud-select"
          value={coberturaMod}
          onChange={(e) => setCoberturaMod(Number(e.target.value))}
          aria-label="Cobertura"
        >
          {COBERTURAS_SWADE.map((c) => (
            <option key={c.mod} value={c.mod}>
              Cobertura: {c.rotulo}
            </option>
          ))}
        </select>
        <label className="check-linha">
          <input type="checkbox" checked={selvagem} onChange={(e) => setSelvagem(e.target.checked)} />
          Carta Selvagem (d6 selvagem)
        </label>
        <div className="grade-acoes">
          <button className="btn" onClick={() => rolarSwade(dado, modTotal, selvagem)}>
            Rolar d{dado} {modTotal >= 0 ? `+${modTotal}` : modTotal}
          </button>
          <button
            className="btn-hud"
            onClick={() => {
              const c = rolarCorridaSwade();
              setCorridaTexto(`Mov. ${c.base} + d6(${c.dadoCorrida}) = ${c.total} quad`);
            }}
            title={`Movimento padrão ${MOVIMENTO_PADRAO_SWADE} quad + d6`}
          >
            Correr (6+d6)
          </button>
        </div>
        {corridaTexto && <span className="meta">{corridaTexto}</span>}

        {historicoRolagens.slice(0, 3).map((r, i) => (
          <div key={i} className="cartao-nota">
            <strong>
              Final: {r.resultadoFinal}{' '}
              {r.falhaCritica
                ? '(Falha Crítica!)'
                : r.ampliacoes > 0
                  ? `(${r.ampliacoes} Ampliação)`
                  : r.sucesso
                    ? '(Sucesso)'
                    : '(Falha)'}
            </strong>
            <span className="meta">
              d{r.dado}: [{r.rolagensPrincipal.join('+')}]
              {r.rolagensSelvagem ? ` | Selv.: [${r.rolagensSelvagem.join('+')}]` : ''}
            </span>
          </div>
        ))}
      </div>

      {tokens.length > 0 && (
        <div className="painel-secao">
          <strong>Combate & Dano (Mov. padrão {MOVIMENTO_PADRAO_SWADE}q)</strong>
          {tokens.map((t) => {
            const st = obterStatusSwade(t.id, t.faccao);
            const pen = calcularPenalidadeSwade(st);
            const danoVal = danoInputs[t.id] ?? 6;
            const maxF = st.cartaSelvagem ? 3 : 0;

            return (
              <div
                key={t.id}
                className="cartao-nota"
                style={{ borderColor: st.incapacitado ? '#ef4444' : undefined }}
              >
                <div className="painel-cabecalho">
                  <strong>
                    {t.nome} {st.incapacitado ? '(INCAP.)' : ''}
                  </strong>
                  <button
                    className="btn-hud"
                    style={{ padding: '0.12rem 0.35rem', fontSize: '0.7rem' }}
                    onClick={() =>
                      atualizarStatusSwade(t.id, { cartaSelvagem: !st.cartaSelvagem }, t.faccao)
                    }
                  >
                    {st.cartaSelvagem ? 'Selvagem' : 'Extra'}
                  </button>
                </div>

                <span className="meta">
                  Resist.: {st.resistencia} • Penalidade: {pen} •{' '}
                  {st.abalado ? 'ABALADO' : 'Firme'}
                </span>

                <div className="linha-campos">
                  <input
                    className="campo campo-pequeno"
                    type="number"
                    min={1}
                    value={danoVal}
                    onChange={(e) =>
                      setDanoInputs((prev) => ({ ...prev, [t.id]: Math.max(1, Number(e.target.value)) }))
                    }
                    aria-label={`Dano em ${t.nome}`}
                  />
                  <button
                    className="btn-hud btn-perigo"
                    onClick={() => {
                      const msg = aplicarDanoToken(t.id, danoVal, t.faccao);
                      setFeedbackToken((prev) => ({ ...prev, [t.id]: msg }));
                    }}
                  >
                    Dano
                  </button>
                </div>

                <div className="grade-acoes">
                  <button
                    className="btn-hud"
                    onClick={() =>
                      atualizarStatusSwade(
                        t.id,
                        { ferimentos: (st.ferimentos + 1) % (maxF + 2) },
                        t.faccao,
                      )
                    }
                  >
                    Ferim.: {st.ferimentos}/{maxF}
                  </button>
                  <button
                    className="btn-hud"
                    onClick={() =>
                      atualizarStatusSwade(t.id, { fadiga: (st.fadiga + 1) % 4 }, t.faccao)
                    }
                  >
                    Fadiga: {st.fadiga >= 3 ? 'Incap.' : `-${st.fadiga}`}
                  </button>
                  <button
                    className="btn-hud"
                    onClick={() =>
                      atualizarStatusSwade(
                        t.id,
                        { resistencia: st.resistencia >= 12 ? 4 : st.resistencia + 1 },
                        t.faccao,
                      )
                    }
                  >
                    Res.: {st.resistencia}
                  </button>
                  <button
                    className="btn-hud"
                    onClick={() =>
                      atualizarStatusSwade(
                        t.id,
                        { bennies: st.bennies > 0 ? st.bennies - 1 : 3 },
                        t.faccao,
                      )
                    }
                  >
                    Bennies: {st.bennies}
                  </button>
                </div>

                {st.abalado && (
                  <button
                    className="btn-hud"
                    onClick={() => {
                      const msg = recuperarAbaladoToken(t.id, 6, t.faccao);
                      setFeedbackToken((prev) => ({ ...prev, [t.id]: msg }));
                    }}
                  >
                    Rec. Abalado (Espírito d6)
                  </button>
                )}

                {feedbackToken[t.id] && <span className="meta">{feedbackToken[t.id]}</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
