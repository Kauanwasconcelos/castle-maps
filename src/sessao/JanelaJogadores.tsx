import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { expandirMapa } from '../dados/expansor-mapa';
import { TerrenoCena } from '../cena/TerrenoCena';
import { PecasCena } from '../cena/PecasCena';
import { IluminacaoCena } from '../cena/IluminacaoCena';
import { ParticulasCena } from '../cena/ParticulasCena';
import { TokensCena } from '../cena/TokensCena';
import { NeblinaCena } from '../cena/NeblinaCena';
import { INTENSIDADE_CARMESIM_PADRAO, resolverTemaCarmesim } from '../cena/tema-carmesim';
import { CANAL_TV_NOME } from './store-sessao';
import type { CameraJogadores, PacoteSincronizacaoTV } from './filtro-jogadores';

function CameraTVSync({ cam }: { cam: CameraJogadores }) {
  const { camera } = useThree();
  useEffect(() => {
    const ang = Math.PI / 4 + cam.passoGiro * (Math.PI / 2);
    const dist = 42;
    camera.position.set(
      cam.centro[0] + Math.cos(ang) * dist,
      34,
      cam.centro[1] + Math.sin(ang) * dist,
    );
    camera.lookAt(cam.centro[0], 0, cam.centro[1]);
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = cam.zoom;
      camera.updateProjectionMatrix();
    }
  }, [camera, cam]);
  return null;
}

export function JanelaJogadores() {
  const [pacote, setPacote] = useState<PacoteSincronizacaoTV | null>(null);

  useEffect(() => {
    document.title = 'CASTLE Maps — Visão dos Jogadores';
    const canal = new BroadcastChannel(CANAL_TV_NOME);
    canal.onmessage = (ev: MessageEvent) => {
      if (ev.data?.tipo === 'estado-tv' && ev.data.pacote) {
        setPacote(ev.data.pacote as PacoteSincronizacaoTV);
      }
    };
    canal.postMessage({ tipo: 'solicitar-estado' });
    return () => canal.close();
  }, []);

  const mapa = pacote?.mapa ?? null;
  const expandido = useMemo(() => (mapa ? expandirMapa(mapa) : null), [mapa]);

  if (!pacote || !mapa || !expandido) {
    return (
      <div className="tv-espera">
        <h1>CASTLE MAPS</h1>
        <p>Aguardando o Mestre liberar o mapa...</p>
      </div>
    );
  }

  const intensidadeCarmesim =
    mapa.ambiente.intensidadeCarmesim ?? INTENSIDADE_CARMESIM_PADRAO;
  const tema = resolverTemaCarmesim(intensidadeCarmesim);
  const corFundo = mapa.ambiente.luz === 'sol' ? '#22222b' : tema.ceuNevoa;

  return (
    <div className="cena-tela-cheia">
      {pacote.opcoes.telaPreta && (
        <div className="tv-preta" aria-label="Tela preta ativa" />
      )}
      {!pacote.opcoes.telaPreta && pacote.iniciativa?.visivel && (
        <div className="tv-iniciativa" aria-label="Ordem de iniciativa dos jogadores">
          {pacote.iniciativa.entradas.map((ent, idx) => {
            const ativo = ent.id === pacote.iniciativa?.turnoAtualId;
            return (
              <div
                key={ent.id}
                className={`tv-carta ${ativo ? 'ativa' : ''} ${ent.carta.ehCuringa ? 'curinga' : ''}`}
              >
                <span className="tv-carta-valor">{ent.carta.rotulo}</span>
                <span className="tv-carta-nome">
                  {idx + 1}. {ent.nome}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <Canvas
        shadows={{ type: THREE.PCFSoftShadowMap }}
        dpr={[1, 1.5]}
        orthographic
        camera={{ zoom: pacote.camera.zoom, near: -80, far: 220, position: [45, 34, 45] }}
      >
        <color attach="background" args={[corFundo]} />
        {mapa.ambiente.nevoa > 0 && (
          <fogExp2 attach="fog" args={[corFundo, mapa.ambiente.nevoa * 0.008]} />
        )}
        <CameraTVSync cam={pacote.camera} />
        <IluminacaoCena
          ambiente={mapa.ambiente}
          instancias={expandido.instancias}
          tiles={expandido.tiles}
          largura={mapa.largura}
          altura={mapa.altura}
          foco={pacote.camera.centro}
          qualidade="media"
          anguloLuz={pacote.anguloLuz}
          versaoCena={pacote.timestamp}
        />
        <TerrenoCena
          tiles={expandido.tiles}
          largura={mapa.largura}
          altura={mapa.altura}
          intensidadeCarmesim={intensidadeCarmesim}
          qualidade="media"
          violencia={mapa.ambiente.violencia ?? 'moderado'}
        />
        <PecasCena
          instancias={expandido.instancias}
          tiles={expandido.tiles}
          largura={mapa.largura}
          tokens={mapa.tokens}
          entrada={mapa.entrada}
          violencia={mapa.ambiente.violencia ?? 'moderado'}
        />
        <TokensCena tokens={mapa.tokens} tiles={expandido.tiles} largura={mapa.largura} />
        <NeblinaCena neblina={mapa.neblina} modoJogadores />
        <ParticulasCena
          clima={mapa.ambiente.clima}
          largura={mapa.largura}
          altura={mapa.altura}
          qualidade="media"
        />
      </Canvas>
    </div>
  );
}
