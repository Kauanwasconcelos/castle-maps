import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MAPA_PECAS, pecaPermitidaPorViolencia, type NivelViolencia } from '../dados/catalogo';
import type { InstanciaObjeto, TileExpandido } from '../dados/expansor-mapa';
import type { MapaCompacto } from '../dados/schema-mapa';
import { ALTURA_NIVEL } from './TerrenoCena';
import { obterPartesPrefab, type NivelDetalhe, type ParteGeometria } from './geometrias';
import { obterMaterialPbr } from './materiais-pbr';
import { paredeEntreCameraEAlvo } from './selecao-luzes';
import type { QualidadeCena } from './IluminacaoCena';

function LoteInstancedParte({
  parte,
  material,
  itens,
}: {
  parte: ParteGeometria;
  material: THREE.MeshStandardMaterial;
  itens: Array<{ x: number; y: number; z: number; rot: number; escala: number }>;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const pai = new THREE.Object3D();
    const filho = new THREE.Object3D();
    filho.position.set(...parte.posicao);
    if (parte.rotacao) filho.rotation.set(...parte.rotacao);
    filho.updateMatrix();
    const matFinal = new THREE.Matrix4();

    itens.forEach((it, i) => {
      pai.position.set(it.x, it.y, it.z);
      pai.rotation.set(0, -it.rot, 0);
      pai.scale.setScalar(it.escala);
      pai.updateMatrix();
      matFinal.multiplyMatrices(pai.matrix, filho.matrix);
      mesh.setMatrixAt(i, matFinal);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [parte, itens]);

  return (
    <instancedMesh
      ref={ref}
      args={[parte.geometria, material, itens.length]}
      castShadow
      receiveShadow
      frustumCulled
    />
  );
}

function GrupoInstancedPrefab({
  prefab,
  itens,
  nivelDetalhe,
  usarNormal,
}: {
  prefab: string;
  itens: Array<{ x: number; y: number; z: number; rot: number; escala: number }>;
  nivelDetalhe: NivelDetalhe;
  usarNormal: boolean;
}) {
  const def = MAPA_PECAS.get(prefab);
  const partes = useMemo(
    () =>
      obterPartesPrefab(
        prefab,
        def?.corBase ?? '#777777',
        def?.tamanho ?? [1, 1, 1],
        'intacto',
        nivelDetalhe,
      ),
    [prefab, def?.corBase, def?.tamanho, nivelDetalhe],
  );
  const materiais = useMemo(
    () =>
      partes.map((p) =>
        obterMaterialPbr(p.materialPbr, p.cor, usarNormal, p.emissivo, p.rugosidade, p.metalico),
      ),
    [partes, usarNormal],
  );

  return (
    <group name={`instanced-${prefab}`}>
      {partes.map((parte, idx) => (
        <LoteInstancedParte key={idx} parte={parte} material={materiais[idx]} itens={itens} />
      ))}
    </group>
  );
}

interface PropsModeloGlb {
  url: string;
}

function ModeloGlbCustom({ url }: PropsModeloGlb) {
  const { scene } = useGLTF(url);
  const clone = useMemo(() => scene.clone(), [scene]);
  return <primitive object={clone} castShadow receiveShadow />;
}

interface PropsPecaIndividual {
  inst: InstanciaObjeto;
  alturaBase: number;
  alvosTokens: [number, number][];
  selecionada: boolean;
  nivelDetalhe: NivelDetalhe;
  usarNormal: boolean;
  onClicar?: (id: string, shift: boolean) => void;
  glbUrl?: string;
}

const PREFABS_PAREDE = new Set(['parede', 'muralha', 'portao', 'porta', 'porta-correr']);

function PecaIndividual({
  inst,
  alturaBase,
  alvosTokens,
  selecionada,
  nivelDetalhe,
  usarNormal,
  onClicar,
  glbUrl,
}: PropsPecaIndividual) {
  const grupoRef = useRef<THREE.Group>(null);
  const def = MAPA_PECAS.get(inst.prefab);
  const ehParede = PREFABS_PAREDE.has(inst.prefab);

  const partes = useMemo(
    () =>
      obterPartesPrefab(
        inst.prefab,
        def?.corBase ?? '#777777',
        def?.tamanho ?? [1, 1, 1],
        inst.estado,
        nivelDetalhe,
      ),
    [inst.prefab, def?.corBase, def?.tamanho, inst.estado, nivelDetalhe],
  );

  const materiais = useMemo(
    () =>
      partes.map((p) => {
        const baseMat = obterMaterialPbr(
          p.materialPbr,
          p.cor,
          usarNormal,
          p.emissivo,
          p.rugosidade,
          p.metalico,
        );
        // Paredes precisam de instância própria para opacidade individual ao ocluir token
        return ehParede ? baseMat.clone() : baseMat;
      }),
    [partes, usarNormal, ehParede],
  );

  useFrame(({ camera, clock }) => {
    const g = grupoRef.current;
    if (!g) return;
    const t = clock.getElapsedTime();

    // Animações de Vida e Guerra
    if (inst.prefab === 'corvo' && inst.estado !== 'destruido') {
      const ang = t * 1.1 + inst.x * 0.7;
      g.position.set(inst.x + Math.cos(ang) * 1.4, alturaBase + Math.sin(t * 2.4) * 0.22, inst.y + Math.sin(ang) * 1.4);
      g.rotation.y = -ang + Math.PI / 2;
    } else if (inst.prefab === 'estandarte' && inst.estado !== 'destruido') {
      g.rotation.z = Math.sin(t * 2.8 + inst.x) * 0.06;
    } else if (inst.prefab === 'fumaca' && inst.estado !== 'destruido') {
      g.position.y = alturaBase + Math.sin(t * 1.4 + inst.x) * 0.14;
      g.rotation.y = t * 0.35;
    } else if (inst.prefab === 'fogo' && inst.estado !== 'destruido') {
      const s = inst.escala * (0.92 + Math.sin(t * 9.5 + inst.x) * 0.1);
      g.scale.set(inst.escala, s, inst.escala);
    } else if ((inst.prefab === 'morador' || inst.prefab === 'soldado') && inst.estado !== 'destruido') {
      g.rotation.z = Math.sin(t * 1.8 + inst.x * 1.3) * 0.025;
    }

    if (!ehParede || alvosTokens.length === 0) return;
    let ocluindo = false;
    for (const [ax, az] of alvosTokens) {
      if (paredeEntreCameraEAlvo(inst.x, inst.y, camera.position.x, camera.position.z, ax, az)) {
        ocluindo = true;
        break;
      }
    }
    const alvoOpacidade = ocluindo ? 0.28 : 1;
    g.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        const precisaTransparencia = alvoOpacidade < 0.99;
        if (obj.material.transparent !== precisaTransparencia) {
          obj.material.transparent = precisaTransparencia;
          obj.material.needsUpdate = true;
        }
        obj.material.opacity = THREE.MathUtils.lerp(obj.material.opacity, alvoOpacidade, 0.2);
      }
    });
  });

  return (
    <group
      ref={grupoRef}
      position={[inst.x, alturaBase, inst.y]}
      rotation={[0, -inst.rot, 0]}
      scale={inst.escala}
      onClick={(e) => {
        if (inst.origem !== 'objeto' || !onClicar) return;
        e.stopPropagation();
        onClicar(inst.id, e.shiftKey);
      }}
    >
      {selecionada && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.78, 24]} />
          <meshBasicMaterial color="#d4af37" />
        </mesh>
      )}
      {glbUrl ? (
        <Suspense fallback={null}>
          <ModeloGlbCustom url={glbUrl} />
        </Suspense>
      ) : (
        partes.map((parte, idx) => (
          <mesh
            key={idx}
            geometry={parte.geometria}
            material={materiais[idx]}
            position={parte.posicao}
            rotation={parte.rotacao ?? [0, 0, 0]}
            castShadow
            receiveShadow
          />
        ))
      )}
    </group>
  );
}

interface PropsPecasCena {
  instancias: InstanciaObjeto[];
  tiles: TileExpandido[];
  largura: number;
  tokens: MapaCompacto['tokens'];
  entrada: [number, number];
  qualidade?: QualidadeCena;
  violencia?: NivelViolencia;
  selecionados?: string[];
  onClicarObjeto?: (id: string, shift: boolean) => void;
  modelosGlb?: Record<string, string>;
}

export function PecasCena({
  instancias,
  tiles,
  largura,
  tokens,
  entrada,
  qualidade = 'media',
  violencia = 'moderado',
  selecionados = [],
  onClicarObjeto,
  modelosGlb,
}: PropsPecasCena) {
  const alvosTokens = useMemo<[number, number][]>(() => {
    if (tokens.length > 0) return tokens.map((t) => [t.x, t.y]);
    return [entrada];
  }, [tokens, entrada]);

  const setSel = useMemo(() => new Set(selecionados), [selecionados]);
  const nivelDetalhe: NivelDetalhe =
    qualidade === 'alta' ? 'alto' : qualidade === 'baixa' ? 'baixo' : 'medio';
  const usarNormal = qualidade !== 'baixa';

  const visiveis = useMemo(
    () => instancias.filter((inst) => pecaPermitidaPorViolencia(inst.prefab, violencia)),
    [instancias, violencia],
  );

  const { individuais, lotesInstanced } = useMemo(() => {
    const ind: InstanciaObjeto[] = [];
    const lotes = new Map<string, Array<{ x: number; y: number; z: number; rot: number; escala: number }>>();

    for (const inst of visiveis) {
      if (inst.origem === 'objeto' || modelosGlb?.[inst.prefab]) {
        ind.push(inst);
      } else {
        const tx = Math.max(0, Math.min(largura - 1, Math.round(inst.x)));
        const tz = Math.max(0, Math.round(inst.y));
        const tile = tiles[tz * largura + tx];
        const y = (tile?.nivel ?? 0) * ALTURA_NIVEL;
        const arr = lotes.get(inst.prefab);
        const item = { x: inst.x, y, z: inst.y, rot: inst.rot, escala: inst.escala };
        if (arr) arr.push(item);
        else lotes.set(inst.prefab, [item]);
      }
    }
    return { individuais: ind, lotesInstanced: Array.from(lotes.entries()) };
  }, [visiveis, largura, tiles, modelosGlb]);

  return (
    <group name="pecas-cena">
      {lotesInstanced.map(([prefab, itens]) => (
        <GrupoInstancedPrefab
          key={prefab}
          prefab={prefab}
          itens={itens}
          nivelDetalhe={nivelDetalhe}
          usarNormal={usarNormal}
        />
      ))}
      {individuais.map((inst) => {
        const tx = Math.max(0, Math.min(largura - 1, Math.round(inst.x)));
        const tz = Math.max(0, Math.round(inst.y));
        const tile = tiles[tz * largura + tx];
        const alturaBase = (tile?.nivel ?? 0) * ALTURA_NIVEL;
        return (
          <PecaIndividual
            key={inst.id}
            inst={inst}
            alturaBase={alturaBase}
            alvosTokens={alvosTokens}
            selecionada={setSel.has(inst.id)}
            nivelDetalhe={nivelDetalhe}
            usarNormal={usarNormal}
            onClicar={onClicarObjeto}
            glbUrl={modelosGlb?.[inst.prefab]}
          />
        );
      })}
    </group>
  );
}
