import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { MapaCompacto } from '../dados/schema-mapa';
import { distanciaEmQuadrados } from '../sessao/swade-utils';

interface PropsNeblinaCena {
  neblina: MapaCompacto['neblina'];
  modoJogadores: boolean;
  regua?: { de: [number, number]; ate: [number, number] } | null;
}

export function NeblinaCena({ neblina, modoJogadores, regua }: PropsNeblinaCena) {
  const geoRegua = useMemo(() => {
    if (!regua) return null;
    const pts = [
      new THREE.Vector3(regua.de[0], 0.35, regua.de[1]),
      new THREE.Vector3(regua.ate[0], 0.35, regua.ate[1]),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [regua]);

  const dist = regua
    ? distanciaEmQuadrados(regua.de[0], regua.de[1], regua.ate[0], regua.ate[1])
    : 0;

  return (
    <group name="neblina-e-regua">
      {neblina.map((area, idx) => {
        if (area.revelada) return null;
        const cx = area.x + area.l / 2 - 0.5;
        const cz = area.y + area.a / 2 - 0.5;
        return (
          <mesh key={idx} position={[cx, modoJogadores ? 2.1 : 1.6, cz]}>
            <boxGeometry args={[area.l, modoJogadores ? 4.2 : 0.15, area.a]} />
            <meshBasicMaterial
              color="#07070b"
              transparent={!modoJogadores}
              opacity={modoJogadores ? 1 : 0.52}
              depthWrite={modoJogadores}
            />
          </mesh>
        );
      })}

      {regua && geoRegua && !modoJogadores && (
        <group>
          <lineSegments geometry={geoRegua}>
            <lineBasicMaterial color="#d4af37" />
          </lineSegments>
          <mesh position={[regua.de[0], 0.36, regua.de[1]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.28, 16]} />
            <meshBasicMaterial color="#d4af37" />
          </mesh>
          <mesh position={[regua.ate[0], 0.36, regua.ate[1]]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.28, 16]} />
            <meshBasicMaterial color="#d4af37" />
          </mesh>
          <Html
            position={[(regua.de[0] + regua.ate[0]) / 2, 0.9, (regua.de[1] + regua.ate[1]) / 2]}
            center
            zIndexRange={[6, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <span className="token-rotulo">
              {dist} quad ({(dist * 2).toFixed(1)}m)
            </span>
          </Html>
        </group>
      )}
    </group>
  );
}
