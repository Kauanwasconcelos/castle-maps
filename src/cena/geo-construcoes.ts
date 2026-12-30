import * as THREE from 'three';
import {
  criarBlocoChanfrado,
  criarKasagiCurvo,
  criarRochaEsculpida,
  criarTelhadoCurvoGeo,
  gerarEscombrosDestruidos,
  type NivelDetalhe,
  type ParteGeometriaHigh,
} from './geo-primitivas';
import { construirMuralhaHigh, construirToriiHigh } from './geometrias-highpoly';

export function construirConstrucaoHigh(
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
      prefab === 'ponte' || prefab === 'porta' ? 'madeira-laca' : 'pedra-muralha',
    );
  }

  const dan = estado === 'danificado';
  const eh = dan ? h * 0.86 : h;
  const segs = nivel === 'alto' ? 12 : 7;

  switch (prefab) {
    case 'torii':
      return construirToriiHigh(corBase, h, estado, nivel);

    case 'muralha':
      return construirMuralhaHigh(corBase, w, d, eh, nivel);

    case 'parede':
      return [
        { geometria: criarBlocoChanfrado(w * 1.03, 0.34, Math.max(d, 0.38) * 1.18), cor: '#473e44', posicao: [0, 0.17, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w, eh, Math.max(d, 0.34)), cor: corBase, posicao: [0, eh / 2, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarKasagiCurvo(Math.max(d, 0.38) * 1.5, 0.18, w * 1.04, 4), cor: '#282c36', posicao: [0, eh + 0.02, 0], rotacao: [0, Math.PI / 2, 0], materialPbr: 'telha-japonesa' },
      ];

    case 'portao':
      return [
        { geometria: criarBlocoChanfrado(0.38, eh, 0.48), cor: '#473e44', posicao: [-w / 2 + 0.18, eh / 2, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(0.38, eh, 0.48), cor: '#473e44', posicao: [w / 2 - 0.18, eh / 2, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.4, eh * 0.84, 0.18), cor: corBase, posicao: [-w * 0.22, eh * 0.42, 0], rotacao: [0, dan ? 0.28 : 0, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.4, eh * 0.84, 0.18), cor: corBase, posicao: [w * 0.22, eh * 0.42, 0], rotacao: [0, dan ? -0.18 : 0, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.82, 0.12, 0.24), cor: '#3c4048', posicao: [0, eh * 0.56, 0], materialPbr: 'metal-forjado' },
        { geometria: criarKasagiCurvo(w * 1.24, 0.24, 0.64, 6), cor: '#262a34', posicao: [0, eh * 0.96, 0], materialPbr: 'telha-japonesa' },
      ];

    case 'porta':
      return [
        { geometria: criarBlocoChanfrado(w, eh, 0.26), cor: '#3f3539', posicao: [0, eh / 2, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.78, eh * 0.9, 0.16), cor: corBase, posicao: [0, eh * 0.45, 0.05], rotacao: [0, dan ? 0.3 : 0, 0], materialPbr: 'madeira-laca' },
        { geometria: new THREE.SphereGeometry(0.07, 8, 8), cor: '#c8a24a', posicao: [w * 0.26, eh * 0.45, 0.16], materialPbr: 'dourado-envelhecido' },
      ];

    case 'porta-correr':
      return [
        { geometria: criarBlocoChanfrado(w, 0.12, 0.2), cor: '#4a3222', posicao: [0, 0.06, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w, 0.12, 0.2), cor: '#4a3222', posicao: [0, eh, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.88, eh * 0.88, 0.08), cor: corBase, posicao: [0, eh * 0.5, 0], materialPbr: 'tecido-sombrio' },
        { geometria: criarBlocoChanfrado(0.06, eh * 0.88, 0.12), cor: '#4a3222', posicao: [-w * 0.22, eh * 0.5, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.06, eh * 0.88, 0.12), cor: '#4a3222', posicao: [w * 0.22, eh * 0.5, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.88, 0.06, 0.12), cor: '#4a3222', posicao: [0, eh * 0.36, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.88, 0.06, 0.12), cor: '#4a3222', posicao: [0, eh * 0.68, 0], materialPbr: 'madeira-laca' },
      ];

    case 'casa':
      return [
        { geometria: criarBlocoChanfrado(w * 0.96, 0.36, d * 0.96), cor: '#4c444a', posicao: [0, 0.18, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.86, eh * 0.52, d * 0.86), cor: corBase, posicao: [0, 0.36 + eh * 0.26, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.28, eh * 0.36, 0.12), cor: '#d6ccb8', posicao: [0, 0.36 + eh * 0.2, d * 0.43], materialPbr: 'tecido-sombrio' },
        { geometria: criarTelhadoCurvoGeo(w * 1.12, d * 1.12, eh * 0.48, nivel === 'alto' ? 4 : 2), cor: '#272b36', posicao: [0, 0.36 + eh * 0.68, 0], rotacao: [0, 0, dan ? 0.08 : 0], materialPbr: 'telha-japonesa' },
      ];

    case 'pagode':
      return [
        { geometria: criarBlocoChanfrado(w * 0.96, 0.45, d * 0.96), cor: '#4a4248', posicao: [0, 0.225, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.82, eh * 0.28, d * 0.82), cor: corBase, posicao: [0, 0.45 + eh * 0.14, 0], materialPbr: 'madeira-laca' },
        { geometria: criarTelhadoCurvoGeo(w * 1.08, d * 1.08, eh * 0.18, 3), cor: '#262a35', posicao: [0, 0.45 + eh * 0.31, 0], materialPbr: 'telha-japonesa' },
        { geometria: criarBlocoChanfrado(w * 0.64, eh * 0.24, d * 0.64), cor: corBase, posicao: [0, 0.45 + eh * 0.46, 0], materialPbr: 'madeira-laca' },
        { geometria: criarTelhadoCurvoGeo(w * 0.88, d * 0.88, eh * 0.18, 3), cor: '#262a35', posicao: [0, 0.45 + eh * 0.62, 0], materialPbr: 'telha-japonesa' },
        { geometria: criarBlocoChanfrado(w * 0.46, eh * 0.18, d * 0.46), cor: corBase, posicao: [0, 0.45 + eh * 0.74, 0], materialPbr: 'madeira-laca' },
        { geometria: criarTelhadoCurvoGeo(w * 0.68, d * 0.68, eh * 0.2, 3), cor: '#262a35', posicao: [0, 0.45 + eh * 0.88, 0], materialPbr: 'telha-japonesa' },
        { geometria: new THREE.CylinderGeometry(0.05, 0.12, 0.9, 8), cor: '#c8a24a', posicao: [0, 0.45 + eh * 1.05, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'templo':
      return [
        { geometria: criarBlocoChanfrado(w * 1.02, 0.5, d * 1.02), cor: '#4c444a', posicao: [0, 0.25, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(w * 0.88, eh * 0.5, d * 0.84), cor: corBase, posicao: [0, 0.5 + eh * 0.25, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(w * 0.34, eh * 0.38, 0.2), cor: '#2b1b1c', posicao: [0, 0.5 + eh * 0.2, d * 0.43], materialPbr: 'madeira-laca' },
        { geometria: criarTelhadoCurvoGeo(w * 1.15, d * 1.12, eh * 0.48, 4), cor: '#252934', posicao: [0, 0.5 + eh * 0.68, 0], materialPbr: 'telha-japonesa' },
        { geometria: criarBlocoChanfrado(w * 0.55, 0.22, 0.28), cor: '#c8a24a', posicao: [0, 0.5 + eh * 0.92, 0], materialPbr: 'dourado-envelhecido' },
      ];

    case 'torre':
      return [
        { geometria: criarBlocoChanfrado(w * 1.02, 0.65, d * 1.02), cor: '#463f46', posicao: [0, 0.325, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(w * 0.42, w * 0.48, eh * 0.72, segs), cor: corBase, posicao: [0, 0.65 + eh * 0.36, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarTelhadoCurvoGeo(w * 1.12, d * 1.12, eh * 0.3, 3), cor: '#252934', posicao: [0, 0.65 + eh * 0.82, 0], materialPbr: 'telha-japonesa' },
      ];

    case 'ponte':
      return [
        { geometria: criarBlocoChanfrado(w, 0.24, d), cor: corBase, posicao: [0, 0.28, 0], rotacao: [dan ? 0.08 : 0, 0, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.14, 0.58, d), cor: '#5a3624', posicao: [-w / 2 + 0.1, 0.56, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.14, 0.58, d), cor: '#5a3624', posicao: [w / 2 - 0.1, 0.56, 0], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.22, 0.82, 0.22), cor: '#8f2424', posicao: [-w / 2 + 0.1, 0.66, -d / 2 + 0.14], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.22, 0.82, 0.22), cor: '#8f2424', posicao: [w / 2 - 0.1, 0.66, -d / 2 + 0.14], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.22, 0.82, 0.22), cor: '#8f2424', posicao: [-w / 2 + 0.1, 0.66, d / 2 - 0.14], materialPbr: 'madeira-laca' },
        { geometria: criarBlocoChanfrado(0.22, 0.82, 0.22), cor: '#8f2424', posicao: [w / 2 - 0.1, 0.66, d / 2 - 0.14], materialPbr: 'madeira-laca' },
        { geometria: new THREE.SphereGeometry(0.11, 8, 8), cor: '#c8a24a', posicao: [-w / 2 + 0.1, 1.12, -d / 2 + 0.14], materialPbr: 'dourado-envelhecido' },
        { geometria: new THREE.SphereGeometry(0.11, 8, 8), cor: '#c8a24a', posicao: [w / 2 - 0.1, 1.12, d / 2 - 0.14], materialPbr: 'dourado-envelhecido' },
      ];

    case 'escada':
      return [0, 1, 2, 3].map((i) => ({
        geometria: criarBlocoChanfrado(w, (i + 1) * (eh / 4), d / 4),
        cor: corBase,
        posicao: [0, ((i + 1) * (eh / 4)) / 2, -d / 2 + (i + 0.5) * (d / 4)],
        materialPbr: 'pedra-muralha',
      }));

    case 'rampa':
      return [
        { geometria: criarBlocoChanfrado(w, 0.22, Math.hypot(d, eh)), cor: corBase, posicao: [0, eh / 2, 0], rotacao: [-Math.atan2(eh, d), 0, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(0.14, eh * 0.6, d), cor: '#473e44', posicao: [-w / 2 + 0.08, eh * 0.3, 0], materialPbr: 'pedra-muralha' },
        { geometria: criarBlocoChanfrado(0.14, eh * 0.6, d), cor: '#473e44', posicao: [w / 2 - 0.08, eh * 0.3, 0], materialPbr: 'pedra-muralha' },
      ];

    case 'coluna':
      return [
        { geometria: criarBlocoChanfrado(w * 1.12, 0.28, d * 1.12), cor: '#4a4349', posicao: [0, 0.14, 0], materialPbr: 'pedra-muralha' },
        { geometria: new THREE.CylinderGeometry(w * 0.36, w * 0.44, eh * 0.84, segs), cor: corBase, posicao: [0, 0.28 + eh * 0.42, 0], materialPbr: 'pedra-muralha' },
        ...(dan
          ? [{ geometria: criarRochaEsculpida(0.28, 1, 5), cor: corBase, posicao: [0.35, 0.18, 0.2] as [number, number, number], materialPbr: 'rocha-natural' as const }]
          : [{ geometria: criarBlocoChanfrado(w * 1.15, 0.24, d * 1.15), cor: '#4a4349', posicao: [0, eh + 0.1, 0] as [number, number, number], materialPbr: 'pedra-muralha' as const }]),
      ];

    case 'telhado':
      return [
        { geometria: criarTelhadoCurvoGeo(w * 1.08, d * 1.08, eh, 4), cor: corBase, posicao: [0, eh * 0.55, 0], rotacao: [0, 0, dan ? 0.14 : 0], materialPbr: 'telha-japonesa' },
        { geometria: criarBlocoChanfrado(w * 0.5, 0.18, 0.24), cor: '#c8a24a', posicao: [0, eh * 1.02, 0], materialPbr: 'dourado-envelhecido' },
      ];

    default:
      return null;
  }
}
