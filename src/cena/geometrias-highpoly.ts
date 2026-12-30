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

function criarBlocoChanfrado(w: number, h: number, d: number, segs = 1): THREE.BufferGeometry {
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

/** Travessa superior curva estilo kasagi de torii japonês */
function criarKasagiCurvo(largura: number, espessura: number, profundidade: number, segs: number): THREE.BufferGeometry {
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

/** Galho/tronco orgânico retorcido via TubeGeometry */
function criarGalhoCurvo(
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

/** Rocha high-poly esculpida com fendas estilizadas */
function criarRochaEsculpida(raio: number, detalheSubdiv: number, seed: number): THREE.BufferGeometry {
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

export function construirToriiHigh(
  corBase: string,
  h: number,
  estado: 'intacto' | 'danificado',
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] {
  const rad = nivel === 'alto' ? 14 : nivel === 'medio' ? 10 : 6;
  const segsCurva = nivel === 'alto' ? 12 : 6;

  if (estado === 'danificado') {
    const partes: ParteGeometriaHigh[] = [
      { geometria: criarBlocoChanfrado(0.62, 0.34, 0.62), cor: '#453e44', posicao: [-1.1, 0.17, 0], materialPbr: 'pedra-muralha' },
      { geometria: criarBlocoChanfrado(0.62, 0.34, 0.62), cor: '#453e44', posicao: [1.1, 0.17, 0], materialPbr: 'pedra-muralha' },
      { geometria: new THREE.CylinderGeometry(0.14, 0.21, h, rad), cor: corBase, posicao: [-1.1, h / 2, 0], rotacao: [0, 0, -0.04], materialPbr: 'madeira-laca' },
      { geometria: new THREE.CylinderGeometry(0.16, 0.21, h * 0.48, rad), cor: corBase, posicao: [1.1, h * 0.24, 0], materialPbr: 'madeira-laca' },
      { geometria: criarBlocoChanfrado(1.95, 0.18, 0.22), cor: corBase, posicao: [-0.42, h * 0.72, 0], rotacao: [0, 0, -0.2], materialPbr: 'madeira-laca' },
      { geometria: criarKasagiCurvo(2.25, 0.22, 0.42, segsCurva), cor: '#262832', posicao: [-0.45, h * 0.88, 0], rotacao: [0, 0, -0.24], materialPbr: 'telha-japonesa' },
      // Parte partida caída no chão
      { geometria: criarBlocoChanfrado(1.35, 0.22, 0.38), cor: '#262832', posicao: [1.45, 0.14, 0.5], rotacao: [0.08, 0.55, 0.1], materialPbr: 'telha-japonesa' },
      { geometria: criarRochaEsculpida(0.24, 1, 8), cor: '#5a5054', posicao: [1.05, 0.18, 0.42], materialPbr: 'rocha-natural' },
    ];
    return partes;
  }

  const partes: ParteGeometriaHigh[] = [
    // Pedestais escalonados (kamebara)
    { geometria: criarBlocoChanfrado(0.66, 0.24, 0.66), cor: '#3c363c', posicao: [-1.12, 0.12, 0], materialPbr: 'pedra-muralha' },
    { geometria: criarBlocoChanfrado(0.66, 0.24, 0.66), cor: '#3c363c', posicao: [1.12, 0.12, 0], materialPbr: 'pedra-muralha' },
    { geometria: criarBlocoChanfrado(0.48, 0.22, 0.48), cor: '#242126', posicao: [-1.12, 0.34, 0], materialPbr: 'pedra-muralha' },
    { geometria: criarBlocoChanfrado(0.48, 0.22, 0.48), cor: '#242126', posicao: [1.12, 0.34, 0], materialPbr: 'pedra-muralha' },
    // Pilares (hashira) levemente inclinados
    { geometria: new THREE.CylinderGeometry(0.145, 0.21, h, rad), cor: corBase, posicao: [-1.08, h / 2, 0], rotacao: [0, 0, -0.035], materialPbr: 'madeira-laca' },
    { geometria: new THREE.CylinderGeometry(0.145, 0.21, h, rad), cor: corBase, posicao: [1.08, h / 2, 0], rotacao: [0, 0, 0.035], materialPbr: 'madeira-laca' },
    // Travessa inferior (nuki) + placa central (gakuzuka) com moldura dourada
    { geometria: criarBlocoChanfrado(3.05, 0.18, 0.22), cor: corBase, posicao: [0, h * 0.74, 0], materialPbr: 'madeira-laca' },
    { geometria: criarBlocoChanfrado(0.38, 0.56, 0.28), cor: '#221d20', posicao: [0, h * 0.84, 0], materialPbr: 'madeira-laca' },
    { geometria: criarBlocoChanfrado(0.28, 0.42, 0.3), cor: '#c8a24a', posicao: [0, h * 0.84, 0], materialPbr: 'dourado-envelhecido' },
    // Travessa superior curva (shimaki + kasagi)
    { geometria: criarKasagiCurvo(3.55, 0.18, 0.34, segsCurva), cor: corBase, posicao: [0, h * 0.88, 0], materialPbr: 'madeira-laca' },
    { geometria: criarKasagiCurvo(3.85, 0.22, 0.46, segsCurva), cor: '#242730', posicao: [0, h * 0.94, 0], materialPbr: 'telha-japonesa' },
  ];
  return partes;
}

export function construirArvoreMortaHigh(
  corBase: string,
  h: number,
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] {
  const segT = nivel === 'alto' ? 12 : nivel === 'medio' ? 8 : 5;
  const segR = nivel === 'alto' ? 8 : 6;

  const partes: ParteGeometriaHigh[] = [
    // Tronco retorcido principal
    {
      geometria: criarGalhoCurvo(
        [
          [0, 0, 0],
          [0.08, h * 0.26, 0.05],
          [-0.07, h * 0.56, -0.04],
          [0.14, h * 0.88, 0.08],
        ],
        0.28,
        0.07,
        segT,
        segR,
      ),
      cor: corBase,
      posicao: [0, 0, 0],
      materialPbr: 'madeira-morta',
    },
    // Galho principal direito ramificado
    {
      geometria: criarGalhoCurvo(
        [
          [0.02, h * 0.46, 0.02],
          [0.42, h * 0.62, 0.14],
          [0.82, h * 0.78, 0.28],
        ],
        0.13,
        0.025,
        Math.max(4, segT - 3),
        segR,
      ),
      cor: corBase,
      posicao: [0, 0, 0],
      materialPbr: 'madeira-morta',
    },
    // Galho principal esquerdo
    {
      geometria: criarGalhoCurvo(
        [
          [-0.05, h * 0.52, -0.03],
          [-0.44, h * 0.68, -0.18],
          [-0.78, h * 0.86, -0.05],
        ],
        0.12,
        0.025,
        Math.max(4, segT - 3),
        segR,
      ),
      cor: corBase,
      posicao: [0, 0, 0],
      materialPbr: 'madeira-morta',
    },
    // Galho traseiro
    {
      geometria: criarGalhoCurvo(
        [
          [0.04, h * 0.66, -0.02],
          [0.18, h * 0.82, -0.45],
          [0.08, h * 0.96, -0.72],
        ],
        0.09,
        0.02,
        Math.max(4, segT - 4),
        segR,
      ),
      cor: corBase,
      posicao: [0, 0, 0],
      materialPbr: 'madeira-morta',
    },
  ];

  if (nivel !== 'baixo') {
    // Raízes retorcidas na base + sub-galhos secundários
    partes.push(
      {
        geometria: criarGalhoCurvo([[0, 0.35, 0], [0.28, 0.12, 0.22], [0.52, 0.02, 0.35]], 0.12, 0.03, 5, 5),
        cor: corBase,
        posicao: [0, 0, 0],
        materialPbr: 'madeira-morta',
      },
      {
        geometria: criarGalhoCurvo([[0, 0.32, 0], [-0.3, 0.1, -0.16], [-0.48, 0.02, -0.32]], 0.11, 0.03, 5, 5),
        cor: corBase,
        posicao: [0, 0, 0],
        materialPbr: 'madeira-morta',
      },
      {
        geometria: criarGalhoCurvo([[0.42, h * 0.62, 0.14], [0.58, h * 0.76, -0.12]], 0.055, 0.015, 4, 5),
        cor: corBase,
        posicao: [0, 0, 0],
        materialPbr: 'madeira-morta',
      },
    );
  }
  return partes;
}

export function construirRochaHigh(
  corBase: string,
  w: number,
  d: number,
  h: number,
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] {
  const subdiv = nivel === 'alto' ? 2 : 1;
  const r = Math.max(w, d) * 0.48;
  const partes: ParteGeometriaHigh[] = [
    {
      geometria: criarRochaEsculpida(r, subdiv, 2.3),
      cor: corBase,
      posicao: [0, h * 0.42, 0],
      materialPbr: 'rocha-natural',
    },
  ];
  if (nivel !== 'baixo') {
    partes.push(
      {
        geometria: criarRochaEsculpida(r * 0.56, 1, 7.1),
        cor: '#565258',
        posicao: [r * 0.55, h * 0.24, r * 0.32],
        materialPbr: 'rocha-natural',
      },
      {
        geometria: criarRochaEsculpida(r * 0.44, 1, 11.4),
        cor: '#4c484e',
        posicao: [-r * 0.48, h * 0.2, -r * 0.28],
        materialPbr: 'rocha-natural',
      },
    );
  }
  return partes;
}

export function construirMuralhaHigh(
  corBase: string,
  w: number,
  d: number,
  h: number,
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] {
  const prof = Math.max(d, 0.52);
  const segsCurva = nivel === 'alto' ? 8 : 4;
  const partes: ParteGeometriaHigh[] = [
    // Embasamento de pedra alargado
    { geometria: criarBlocoChanfrado(w * 1.04, 0.48, prof * 1.24), cor: '#473e44', posicao: [0, 0.24, 0], materialPbr: 'pedra-muralha' },
    // Corpo principal com textura de pedras individuais + normal map
    { geometria: criarBlocoChanfrado(w, h, prof), cor: corBase, posicao: [0, h / 2, 0], materialPbr: 'pedra-muralha' },
    // Telhado japonês curvo com telhas kawara
    {
      geometria: criarKasagiCurvo(prof * 1.55, 0.26, w * 1.04, segsCurva),
      cor: '#2a2e38',
      posicao: [0, h + 0.04, 0],
      rotacao: [0, Math.PI / 2, 0],
      materialPbr: 'telha-japonesa',
    },
    // Cumeeira superior com detalhe dourado nas pontas
    { geometria: criarBlocoChanfrado(w * 1.06, 0.16, 0.2), cor: '#1f222b', posicao: [0, h + 0.32, 0], materialPbr: 'telha-japonesa' },
  ];

  if (nivel !== 'baixo') {
    // Pedras individuais salientes (cunhais de reforço)
    partes.push(
      { geometria: criarBlocoChanfrado(0.26, 0.36, prof * 1.08), cor: '#5a5056', posicao: [-w * 0.38, h * 0.38, 0], materialPbr: 'pedra-muralha' },
      { geometria: criarBlocoChanfrado(0.26, 0.36, prof * 1.08), cor: '#5a5056', posicao: [w * 0.38, h * 0.68, 0], materialPbr: 'pedra-muralha' },
      { geometria: criarBlocoChanfrado(0.18, 0.18, 0.22), cor: '#c8a24a', posicao: [0, h + 0.36, 0], materialPbr: 'dourado-envelhecido' },
    );
  }
  return partes;
}
