import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { QualidadeCena } from '../../cena/IluminacaoCena';
import type { EntradaIniciativa } from '../store-sessao';
import { obterTexturaFrenteCarta, obterTexturaVersoCarta } from './texturas-cartas';

interface PropsCenaBaralho {
  entradas: EntradaIniciativa[];
  turnoAtualIdx: number;
  cartasRestantes: number;
  qualidade: QualidadeCena;
  pausado?: boolean;
  pulsoEmbaralhar: number;
  pulsoCuringa: number;
  onPuxarAlavanca: () => void;
  onClicarBaralho: () => void;
  onClicarCarta: (idx: number) => void;
}

function criarGeometriaEngrenagem(raioExt: number, raioInt: number, dentes: number, espessura = 0.14): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const passo = (Math.PI * 2) / dentes;
  for (let i = 0; i < dentes; i++) {
    const a0 = i * passo;
    const a1 = a0 + passo * 0.22;
    const a2 = a0 + passo * 0.5;
    const a3 = a0 + passo * 0.72;
    if (i === 0) shape.moveTo(Math.cos(a0) * raioInt, Math.sin(a0) * raioInt);
    else shape.lineTo(Math.cos(a0) * raioInt, Math.sin(a0) * raioInt);
    shape.lineTo(Math.cos(a1) * raioExt, Math.sin(a1) * raioExt);
    shape.lineTo(Math.cos(a2) * raioExt, Math.sin(a2) * raioExt);
    shape.lineTo(Math.cos(a3) * raioInt, Math.sin(a3) * raioInt);
  }
  shape.closePath();

  const furo = new THREE.Path();
  furo.absarc(0, 0, raioInt * 0.38, 0, Math.PI * 2, true);
  shape.holes.push(furo);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: espessura,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function Engrenagem3D({
  posicao,
  raio,
  dentes,
  vel,
  cor,
  aceleracaoRef,
}: {
  posicao: [number, number, number];
  raio: number;
  dentes: number;
  vel: number;
  cor: string;
  aceleracaoRef: React.MutableRefObject<number>;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => criarGeometriaEngrenagem(raio, raio * 0.78, dentes), [raio, dentes]);
  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += vel * (1 + aceleracaoRef.current * 5) * Math.min(delta, 0.05);
  });

  return (
    <mesh ref={ref} geometry={geo} position={posicao} castShadow receiveShadow>
      <meshStandardMaterial color={cor} metalness={0.82} roughness={0.32} />
    </mesh>
  );
}

function VaporSteampunk({
  qualidade,
  pulsoCuringa,
}: {
  qualidade: QualidadeCena;
  pulsoCuringa: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const qtd = qualidade === 'alta' ? 42 : qualidade === 'media' ? 26 : 12;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const explosaoRef = useRef(0);

  useEffect(() => {
    if (pulsoCuringa > 0) explosaoRef.current = 1.6;
  }, [pulsoCuringa]);

  const particulas = useMemo(
    () =>
      Array.from({ length: qtd }, (_, i) => ({
        lado: i % 2 === 0 ? -4.35 : 4.35,
        x: (i % 2 === 0 ? -4.35 : 4.35) + (Math.random() - 0.5) * 0.3,
        y: Math.random() * 2.2,
        z: -2.1 + (Math.random() - 0.5) * 0.6,
        vy: 0.7 + Math.random() * 0.7,
        escala: 0.14 + Math.random() * 0.18,
      })),
    [qtd],
  );

  useFrame((_, delta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    explosaoRef.current = Math.max(0, explosaoRef.current - dt * 1.1);
    const boost = 1 + explosaoRef.current * 2.2;

    for (let i = 0; i < qtd; i++) {
      const p = particulas[i];
      p.y += p.vy * boost * dt;
      p.x += (p.lado < 0 ? 0.35 : -0.35) * boost * dt;
      if (p.y > 2.6 + explosaoRef.current) {
        p.y = 0.25;
        p.x = p.lado + (Math.random() - 0.5) * 0.25;
        p.z = -2.1 + (Math.random() - 0.5) * 0.5;
      }
      const s = p.escala * (1 + p.y * 0.45) * (1 + explosaoRef.current * 0.6);
      dummy.position.set(p.x, p.y, p.z);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, qtd]}>
      <sphereGeometry args={[0.35, 8, 8]} />
      <meshStandardMaterial color="#e6dfd5" transparent opacity={0.28} depthWrite={false} />
    </instancedMesh>
  );
}

function Alavanca3D({
  pulsoEmbaralhar,
  onPuxar,
}: {
  pulsoEmbaralhar: number;
  onPuxar: () => void;
}) {
  const hasteRef = useRef<THREE.Group>(null);
  const animRef = useRef(0);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (pulsoEmbaralhar > 0) animRef.current = 1;
  }, [pulsoEmbaralhar]);

  useFrame((_, delta) => {
    if (!hasteRef.current) return;
    animRef.current = Math.max(0, animRef.current - delta * 2.2);
    const alvoRot = -0.35 + Math.sin(animRef.current * Math.PI) * 1.15;
    hasteRef.current.rotation.x = THREE.MathUtils.lerp(hasteRef.current.rotation.x, alvoRot, 0.25);
  });

  return (
    <group
      position={[4.05, 0.15, 0.55]}
      onClick={(e) => {
        e.stopPropagation();
        animRef.current = 1;
        onPuxar();
      }}
      onPointerOver={() => setHover(true)}
      onPointerOut={() => setHover(false)}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.75, 0.35, 1.05]} />
        <meshStandardMaterial color="#8f6729" metalness={0.85} roughness={0.32} />
      </mesh>
      <group ref={hasteRef} position={[0, 0.15, 0]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.09, 1.3, 10]} />
          <meshStandardMaterial color="#c4943f" metalness={0.88} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <sphereGeometry args={[0.22, 14, 14]} />
          <meshStandardMaterial
            color={hover ? '#b82c34' : '#8b1e24'}
            emissive={hover ? '#ff6a2b' : '#240709'}
            emissiveIntensity={hover ? 0.55 : 0.2}
            roughness={0.35}
          />
        </mesh>
      </group>
      <Html position={[0, 1.9, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span className="token-rotulo">Alavanca (Embaralhar)</span>
      </Html>
    </group>
  );
}

function CartaDistribuida3D({
  entrada,
  idx,
  total,
  ativa,
  onClicar,
}: {
  entrada: EntradaIniciativa;
  idx: number;
  total: number;
  ativa: boolean;
  onClicar: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const progresso = useRef(0);

  const texFrente = useMemo(() => obterTexturaFrenteCarta(entrada.carta), [entrada.carta]);
  const texVerso = useMemo(() => obterTexturaVersoCarta(), []);

  const espaco = Math.min(1.55, 6.8 / Math.max(1, total));
  const alvoX = (idx - (total - 1) / 2) * espaco + 0.15;
  const alvoZ = 0.72;

  useEffect(() => {
    progresso.current = 0;
  }, [entrada.carta.id]);

  useFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    progresso.current = Math.min(1, progresso.current + Math.min(delta, 0.05) * 2.4);
    const t = 1 - Math.pow(1 - progresso.current, 3);

    const origemX = -3.7;
    const origemZ = -0.7;
    const arcoY = Math.sin(t * Math.PI) * 1.45;
    const elevHover = hover ? 0.35 : ativa ? 0.24 : 0;

    g.position.x = THREE.MathUtils.lerp(origemX, alvoX, t);
    g.position.z = THREE.MathUtils.lerp(origemZ, alvoZ, t);
    g.position.y = 0.18 + arcoY + elevHover;
    g.rotation.z = THREE.MathUtils.lerp(Math.PI, 0, t);
    g.rotation.x = hover || ativa ? -0.22 : -0.06;

    if (entrada.carta.ehCuringa && progresso.current >= 1) {
      g.position.y += Math.sin(clock.getElapsedTime() * 3.5) * 0.04;
    }
  });

  return (
    <group
      ref={ref}
      position={[-3.7, 0.3, -0.7]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
      }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        onClicar();
      }}
    >
      {/* Corpo da carta */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.04, 1.66]} />
        <meshStandardMaterial
          color={ativa ? '#f0c467' : entrada.carta.ehCuringa ? '#d4a23d' : '#7a5926'}
          metalness={0.75}
          roughness={0.35}
        />
      </mesh>
      {/* Frente */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.12, 1.6]} />
        <meshStandardMaterial
          map={texFrente}
          emissive={entrada.carta.ehCuringa ? '#ff9d2e' : ativa ? '#d4af37' : '#000000'}
          emissiveIntensity={entrada.carta.ehCuringa ? 0.25 : ativa ? 0.14 : 0}
          roughness={0.45}
        />
      </mesh>
      {/* Verso */}
      <mesh position={[0, -0.024, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.12, 1.6]} />
        <meshStandardMaterial map={texVerso} roughness={0.5} />
      </mesh>
      {ativa && (
        <pointLight position={[0, 0.7, 0]} color="#ffb84d" intensity={2.2} distance={3.5} />
      )}
      <Html position={[0, 0.52, 0.98]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <span
          className="token-rotulo"
          style={{
            borderColor: ativa ? '#f5d27a' : entrada.carta.ehCuringa ? '#ff6a2b' : '#7d5b24',
            background: ativa ? 'rgba(139, 30, 36, 0.92)' : 'rgba(18, 13, 12, 0.88)',
          }}
        >
          {idx + 1}. {entrada.nome} ({entrada.carta.rotulo})
        </span>
      </Html>
    </group>
  );
}

function CenaInterna(props: PropsCenaBaralho) {
  const {
    entradas,
    turnoAtualIdx,
    cartasRestantes,
    qualidade,
    pulsoEmbaralhar,
    pulsoCuringa,
    onPuxarAlavanca,
    onClicarBaralho,
    onClicarCarta,
  } = props;

  const aceleracaoRef = useRef(0);
  const texVerso = useMemo(() => obterTexturaVersoCarta(), []);

  useEffect(() => {
    if (pulsoEmbaralhar > 0) aceleracaoRef.current = 1.4;
  }, [pulsoEmbaralhar]);

  useFrame((_, delta) => {
    aceleracaoRef.current = Math.max(0, aceleracaoRef.current - delta * 1.1);
  });

  const alturaMonte = Math.max(0.08, (cartasRestantes / 54) * 0.55);
  const shadowSize = qualidade === 'alta' ? 1024 : 512;

  const rebites: [number, number][] = [
    [-4.6, -2.5], [0, -2.5], [4.6, -2.5],
    [-4.6, 2.5], [0, 2.5], [4.6, 2.5],
  ];

  return (
    <>
      <color attach="background" args={['#110c0a']} />
      <ambientLight intensity={0.45} color="#ffdcb5" />
      <pointLight
        position={[0, 6.2, 2.5]}
        color="#ffbe6b"
        intensity={26}
        distance={18}
        decay={1.4}
        castShadow={qualidade !== 'baixa'}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
      />
      <pointLight position={[-4.2, 3.2, -2.2]} color="#ff8f3a" intensity={9} distance={10} />
      <pointLight position={[4.2, 3.2, -2.2]} color="#d4af37" intensity={9} distance={10} />

      {/* Mesa de couro escuro */}
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.14, 5.2]} />
        <meshStandardMaterial color="#241813" roughness={0.85} metalness={0.08} />
      </mesh>
      {/* Moldura de latão */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[9.9, 0.18, 5.7]} />
        <meshStandardMaterial color="#9c7330" metalness={0.82} roughness={0.34} />
      </mesh>
      {rebites.map(([rx, rz], i) => (
        <mesh key={i} position={[rx, 0.04, rz]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#d4aa52" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}

      {/* Tubos de cobre laterais */}
      {[-4.55, 4.55].map((x, i) => (
        <group key={i} position={[x, 0.28, -2.1]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.14, 0.14, 0.7, 12]} />
            <meshStandardMaterial color="#b5673b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.15, 0.65, 12]} />
            <meshStandardMaterial color="#a65b32" metalness={0.85} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Engrenagens girando */}
      <Engrenagem3D posicao={[-2.4, 0.03, -1.75]} raio={0.95} dentes={14} vel={0.55} cor="#b38435" aceleracaoRef={aceleracaoRef} />
      <Engrenagem3D posicao={[-0.95, 0.05, -1.95]} raio={0.62} dentes={10} vel={-0.85} cor="#9e5a31" aceleracaoRef={aceleracaoRef} />
      <Engrenagem3D posicao={[2.55, 0.03, -1.7]} raio={0.88} dentes={12} vel={-0.6} cor="#b38435" aceleracaoRef={aceleracaoRef} />

      <VaporSteampunk qualidade={qualidade} pulsoCuringa={pulsoCuringa} />

      {/* Monte de cartas clicável */}
      <group
        position={[-3.7, alturaMonte / 2 + 0.02, -0.7]}
        onClick={(e) => {
          e.stopPropagation();
          onClicarBaralho();
        }}
      >
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.22, alturaMonte, 1.7]} />
          <meshStandardMaterial color="#593f1c" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, alturaMonte / 2 + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.18, 1.66]} />
          <meshStandardMaterial map={texVerso} roughness={0.45} />
        </mesh>
        <Html position={[0, alturaMonte / 2 + 0.45, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <span className="token-rotulo">Baralho ({cartasRestantes}/54)</span>
        </Html>
      </group>

      <Alavanca3D pulsoEmbaralhar={pulsoEmbaralhar} onPuxar={onPuxarAlavanca} />

      {entradas.map((ent, idx) => (
        <CartaDistribuida3D
          key={`${ent.id}-${ent.carta.id}`}
          entrada={ent}
          idx={idx}
          total={entradas.length}
          ativa={idx === turnoAtualIdx}
          onClicar={() => onClicarCarta(idx)}
        />
      ))}
    </>
  );
}

export function CenaBaralhoSteampunk(props: PropsCenaBaralho) {
  const dpr: [number, number] =
    props.qualidade === 'alta' ? [1, 2] : props.qualidade === 'media' ? [1, 1.5] : [0.75, 1];

  return (
    <Canvas
      frameloop={props.pausado ? 'never' : 'always'}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={dpr}
      camera={{ position: [0, 6.2, 5.4], fov: 42 }}
      gl={{ antialias: props.qualidade !== 'baixa', powerPreference: 'high-performance' }}
    >
      <CenaInterna {...props} />
    </Canvas>
  );
}
