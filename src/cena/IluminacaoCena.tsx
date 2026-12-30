import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { MapaCompacto } from '../dados/schema-mapa';
import type { InstanciaObjeto, TileExpandido } from '../dados/expansor-mapa';
import { extrairFontesLuz, type FonteLuzPontual } from './selecao-luzes';
import { INTENSIDADE_CARMESIM_PADRAO, resolverTemaCarmesim } from './tema-carmesim';

export type QualidadeCena = 'baixa' | 'media' | 'alta';

interface PropsIluminacao {
  ambiente: MapaCompacto['ambiente'];
  instancias: InstanciaObjeto[];
  tiles: TileExpandido[];
  largura: number;
  altura: number;
  foco: [number, number];
  qualidade: QualidadeCena;
  anguloLuz: number;
  versaoCena: number;
}

function LuzPontualDinamica({
  luz,
  tamanhoSombra,
  qualidade,
}: {
  luz: FonteLuzPontual;
  tamanhoSombra: number;
  qualidade: QualidadeCena;
}) {
  const ref = useRef<THREE.PointLight>(null);
  const semente = useMemo(() => luz.x * 13.7 + luz.z * 7.3, [luz.x, luz.z]);

  useFrame(({ clock }) => {
    if (!ref.current || !luz.tremula) return;
    const t = clock.getElapsedTime();
    const osc = Math.sin(t * 7.5 + semente) * 0.14 + Math.sin(t * 13.1 + semente * 2) * 0.08;
    ref.current.intensity = Math.max(0.8, luz.intensidade * (1 + osc));
  });

  const ativarSombra = luz.comSombra && qualidade !== 'baixa';

  return (
    <pointLight
      ref={ref}
      position={[luz.x, luz.y, luz.z]}
      color={luz.cor}
      intensity={luz.intensidade}
      distance={luz.distancia}
      decay={1.6}
      castShadow={ativarSombra}
      shadow-mapSize-width={tamanhoSombra}
      shadow-mapSize-height={tamanhoSombra}
      shadow-bias={-0.002}
      shadow-radius={3}
    />
  );
}

export function IluminacaoCena({
  ambiente,
  instancias,
  tiles,
  largura,
  altura,
  foco,
  qualidade,
  anguloLuz,
  versaoCena,
}: PropsIluminacao) {
  const { gl, scene } = useThree();
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const acumuladorSombra = useRef(0);

  // Foca a sombra direcional perto da câmera (ótimo para mapas grandes até 90x70)
  const alvoX = foco[0] ?? largura / 2;
  const alvoZ = foco[1] ?? altura / 2;
  const alcance = Math.min(28, Math.max(largura, altura) * 0.72);
  const raio = alcance * 1.15;

  const dirPos = useMemo<[number, number, number]>(() => {
    const rad = (anguloLuz * Math.PI) / 180;
    return [alvoX + Math.cos(rad) * raio, 26, alvoZ + Math.sin(rad) * raio];
  }, [anguloLuz, alvoX, alvoZ, raio]);

  useEffect(() => {
    const light = dirLightRef.current;
    if (!light) return;
    light.target.position.set(alvoX, 0, alvoZ);
    scene.add(light.target);
    light.target.updateMatrixWorld();
    return () => {
      scene.remove(light.target);
    };
  }, [scene, alvoX, alvoZ]);

  const tema = useMemo(
    () => resolverTemaCarmesim(ambiente.intensidadeCarmesim ?? INTENSIDADE_CARMESIM_PADRAO),
    [ambiente.intensidadeCarmesim],
  );

  const rimPos = useMemo<[number, number, number]>(() => {
    const rad = ((anguloLuz + 180) * Math.PI) / 180;
    return [alvoX + Math.cos(rad) * raio, 12, alvoZ + Math.sin(rad) * raio];
  }, [anguloLuz, alvoX, alvoZ, raio]);

  const corPrincipal =
    ambiente.luz === 'lua'
      ? tema.luaPrincipal
      : ambiente.luz === 'sol'
        ? '#fff5e0'
        : ambiente.luz === 'crepusculo'
          ? '#e8c4b4'
          : ambiente.luz === 'eclipse'
            ? '#e0b8c2'
            : '#c4c8d4';

  const intensidadeDir =
    ambiente.luz === 'sol'
      ? 2.9
      : ambiente.luz === 'crepusculo'
        ? 2.4
        : ambiente.luz === 'lua'
          ? 2.85
          : ambiente.luz === 'eclipse'
            ? 2.2
            : 1.85;

  const intensidadeAmb =
    ambiente.luz === 'sol'
      ? 0.68
      : ambiente.luz === 'subterraneo'
        ? 0.56
        : ambiente.luz === 'eclipse'
          ? 0.58
          : 0.62;

  const tamanhoSombraDir = qualidade === 'alta' ? 2048 : qualidade === 'media' ? 1024 : 512;
  const tamanhoSombraPonto = qualidade === 'alta' ? 512 : 256;

  const fontes = useMemo(
    () => extrairFontesLuz(instancias, tiles, largura, foco[0], foco[1], 4),
    [instancias, tiles, largura, foco],
  );

  // Atualiza shadowMap sob demanda quando a cena, ângulo ou qualidade muda
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
  }, [gl, versaoCena, anguloLuz, qualidade, fontes]);

  // Atualização cadenciada para sombras tremulantes sem custo todo frame
  useFrame((_, delta) => {
    if (qualidade === 'baixa') return;
    acumuladorSombra.current += delta;
    const intervalo = qualidade === 'alta' ? 0.12 : 0.25;
    if (acumuladorSombra.current >= intervalo) {
      acumuladorSombra.current = 0;
      gl.shadowMap.needsUpdate = true;
    }
  });

  return (
    <>
      <ambientLight intensity={intensidadeAmb} color={tema.luaPrincipal} />
      <hemisphereLight args={[tema.luaPrincipal, tema.sombraChao, 0.85]} />
      <directionalLight
        position={rimPos}
        intensity={tema.intensidadeBorda}
        color={tema.luzBorda}
      />
      <directionalLight
        ref={dirLightRef}
        position={dirPos}
        intensity={intensidadeDir}
        color={corPrincipal}
        castShadow
        shadow-mapSize-width={tamanhoSombraDir}
        shadow-mapSize-height={tamanhoSombraDir}
        shadow-camera-left={-alcance}
        shadow-camera-right={alcance}
        shadow-camera-top={alcance}
        shadow-camera-bottom={-alcance}
        shadow-camera-near={1}
        shadow-camera-far={95}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={2.5}
      />
      {fontes.map((luz) => (
        <LuzPontualDinamica
          key={luz.id}
          luz={luz}
          tamanhoSombra={tamanhoSombraPonto}
          qualidade={qualidade}
        />
      ))}
    </>
  );
}
