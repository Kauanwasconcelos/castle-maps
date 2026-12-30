import type { DefinicaoPeca } from './tipos';

const ap = (nome: string) => ({
  intacto: `${nome} intacto`,
  danificado: `${nome} avariado`,
  destruido: `escombros de ${nome.toLowerCase()}`,
});

export const CONSTRUCOES: readonly DefinicaoPeca[] = [
  { id: 'parede', nome: 'Parede', categoria: 'construcao', tamanho: [1, 0.3, 2], corBase: '#6e6a65', pv: 35, resistencia: 8, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Parede') },
  { id: 'muralha', nome: 'Muralha', categoria: 'construcao', tamanho: [1, 0.8, 3], corBase: '#505259', pv: 80, resistencia: 12, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Muralha') },
  { id: 'portao', nome: 'Portão', categoria: 'construcao', tamanho: [2, 0.4, 2.5], corBase: '#4a2c1d', pv: 50, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'pesada', aparencia: ap('Portão') },
  { id: 'porta', nome: 'Porta', categoria: 'construcao', tamanho: [1, 0.2, 2], corBase: '#6e472b', pv: 20, resistencia: 6, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Porta') },
  { id: 'porta-correr', nome: 'Porta de Correr', categoria: 'construcao', tamanho: [1, 0.15, 2], corBase: '#d6ccb8', pv: 10, resistencia: 3, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'leve', aparencia: ap('Shoji') },
  { id: 'casa', nome: 'Casa', categoria: 'construcao', tamanho: [4, 4, 3], corBase: '#5c4b3b', pv: 100, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Casa') },
  { id: 'pagode', nome: 'Pagode', categoria: 'construcao', tamanho: [4, 4, 6], corBase: '#7d2626', pv: 140, resistencia: 12, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Pagode') },
  { id: 'templo', nome: 'Templo', categoria: 'construcao', tamanho: [6, 5, 4], corBase: '#6e2121', pv: 160, resistencia: 12, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Templo') },
  { id: 'torre', nome: 'Torre', categoria: 'construcao', tamanho: [3, 3, 5], corBase: '#4c4e54', pv: 150, resistencia: 14, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'total', aparencia: ap('Torre') },
  { id: 'torii', nome: 'Torii', categoria: 'construcao', tamanho: [3, 0.6, 3.2], corBase: '#8f2424', pv: 45, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'leve', aparencia: ap('Torii') },
  { id: 'ponte', nome: 'Ponte', categoria: 'construcao', tamanho: [2, 3, 0.4], corBase: '#754c2e', pv: 40, resistencia: 7, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Ponte') },
  { id: 'escada', nome: 'Escada', categoria: 'construcao', tamanho: [1, 2, 1], corBase: '#63605c', pv: 50, resistencia: 10, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Escada') },
  { id: 'rampa', nome: 'Rampa', categoria: 'construcao', tamanho: [1, 2, 1], corBase: '#5b5954', pv: 45, resistencia: 9, bloqueiaMovimento: false, bloqueiaVisao: false, cobertura: 'nenhuma', aparencia: ap('Rampa') },
  { id: 'coluna', nome: 'Coluna', categoria: 'construcao', tamanho: [0.8, 0.8, 2.8], corBase: '#736f68', pv: 45, resistencia: 10, bloqueiaMovimento: true, bloqueiaVisao: true, cobertura: 'media', aparencia: ap('Coluna') },
  { id: 'telhado', nome: 'Telhado', categoria: 'construcao', tamanho: [3, 3, 1.2], corBase: '#2f343d', pv: 35, resistencia: 7, bloqueiaMovimento: false, bloqueiaVisao: true, cobertura: 'pesada', aparencia: ap('Telhado') },
];
