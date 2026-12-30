import * as THREE from 'three';
import {
  criarBlocoChanfrado,
  criarGalhoCurvo,
  criarRochaEsculpida,
  gerarEscombrosDestruidos,
  type NivelDetalhe,
  type ParteGeometriaHigh,
} from './geo-primitivas';
import { construirArvoreMortaHigh, construirRochaHigh } from './geometrias-highpoly';

export function construirNaturezaHorrorHigh(
  prefab: string,
  corBase: string,
  tamanho: [number, number, number],
  estado: 'intacto' | 'danificado' | 'destruido',
  nivel: NivelDetalhe,
): ParteGeometriaHigh[] | null {
  const [w, d, h] = tamanho;
  if (estado === 'destruido') {
    return gerarEscombrosDestruidos(
      w,
      d,
      corBase,
      prefab === 'rocha' || prefab === 'escombro' ? 'rocha-natural' : 'madeira-morta',
    );
  }

  const dan = estado === 'danificado';
  const eh = dan ? h * 0.82 : h;
  const subdiv = nivel === 'alto' ? 2 : 1;

  switch (prefab) {
    case 'arvore-morta':
      return construirArvoreMortaHigh(corBase, eh, nivel);

    case 'rocha':
      return construirRochaHigh(corBase, w, d, eh, nivel);

    case 'arvore':
    case 'cerejeira': {
      const tom2 = prefab === 'cerejeira' ? '#dfa0b0' : '#3d6338';
      const tom3 = prefab === 'cerejeira' ? '#ba6a7f' : '#264223';
      const segT = nivel === 'alto' ? 10 : 6;
      const partes: ParteGeometriaHigh[] = [
        {
          geometria: criarGalhoCurvo(
            [[0, 0, 0], [0.06, eh * 0.25, 0.04], [-0.04, eh * 0.56, -0.02]],
            0.3,
            0.14,
            segT,
            7,
          ),
          cor: '#4d3426',
          posicao: [0, 0, 0],
          materialPbr: 'madeira-morta',
        },
        {
          geometria: criarGalhoCurvo([[0, eh * 0.42, 0], [0.42, eh * 0.58, 0.16]], 0.12, 0.05, 5, 5),
          cor: '#4d3426',
          posicao: [0, 0, 0],
          materialPbr: 'madeira-morta',
        },
        {
          geometria: criarGalhoCurvo([[0, eh * 0.44, 0], [-0.38, eh * 0.6, -0.14]], 0.11, 0.05, 5, 5),
          cor: '#4d3426',
          posicao: [0, 0, 0],
          materialPbr: 'madeira-morta',
        },
        { geometria: criarRochaEsculpida(0.92, subdiv, 4), cor: corBase, posicao: [0, eh * 0.72, 0], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.68, 1, 7), cor: tom2, posicao: [0.5, eh * 0.66, 0.26], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.64, 1, 9), cor: tom3, posicao: [-0.46, eh * 0.67, -0.22], materialPbr: 'folhagem' },
      ];
      if (!dan && nivel !== 'baixo') {
        partes.push(
          { geometria: criarRochaEsculpida(0.56, 1, 13), cor: tom2, posicao: [-0.22, eh * 0.82, 0.36], materialPbr: 'folhagem' },
          { geometria: criarRochaEsculpida(0.52, 1, 17), cor: corBase, posicao: [0.28, eh * 0.84, -0.28], materialPbr: 'folhagem' },
        );
      }
      return partes;
    }

    case 'bambu':
      return [
        { geometria: criarGalhoCurvo([[-0.18, 0, -0.1], [-0.14, eh * 0.5, -0.06], [-0.22, eh, -0.12]], 0.08, 0.055, 6, 6), cor: corBase, posicao: [0, 0, 0], materialPbr: 'folhagem' },
        { geometria: criarGalhoCurvo([[0.16, 0, 0.08], [0.2, eh * 0.45, 0.12], [0.14, eh * 0.9, 0.06]], 0.075, 0.05, 6, 6), cor: '#5c8744', posicao: [0, 0, 0], materialPbr: 'folhagem' },
        { geometria: criarGalhoCurvo([[0.02, 0, 0.18], [0.05, eh * 0.4, 0.22], [-0.02, eh * 0.78, 0.16]], 0.065, 0.045, 5, 6), cor: corBase, posicao: [0, 0, 0], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.28, 1, 5), cor: '#456b34', posicao: [-0.2, eh * 0.96, -0.12], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.24, 1, 8), cor: '#5c8744', posicao: [0.15, eh * 0.86, 0.06], materialPbr: 'folhagem' },
      ];

    case 'arbusto':
      return [
        { geometria: criarRochaEsculpida(0.46, subdiv, 3), cor: corBase, posicao: [0, 0.34, 0], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.36, 1, 6), cor: '#446838', posicao: [0.3, 0.28, 0.18], materialPbr: 'folhagem' },
        { geometria: criarRochaEsculpida(0.34, 1, 9), cor: '#2b4524', posicao: [-0.28, 0.26, -0.14], materialPbr: 'folhagem' },
      ];

    case 'cristal':
      return [
        { geometria: new THREE.ConeGeometry(0.28, eh, 6), cor: corBase, emissivo: corBase, posicao: [0, eh / 2, 0], rugosidade: 0.18, metalico: 0.2 },
        { geometria: new THREE.ConeGeometry(0.18, eh * 0.68, 6), cor: '#a855f7', emissivo: '#9333ea', posicao: [0.24, eh * 0.34, 0.14], rotacao: [0.25, 0, -0.35], rugosidade: 0.18, metalico: 0.2 },
        { geometria: new THREE.ConeGeometry(0.15, eh * 0.56, 6), cor: '#c084fc', emissivo: '#a855f7', posicao: [-0.22, eh * 0.28, -0.12], rotacao: [-0.2, 0, 0.32], rugosidade: 0.18, metalico: 0.2 },
      ];

    case 'veia':
      return [
        { geometria: criarGalhoCurvo([[-0.55, 0.08, -0.3], [-0.1, 0.18, 0.1], [0.5, 0.08, 0.32]], 0.12, 0.07, 8, 6), cor: corBase, emissivo: '#4a0812', posicao: [0, 0, 0], materialPbr: 'organico-horror' },
        { geometria: criarGalhoCurvo([[-0.1, 0.16, 0.1], [0.28, 0.2, -0.28], [0.52, 0.07, -0.42]], 0.09, 0.04, 6, 6), cor: '#9e1c2c', emissivo: '#4a0812', posicao: [0, 0, 0], materialPbr: 'organico-horror' },
      ];

    case 'casulo':
      return [
        { geometria: criarRochaEsculpida(0.46, subdiv, 14), cor: corBase, posicao: [0, eh * 0.5, 0], materialPbr: 'tecido-sombrio' },
        { geometria: criarGalhoCurvo([[0, 0, 0], [0.32, eh * 0.35, 0.25], [0, eh * 0.9, 0]], 0.05, 0.03, 6, 5), cor: '#6e645a', posicao: [0, 0, 0], materialPbr: 'tecido-sombrio' },
      ];

    case 'colmeia':
      return [
        { geometria: criarRochaEsculpida(0.62, subdiv, 19), cor: corBase, posicao: [0, eh * 0.42, 0], materialPbr: 'favo-organico' },
        { geometria: criarRochaEsculpida(0.42, 1, 22), cor: '#a17430', posicao: [0.32, eh * 0.72, 0.18], materialPbr: 'favo-organico' },
      ];

    case 'cranio':
      return [
        { geometria: criarRochaEsculpida(0.24, 1, 11), cor: corBase, posicao: [0, 0.24, 0], materialPbr: 'osso-antigo' },
        { geometria: criarBlocoChanfrado(0.22, 0.12, 0.18), cor: corBase, posicao: [0, 0.08, 0.08], materialPbr: 'osso-antigo' },
      ];

    case 'ossada':
      return [
        { geometria: criarRochaEsculpida(0.22, 1, 11), cor: corBase, posicao: [-0.28, 0.2, 0.15], materialPbr: 'osso-antigo' },
        { geometria: criarGalhoCurvo([[-0.45, 0.08, -0.2], [0, 0.28, 0], [0.45, 0.08, -0.2]], 0.06, 0.04, 6, 5), cor: corBase, posicao: [0, 0, 0], materialPbr: 'osso-antigo' },
        { geometria: criarGalhoCurvo([[-0.35, 0.08, 0.1], [0.1, 0.24, 0.2], [0.48, 0.08, 0.35]], 0.055, 0.035, 6, 5), cor: corBase, posicao: [0, 0, 0], materialPbr: 'osso-antigo' },
        { geometria: criarBlocoChanfrado(0.65, 0.08, 0.1), cor: corBase, posicao: [0.18, 0.06, -0.28], rotacao: [0, 0.7, 0], materialPbr: 'osso-antigo' },
      ];

    case 'escombro':
      return gerarEscombrosDestruidos(w, d, corBase, 'rocha-natural');

    case 'teia':
      return [
        ...[0, 1, 2, 3].map((i) => ({
          geometria: criarBlocoChanfrado(1.2, 0.03, 0.03),
          cor: corBase,
          posicao: [0, 0.65, 0] as [number, number, number],
          rotacao: [0, 0, (i * Math.PI) / 4] as [number, number, number],
          materialPbr: 'tecido-sombrio' as const,
        })),
        { geometria: new THREE.TorusGeometry(0.32, 0.02, 5, 8), cor: corBase, posicao: [0, 0.65, 0], materialPbr: 'tecido-sombrio' },
        { geometria: new THREE.TorusGeometry(0.52, 0.02, 5, 8), cor: corBase, posicao: [0, 0.65, 0], materialPbr: 'tecido-sombrio' },
      ];

    default:
      return null;
  }
}
