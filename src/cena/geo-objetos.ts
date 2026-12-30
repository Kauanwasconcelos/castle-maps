import * as THREE from 'three';
import {
  criarBlocoChanfrado,
  criarRochaEsculpida,
  criarTelhadoCurvoGeo,
  gerarEscombrosDestruidos,
  type NivelDetalhe,
  type ParteGeometriaHigh,
} from './geo-primitivas';

export function construirObjetoHigh(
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

  const dan = estado === 'danificado';
  const eh = dan ? h * 0.85 : h;
  const segs = nivel === 'alto' ? 12 : 8;

  switch (prefab) {
    case 'lanterna':
      return [
        { geometria: criarBlocoChanfrado(0.58, 0.16, 0.58), cor: '#4c464d', posicao: [0, 0.08, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(0.13, 0.2, 0.62, segs), cor: '#635c64', posicao: [0, 0.45, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(0.48, 0.1, 0.48), cor: '#4c464d', posicao: [0, 0.78, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.BoxGeometry(0.28, 0.34, 0.28), cor: '#ffd580', emissivo: '#ff9d2e', posicao: [0, 0.98, 0] },
        { geometria: criarTelhadoCurvoGeo(0.76, 0.76, 0.36, 3), cor: '#333640', posicao: [0, 1.32, 0], materialPbr: 'telha-japonesa' },
        { geometria: new THREE.SphereGeometry(0.08, 8, 8), cor: '#c8a24a', posicao: [0, 1.54, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'mesa':
      return [
        { geometria: criarBlocoChanfrado(w, 0.14, d), cor: corBase, posicao: [0, eh - 0.07, 0], rotacao: [0, 0, dan ? 0.1 : 0], materialPbr: 'madeira-laca' },
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({
          geometria: criarBlocoChanfrado(0.14, eh - 0.1, 0.14),
          cor: '#4d311d',
          posicao: [sx * (w * 0.42), (eh - 0.1) / 2, sz * (d * 0.4)] as [number, number, number],
          materialPbr: 'madeira-laca' as const,
        })),
      ];

    case 'cadeira':
      return [
        { geometria: criarBlocoChanfrado(w, 0.1, d), cor: corBase, posicao: [0, eh * 0.46, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w, eh * 0.52, 0.1), cor: corBase, posicao: [0, eh * 0.74, -d * 0.42], materialPbr: 'madeira-laca' },
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => ({
          geometria: criarBlocoChanfrado(0.08, eh * 0.46, 0.08),
          cor: '#4d311d',
          posicao: [sx * (w * 0.4), eh * 0.23, sz * (d * 0.4)] as [number, number, number],
          materialPbr: 'madeira-laca' as const,
        })),
      ];

    case 'estante':
      return [
        { geometria: criarBlocoChanfrado(w, eh, d), cor: corBase, posicao: [0, eh / 2, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.84, 0.24, d * 0.8), cor: '#7a1c22', posicao: [-0.08, eh * 0.32, 0.06], materialPbr: 'tecido-sombrio' },
        { geometria: criarBlocoChanfrado(w * 0.78, 0.24, d * 0.8), cor: '#c8a24a', posicao: [0.06, eh * 0.64, 0.06], materialPbr: 'dourado-envelhecido' },
      ];

    case 'pedestal':
      return [
        { geometria: criarBlocoChanfrado(w * 1.08, 0.22, d * 1.08), cor: '#4a444a', posicao: [0, 0.11, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.72, eh * 0.66, d * 0.72), cor: corBase, posicao: [0, 0.22 + eh * 0.33, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 1.04, 0.18, d * 1.04), cor: '#c8a24a', posicao: [0, eh - 0.06, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'livro':
      return [
        { geometria: criarBlocoChanfrado(w, 0.14, d), cor: corBase, posicao: [0, 0.07, 0], materialPbr: 'tecido-sombrio' },
        { geometria: criarBlocoChanfrado(w * 0.88, 0.1, d * 0.88), cor: '#e3d7be', posicao: [0.02, 0.09, 0], materialPbr: 'osso-antigo' },
      ];

    case 'bau':
      return [
        { geometria: criarBlocoChanfrado(w, eh * 0.64, d), cor: corBase, posicao: [0, eh * 0.32, 0], materialPbr: 'madeira-laca' },
        { geometria: new THREE.CylinderGeometry(d * 0.5, d * 0.5, w, segs, 1, false, 0, Math.PI), cor: corBase, posicao: [0, eh * 0.64, 0], rotacao: [0, 0, Math.PI / 2], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 1.03, 0.12, d * 1.04), cor: '#c8a24a', posicao: [0, eh * 0.62, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'barril':
      return [
        { geometria: new THREE.CylinderGeometry(w * 0.42, w * 0.44, eh, segs), cor: corBase, posicao: [0, eh / 2, 0], materialPbr: 'madeira-laca' },
        { geometria: new THREE.TorusGeometry(w * 0.45, 0.04, 6, segs), cor: '#3c4048', posicao: [0, eh * 0.25, 0], rotacao: [Math.PI / 2, 0, 0], materialPbr: 'metal-forjado' },
        { geometria: new THREE.TorusGeometry(w * 0.45, 0.04, 6, segs), cor: '#3c4048', posicao: [0, eh * 0.75, 0], rotacao: [Math.PI / 2, 0, 0], materialPbr: 'metal-forjado' },
      ];

    case 'caixa':
      return [
        { geometria: criarBlocoChanfrado(w, eh, d), cor: corBase, posicao: [0, eh / 2, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 1.04, 0.12, d * 1.04), cor: '#4d311d', posicao: [0, eh * 0.16, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 1.04, 0.12, d * 1.04), cor: '#4d311d', posicao: [0, eh * 0.84, 0], materialPbr: 'madeira-laca' },
      ];

    case 'barraca':
      return [
        { geometria: criarBlocoChanfrado(w * 0.92, 0.72, d * 0.75), cor: '#613c24', posicao: [0, 0.36, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.1, eh, 0.1), cor: '#4a2e1b', posicao: [-w * 0.44, eh / 2, -d * 0.36], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.1, eh, 0.1), cor: '#4a2e1b', posicao: [w * 0.44, eh / 2, -d * 0.36], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 1.08, 0.14, d * 1.08), cor: corBase, posicao: [0, eh * 0.94, 0], rotacao: [0.22, 0, 0], materialPbr: 'tecido-sombrio' },
      ];

    case 'carroca':
      return [
        { geometria: criarBlocoChanfrado(w * 0.86, eh * 0.48, d * 0.78), cor: corBase, posicao: [0, eh * 0.56, 0], rotacao: [0, 0, dan ? 0.16 : 0], materialPbr: 'madeira-laca' },
        ...[[-0.75, -0.58], [0.75, -0.58], [-0.75, 0.58], [0.75, 0.58]].map(([wx, wz]) => ({
          geometria: new THREE.TorusGeometry(0.32, 0.07, 6, segs),
          cor: '#3d281a',
          posicao: [wx, 0.34, wz] as [number, number, number],
          materialPbr: 'madeira-laca' as const,
        })),
      ];

    case 'poco':
      return [
        { geometria: new THREE.CylinderGeometry(w * 0.48, w * 0.52, eh * 0.65, segs, 1, true), cor: corBase, posicao: [0, eh * 0.32, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(w * 0.42, w * 0.42, 0.1, segs), cor: '#142636', posicao: [0, 0.25, 0] },
        { geometria: criarBlocoChanfrado(0.12, eh * 1.2, 0.12), cor: '#54341e', posicao: [-w * 0.42, eh * 0.7, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.12, eh * 1.2, 0.12), cor: '#54341e', posicao: [w * 0.42, eh * 0.7, 0], materialPbr: 'madeira-laca' },
        { geometria: criarTelhadoCurvoGeo(w * 1.05, d * 0.9, 0.55, 2), cor: '#282c36', posicao: [0, eh * 1.38, 0], materialPbr: 'telha-japonesa' },
      ];

    case 'altar':
      return [
        { geometria: criarBlocoChanfrado(w * 1.15, 0.22, d * 1.2), cor: '#474148', posicao: [0, 0.11, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.86, 0.64, d * 0.82), cor: corBase, posicao: [0, 0.54, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 1.02, 0.18, d * 0.96), cor: '#7a1c24', posicao: [0, 0.94, 0], materialPbr: 'tecido-sombrio' },
        { geometria: new THREE.CylinderGeometry(0.1, 0.14, 0.24, 8), cor: '#c8a24a', posicao: [-w * 0.34, 1.14, 0], materialPbr: 'dourado-envelhecido' },
        { geometria: new THREE.CylinderGeometry(0.1, 0.14, 0.24, 8), cor: '#c8a24a', posicao: [w * 0.34, 1.14, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'trono':
      return [
        { geometria: criarBlocoChanfrado(w, 0.24, d), cor: '#443d44', posicao: [0, 0.12, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.78, 0.55, d * 0.72), cor: corBase, posicao: [0, 0.52, 0.08], materialPbr: 'tecido-sombrio' },
        { geometria: criarBlocoChanfrado(w * 0.84, eh * 0.86, 0.22), cor: '#2c2226', posicao: [0, eh * 0.56, -d * 0.32], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.5, 0.35, 0.26), cor: '#c8a24a', posicao: [0, eh * 0.96, -d * 0.32], materialPbr: 'dourado-envelhecido' },
      ];

    case 'coroa':
      return [
        { geometria: new THREE.TorusGeometry(w * 0.42, 0.07, 8, segs), cor: corBase, posicao: [0, 0.12, 0], rotacao: [Math.PI / 2, 0, 0], materialPbr: 'dourado-envelhecido' },
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return {
            geometria: new THREE.ConeGeometry(0.06, 0.22, 5),
            cor: corBase,
            posicao: [Math.cos(a) * w * 0.4, 0.24, Math.sin(a) * w * 0.4] as [number, number, number],
            materialPbr: 'dourado-envelhecido' as const,
          };
        }),
      ];

    case 'estatua':
      return [
        { geometria: criarBlocoChanfrado(1.18, 0.26, 1.18), cor: '#474148', posicao: [0, 0.13, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(0.92, 0.46, 0.92), cor: '#58525a', posicao: [0, 0.48, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(0.32, 0.44, 1.15 * (dan ? 0.85 : 1), segs), cor: corBase, posicao: [0, 1.24, 0], materialPbr: 'rocha-natural' },
        { geometria: criarBlocoChanfrado(0.9, 0.3, 0.48), cor: corBase, posicao: [0, 1.66, 0], materialPbr: 'rocha-natural' },
        { geometria: criarRochaEsculpida(0.3, 1, 5), cor: corBase, posicao: [0, 2.02, 0], materialPbr: 'rocha-natural' },
        { geometria: new THREE.ConeGeometry(0.065, 0.3, 6), cor: '#9e242a', posicao: [-0.16, 2.28, 0.06], rotacao: [0, 0, 0.35], materialPbr: 'madeira-laca' },
        { geometria: new THREE.ConeGeometry(0.065, 0.3, 6), cor: '#9e242a', posicao: [0.16, 2.28, 0.06], rotacao: [0, 0, -0.35], materialPbr: 'madeira-laca' },
      ];

    case 'corrente':
      return [
        { geometria: criarBlocoChanfrado(0.36, 0.1, 0.36), cor: '#3c4048', posicao: [0, 0.05, 0], materialPbr: 'metal-forjado' },
        ...[0, 1, 2, 3, 4].map((i) => ({
          geometria: new THREE.TorusGeometry(0.14, 0.04, 6, 10),
          cor: corBase,
          posicao: [0, 0.18 + i * 0.32, 0] as [number, number, number],
          rotacao: [0, (i % 2) * (Math.PI / 2), 0] as [number, number, number],
          materialPbr: 'metal-forjado' as const,
        })),
      ];

    case 'jaula':
      return [
        { geometria: criarBlocoChanfrado(w, 0.14, d), cor: corBase, posicao: [0, 0.07, 0], materialPbr: 'metal-forjado' },
        { geometria: criarBlocoChanfrado(w, 0.14, d), cor: corBase, posicao: [0, eh, 0], materialPbr: 'metal-forjado' },
        ...[[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([sx, sz]) => ({
          geometria: new THREE.CylinderGeometry(0.04, 0.04, eh, 6),
          cor: corBase,
          posicao: [sx * (w * 0.44), eh / 2, sz * (d * 0.44)] as [number, number, number],
          materialPbr: 'metal-forjado' as const,
        })),
      ];

    case 'estandarte':
      return [
        { geometria: criarBlocoChanfrado(0.45, 0.18, 0.45), cor: '#474148', posicao: [0, 0.09, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(0.05, 0.06, eh, 8), cor: '#5a3a22', posicao: [0, eh / 2, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.72, 0.08, 0.08), cor: '#c8a24a', posicao: [0, eh * 0.9, 0], materialPbr: 'dourado-envelhecido' },
        { geometria: criarBlocoChanfrado(0.62, eh * 0.56, 0.06), cor: corBase, posicao: [0, eh * 0.6, 0.06], materialPbr: 'tecido-sombrio' },
      ];

    case 'tenda':
      return [
        { geometria: new THREE.ConeGeometry(Math.max(w, d) * 0.58, eh, 6), cor: corBase, posicao: [0, eh / 2, 0], materialPbr: 'tecido-sombrio' },
        { geometria: new THREE.CylinderGeometry(0.06, 0.08, eh + 0.35, 6), cor: '#4d311d', posicao: [0, (eh + 0.35) / 2, 0], materialPbr: 'madeira-laca' },
      ];

    case 'fogueira':
      return [
        ...[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return {
            geometria: criarRochaEsculpida(0.16, 1, i + 1),
            cor: '#5a555b',
            posicao: [Math.cos(a) * 0.44, 0.12, Math.sin(a) * 0.44] as [number, number, number],
            materialPbr: 'rocha-natural' as const,
          };
        }),
        { geometria: new THREE.CylinderGeometry(0.08, 0.09, 0.85, 7), cor: '#4a2f1d', posicao: [0, 0.15, 0], rotacao: [0, 0.4, Math.PI / 2.2], materialPbr: 'madeira-morta' },
        { geometria: new THREE.CylinderGeometry(0.08, 0.09, 0.85, 7), cor: '#3d2516', posicao: [0, 0.15, 0], rotacao: [0, -0.8, Math.PI / 2.2], materialPbr: 'madeira-morta' },
        { geometria: new THREE.ConeGeometry(0.28, 0.65, 7), cor: '#ff7b29', emissivo: '#ff4d00', posicao: [0, 0.45, 0] },
        { geometria: new THREE.ConeGeometry(0.16, 0.45, 6), cor: '#ffd166', emissivo: '#ffae00', posicao: [0.05, 0.42, 0.04] },
      ];

    default:
      return null;
  }
}
