export type LadosDado = 4 | 6 | 8 | 10 | 12 | 20;

export interface CartaBaralho {
  id: string;
  rotulo: string;
  valor: number; // 2..14 (Ás=14), Curinga=15
  naipe: 'espadas' | 'copas' | 'ouros' | 'paus' | 'curinga';
  pesoNaipe: number; // ♠4 > ♥3 > ♦2 > ♣1, Curinga=5
  ehCuringa: boolean;
}

export interface ResultadoRolagemSwade {
  dado: LadosDado;
  rolagensPrincipal: number[];
  totalPrincipal: number;
  rolagensSelvagem: number[] | null;
  totalSelvagem: number | null;
  modificador: number;
  resultadoFinal: number;
  sucesso: boolean;
  ampliacoes: number;
  falhaCritica: boolean;
}

const NAIPES: Array<{ nome: CartaBaralho['naipe']; simbolo: string; peso: number }> = [
  { nome: 'espadas', simbolo: '♠', peso: 4 },
  { nome: 'copas', simbolo: '♥', peso: 3 },
  { nome: 'ouros', simbolo: '♦', peso: 2 },
  { nome: 'paus', simbolo: '♣', peso: 1 },
];

const VALORES: Array<{ num: number; nome: string }> = [
  { num: 2, nome: '2' },
  { num: 3, nome: '3' },
  { num: 4, nome: '4' },
  { num: 5, nome: '5' },
  { num: 6, nome: '6' },
  { num: 7, nome: '7' },
  { num: 8, nome: '8' },
  { num: 9, nome: '9' },
  { num: 10, nome: '10' },
  { num: 11, nome: 'J' },
  { num: 12, nome: 'Q' },
  { num: 13, nome: 'K' },
  { num: 14, nome: 'A' },
];

export function criarBaralhoSwade(rng: () => number = Math.random): CartaBaralho[] {
  const cartas: CartaBaralho[] = [];
  for (const n of NAIPES) {
    for (const v of VALORES) {
      cartas.push({
        id: `${v.nome}-${n.nome}`,
        rotulo: `${v.nome}${n.simbolo}`,
        valor: v.num,
        naipe: n.nome,
        pesoNaipe: n.peso,
        ehCuringa: false,
      });
    }
  }
  cartas.push(
    { id: 'curinga-vermelho', rotulo: '★ Curinga (V)', valor: 15, naipe: 'curinga', pesoNaipe: 6, ehCuringa: true },
    { id: 'curinga-preto', rotulo: '★ Curinga (P)', valor: 15, naipe: 'curinga', pesoNaipe: 5, ehCuringa: true },
  );

  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
}

export function compararCartas(a: CartaBaralho, b: CartaBaralho): number {
  if (b.valor !== a.valor) return b.valor - a.valor;
  return b.pesoNaipe - a.pesoNaipe;
}

export function rolarDadoExplosivo(lados: LadosDado, rng: () => number = Math.random): number[] {
  const rolagens: number[] = [];
  let seguranca = 0;
  while (seguranca < 20) {
    const r = Math.floor(rng() * lados) + 1;
    rolagens.push(r);
    if (r < lados) break;
    seguranca++;
  }
  return rolagens;
}

export function rolarTesteSwade(
  dado: LadosDado,
  modificador = 0,
  comDadoSelvagem = true,
  rng: () => number = Math.random,
): ResultadoRolagemSwade {
  const rolagensPrincipal = rolarDadoExplosivo(dado, rng);
  const somaPrincipal = rolagensPrincipal.reduce((a, b) => a + b, 0);
  const totalPrincipal = somaPrincipal + modificador;

  const rolagensSelvagem = comDadoSelvagem ? rolarDadoExplosivo(6, rng) : null;
  const somaSelvagem = rolagensSelvagem ? rolagensSelvagem.reduce((a, b) => a + b, 0) : null;
  const totalSelvagem = somaSelvagem !== null ? somaSelvagem + modificador : null;

  const falhaCritica =
    rolagensPrincipal[0] === 1 && (rolagensSelvagem === null || rolagensSelvagem[0] === 1);

  const resultadoFinal =
    totalSelvagem !== null ? Math.max(totalPrincipal, totalSelvagem) : totalPrincipal;

  const sucesso = !falhaCritica && resultadoFinal >= 4;
  const ampliacoes = sucesso ? Math.floor((resultadoFinal - 4) / 4) : 0;

  return {
    dado,
    rolagensPrincipal,
    totalPrincipal,
    rolagensSelvagem,
    totalSelvagem,
    modificador,
    resultadoFinal,
    sucesso,
    ampliacoes,
    falhaCritica,
  };
}

export function distanciaEmQuadrados(x0: number, y0: number, x1: number, y1: number): number {
  return Number(Math.hypot(x1 - x0, y1 - y0).toFixed(1));
}

export const MOVIMENTO_PADRAO_SWADE = 6;

export const COBERTURAS_SWADE = [
  { rotulo: 'Sem cobertura (0)', mod: 0 },
  { rotulo: 'Leve (-2)', mod: -2 },
  { rotulo: 'Média (-4)', mod: -4 },
  { rotulo: 'Pesada (-6)', mod: -6 },
  { rotulo: 'Quase total (-8)', mod: -8 },
] as const;

export interface EstadoCombateSwade {
  cartaSelvagem: boolean;
  resistencia: number;
  ferimentos: number;
  fadiga: number;
  abalado: boolean;
  incapacitado: boolean;
  bennies: number;
}

export interface ResultadoDanoSwade {
  proximo: EstadoCombateSwade;
  ferimentosCausados: number;
  ficouAbalado: boolean;
  ficouIncapacitado: boolean;
  resumo: string;
}

/**
 * Regra SWADE de dano:
 * - dano < Resistência: sem efeito
 * - dano >= Resistência: fica Abalado; cada ampliação (+4) = 1 ferimento
 * - se já estava Abalado e recebe dano >= Resistência sem ampliação: +1 ferimento
 * - Carta Selvagem aguenta 3 ferimentos antes de Incapacitado (>3 = Incapacitado); Extra: qualquer ferimento (>=1) = Incapacitado
 */
export function aplicarDanoSwade(
  estado: EstadoCombateSwade,
  dano: number,
): ResultadoDanoSwade {
  if (dano < estado.resistencia) {
    return {
      proximo: { ...estado },
      ferimentosCausados: 0,
      ficouAbalado: false,
      ficouIncapacitado: estado.incapacitado,
      resumo: `Dano ${dano} < Resist. ${estado.resistencia}: sem efeito.`,
    };
  }

  const ampliacoes = Math.floor((dano - estado.resistencia) / 4);
  let ferimentosCausados = ampliacoes;
  if (ampliacoes === 0 && estado.abalado) {
    ferimentosCausados = 1;
  }

  const novosFerimentos = estado.ferimentos + ferimentosCausados;
  const maxFerimentos = estado.cartaSelvagem ? 3 : 0;
  const incapacitado = estado.incapacitado || novosFerimentos > maxFerimentos;
  const abalado = true;

  const proximo: EstadoCombateSwade = {
    ...estado,
    ferimentos: estado.cartaSelvagem ? Math.min(4, novosFerimentos) : Math.min(1, novosFerimentos),
    abalado,
    incapacitado,
  };

  const partes: string[] = [];
  if (ferimentosCausados > 0) partes.push(`+${ferimentosCausados} ferimento(s)`);
  else partes.push('Abalado');
  if (incapacitado) partes.push('INCAPACITADO');

  return {
    proximo,
    ferimentosCausados,
    ficouAbalado: true,
    ficouIncapacitado: incapacitado,
    resumo: `Dano ${dano} vs Resist. ${estado.resistencia}: ${partes.join(' • ')}`,
  };
}

/** Penalidade: -1 por ferimento (até -3) + -1 por fadiga (até -2; 3 = Incapacitado). */
export function calcularPenalidadeSwade(estado: Pick<EstadoCombateSwade, 'ferimentos' | 'fadiga'>): number {
  const penFerim = Math.min(3, Math.max(0, estado.ferimentos));
  const penFadiga = Math.min(2, Math.max(0, estado.fadiga));
  return -(penFerim + penFadiga);
}

export function rolarCorridaSwade(rng: () => number = Math.random): {
  base: number;
  dadoCorrida: number;
  total: number;
} {
  const dadoCorrida = Math.floor(rng() * 6) + 1;
  return { base: MOVIMENTO_PADRAO_SWADE, dadoCorrida, total: MOVIMENTO_PADRAO_SWADE + dadoCorrida };
}
