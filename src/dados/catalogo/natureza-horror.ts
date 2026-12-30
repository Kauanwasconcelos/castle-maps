import type { DefinicaoPeca } from './tipos';

const ap = (nome: string) => ({
  intacto: `${nome} intacto`,
  danificado: `${nome} danificado`,
  destruido: `restos de ${nome.toLowerCase()}`,
});

export const NATUREZA_HORROR: readonly DefinicaoPeca[] = [
  { id: 'arvore', nome: 'Árvore', categoria: 'natureza-horror', tamanho: [1.4, 1.4, 3.2], corBase: '#2f4a2b', pv: 35, resistencia: 8, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Árvore') },
  { id: 'cerejeira', nome: 'Cerejeira', categoria: 'natureza-horror', tamanho: [1.6, 1.6, 3.4], corBase: '#c97b8e', pv: 35, resistencia: 8, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Cerejeira') },
  { id: 'arvore-morta', nome: 'Árvore Morta', categoria: 'natureza-horror', tamanho: [1.2, 1.2, 3], corBase: '#5c4e48', pv: 25, resistencia: 7, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Árvore Morta') },
  { id: 'rocha', nome: 'Rocha', categoria: 'natureza-horror', tamanho: [1.2, 1.2, 1.1], corBase: '#63656b', pv: 50, resistencia: 11, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Rocha') },
  { id: 'bambu', nome: 'Bambu', categoria: 'natureza-horror', tamanho: [0.8, 0.8, 3], corBase: '#4d7339', pv: 15, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: true, cobertura: 'leve', aparencia: ap('Bambu') },
  { id: 'arbusto', nome: 'Arbusto', categoria: 'natureza-horror', tamanho: [1, 1, 0.9], corBase: '#35522c', pv: 10, resistencia: 3, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Arbusto') },
  { id: 'cristal', nome: 'Cristal', categoria: 'natureza-horror', tamanho: [0.8, 0.8, 1.6], corBase: '#7c3aed', pv: 30, resistencia: 9, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', emiteLuz: true, aparencia: ap('Cristal') },
  { id: 'veia', nome: 'Veia Pulsante', categoria: 'natureza-horror', tamanho: [1, 1, 0.5], corBase: '#7a1622', pv: 18, resistencia: 5, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Veia') },
  { id: 'casulo', nome: 'Casulo', categoria: 'natureza-horror', tamanho: [0.9, 0.9, 1.5], corBase: '#8a7e6e', pv: 20, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Casulo') },
  { id: 'colmeia', nome: 'Colmeia', categoria: 'natureza-horror', tamanho: [1.3, 1.3, 1.8], corBase: '#8c6427', pv: 30, resistencia: 7, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Colmeia') },
  { id: 'cranio', nome: 'Crânio', categoria: 'natureza-horror', tamanho: [0.4, 0.4, 0.4], corBase: '#cfc7b4', pv: 5, resistencia: 3, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Crânio') },
  { id: 'ossada', nome: 'Ossada', categoria: 'natureza-horror', tamanho: [1.2, 1.2, 0.6], corBase: '#bfb59e', pv: 15, resistencia: 5, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Ossada') },
  { id: 'escombro', nome: 'Escombro', categoria: 'natureza-horror', tamanho: [1, 1, 0.5], corBase: '#595854', pv: 25, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Escombro') },
  { id: 'teia', nome: 'Teia', categoria: 'natureza-horror', tamanho: [1.2, 1.2, 1.2], corBase: '#c9ccd1', pv: 6, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Teia') },
];
