import * as THREE from 'three';
import type { TipoMaterialPbr } from './materiais-pbr';

export type NivelDetalhe = 'baixo' | 'medio' | 'alto';

export interface ParteGeometriaHigh {
  geometria: THREE.BufferGeometry;
  cor: string;
  posicao: [number, number, number];
  rotacao?: [number, number, number];
  emissivo?: string;
  rugosidade?: number;
  metalico?: number;
  materialPbr?: TipoMaterialPbr;
}

export function criarBlocoChanfrado(w: number, h: number, d: number, segs = 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  const c = Math.min(w, d) * 0.1;
  shape.moveTo(-hw + c, -hd);
  shape.lineTo(hw - c, -hd);
  shape.lineTo(hw, -hd + c);
  shape.lineTo(hw, hd - c);
  shape.lineTo(hw - c, hd);
  shape.lineTo(-hw + c, hd);
  shape.lineTo(-hw, hd - c);
  shape.lineTo(-hw, -hd + c);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: Math.min(0.05, h * 0.12),
    bevelSize: Math.min(0.045, Math.min(w, d) * 0.08),
    bevelSegments: segs,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -h / 2, 0);
  geo.computeVertexNormals();
  return geo;
}

export function criarKasagiCurvo(
  largura: number,
  espessura: number,
  profundidade: number,
  segs: number,
): THREE.BufferGeometry {
  const hw = largura / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0.22);
  shape.quadraticCurveTo(0, -0.06, hw, 0.22);
  shape.lineTo(hw * 0.94, 0.22 + espessura);
  shape.quadraticCurveTo(0, espessura - 0.04, -hw * 0.94, 0.22 + espessura);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: profundidade,
    curveSegments: segs,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -profundidade / 2);
  geo.computeVertexNormals();
  return geo;
}

export function criarTelhadoCurvoGeo(
  largura: number,
  profundidade: number,
  altura: number,
  segs = 3,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(Math.max(largura, profundidade) * 0.76, altura, 4, segs);
  geo.rotateY(Math.PI / 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);
    const curva = y < 0 ? dist * 0.17 : 0;
    pos.setXYZ(i, x * 1.1, y + curva, z * 1.1);
  }
  geo.computeVertexNormals();
  return geo;
}

export function criarGalhoCurvo(
  pontos: [number, number, number][],
  raioBase: number,
  raioPonta: number,
  segsTubular: number,
  segsRadial: number,
): THREE.BufferGeometry {
  const curva = new THREE.CatmullRomCurve3(pontos.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curva, segsTubular, 1, segsRadial, false);
  const pos = geo.attributes.position;
  const frames = curva.computeFrenetFrames(segsTubular, false);

  for (let i = 0; i <= segsTubular; i++) {
    const t = i / segsTubular;
    const centro = curva.getPointAt(t);
    const raio = THREE.MathUtils.lerp(raioBase, raioPonta, t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= segsRadial; j++) {
      const idx = i * (segsRadial + 1) + j;
      const ang = (j / segsRadial) * Math.PI * 2;
      const rug = 1 + Math.sin(ang * 3 + t * 8) * 0.08;
      const vx = centro.x + (N.x * Math.cos(ang) + B.x * Math.sin(ang)) * raio * rug;
      const vy = centro.y + (N.y * Math.cos(ang) + B.y * Math.sin(ang)) * raio * rug;
      const vz = centro.z + (N.z * Math.cos(ang) + B.z * Math.sin(ang)) * raio * rug;
      pos.setXYZ(idx, vx, vy, vz);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function criarRochaEsculpida(
  raio: number,
  detalheSubdiv: number,
  seed: number,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(raio, detalheSubdiv);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 3.4 + seed) * Math.cos(z * 2.9 - seed);
    const n2 = Math.sin((x + z) * 5.8 + y * 4.2 + seed * 1.7) * 0.12;
    const achat = y < 0 ? 0.62 : 0.88;
    const f = 0.86 + n1 * 0.22 + n2;
    pos.setXYZ(i, x * f, y * achat * (0.85 + Math.abs(n1) * 0.2), z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Escombros estilizados para versão destruída de qualquer peça */
export function gerarEscombrosDestruidos(
  w: number,
  d: number,
  corBase: string,
  material: TipoMaterialPbr = 'rocha-natural',
): ParteGeometriaHigh[] {
  const r = Math.min(1.1, Math.max(0.45, Math.min(w, d) * 0.42));
  return [
    { geometria: criarRochaEsculpida(r * 0.65, 1, 1.3), cor: '#4f494d', posicao: [-r * 0.45, r * 0.24, r * 0.2], materialPbr: 'rocha-natural' },
    { geometria: criarRochaEsculpida(r * 0.52, 1, 3.7), cor: '#3d393d', posicao: [r * 0.42, r * 0.2, -r * 0.3], materialPbr: 'rocha-natural' },
    { geometria: criarBlocoChanfrado(r * 1.25, 0.16, 0.26), cor: corBase, posicao: [0.05, 0.16, 0.18], rotacao: [0.12, 0.6, 0.22], materialPbr: material },
    { geometria: criarBlocoChanfrado(r * 0.9, 0.14, 0.22), cor: corBase, posicao: [-0.2, 0.12, -0.25], rotacao: [-0.15, -0.8, 0.18], materialPbr: material },
  ];
}
