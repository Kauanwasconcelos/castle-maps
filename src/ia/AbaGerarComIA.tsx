import { useCallback, useEffect, useState } from 'react';
import { useAppStore } from '../dados/store';
import { detectarModoLocal, slugSeguro } from '../dados/api-local';
import {
  excluirPedido,
  listarTodosPedidos,
  reenviarPedido,
  salvarPedidoPendente,
} from './api-pedidos';
import {
  dividirLotePedidos,
  type PedidoIaRegistro,
  type StatusPedidoIa,
  type TipoPedidoIa,
} from './pedidos-utils';

export function AbaGerarComIA() {
  const mapas = useAppStore((s) => s.mapas);

  const [pedidos, setPedidos] = useState<PedidoIaRegistro[]>([]);
  const [filtroStatus, setFiltroStatus] = useState<'todos' | StatusPedidoIa>('todos');
  const [modoLote, setModoLote] = useState(false);
  const [editandoArquivo, setEditandoArquivo] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<TipoPedidoIa>('novo-mapa');
  const [mapaAlvo, setMapaAlvo] = useState('');
  const [grupo, setGrupo] = useState('Ato 1');
  const [largura, setLargura] = useState(28);
  const [altura, setAltura] = useState(22);
  const [luz, setLuz] = useState('lua');
  const [clima, setClima] = useState('cinzas');
  const [descricao, setDescricao] = useState('');
  const [imagemBase64, setImagemBase64] = useState<string | undefined>(undefined);
  const [textoLote, setTextoLote] = useState('');

  const recarregar = useCallback(async () => {
    const lista = await listarTodosPedidos();
    setPedidos(lista);
  }, []);

  useEffect(() => {
    void recarregar();
    let ev: EventSource | null = null;
    let ativo = true;
    void detectarModoLocal().then((local) => {
      if (!ativo || !local) return;
      ev = new EventSource('/api/eventos');
      ev.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data) as { canal?: string };
          if (d.canal === 'pedidos') void recarregar();
        } catch {
          // Ignora ping
        }
      };
    });
    return () => {
      ativo = false;
      ev?.close();
    };
  }, [recarregar]);

  const limparForm = () => {
    setEditandoArquivo(null);
    setNome('');
    setTipo('novo-mapa');
    setMapaAlvo('');
    setDescricao('');
    setImagemBase64(undefined);
  };

  const handleSalvarIndividual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !descricao.trim()) return;
    try {
      const arq = await salvarPedidoPendente(
        {
          id: slugSeguro(nome),
          nome: nome.trim(),
          tipo,
          mapaAlvo: tipo === 'alterar-mapa' ? mapaAlvo : undefined,
          grupo,
          largura,
          altura,
          luz,
          clima,
          descricao,
        },
        editandoArquivo ?? undefined,
        imagemBase64,
      );
      setMensagem(`Pedido salvo em pedidos/pendentes/${arq}. Escreva "processar pedidos" para gerar.`);
      limparForm();
      await recarregar();
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : 'Erro ao salvar pedido.');
    }
  };

  const handleSalvarLote = async () => {
    const itens = dividirLotePedidos(textoLote, { grupo, largura, altura, luz, clima });
    if (itens.length === 0) return;
    for (const item of itens) {
      await salvarPedidoPendente(item);
    }
    setTextoLote('');
    setMensagem(`${itens.length} pedido(s) salvos em pedidos/pendentes/.`);
    await recarregar();
  };

  const iniciarEdicao = (p: PedidoIaRegistro) => {
    setModoLote(false);
    setEditandoArquivo(p.arquivo);
    setNome(p.nome);
    setTipo(p.tipo);
    setMapaAlvo(p.mapaAlvo ?? '');
    setGrupo(p.grupo);
    setLargura(p.largura);
    setAltura(p.altura);
    setLuz(p.luz);
    setClima(p.clima);
    setDescricao(p.descricao);
  };

  const visiveis = pedidos.filter((p) => filtroStatus === 'todos' || p.status === filtroStatus);

  return (
    <div className="ia-grid">
      <section className="detalhe" style={{ marginTop: 0 }}>
        <div className="painel-cabecalho" style={{ marginBottom: '0.6rem' }}>
          <h3>{editandoArquivo ? `Editar Pedido (${editandoArquivo})` : 'Novo Pedido com IA'}</h3>
          <button className="btn-hud" onClick={() => setModoLote(!modoLote)}>
            {modoLote ? 'Pedido Único' : 'Colar Vários'}
          </button>
        </div>

        {mensagem && <p className="badge" style={{ marginBottom: '0.6rem' }}>{mensagem}</p>}

        {modoLote ? (
          <div className="form-props">
            <p className="meta">
              Cole vários pedidos separados pelo número do mapa (ex.: <code>1. Ponte da Névoa: ...</code>).
            </p>
            <textarea
              className="campo"
              rows={8}
              value={textoLote}
              onChange={(e) => setTextoLote(e.target.value)}
              placeholder={'1. Ponte da Névoa: ponte de madeira 24x18 sobre rio escuro com lanternas.\n2. Cripta de Ossos: corredor subterrâneo 26x20 com altar e crânios.'}
            />
            <button className="btn" onClick={() => void handleSalvarLote()}>
              Salvar Lote em Pendentes
            </button>
          </div>
        ) : (
          <form className="form-props" onSubmit={(e) => void handleSalvarIndividual(e)}>
            <label>
              Nome do Mapa / Peça
              <input
                className="campo"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Ponte da Névoa"
              />
            </label>
            <div className="linha-campos">
              <label>
                Tipo
                <select
                  className="hud-select"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoPedidoIa)}
                >
                  <option value="novo-mapa">Novo mapa</option>
                  <option value="alterar-mapa">Alterar mapa aberto</option>
                  <option value="nova-peca">Nova peça</option>
                </select>
              </label>
              <label>
                Grupo
                <input className="campo" value={grupo} onChange={(e) => setGrupo(e.target.value)} />
              </label>
            </div>
            {tipo === 'alterar-mapa' && (
              <label>
                Mapa Alvo
                <select className="hud-select" value={mapaAlvo} onChange={(e) => setMapaAlvo(e.target.value)}>
                  <option value="">Selecione...</option>
                  {mapas.map((m) => (
                    <option key={m.arquivo} value={m.arquivo}>
                      {m.mapa.nome} ({m.arquivo})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="linha-campos">
              <label>
                Largura
                <input
                  className="campo"
                  type="number"
                  min={8}
                  max={120}
                  value={largura}
                  onChange={(e) => setLargura(Number(e.target.value))}
                />
              </label>
              <label>
                Altura
                <input
                  className="campo"
                  type="number"
                  min={8}
                  max={120}
                  value={altura}
                  onChange={(e) => setAltura(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="linha-campos">
              <label>
                Luz
                <select className="hud-select" value={luz} onChange={(e) => setLuz(e.target.value)}>
                  <option value="lua">Lua</option>
                  <option value="sol">Sol</option>
                  <option value="crepusculo">Crepúsculo</option>
                  <option value="eclipse">Eclipse</option>
                  <option value="subterraneo">Subterrâneo</option>
                </select>
              </label>
              <label>
                Clima
                <select className="hud-select" value={clima} onChange={(e) => setClima(e.target.value)}>
                  <option value="limpo">Limpo</option>
                  <option value="petalas">Pétalas</option>
                  <option value="cinzas">Cinzas</option>
                  <option value="brasas">Brasas</option>
                  <option value="chuva">Chuva</option>
                  <option value="neve">Neve</option>
                </select>
              </label>
            </div>
            <label>
              Descrição detalhada
              <textarea
                className="campo"
                rows={4}
                required
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva áreas, construções, objetos, atmosfera e segredos..."
              />
            </label>
            <label className="btn-hud" style={{ cursor: 'pointer', textAlign: 'center' }}>
              {imagemBase64 ? 'Imagem de referência anexada ✓' : '+ Imagem de Referência (opcional)'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => setImagemBase64(String(r.result));
                  r.readAsDataURL(f);
                }}
              />
            </label>
            <div className="acoes-cartao">
              <button type="submit" className="btn">
                {editandoArquivo ? 'Atualizar Pedido' : 'Salvar em Pendentes'}
              </button>
              {editandoArquivo && (
                <button type="button" className="btn-hud" onClick={limparForm}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      <section className="detalhe" style={{ marginTop: 0 }}>
        <div className="painel-cabecalho" style={{ marginBottom: '0.6rem' }}>
          <h3>Fila de Pedidos ({pedidos.length})</h3>
          <button className="btn-hud" onClick={() => void recarregar()}>
            Atualizar
          </button>
        </div>

        <div className="abas-pequenas" style={{ marginBottom: '0.6rem' }}>
          {(['todos', 'pendentes', 'feitos', 'erro'] as const).map((st) => (
            <button
              key={st}
              className={`aba-btn ${filtroStatus === st ? 'ativa' : ''}`}
              onClick={() => setFiltroStatus(st)}
            >
              {st === 'todos' ? 'Todos' : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>

        <div className="painel-corpo">
          {visiveis.length === 0 && (
            <p className="meta">Nenhum pedido nesta categoria. Crie ao lado ou escreva "processar pedidos".</p>
          )}
          {visiveis.map((p) => (
            <article key={`${p.status}-${p.arquivo}`} className="cartao-nota">
              <div className="painel-cabecalho">
                <strong>{p.nome}</strong>
                <span className="badge">{p.status}</span>
              </div>
              <p className="meta">
                {p.tipo} • {p.largura}×{p.altura} • {p.luz}/{p.clima} • {p.arquivo}
              </p>
              <p className="meta">{p.descricao.slice(0, 140)}</p>
              {p.resumoOuErro && (
                <p className="meta" style={{ color: p.status === 'erro' ? '#f87171' : 'var(--dourado)' }}>
                  {p.resumoOuErro}
                </p>
              )}
              <div className="acoes-cartao">
                {p.status === 'pendentes' && (
                  <button className="btn-hud" onClick={() => iniciarEdicao(p)}>
                    Editar
                  </button>
                )}
                {p.status !== 'pendentes' && (
                  <button
                    className="btn-hud"
                    onClick={() => void reenviarPedido(p).then(recarregar)}
                  >
                    Reenviar
                  </button>
                )}
                <button
                  className="btn-hud btn-perigo"
                  onClick={() => {
                    if (window.confirm(`Excluir pedido "${p.nome}"?`)) {
                      void excluirPedido(p.status, p.arquivo).then(recarregar);
                    }
                  }}
                >
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
