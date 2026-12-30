import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MAPA_TERRENOS, type NivelViolencia } from '../dados/catalogo';
import type { TileExpandido } from '../dados/expansor-mapa';
import {
  corTerrenoComTema,
  INTENSIDADE_CARMESIM_PADRAO,
  resolverTemaCarmesim,
} from './tema-carmesim';
import { obterTexturaTerreno } from './materiais-pbr';
import { dividirTilesEmChunks, type BlocoTerreno } from './chunks-terreno';
import type { QualidadeCena } from './IluminacaoCena';

export const ALTURA_NIVEL = 0.45;
const ESPESSURA_BASE = 0.6;
const GEO_BLOCO_UNICO = new THREE.BoxGeometry(0.98, 1, 0.98);

interface PropsGrupoTerreno {
  tipo: string;
  tiles: TileExpandido[];
  intensidadeCarmesim: number;
  qualidade: QualidadeCena;
}

function GrupoTerrenoInstanced({ tipo, tiles, intensidadeCarmesim, qualidade }: PropsGrupoTerreno) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const def = MAPA_TERRENOS.get(tipo);
  const tema = useMemo(() => resolverTemaCarmesim(intensidadeCarmesim), [intensidadeCarmesim]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();

    tiles.forEach((tile, i) => {
      if (tipo === 'abismo') {
        dummy.position.set(tile.x, -1.25, tile.y);
        dummy.scale.set(1.02, 0.16, 1.02);
      } else {
        const topoY = tile.nivel * ALTURA_NIVEL;
        const alturaBloco = Math.max(0.25, ESPESSURA_BASE + (tile.nivel + 2) * ALTURA_NIVEL);
        dummy.position.set(tile.x, topoY - alturaBloco / 2, tile.y);
        dummy.scale.set(1, alturaBloco, 1);
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [tiles, tipo]);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    const t = clock.getElapsedTime();
    if (tipo === 'lava') {
      matRef.current.emissiveIntensity = 0.75 + Math.sin(t * 2.5) * 0.25;
    } else if (tipo === 'abismo') {
      matRef.current.emissiveIntensity = tema.abismoEmissivoInt * (0.88 + Math.sin(t * 1.4) * 0.12);
    } else if (tipo === 'agua' || tipo === 'sangue') {
      matRef.current.roughness = 0.16 + Math.sin(t * 1.8) * 0.06;
    }
  });

  if (tipo === 'abismo') {
    return (
      <instancedMesh ref={meshRef} args={[GEO_BLOCO_UNICO, undefined, tiles.length]} frustumCulled>
        <meshStandardMaterial
          ref={matRef}
          color={tema.abismoCor}
          emissive={tema.abismoEmissivo}
          emissiveIntensity={tema.abismoEmissivoInt}
          roughness={0.9}
        />
      </instancedMesh>
    );
  }

  const isLiquido = tipo === 'agua' || tipo === 'sangue' || tipo === 'lava';
  const corFinal = corTerrenoComTema(tipo, def?.corBase ?? '#57585c', intensidadeCarmesim);
  const texTerreno = useMemo(
    () => obterTexturaTerreno(tipo, corFinal, qualidade !== 'baixa'),
    [tipo, corFinal, qualidade],
  );
  const emissivo =
    tipo === 'lava' ? '#d94814' : tipo === 'agua' ? tema.aguaEmissivo : '#000000';
  const emissivoInt = tipo === 'lava' ? 0.8 : tipo === 'agua' ? tema.aguaEmissivoInt : 0;

  return (
    <instancedMesh
      ref={meshRef}
      args={[GEO_BLOCO_UNICO, undefined, tiles.length]}
      receiveShadow
      castShadow={false}
      frustumCulled
    >
      <meshStandardMaterial
        ref={matRef}
        color={texTerreno ? '#ffffff' : corFinal}
        map={texTerreno?.map}
        normalMap={texTerreno?.normalMap}
        roughness={isLiquido ? 0.18 : tipo === 'metal' ? 0.35 : 0.84}
        metalness={tipo === 'metal' ? 0.65 : isLiquido ? 0.22 : 0.05}
        emissive={emissivo}
        emissiveIntensity={emissivoInt}
      />
    </instancedMesh>
  );
}

const BlocoChunkMemo = memo(
  function BlocoChunk({
    bloco,
    intensidadeCarmesim,
    qualidade,
    violencia,
  }: {
    bloco: BlocoTerreno;
    intensidadeCarmesim: number;
    qualidade: QualidadeCena;
    violencia: NivelViolencia;
  }) {
    return (
      <group name={`chunk-${bloco.chave}`}>
        {bloco.grupos.map(([tipo, lista]) => (
          <GrupoTerrenoInstanced
            key={tipo}
            tipo={violencia === 'nenhum' && tipo === 'sangue' ? 'pedra' : tipo}
            tiles={lista}
            intensidadeCarmesim={intensidadeCarmesim}
            qualidade={qualidade}
          />
        ))}
      </group>
    );
  },
  (prev, next) =>
    prev.bloco.hash === next.bloco.hash &&
    prev.intensidadeCarmesim === next.intensidadeCarmesim &&
    prev.qualidade === next.qualidade &&
    prev.violencia === next.violencia,
);

interface PropsTerrenoCena {
  tiles: TileExpandido[];
  largura: number;
  altura: number;
  intensidadeCarmesim?: number;
  qualidade?: QualidadeCena;
  violencia?: NivelViolencia;
}

export function TerrenoCena({
  tiles,
  largura,
  altura,
  intensidadeCarmesim = INTENSIDADE_CARMESIM_PADRAO,
  qualidade = 'media',
  violencia = 'moderado',
}: PropsTerrenoCena) {
  const chunks = useMemo(() => dividirTilesEmChunks(tiles), [tiles]);

  const gradeGeo = useMemo(() => {
    const pontos: number[] = [];
    const y = 0.02;
    const minX = -0.5;
    const maxX = largura - 0.5;
    const minZ = -0.5;
    const maxZ = altura - 0.5;
    for (let x = 0; x <= largura; x++) {
      const px = minX + x;
      pontos.push(px, y, minZ, px, y, maxZ);
    }
    for (let z = 0; z <= altura; z++) {
      const pz = minZ + z;
      pontos.push(minX, y, pz, maxX, y, pz);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pontos, 3));
    return geo;
  }, [largura, altura]);

  return (
    <group name="terreno-cena">
      {chunks.map((bloco) => (
        <BlocoChunkMemo
          key={bloco.chave}
          bloco={bloco}
          intensidadeCarmesim={intensidadeCarmesim}
          qualidade={qualidade}
          violencia={violencia}
        />
      ))}
      <lineSegments geometry={gradeGeo}>
        <lineBasicMaterial color="#4a2e38" transparent opacity={0.38} />
      </lineSegments>
    </group>
  );
}
