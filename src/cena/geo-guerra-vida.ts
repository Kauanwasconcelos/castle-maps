import * as THREE from 'three';
import {
  criarBlocoChanfrado,
  criarGalhoCurvo,
  criarRochaEsculpida,
  gerarEscombrosDestruidos,
  type NivelDetalhe,
  type ParteGeometriaHigh,
} from './geo-primitivas';

export function construirGuerraVidaHigh(
  prefab: string,
  corBase: string,
  tamanho: [number, number, number],
  estado: 'intacto' | 'danificado' | 'destruido',
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] | null {
  const [w, d, h] = tamanho;
  if (estado === 'destruido') {
    return gerarEscombrosDestruidos(w, d, corBase, 'madeira-laca');
  }

  const segs = nivel === 'alto' ? 10 : 6;

  switch (prefab) {
    case 'mancha-sangue':
    case 'poca-sangue':
      return [
        { geometria: new THREE.CylinderGeometry(w * 0.42, w * 0.48, 0.04, segs), cor: corBase, posicao: [0, 0.025, 0], rugosidade: 0.16, metalico: 0.18 },
        { geometria: new THREE.CylinderGeometry(w * 0.22, w * 0.26, 0.035, 8), cor: corBase, posicao: [w * 0.34, 0.022, d * 0.22], rugosidade: 0.16 },
      ];

    case 'rastro-sangue':
      return [-0.65, -0.2, 0.25, 0.7].map((ox, i) => ({
        geometria: new THREE.CylinderGeometry(0.18 - i * 0.02, 0.22 - i * 0.02, 0.035, 7),
        cor: corBase,
        posicao: [ox, 0.022, Math.sin(i * 1.4) * 0.14],
        rugosidade: 0.18,
      }));

    case 'cadaver-coberto':
      return [
        { geometria: criarBlocoChanfrado(1.45, 0.32, 0.62), cor: corBase, posicao: [0, 0.16, 0], materialPbr: 'tecido-sombrio' },
        { geometria: criarRochaEsculpida(0.2, 1, 3), cor: corBase, posicao: [-0.52, 0.26, 0], materialPbr: 'tecido-sombrio' },
      ];

    case 'guerreiro-caido':
      return [
        { geometria: criarBlocoChanfrado(0.95, 0.28, 0.56), cor: corBase, posicao: [0, 0.14, 0], materialPbr: 'metal-forjado' },
        { geometria: new THREE.SphereGeometry(0.19, 8, 8), cor: '#3c3840', posicao: [-0.6, 0.18, 0.05], materialPbr: 'metal-forjado' },
        { geometria: criarBlocoChanfrado(0.75, 0.06, 0.1), cor: '#8d93a0', posicao: [0.35, 0.08, 0.42], rotacao: [0, 0.5, 0], materialPbr: 'metal-forjado' },
      ];

    case 'arma-fincada':
      return [
        { geometria: criarBlocoChanfrado(0.08, 1.15, 0.12), cor: corBase, posicao: [0, 0.55, 0], rotacao: [0.18, 0, -0.14], materialPbr: 'metal-forjado' },
        { geometria: criarBlocoChanfrado(0.42, 0.08, 0.1), cor: '#c8a24a', posicao: [0.06, 0.92, -0.06], rotacao: [0.18, 0, -0.14], materialPbr: 'dourado-envelhecido' },
      ];

    case 'flecha':
      return [[-0.12, 0.1, 0.2], [0.1, -0.08, -0.15], [0.02, 0.14, 0.08]].map(([ox, oz, tilt]) => ({
        geometria: new THREE.CylinderGeometry(0.022, 0.022, 0.78, 5),
        cor: corBase,
        posicao: [ox, 0.36, oz],
        rotacao: [tilt, 0, tilt * 0.8],
        materialPbr: 'madeira-laca',
      }));

    case 'escudo':
      return [
        { geometria: new THREE.CylinderGeometry(0.38, 0.4, 0.08, segs), cor: corBase, posicao: [0, 0.06, 0], rotacao: [0.12, 0, 0.08], materialPbr: 'madeira-laca' },
        { geometria: new THREE.SphereGeometry(0.11, 8, 8), cor: '#c8a24a', posicao: [0, 0.11, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'barricada':
      return [
        { geometria: criarBlocoChanfrado(w, 0.55, 0.32), cor: corBase, posicao: [0, 0.28, 0], materialPbr: 'madeira-morta' },
        ...[-0.85, -0.3, 0.3, 0.85].map((ox) => ({
          geometria: new THREE.ConeGeometry(0.09, 1.55, 6),
          cor: '#4d311d',
          posicao: [ox, 0.68, 0.15] as [number, number, number],
          rotacao: [0.65, 0, 0] as [number, number, number],
          materialPbr: 'madeira-morta' as const,
        })),
      ];

    case 'catapulta':
      return [
        { geometria: criarBlocoChanfrado(w * 0.9, 0.32, d * 0.82), cor: corBase, posicao: [0, 0.36, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.24, 1.65, 0.24), cor: '#4a2e1b', posicao: [0, 1.15, -0.3], rotacao: [-0.55, 0, 0], materialPbr: 'madeira-laca' },
        { geometria: criarRochaEsculpida(0.32, 1, 4), cor: '#5c5860', posicao: [0, 1.78, -0.82], materialPbr: 'rocha-natural' },
        ...[[-0.95, -0.7], [0.95, -0.7], [-0.95, 0.7], [0.95, 0.7]].map(([wx, wz]) => ({
          geometria: new THREE.TorusGeometry(0.3, 0.08, 6, 10),
          cor: '#3a2417',
          posicao: [wx, 0.32, wz] as [number, number, number],
          materialPbr: 'madeira-laca' as const,
        })),
      ];

    case 'ariete':
      return [
        { geometria: criarBlocoChanfrado(w * 0.9, 0.28, d * 0.85), cor: corBase, posicao: [0, 0.35, 0], materialPbr: 'madeira-laca' },
        { geometria: new THREE.CylinderGeometry(0.26, 0.3, w * 1.12, segs), cor: '#4f3320', posicao: [0, 0.95, 0], rotacao: [0, 0, Math.PI / 2], materialPbr: 'madeira-morta' },
        { geometria: criarBlocoChanfrado(0.45, 0.52, 0.52), cor: '#4b505c', posicao: [w * 0.56, 0.95, 0], materialPbr: 'metal-forjado' },
        { geometria: criarBlocoChanfrado(w * 0.88, 0.16, d * 1.05), cor: '#2b2e38', posicao: [0, 1.65, 0], materialPbr: 'telha-japonesa' },
      ];

    case 'carroca-tombada':
      return [
        { geometria: criarBlocoChanfrado(w * 0.84, 0.55, d * 0.72), cor: corBase, posicao: [0, 0.52, 0], rotacao: [0.58, 0.25, 0.35], materialPbr: 'madeira-laca' },
        { geometria: new THREE.TorusGeometry(0.34, 0.07, 6, 10), cor: '#3d281a', posicao: [0.7, 0.18, 0.55], rotacao: [Math.PI / 2, 0, 0], materialPbr: 'madeira-laca' },
        { geometria: new THREE.TorusGeometry(0.34, 0.07, 6, 10), cor: '#3d281a', posicao: [-0.6, 0.86, -0.32], rotacao: [0.4, 0.2, 0.3], materialPbr: 'madeira-laca' },
      ];

    case 'fumaca':
      return [
        { geometria: criarRochaEsculpida(0.45, 1, 2), cor: corBase, posicao: [0, 0.55, 0], rugosidade: 0.95 },
        { geometria: criarRochaEsculpida(0.56, 1, 5), cor: '#595660', posicao: [0.16, 1.25, -0.1], rugosidade: 0.95 },
        { geometria: criarRochaEsculpida(0.42, 1, 8), cor: '#76737d', posicao: [-0.14, 1.85, 0.12], rugosidade: 0.95 },
      ];

    case 'fogo':
      return [
        { geometria: new THREE.ConeGeometry(0.46, 1.15, 7), cor: '#ff6a1a', emissivo: '#ff4500', posicao: [0, 0.58, 0] },
        { geometria: new THREE.ConeGeometry(0.3, 0.82, 6), cor: '#ffd166', emissivo: '#ffae00', posicao: [0.14, 0.44, 0.08] },
        { geometria: new THREE.ConeGeometry(0.24, 0.68, 6), cor: '#ff8c2b', emissivo: '#ff5500', posicao: [-0.16, 0.36, -0.1] },
      ];

    case 'corvo':
      return [
        { geometria: criarRochaEsculpida(0.16, 1, 4), cor: corBase, posicao: [0, 2.2, 0] },
        { geometria: criarBlocoChanfrado(0.58, 0.04, 0.18), cor: '#141318', posicao: [0, 2.24, 0], rotacao: [0, 0, 0.18] },
      ];

    case 'morador':
      return [
        { geometria: new THREE.CylinderGeometry(0.2, 0.3, h * 0.66, 8), cor: corBase, posicao: [0, h * 0.33, 0], materialPbr: 'tecido-sombrio' },
        { geometria: new THREE.SphereGeometry(0.2, 10, 10), cor: '#d6b49c', posicao: [0, h * 0.78, 0] },
        { geometria: new THREE.ConeGeometry(0.36, 0.18, 8), cor: '#8f7854', posicao: [0, h * 0.92, 0], materialPbr: 'tatami-trama' },
      ];

    case 'soldado':
      return [
        { geometria: new THREE.CylinderGeometry(0.22, 0.32, h * 0.68, 8), cor: corBase, posicao: [0, h * 0.34, 0], materialPbr: 'metal-forjado' },
        { geometria: new THREE.SphereGeometry(0.2, 10, 10), cor: '#3c3a42', posicao: [0, h * 0.8, 0], materialPbr: 'metal-forjado' },
        { geometria: criarGalhoCurvo([[0.32, 0, 0.1], [0.32, h * 1.15, 0.1]], 0.035, 0.03, 4, 5), cor: '#5a3a22', posicao: [0, 0, 0], materialPbr: 'madeira-laca' },
      ];

    case 'ferido':
      return [
        { geometria: criarBlocoChanfrado(0.95, 0.3, 0.5), cor: corBase, posicao: [0, 0.15, 0], materialPbr: 'tecido-sombrio' },
        { geometria: new THREE.SphereGeometry(0.18, 8, 8), cor: '#d6b49c', posicao: [-0.46, 0.24, 0] },
        { geometria: new THREE.CylinderGeometry(0.28, 0.32, 0.03, 8), cor: '#6b0f14', posicao: [0.1, 0.02, 0.22] },
      ];

    default:
      return null;
  }
}
