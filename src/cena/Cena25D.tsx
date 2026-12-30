import { useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { MapaCompacto } from '../dados/schema-mapa';
import { expandirMapa } from '../dados/expansor-mapa';
import { useAppStore } from '../dados/store';
import { useEditorStore } from '../editor/store-editor';
import { usePersonagensStore } from '../editor/store-personagens';
import { BarraFerramentas } from '../editor/BarraFerramentas';
import { PainelPropriedades } from '../editor/PainelPropriedades';
import { PainelSessao } from '../sessao/PainelSessao';
import { PainelBaralho3D } from '../sessao/baralho3d/PainelBaralho3D';
import { CANAL_TV_NOME, useSessaoStore } from '../sessao/store-sessao';
import { filtrarMapaParaJogadores } from '../sessao/filtro-jogadores';
import { TerrenoCena } from './TerrenoCena';
import { PecasCena } from './PecasCena';
import { IluminacaoCena, type QualidadeCena } from './IluminacaoCena';
import { ParticulasCena } from './ParticulasCena';
import { TokensCena } from './TokensCena';
import { NeblinaCena } from './NeblinaCena';
import { CameraIsometrica } from './CameraIsometrica';
import { PlanoInteracao } from './PlanoInteracao';
import { MonitorFps } from './MonitorFps';
import { INTENSIDADE_CARMESIM_PADRAO, resolverTemaCarmesim } from './tema-carmesim';

interface PropsCena25D {
  arquivo: string;
  mapaInicial: MapaCompacto;
  onVoltar: () => void;
}

export function Cena25D({ arquivo, mapaInicial, onVoltar }: PropsCena25D) {
  const atualizarMapaEmMemoria = useAppStore((s) => s.atualizarMapaEmMemoria);
  const selecionarMapa = useAppStore((s) => s.selecionarMapa);
  const carregarPersonagens = usePersonagensStore((s) => s.carregar);
  const {
    modo,
    previaJogadores,
    opcoesVisao,
    cameraTv,
    ferramentaSessao,
    regua,
    iniciativa,
    turnoAtualIdx,
    baralho3DAberto,
    setModo,
    setCameraTv,
    setBaralho3DAberto,
    carregarGatilhos,
    publicarParaTV,
  } = useSessaoStore();
  const [transicionando, setTransicionando] = useState(false);
  const [fpsAtual, setFpsAtual] = useState<number | null>(null);
  const [progressoCarga, setProgressoCarga] = useState<number>(100);

  useEffect(() => {
    setProgressoCarga(25);
    const t1 = window.setTimeout(() => setProgressoCarga(65), 60);
    const t2 = window.setTimeout(() => setProgressoCarga(100), 180);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [arquivo]);
  const {
    mapa,
    passado,
    futuro,
    ferramenta,
    selecionados,
    tokenSelecionadoId,
    sujo,
    salvando,
    ultimoSalvo,
    erroSalvar,
    iniciarEdicao,
    carregarCustom,
    selecionar,
    selecionarToken,
    desfazer,
    refazer,
    salvarAgora,
    girarSelecionados,
    duplicarSelecionados,
    copiarSelecionados,
    colarClipboard,
    removerSelecionados,
    setFerramenta,
  } = useEditorStore();

  useEffect(() => {
    iniciarEdicao(arquivo, mapaInicial);
    void carregarCustom();
    void carregarPersonagens();
    void carregarGatilhos();
    setCameraTv({ centro: [mapaInicial.largura / 2, mapaInicial.altura / 2] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arquivo]);

  const mapaAtual = mapa ?? mapaInicial;
  const mapaRender = useMemo(
    () => (previaJogadores ? filtrarMapaParaJogadores(mapaAtual, opcoesVisao) : mapaAtual),
    [previaJogadores, mapaAtual, opcoesVisao],
  );

  // Autosave com debounce de 700ms após alterações
  useEffect(() => {
    if (!sujo || !mapa) return;
    atualizarMapaEmMemoria(arquivo, mapa);
    const timer = window.setTimeout(() => {
      void salvarAgora();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [sujo, mapa, arquivo, salvarAgora, atualizarMapaEmMemoria]);

  const expandido = useMemo(() => expandirMapa(mapaRender), [mapaRender]);
  const centroPadrao = useMemo<[number, number]>(
    () => [mapaAtual.largura / 2, mapaAtual.altura / 2],
    [mapaAtual.largura, mapaAtual.altura],
  );

  const [passoGiro, setPassoGiro] = useState(0);
  const [gatilhoCentralizar, setGatilhoCentralizar] = useState(0);
  const [centroAlvo, setCentroAlvo] = useState<[number, number]>(centroPadrao);
  const [focoLuz, setFocoLuz] = useState<[number, number]>(centroPadrao);
  const [qualidade, setQualidade] = useState<QualidadeCena>('media');
  const [anguloLuz, setAnguloLuz] = useState(42);
  const [zoomComando, setZoomComando] = useState({ seq: 0, delta: 1 });

  // Sincronização em tempo real com a janela da TV via BroadcastChannel
  useEffect(() => {
    publicarParaTV(mapaAtual, anguloLuz);
  }, [mapaAtual, anguloLuz, opcoesVisao, cameraTv, iniciativa, turnoAtualIdx, publicarParaTV]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const canal = new BroadcastChannel(CANAL_TV_NOME);
    canal.onmessage = (ev: MessageEvent) => {
      if (ev.data?.tipo === 'solicitar-estado') {
        publicarParaTV(mapaAtual, anguloLuz, true);
      }
    };
    return () => canal.close();
  }, [mapaAtual, anguloLuz, publicarParaTV]);

  const trocarMapaComGrupo = (arquivoDestino: string) => {
    const aliados = mapaAtual.tokens.filter((t) => t.faccao === 'aliado');
    setTransicionando(true);
    window.setTimeout(async () => {
      if (sujo) await salvarAgora();
      selecionarMapa(arquivoDestino);
      window.setTimeout(() => {
        if (aliados.length > 0) {
          useEditorStore.getState().aplicarMutacao((dest) => {
            for (let i = 0; i < aliados.length; i++) {
              const a = aliados[i];
              if (!dest.tokens.some((t) => t.id === a.id)) {
                dest.tokens.push({
                  ...a,
                  x: Math.min(dest.largura - 1, dest.entrada[0] + i),
                  y: dest.entrada[1],
                });
              }
            }
            return dest;
          });
        }
        setTransicionando(false);
      }, 220);
    }, 250);
  };

  const centralizar = useCallback(() => {
    const alvo: [number, number] =
      mapaAtual.tokens.length > 0 ? [mapaAtual.tokens[0].x, mapaAtual.tokens[0].y] : centroPadrao;
    setCentroAlvo(alvo);
    setGatilhoCentralizar((n) => n + 1);
  }, [mapaAtual.tokens, centroPadrao]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) refazer();
        else desfazer();
      } else if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        refazer();
      } else if ((e.ctrlKey || e.metaKey) && k === 's') {
        e.preventDefault();
        void salvarAgora();
      } else if ((e.ctrlKey || e.metaKey) && k === 'c') {
        e.preventDefault();
        copiarSelecionados();
      } else if ((e.ctrlKey || e.metaKey) && k === 'v') {
        e.preventDefault();
        colarClipboard();
      } else if ((e.ctrlKey || e.metaKey) && k === 'd') {
        e.preventDefault();
        duplicarSelecionados();
      } else if (k === 'delete' || k === 'backspace') {
        removerSelecionados();
      } else if (k === 'r') {
        girarSelecionados(Math.PI / 4);
      } else if (k === 'v') {
        setFerramenta('selecionar');
      } else if (k === 'm') {
        setFerramenta('mover');
      } else if (k === 'b') {
        setFerramenta('pincel');
      } else if (k === 'q') {
        setPassoGiro((g) => g - 1);
      } else if (k === 'e') {
        setPassoGiro((g) => g + 1);
      } else if (k === 'c') {
        centralizar();
      } else if (k === '+' || k === '=') {
        setZoomComando((z) => ({ seq: z.seq + 1, delta: 1.2 }));
      } else if (k === '-') {
        setZoomComando((z) => ({ seq: z.seq + 1, delta: 0.83 }));
      } else if (k === 'tab') {
        e.preventDefault();
        setModo(modo === 'editor' ? 'jogo' : 'editor');
      } else if (k === 'escape') {
        if (selecionados.length > 0) selecionar([]);
        else onVoltar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    centralizar,
    onVoltar,
    desfazer,
    refazer,
    salvarAgora,
    copiarSelecionados,
    colarClipboard,
    duplicarSelecionados,
    removerSelecionados,
    girarSelecionados,
    setFerramenta,
    selecionar,
    selecionados.length,
  ]);

  const violenciaMapa = mapaAtual.ambiente.violencia ?? 'moderado';
  const intensidadeCarmesim =
    mapaAtual.ambiente.intensidadeCarmesim ?? INTENSIDADE_CARMESIM_PADRAO;
  const temaCarmesim = useMemo(
    () => resolverTemaCarmesim(intensidadeCarmesim),
    [intensidadeCarmesim],
  );

  const corFundo = useMemo(() => {
    if (mapaAtual.ambiente.luz === 'sol') return '#22222b';
    if (mapaAtual.ambiente.luz === 'subterraneo') return '#0f080c';
    return temaCarmesim.ceuNevoa;
  }, [mapaAtual.ambiente.luz, temaCarmesim.ceuNevoa]);

  const dpr: [number, number] =
    qualidade === 'alta' ? [1, 2] : qualidade === 'media' ? [1, 1.5] : [0.75, 1];

  const handleVoltar = async () => {
    if (sujo) await salvarAgora();
    onVoltar();
  };

  return (
    <div className="cena-tela-cheia">
      <header className="hud-topo">
        <div className="hud-grupo">
          <button className="btn-hud" onClick={() => void handleVoltar()} title="Voltar aos mapas (Esc)">
            ← Mapas
          </button>
          <span className="hud-titulo">{mapaAtual.nome}</span>
          <span className="hud-meta">
            {salvando
              ? 'Salvando...'
              : erroSalvar
                ? `Erro: ${erroSalvar}`
                : sujo
                  ? 'Alterações pendentes'
                  : ultimoSalvo
                    ? `Salvo às ${ultimoSalvo}`
                    : `${mapaAtual.largura}×${mapaAtual.altura}`}
          </span>
        </div>

        <div className="hud-grupo">
          <button
            className={`btn-ferramenta ${modo === 'editor' ? 'ativa' : ''}`}
            onClick={() => setModo('editor')}
            title="Modo Editor (Tab)"
          >
            Editor
          </button>
          <button
            className={`btn-ferramenta ${modo === 'jogo' ? 'ativa' : ''}`}
            onClick={() => setModo('jogo')}
            title="Modo Jogo / Sessão (Tab)"
          >
            Jogo
          </button>
          {modo === 'jogo' && (
            <button
              className={`btn-ferramenta ${baralho3DAberto ? 'ativa' : ''}`}
              onClick={() => setBaralho3DAberto(!baralho3DAberto)}
              title="Baralho 3D Steampunk de Iniciativa"
            >
              Baralho 3D
            </button>
          )}
          <button
            className="btn-hud"
            onClick={desfazer}
            disabled={passado.length === 0}
            title="Desfazer (Ctrl+Z)"
          >
            ↶ Desfazer
          </button>
          <button
            className="btn-hud"
            onClick={refazer}
            disabled={futuro.length === 0}
            title="Refazer (Ctrl+Y)"
          >
            ↷ Refazer
          </button>
          <button className="btn" onClick={() => void salvarAgora()} disabled={salvando} title="Salvar (Ctrl+S)">
            Salvar
          </button>
          <button className="btn-hud" onClick={() => setPassoGiro((g) => g - 1)} title="Girar -90° (Q)">
            ↺ 90°
          </button>
          <button className="btn-hud" onClick={() => setPassoGiro((g) => g + 1)} title="Girar +90° (E)">
            ↻ 90°
          </button>
          <button
            className="btn-hud"
            onClick={() => setZoomComando((z) => ({ seq: z.seq + 1, delta: 1.2 }))}
            title="Aproximar (+)"
          >
            +
          </button>
          <button
            className="btn-hud"
            onClick={() => setZoomComando((z) => ({ seq: z.seq + 1, delta: 0.83 }))}
            title="Afastar (-)"
          >
            −
          </button>
          <button className="btn-hud" onClick={centralizar} title="Centralizar (C)">
            ◎
          </button>
          <label className="hud-controle">
            Luz
            <input
              type="range"
              min={0}
              max={360}
              value={anguloLuz}
              onChange={(e) => setAnguloLuz(Number(e.target.value))}
            />
          </label>
          <select
            className="hud-select"
            value={qualidade}
            onChange={(e) => setQualidade(e.target.value as QualidadeCena)}
            aria-label="Qualidade gráfica"
          >
            <option value="baixa">Baixa</option>
            <option value="media">Média</option>
            <option value="alta">Alta</option>
          </select>
        </div>
      </header>

      {modo === 'editor' && <BarraFerramentas />}
      {modo === 'editor' ? (
        <PainelPropriedades />
      ) : (
        <PainelSessao onTrocarMapaComGrupo={trocarMapaComGrupo} />
      )}
      {baralho3DAberto && <PainelBaralho3D qualidade={qualidade} />}

      {previaJogadores && (
        <div className="faixa-previa">
          PRÉVIA EXATA DOS JOGADORES {opcoesVisao.telaPreta ? '• TELA PRETA ATIVA' : ''}
        </div>
      )}
      {transicionando && <div className="transicao-mapa" />}
      {progressoCarga < 100 && (
        <div className="barra-carga-wrap" role="progressbar" aria-valuenow={progressoCarga}>
          <span>Carregando blocos 16×16 e materiais PBR... {progressoCarga}%</span>
          <div className="barra-carga-trilha">
            <div className="barra-carga-preench" style={{ width: `${progressoCarga}%` }} />
          </div>
        </div>
      )}

      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }}
        dpr={dpr}
        orthographic
        camera={{ zoom: 34, near: -80, far: 220, position: [45, 34, 45] }}
        gl={{ antialias: qualidade !== 'baixa', powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[corFundo]} />
        {mapaAtual.ambiente.nevoa > 0 && (
          <fogExp2 attach="fog" args={[corFundo, mapaAtual.ambiente.nevoa * 0.008]} />
        )}

        <CameraIsometrica
          centroInicial={centroAlvo}
          larguraMapa={mapaAtual.largura}
          alturaMapa={mapaAtual.altura}
          passoGiro={passoGiro}
          gatilhoCentralizar={gatilhoCentralizar}
          zoomComando={zoomComando}
          habilitarArrastar={
            modo === 'editor' ? ferramenta === 'selecionar' : ferramentaSessao === 'nenhuma'
          }
          onFocoMudar={setFocoLuz}
        />

        <IluminacaoCena
          ambiente={mapaAtual.ambiente}
          instancias={expandido.instancias}
          tiles={expandido.tiles}
          largura={mapaAtual.largura}
          altura={mapaAtual.altura}
          foco={focoLuz}
          qualidade={qualidade}
          anguloLuz={anguloLuz}
          versaoCena={passado.length + expandido.instancias.length}
        />

        <PlanoInteracao largura={mapaAtual.largura} altura={mapaAtual.altura} />

        {modo === 'editor' && <MonitorFps onFps={setFpsAtual} />}

        <TerrenoCena
          tiles={expandido.tiles}
          largura={mapaAtual.largura}
          altura={mapaAtual.altura}
          intensidadeCarmesim={intensidadeCarmesim}
          qualidade={qualidade}
          violencia={violenciaMapa}
        />

        <PecasCena
          instancias={expandido.instancias}
          tiles={expandido.tiles}
          largura={mapaAtual.largura}
          tokens={mapaAtual.tokens}
          entrada={mapaAtual.entrada}
          qualidade={qualidade}
          violencia={violenciaMapa}
          selecionados={selecionados}
          onClicarObjeto={(id, shift) => selecionar([id], shift)}
        />

        <TokensCena
          tokens={mapaRender.tokens}
          tiles={expandido.tiles}
          largura={mapaRender.largura}
          tokenSelecionadoId={previaJogadores ? null : tokenSelecionadoId}
          onClicarToken={previaJogadores ? undefined : (id) => selecionarToken(id)}
        />

        <NeblinaCena
          neblina={mapaRender.neblina}
          modoJogadores={previaJogadores}
          regua={regua}
        />

        <ParticulasCena
          clima={mapaAtual.ambiente.clima}
          largura={mapaAtual.largura}
          altura={mapaAtual.altura}
          qualidade={qualidade}
        />
      </Canvas>

      <footer className="hud-rodape">
        {modo === 'editor' && fpsAtual !== null ? `${fpsAtual} FPS • ` : ''}
        Ferramenta: {ferramenta} • Objetos: {mapaAtual.objetos.length} • Ctrl+Z/Y: Desfazer/Refazer • R: Girar • Del: Apagar
      </footer>
    </div>
  );
}
