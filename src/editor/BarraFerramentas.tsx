import { useMemo, useState } from 'react';
import { CONSTRUCOES, GUERRA_VIDA, NATUREZA_HORROR, OBJETOS, TERRENOS } from '../dados/catalogo';
import { useEditorStore, type FerramentaEditor } from './store-editor';

const FERRAMENTAS: Array<{ id: FerramentaEditor; rotulo: string; dica: string }> = [
  { id: 'selecionar', rotulo: 'Selecionar', dica: 'Clique ou arraste caixa (V)' },
  { id: 'mover', rotulo: 'Mover', dica: 'Clique no chão para mover seleção (M)' },
  { id: 'adicionar', rotulo: 'Peça', dica: 'Clique no mapa para adicionar peça (A)' },
  { id: 'parede', rotulo: 'Parede', dica: 'Clique início e fim para parede/muralha (W)' },
  { id: 'pincel', rotulo: 'Pincel', dica: 'Pintar terreno por tile (B)' },
  { id: 'retangulo', rotulo: 'Retângulo', dica: 'Pintar área retangular de terreno' },
  { id: 'balde', rotulo: 'Balde', dica: 'Preencher área contígua de terreno' },
  { id: 'borracha', rotulo: 'Borracha', dica: 'Voltar tile para terreno base' },
  { id: 'subir', rotulo: 'Subir +', dica: 'Elevar nível do terreno' },
  { id: 'baixar', rotulo: 'Baixar −', dica: 'Rebaixar nível do terreno' },
  { id: 'marcador', rotulo: 'Marcador', dica: 'Adicionar marcador no mapa' },
  { id: 'destruir-area', rotulo: 'Área Dano', dica: 'Destruir objetos em círculo, cone ou linha' },
];

type AbaPaleta = 'terreno' | 'construcao' | 'objeto' | 'natureza' | 'guerra' | 'proprias';

export function BarraFerramentas() {
  const [recolhida, setRecolhida] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );
  const [aba, setAba] = useState<AbaPaleta>('objeto');
  const [busca, setBusca] = useState('');

  const {
    ferramenta,
    terrenoAtivo,
    prefabAtivo,
    selecionados,
    prefabsCustom,
    setFerramenta,
    setTerrenoAtivo,
    setPrefabAtivo,
    criarPrefabCustomDasSelecoes,
    importarPngComoPrefab,
    excluirPrefabCustom,
  } = useEditorStore();

  const itensPaleta = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (aba === 'terreno') {
      return TERRENOS.filter((t) => !q || t.nome.toLowerCase().includes(q) || t.id.includes(q));
    }
    const lista =
      aba === 'construcao'
        ? CONSTRUCOES
        : aba === 'objeto'
          ? OBJETOS
          : aba === 'guerra'
            ? GUERRA_VIDA
            : NATUREZA_HORROR;
    return lista.filter((p) => !q || p.nome.toLowerCase().includes(q) || p.id.includes(q));
  }, [aba, busca]);

  if (recolhida) {
    return (
      <aside className="painel-lateral esquerdo recolhido">
        <button className="btn-hud" onClick={() => setRecolhida(false)} title="Abrir ferramentas">
          »
        </button>
      </aside>
    );
  }

  return (
    <aside className="painel-lateral esquerdo">
      <div className="painel-cabecalho">
        <strong>Ferramentas</strong>
        <button className="btn-hud" onClick={() => setRecolhida(true)} title="Recolher">
          «
        </button>
      </div>

      <div className="grade-ferramentas">
        {FERRAMENTAS.map((f) => (
          <button
            key={f.id}
            className={`btn-ferramenta ${ferramenta === f.id ? 'ativa' : ''}`}
            title={f.dica}
            onClick={() => setFerramenta(f.id)}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      <div className="painel-secao">
        <strong>Paleta</strong>
        <input
          className="campo campo-pequeno"
          type="search"
          placeholder="Buscar peça ou terreno..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="abas-pequenas">
          {(['terreno', 'construcao', 'objeto', 'natureza', 'guerra', 'proprias'] as AbaPaleta[]).map((a) => (
            <button
              key={a}
              className={`aba-btn ${aba === a ? 'ativa' : ''}`}
              onClick={() => setAba(a)}
            >
              {a === 'terreno'
                ? 'Terreno'
                : a === 'construcao'
                  ? 'Constr.'
                  : a === 'objeto'
                    ? 'Objetos'
                    : a === 'natureza'
                      ? 'Natureza'
                      : a === 'guerra'
                        ? 'Guerra'
                        : 'Próprias'}
            </button>
          ))}
        </div>

        {aba === 'proprias' ? (
          <div className="lista-custom">
            <div className="acoes-cartao">
              <button
                className="btn-hud"
                disabled={selecionados.length === 0}
                onClick={() => {
                  const nome = window.prompt('Nome da peça própria (a partir da seleção):');
                  if (nome) void criarPrefabCustomDasSelecoes(nome);
                }}
              >
                + Da Seleção
              </button>
              <label className="btn-hud" style={{ cursor: 'pointer' }}>
                + PNG
                <input
                  type="file"
                  accept="image/png"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const nome = file.name.replace(/\.png$/i, '');
                      void importarPngComoPrefab(nome, String(reader.result));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
              </label>
            </div>

            <div className="grade-paleta">
              {prefabsCustom.map((c) => (
                <div key={c.id} className="item-paleta-wrap">
                  <button
                    className={`item-paleta ${prefabAtivo === c.id ? 'ativo' : ''}`}
                    onClick={() => {
                      setPrefabAtivo(c.id);
                      setFerramenta('adicionar');
                    }}
                  >
                    <span className="swatch" style={{ background: c.corBase }} />
                    <span>{c.nome}</span>
                  </button>
                  <button
                    className="btn-x"
                    title="Excluir peça própria"
                    onClick={() => void excluirPrefabCustom(c.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
              {prefabsCustom.length === 0 && (
                <p className="meta">Selecione peças e clique em "+ Da Seleção" ou importe um PNG.</p>
              )}
            </div>
          </div>
        ) : (
          <div className="grade-paleta">
            {itensPaleta.map((item) => {
              const ehTerreno = aba === 'terreno';
              const ativo = ehTerreno ? terrenoAtivo === item.id : prefabAtivo === item.id;
              return (
                <button
                  key={item.id}
                  className={`item-paleta ${ativo ? 'ativo' : ''}`}
                  onClick={() => {
                    if (ehTerreno) {
                      setTerrenoAtivo(item.id);
                      if (
                        ferramenta !== 'pincel' &&
                        ferramenta !== 'retangulo' &&
                        ferramenta !== 'balde'
                      ) {
                        setFerramenta('pincel');
                      }
                    } else {
                      setPrefabAtivo(item.id);
                      if (ferramenta !== 'parede') setFerramenta('adicionar');
                    }
                  }}
                >
                  <span className="swatch" style={{ background: item.corBase }} />
                  <span>{item.nome}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
