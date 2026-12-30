import type { DefinicaoPeca } from './tipos';

const ap = (nome: string) => ({
  intacto: `${nome} intacto`,
  danificado: `${nome} danificado`,
  destruido: `restos de ${nome.toLowerCase()}`,
});

export const OBJETOS: readonly DefinicaoPeca[] = [
  { id: 'lanterna', nome: 'Lanterna', categoria: 'objeto', tamanho: [0.5, 0.5, 1.4], corBase: '#d4af37', pv: 10, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', emiteLuz: true, aparencia: ap('Lanterna') },
  { id: 'mesa', nome: 'Mesa', categoria: 'objeto', tamanho: [2, 1, 0.8], corBase: '#6b4528', pv: 15, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Mesa') },
  { id: 'cadeira', nome: 'Cadeira', categoria: 'objeto', tamanho: [0.6, 0.6, 0.9], corBase: '#7a5230', pv: 8, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Cadeira') },
  { id: 'estante', nome: 'Estante', categoria: 'objeto', tamanho: [1.5, 0.5, 2], corBase: '#59371e', pv: 18, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Estante') },
  { id: 'pedestal', nome: 'Pedestal', categoria: 'objeto', tamanho: [0.8, 0.8, 1.1], corBase: '#7a7874', pv: 25, resistencia: 8, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Pedestal') },
  { id: 'livro', nome: 'Livro', categoria: 'objeto', tamanho: [0.4, 0.3, 0.2], corBase: '#7a1c1c', pv: 4, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Livro') },
  { id: 'bau', nome: 'Baú', categoria: 'objeto', tamanho: [1, 0.7, 0.7], corBase: '#694322', pv: 20, resistencia: 7, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Baú') },
  { id: 'barril', nome: 'Barril', categoria: 'objeto', tamanho: [0.7, 0.7, 0.9], corBase: '#784c27', pv: 12, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Barril') },
  { id: 'caixa', nome: 'Caixa', categoria: 'objeto', tamanho: [0.9, 0.9, 0.9], corBase: '#855a31', pv: 12, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Caixa') },
  { id: 'barraca', nome: 'Barraca', categoria: 'objeto', tamanho: [2, 1.5, 2], corBase: '#9e845c', pv: 16, resistencia: 4, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'leve', aparencia: ap('Barraca') },
  { id: 'carroca', nome: 'Carroça', categoria: 'objeto', tamanho: [2.5, 1.4, 1.3], corBase: '#6e4926', pv: 28, resistencia: 7, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Carroça') },
  { id: 'poco', nome: 'Poço', categoria: 'objeto', tamanho: [1.5, 1.5, 1.2], corBase: '#5c5d61', pv: 45, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Poço') },
  { id: 'altar', nome: 'Altar', categoria: 'objeto', tamanho: [2, 1, 1.1], corBase: '#4d4646', pv: 50, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Altar') },
  { id: 'trono', nome: 'Trono', categoria: 'objeto', tamanho: [1.2, 1.2, 1.8], corBase: '#8a1e24', pv: 35, resistencia: 9, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Trono') },
  { id: 'coroa', nome: 'Coroa', categoria: 'objeto', tamanho: [0.4, 0.4, 0.3], corBase: '#d4af37', pv: 12, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Coroa') },
  { id: 'estatua', nome: 'Estátua', categoria: 'objeto', tamanho: [1, 1, 2.2], corBase: '#787570', pv: 45, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Estátua') },
  { id: 'corrente', nome: 'Corrente', categoria: 'objeto', tamanho: [0.4, 0.4, 2], corBase: '#3d424a', pv: 25, resistencia: 10, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Corrente') },
  { id: 'jaula', nome: 'Jaula', categoria: 'objeto', tamanho: [1.4, 1.4, 1.8], corBase: '#383d45', pv: 35, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Jaula') },
  { id: 'estandarte', nome: 'Estandarte', categoria: 'objeto', tamanho: [0.5, 0.5, 2.4], corBase: '#8b1e24', pv: 10, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Estandarte') },
  { id: 'tenda', nome: 'Tenda', categoria: 'objeto', tamanho: [3, 3, 2.2], corBase: '#735e48', pv: 20, resistencia: 4, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'leve', aparencia: ap('Tenda') },
  { id: 'fogueira', nome: 'Fogueira', categoria: 'objeto', tamanho: [1, 1, 0.7], corBase: '#e86a17', pv: 15, resistencia: 5, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'nenhuma', emiteLuz: true, aparencia: ap('Fogueira') },
];
