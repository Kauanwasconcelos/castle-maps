import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { MapaCompacto } from '../dados/schema-mapa';
import type { QualidadeCena } from './IluminacaoCena';

interface PropsParticulas {
  clima: MapaCompacto['ambiente']['clima'];
  largura: number;
  altura: number;
  qualidade: QualidadeCena;
}

const COR_CLIMA: Record<MapaCompacto['ambiente']['clima'], string> = {
  limpo: '#ffffff',
  petalas: '#e89ab0',
  brasas: '#ff7b29',
  cinzas: '#bdb8b4',
  chuva: '#b2d6f0',
  neve: '#eef4fa',
};

function criarTexturaCirculoSuave(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function criarGeometriaPetala(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.14);
  shape.bezierCurveTo(0.11, -0.08, 0.12, 0.08, 0, 0.16);
  shape.bezierCurveTo(-0.12, 0.08, -0.11, -0.08, 0, -0.14);
  return new THREE.ShapeGeometry(shape, 6);
}

function ChuvaLinhas({ largura, altura, qtd }: { largura: number; altura: number; qtd: number }) {
  const ref = useRef<THREE.LineSegments>(null);

  const { posicoes, velocidades } = useMemo(() => {
    const pos = new Float32Array(qtd * 6);
    const vel = new Float32Array(qtd);
    for (let i = 0; i < qtd; i++) {
      const x = Math.random() * largura;
      const y = Math.random() * 14 + 0.5;
      const z = Math.random() * altura;
      const i6 = i * 6;
      pos[i6] = x;
      pos[i6 + 1] = y;
      pos[i6 + 2] = z;
      pos[i6 + 3] = x - 0.12;
      pos[i6 + 4] = y - 0.72;
      pos[i6 + 5] = z + 0.08;
      vel[i] = 11 + Math.random() * 5;
    }
    return { posicoes: pos, velocidades: vel };
  }, [qtd, largura, altura]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const attr = ref.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < qtd; i++) {
      const i6 = i * 6;
      const dy = velocidades[i] * dt;
      arr[i6] -= dt * 1.4;
      arr[i6 + 1] -= dy;
      arr[i6 + 2] += dt * 0.9;
      arr[i6 + 3] = arr[i6] - 0.12;
      arr[i6 + 4] = arr[i6 + 1] - 0.72;
      arr[i6 + 5] = arr[i6 + 2] + 0.08;

      if (arr[i6 + 1] < 0.2) {
        const nx = Math.random() * largura;
        const ny = 12 + Math.random() * 3;
        const nz = Math.random() * altura;
        arr[i6] = nx;
        arr[i6 + 1] = ny;
        arr[i6 + 2] = nz;
        arr[i6 + 3] = nx - 0.12;
        arr[i6 + 4] = ny - 0.72;
        arr[i6 + 5] = nz + 0.08;
      }
    }
    attr.needsUpdate = true;
  });

  return (
    <lineSegments ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[posicoes, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={COR_CLIMA.chuva} transparent opacity={0.48} depthWrite={false} />
    </lineSegments>
  );
}

function PetalasInstanced({ largura, altura, qtd }: { largura: number; altura: number; qtd: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => criarGeometriaPetala(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const estado = useMemo(
    () =>
      Array.from({ length: qtd }, () => ({
        x: Math.random() * largura,
        y: Math.random() * 11 + 0.5,
        z: Math.random() * altura,
        vx: (Math.random() - 0.5) * 0.7 + 0.25,
        vy: -(0.55 + Math.random() * 0.55),
        vz: (Math.random() - 0.5) * 0.7,
        fase: Math.random() * Math.PI * 2,
        escala: 0.75 + Math.random() * 0.6,
      })),
    [qtd, largura, altura],
  );

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(({ clock }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < qtd; i++) {
      const p = estado[i];
      p.x += (p.vx + Math.sin(t * 1.4 + p.fase) * 0.35) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + Math.cos(t * 1.2 + p.fase) * 0.3) * dt;

      if (p.y < 0.15) {
        p.y = 11.2;
        p.x = Math.random() * largura;
        p.z = Math.random() * altura;
      }
      if (p.x < 0) p.x = largura;
      if (p.x > largura) p.x = 0;
      if (p.z < 0) p.z = altura;
      if (p.z > altura) p.z = 0;

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(t * 1.2 + p.fase, t * 0.9 + p.fase, Math.sin(t + p.fase));
      dummy.scale.setScalar(p.escala);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geo, undefined, qtd]}>
      <meshBasicMaterial
        color={COR_CLIMA.petalas}
        side={THREE.DoubleSide}
        transparent
        opacity={0.85}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

export function ParticulasCena({ clima, largura, altura, qualidade }: PropsParticulas) {
  const pontosRef = useRef<THREE.Points>(null);
  const texturaCircular = useMemo(() => criarTexturaCirculoSuave(), []);

  useEffect(() => () => texturaCircular.dispose(), [texturaCircular]);

  const quantidade =
    clima === 'limpo' ? 0 : qualidade === 'alta' ? 240 : qualidade === 'media' ? 130 : 60;

  const { posicoes, velocidades } = useMemo(() => {
    const pos = new Float32Array(quantidade * 3);
    const vel = new Float32Array(quantidade * 3);
    for (let i = 0; i < quantidade; i++) {
      pos[i * 3] = Math.random() * largura;
      pos[i * 3 + 1] = Math.random() * 11 + 0.5;
      pos[i * 3 + 2] = Math.random() * altura;

      vel[i * 3] = (Math.random() - 0.5) * 0.6;
      vel[i * 3 + 1] = clima === 'brasas' ? 0.8 + Math.random() * 0.8 : -(0.45 + Math.random() * 0.9);
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
    return { posicoes: pos, velocidades: vel };
  }, [quantidade, largura, altura, clima]);

  useFrame((_, delta) => {
    if (!pontosRef.current || quantidade === 0 || clima === 'chuva' || clima === 'petalas') return;
    const attr = pontosRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < quantidade; i++) {
      const ix = i * 3;
      arr[ix] += velocidades[ix] * dt;
      arr[ix + 1] += velocidades[ix + 1] * dt;
      arr[ix + 2] += velocidades[ix + 2] * dt;

      if (clima === 'brasas' && arr[ix + 1] > 12) arr[ix + 1] = 0.5;
      if (clima !== 'brasas' && arr[ix + 1] < 0.2) arr[ix + 1] = 11.5;
      if (arr[ix] < 0) arr[ix] = largura;
      if (arr[ix] > largura) arr[ix] = 0;
      if (arr[ix + 2] < 0) arr[ix + 2] = altura;
      if (arr[ix + 2] > altura) arr[ix + 2] = 0;
    }
    attr.needsUpdate = true;
  });

  if (quantidade === 0) return null;
  if (clima === 'chuva') return <ChuvaLinhas largura={largura} altura={altura} qtd={quantidade} />;
  if (clima === 'petalas') return <PetalasInstanced largura={largura} altura={altura} qtd={Math.floor(quantidade * 0.75)} />;

  return (
    <points ref={pontosRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[posicoes, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={COR_CLIMA[clima]}
        map={texturaCircular}
        size={6}
        sizeAttenuation={false}
        transparent
        alphaTest={0.05}
        opacity={0.85}
        depthWrite={false}
      />
    </points>
  );
}
