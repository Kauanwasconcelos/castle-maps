import type { DefinicaoTerreno } from './tipos';

const padrao = (cor: string, desc: string) => ({
  intacto: desc,
  danificado: `${desc} rachado`,
  destruido: `abismo ou escombro de ${cor}`,
});

export const TERRENOS: readonly DefinicaoTerreno[] = [
  { id: 'pedra', nome: 'Pedra', categoria: 'terreno', corBase: '#57585c', pv: 40, resistencia: 8, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('pedra', 'Laje de pedra escura') },
  { id: 'terra', nome: 'Terra', categoria: 'terreno', corBase: '#664c36', pv: 25, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('terra', 'Solo de terra batida') },
  { id: 'grama', nome: 'Grama', categoria: 'terreno', corBase: '#3c5a37', pv: 20, resistencia: 3, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('grama', 'Relva sombria') },
  { id: 'areia-rastelada', nome: 'Areia Rastelada', categoria: 'terreno', corBase: '#b8ad94', pv: 15, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('areia', 'Jardim zen rastelado') },
  { id: 'madeira', nome: 'Madeira', categoria: 'terreno', corBase: '#6e472b', pv: 20, resistencia: 5, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('madeira', 'Tábuas envelhecidas') },
  { id: 'tatami', nome: 'Tatami', categoria: 'terreno', corBase: '#9c9264', pv: 12, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('tatami', 'Esteira tatami tradicional') },
  { id: 'agua', nome: 'Água', categoria: 'terreno', corBase: '#1d4c63', pv: 999, resistencia: 20, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', animado: true, aparencia: padrao('água', 'Água escura corrente') },
  { id: 'lava', nome: 'Lava', categoria: 'terreno', corBase: '#d94814', pv: 999, resistencia: 20, bloqueiaMovimento: true, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', emiteLuz: true, animado: true, aparencia: padrao('lava', 'Magma incandescente') },
  { id: 'sangue', nome: 'Sangue', categoria: 'terreno', corBase: '#6b0f14', pv: 999, resistencia: 20, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', animado: true, aparencia: padrao('sangue', 'Poça de sangue espesso') },
  { id: 'abismo', nome: 'Abismo', categoria: 'terreno', corBase: '#09090c', pv: 999, resistencia: 99, bloqueiaMovimento: true, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('abismo', 'Vazio profundo') },
  { id: 'metal', nome: 'Metal', categoria: 'terreno', corBase: '#4b5563', pv: 60, resistencia: 12, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: false, cobertura: 'nenhuma', aparencia: padrao('metal', 'Chapa metálica forjada') },
  { id: 'osso', nome: 'Osso', categoria: 'terreno', corBase: '#bfb59e', pv: 30, resistencia: 6, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', aparencia: padrao('osso', 'Chão de ossos compactados') },
  { id: 'lama', nome: 'Lama', categoria: 'terreno', corBase: '#4a3a28', pv: 20, resistencia: 2, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', aparencia: padrao('lama', 'Lamaçal pegajoso') },
  { id: 'favo', nome: 'Favo', categoria: 'terreno', corBase: '#7a5926', pv: 18, resistencia: 4, bloqueiaMovimento: false, bloqueiaVisao: false, terrenoDificil: true, cobertura: 'nenhuma', aparencia: padrao('favo', 'Superfície orgânica de colmeia') },
];
