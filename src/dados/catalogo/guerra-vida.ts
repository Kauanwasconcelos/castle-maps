import type { DefinicaoPeca } from './tipos';

const ap = (nome: string) => ({
  intacto: `${nome}`,
  danificado: `${nome} avariado`,
  destruido: `restos de ${nome.toLowerCase()}`,
});

export const GUERRA_VIDA: readonly DefinicaoPeca[] = [
  // Violência e campo de batalha
  { id: 'mancha-sangue', nome: 'Mancha de Sangue', categoria: 'objeto', tamanho: [1.1, 1.1, 0.06], corBase: '#5e0e14', pv: 5, resistencia: 1, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Mancha de sangue') },
  { id: 'poca-sangue', nome: 'Poça de Sangue', categoria: 'objeto', tamanho: [1.5, 1.5, 0.06], corBase: '#6e0c14', pv: 5, resistencia: 1, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Poça de sangue') },
  { id: 'rastro-sangue', nome: 'Rastro de Sangue', categoria: 'objeto', tamanho: [2.0, 0.7, 0.06], corBase: '#660e15', pv: 5, resistencia: 1, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Rastro de sangue') },
  { id: 'cadaver-coberto', nome: 'Cadáver Coberto', categoria: 'objeto', tamanho: [1.6, 0.8, 0.45], corBase: '#9c9284', pv: 12, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Cadáver coberto') },
  { id: 'guerreiro-caido', nome: 'Guerreiro Caído', categoria: 'objeto', tamanho: [1.6, 0.9, 0.48], corBase: '#592328', pv: 15, resistencia: 5, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'intenso', aparencia: ap('Guerreiro caído') },
  { id: 'arma-fincada', nome: 'Arma Fincada', categoria: 'objeto', tamanho: [0.4, 0.4, 1.4], corBase: '#7c828f', pv: 18, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Arma fincada') },
  { id: 'flecha', nome: 'Flechas Fincadas', categoria: 'objeto', tamanho: [0.5, 0.5, 0.8], corBase: '#7a5230', pv: 5, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', tagViolencia: 'moderado', aparencia: ap('Flechas') },
  { id: 'escudo', nome: 'Escudo', categoria: 'objeto', tamanho: [0.7, 0.7, 0.2], corBase: '#6b3e26', pv: 20, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Escudo') },
  { id: 'barricada', nome: 'Barricada', categoria: 'construcao', tamanho: [2.2, 0.9, 1.35], corBase: '#5c3b24', pv: 35, resistencia: 8, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Barricada') },
  { id: 'catapulta', nome: 'Catapulta', categoria: 'construcao', tamanho: [2.8, 2.2, 2.4], corBase: '#634024', pv: 65, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Catapulta') },
  { id: 'ariete', nome: 'Aríete', categoria: 'construcao', tamanho: [3.0, 1.6, 1.9], corBase: '#593920', pv: 75, resistencia: 12, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'pesada', aparencia: ap('Aríete') },
  { id: 'carroca-tombada', nome: 'Carroça Tombada', categoria: 'objeto', tamanho: [2.4, 1.6, 1.3], corBase: '#664224', pv: 28, resistencia: 7, bloqueiaMovimento: true, bloqueiaVisao: false, cobertura: 'media', aparencia: ap('Carroça tombada') },
  { id: 'fumaca', nome: 'Fumaça', categoria: 'natureza-horror', tamanho: [1.4, 1.4, 2.2], corBase: '#6b6870', pv: 999, resistencia: 20, bloqueiaMovimento: false, bloqueiaVisao: true, cobertura: 'leve', aparencia: ap('Fumaça') },
  { id: 'fogo', nome: 'Fogo', categoria: 'natureza-horror', tamanho: [1.2, 1.2, 1.4], corBase: '#ff6a1a', pv: 999, resistencia: 20, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', emiteLuz: true, aparencia: ap('Fogo') },
  // Vida e figurantes
  { id: 'corvo', nome: 'Corvo', categoria: 'natureza-horror', tamanho: [0.6, 0.6, 0.5], corBase: '#1d1c22', pv: 4, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', ehFigurante: true, aparencia: ap('Corvo') },
  { id: 'morador', nome: 'Morador', categoria: 'objeto', tamanho: [0.7, 0.7, 1.6], corBase: '#6b5c4d', pv: 10, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', ehFigurante: true, aparencia: ap('Morador') },
  { id: 'soldado', nome: 'Soldado', categoria: 'objeto', tamanho: [0.8, 0.8, 1.7], corBase: '#5e2328', pv: 15, resistencia: 6, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', ehFigurante: true, aparencia: ap('Soldado') },
  { id: 'ferido', nome: 'Ferido', categoria: 'objeto', tamanho: [1.2, 0.8, 0.7], corBase: '#785a4c', pv: 8, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', ehFigurante: true, tagViolencia: 'moderado', aparencia: ap('Ferido') },
];
