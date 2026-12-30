import { useMemo, useRef, useState } from 'react';
import { ehModoWebSync } from '../dados/api-local';
import { useAppStore } from '../dados/store';
import { MAPA_PECAS, MAPA_TERRENOS, TERRENOS, TODAS_PECAS } from '../dados/catalogo';
import { AbaGerarComIA } from '../ia/AbaGerarComIA';
import { importarArquivosMapas } from '../sessao/exportar-zip';
import type { MapaCompacto } from '../dados/schema-mapa';

function MiniaturaMapa({ mapa }: { mapa: MapaCompacto }) {
  const corBase = MAPA_TERRENOS.get(mapa.base)?.corBase ?? '#4a4a50';
  return (
    <svg
      className="miniatura-mapa"
      viewBox={`0 0 ${mapa.largura} ${mapa.altura}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <rect x={0} y={0} width={mapa.largura} height={mapa.altura} fill={corBase} />
      {mapa.areas.map((a, i) => (
        <rect
          key={i}
          x={a.x}
          y={a.y}
          width={a.l}
          height={a.a}
          fill={MAPA_TERRENOS.get(a.tipo)?.corBase ?? '#666'}
        />
      ))}
      {mapa.linhas.map((l, i) => (
        <line
          key={i}
          x1={l.de[0]}
          y1={l.de[1]}
          x2={l.ate[0]}
          y2={l.ate[1]}
          stroke="#1c1d24"
          strokeWidth={0.9}
        />
      ))}
      {mapa.objetos.map((o) => (
        <circle
          key={o.id}
          cx={o.x}
          cy={o.y}
          r={0.85}
          fill={MAPA_PECAS.get(o.prefab)?.corBase ?? '#d4af37'}
        />
      ))}
    </svg>
  );
}

export function TelaInicial() {
  const {
    mapas,
    carregando,
    erro,
    carregarMapas,
    selecionarMapa,
    criarMapa,
    renomearMapa,
    alterarGrupoMapa,
    duplicarMapa,
    excluirMapa,
    restaurarOriginal,
  } = useAppStore();

  const [abaTela, setAbaTela] = useState<'mapas' | 'ia'>('mapas');
  const [busca, setBusca] = useState('');
  const [grupoFiltro, setGrupoFiltro] = useState('todos');
  const [modalNovo, setModalNovo] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const inputImportRef = useRef<HTMLInputElement | null>(null);

  const handleImportar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    try {
      const qtd = await importarArquivosMapas(files);
      await carregarMapas();
      setMensagem(qtd > 0 ? `${qtd} mapa(s) importado(s) no navegador.` : 'Nenhum mapa válido encontrado.');
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : 'Erro ao importar mapas.');
    } finally {
      e.target.value = '';
    }
  };

  const [novoNome, setNovoNome] = useState('');
  const [novoGrupo, setNovoGrupo] = useState('Ato 1');
  const [novaLargura, setNovaLargura] = useState(32);
  const [novaAltura, setNovaAltura] = useState(24);
  const [novaBase, setNovaBase] = useState('pedra');
  const [novaLuz, setNovaLuz] = useState<MapaCompacto['ambiente']['luz']>('lua');
  const [novoClima, setNovoClima] = useState<MapaCompacto['ambiente']['clima']>('cinzas');

  const mapasVisiveis = useMemo(
    () => mapas.filter((m) => m.mapa.grupo !== '__oculto__'),
    [mapas],
  );

  const grupos = useMemo(
    () => Array.from(new Set(mapasVisiveis.map((m) => m.mapa.grupo))).sort(),
    [mapasVisiveis],
  );

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return mapas.filter(({ mapa }) => {
      if (mapa.grupo === '__oculto__' && q !== 'galeria') return false;
      if (grupoFiltro !== 'todos' && mapa.grupo !== grupoFiltro) return false;
      if (!q) return true;
      return mapa.nome.toLowerCase().includes(q) || mapa.grupo.toLowerCase().includes(q);
    });
  }, [mapas, busca, grupoFiltro]);

  const handleCriar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim()) return;
    try {
      const criado = await criarMapa({
        nome: novoNome,
        grupo: novoGrupo,
        largura: novaLargura,
        altura: novaAltura,
        base: novaBase,
        luz: novaLuz,
        clima: novoClima,
      });
      setModalNovo(false);
      setNovoNome('');
      selecionarMapa(criado.arquivo);
    } catch (err) {
      setMensagem(err instanceof Error ? err.message : 'Erro ao criar mapa.');
    }
  };

  return (
    <div>
      <header className="topo">
        <div className="marca">
          <h1>CASTLE MAPS</h1>
          <span>
            Tabuleiro 2.5D {ehModoWebSync() ? 'Web' : 'Local'} • SWADE • {TERRENOS.length} terrenos,{' '}
            {TODAS_PECAS.length} peças
          </span>
        </div>
        <div className="hud-grupo">
          <button
            className={`btn-ferramenta ${abaTela === 'mapas' ? 'ativa' : ''}`}
            onClick={() => setAbaTela('mapas')}
          >
            Mapas ({mapasVisiveis.length})
          </button>
          <button
            className={`btn-ferramenta ${abaTela === 'ia' ? 'ativa' : ''}`}
            onClick={() => setAbaTela('ia')}
          >
            Gerar com IA
          </button>
          <input
            ref={inputImportRef}
            type="file"
            accept=".json,.zip"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => void handleImportar(e)}
          />
          <button className="btn-hud" onClick={() => inputImportRef.current?.click()}>
            Importar (.json/.zip)
          </button>
          <button className="btn" onClick={() => setModalNovo(true)}>
            + Novo Mapa
          </button>
          <button className="btn-hud" onClick={() => void carregarMapas()} disabled={carregando}>
            {carregando ? 'Carregando...' : 'Recarregar'}
          </button>
        </div>
      </header>

      <main className="conteudo">
        {(erro || mensagem) && <div className="erro">{erro ?? mensagem}</div>}

        {abaTela === 'ia' ? (
          <AbaGerarComIA />
        ) : (
          <>
        <div className="barra-filtros">
          <input
            className="campo"
            type="search"
            placeholder="Buscar mapa por nome ou grupo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <select
            className="hud-select"
            value={grupoFiltro}
            onChange={(e) => setGrupoFiltro(e.target.value)}
          >
            <option value="todos">Todos os grupos ({mapasVisiveis.length})</option>
            {grupos.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="grade-cartoes">
          {filtrados.map(({ arquivo, mapa }) => (
            <article key={arquivo} className="cartao">
              <MiniaturaMapa mapa={mapa} />
              <span className="badge">{mapa.grupo}</span>
              <h2>{mapa.nome}</h2>
              <p className="meta">
                {mapa.largura}×{mapa.altura} • {mapa.ambiente.luz} ({mapa.ambiente.clima}) •{' '}
                {mapa.objetos.length} objetos
              </p>
              <div className="acoes-cartao">
                <button className="btn" onClick={() => selecionarMapa(arquivo)}>
                  Abrir Cena 2.5D
                </button>
                <button
                  className="btn-hud"
                  title="Renomear"
                  onClick={() => {
                    const n = window.prompt('Novo nome do mapa:', mapa.nome);
                    if (n) void renomearMapa(arquivo, n);
                  }}
                >
                  Renomear
                </button>
                <button
                  className="btn-hud"
                  title="Mudar grupo"
                  onClick={() => {
                    const g = window.prompt('Grupo do mapa:', mapa.grupo);
                    if (g) void alterarGrupoMapa(arquivo, g);
                  }}
                >
                  Grupo
                </button>
                <button className="btn-hud" onClick={() => void duplicarMapa(arquivo)}>
                  Duplicar
                </button>
                <button
                  className="btn-hud"
                  onClick={() => {
                    if (window.confirm(`Restaurar "${mapa.nome}" para a cópia original?`)) {
                      void restaurarOriginal(arquivo).catch((err) =>
                        setMensagem(err instanceof Error ? err.message : 'Sem original.'),
                      );
                    }
                  }}
                >
                  Restaurar
                </button>
                <button
                  className="btn-hud btn-perigo"
                  onClick={() => {
                    if (window.confirm(`Mover "${mapa.nome}" para a lixeira?`)) {
                      void excluirMapa(arquivo);
                    }
                  }}
                >
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
          </>
        )}
      </main>

      {modalNovo && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-label="Criar novo mapa">
          <form className="modal-box" onSubmit={(e) => void handleCriar(e)}>
            <h3>Novo Mapa</h3>
            <label>
              Nome
              <input
                className="campo"
                required
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder="Ex: Ponte das Sombras"
              />
            </label>
            <label>
              Grupo
              <input
                className="campo"
                value={novoGrupo}
                onChange={(e) => setNovoGrupo(e.target.value)}
              />
            </label>
            <div className="linha-campos">
              <label>
                Largura
                <input
                  className="campo"
                  type="number"
                  min={8}
                  max={120}
                  value={novaLargura}
                  onChange={(e) => setNovaLargura(Number(e.target.value))}
                />
              </label>
              <label>
                Altura
                <input
                  className="campo"
                  type="number"
                  min={8}
                  max={120}
                  value={novaAltura}
                  onChange={(e) => setNovaAltura(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="linha-campos">
              <label>
                Terreno Base
                <select className="hud-select" value={novaBase} onChange={(e) => setNovaBase(e.target.value)}>
                  {TERRENOS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Luz
                <select
                  className="hud-select"
                  value={novaLuz}
                  onChange={(e) => setNovaLuz(e.target.value as MapaCompacto['ambiente']['luz'])}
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
                  value={novoClima}
                  onChange={(e) => setNovoClima(e.target.value as MapaCompacto['ambiente']['clima'])}
                >
                  <option value="limpo">Limpo</option>
                  <option value="petalas">Pétalas</option>
                  <option value="cinzas">Cinzas</option>
                  <option value="brasas">Brasas</option>
                  <option value="chuva">Chuva</option>
                  <option value="neve">Neve</option>
                </select>
              </label>
            </div>
            <div className="acoes-cartao">
              <button type="submit" className="btn">
                Criar e Abrir
              </button>
              <button type="button" className="btn-hud" onClick={() => setModalNovo(false)}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
