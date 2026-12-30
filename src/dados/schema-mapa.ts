import { z } from 'zod';
import { ehPrefabValido, ehTerrenoValido } from './catalogo';

const REGEX_ID = /^[a-z0-9][a-z0-9-_]*$/i;
const REGEX_COR_HEX = /^#[0-9a-fA-F]{6}$/;

export const PontoSchema = z.tuple([z.number(), z.number()]);

export const AmbienteSchema = z.object({
  luz: z.enum(['sol', 'lua', 'crepusculo', 'subterraneo', 'eclipse']),
  cor: z.string().regex(REGEX_COR_HEX, 'Cor deve estar no formato hexadecimal #RRGGBB'),
  nevoa: z.number().min(0).max(1),
  clima: z.enum(['limpo', 'brasas', 'petalas', 'cinzas', 'chuva', 'neve']),
  intensidadeCarmesim: z.number().min(0).max(100).optional(),
  violencia: z.enum(['nenhum', 'moderado', 'intenso']).optional(),
});

export const AreaTerrenoSchema = z.object({
  tipo: z.string().min(1),
  x: z.number().int(),
  y: z.number().int(),
  l: z.number().int().positive(),
  a: z.number().int().positive(),
  nivel: z.number().int().min(-5).max(10).default(0),
});

export const LinhaPrefabSchema = z.object({
  prefab: z.string().min(1),
  de: PontoSchema,
  ate: PontoSchema,
});

export const ObjetoMapaSchema = z.object({
  id: z.string().regex(REGEX_ID, 'ID de objeto inválido'),
  prefab: z.string().min(1),
  x: z.number(),
  y: z.number(),
  rot: z.number().default(0),
  escala: z.number().positive().max(10).default(1),
  estado: z.enum(['intacto', 'danificado', 'destruido']).default('intacto'),
  pv: z.number().min(0),
  notas: z.string().default(''),
  oculto: z.boolean().optional(),
  travado: z.boolean().optional(),
  grupo: z.string().optional(),
});

export const AreaEspalharSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  l: z.number().int().positive(),
  a: z.number().int().positive(),
});

export const EspalharSchema = z.object({
  prefab: z.string().min(1),
  area: AreaEspalharSchema,
  qtd: z.number().int().positive().max(500),
  semente: z.number().int(),
});

export const TokenMapaSchema = z.object({
  id: z.string().regex(REGEX_ID, 'ID de token inválido'),
  personagemId: z.string().optional(),
  nome: z.string().min(1),
  x: z.number(),
  y: z.number(),
  faccao: z.enum(['aliado', 'inimigo', 'neutro', 'chefe']).default('neutro'),
  oculto: z.boolean().default(false),
  imagem: z.string().optional(),
});

export const MarcadorMapaSchema = z.object({
  x: z.number(),
  y: z.number(),
  titulo: z.string().min(1),
  nota: z.string().default(''),
  secreto: z.boolean().default(true),
});

export const NeblinaAreaSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  l: z.number().int().positive(),
  a: z.number().int().positive(),
  revelada: z.boolean().default(false),
});

export const MapaCompactoSchema = z.object({
  versao: z.number().int().positive(),
  id: z.string().regex(REGEX_ID, 'ID do mapa deve conter apenas letras, números, - ou _'),
  nome: z.string().min(1, 'Nome do mapa é obrigatório'),
  grupo: z.string().min(1, 'Grupo do mapa é obrigatório'),
  largura: z.number().int().min(4).max(200),
  altura: z.number().int().min(4).max(200),
  ambiente: AmbienteSchema,
  base: z.string().min(1),
  areas: z.array(AreaTerrenoSchema).default([]),
  linhas: z.array(LinhaPrefabSchema).default([]),
  objetos: z.array(ObjetoMapaSchema).default([]),
  espalhar: z.array(EspalharSchema).default([]),
  tokens: z.array(TokenMapaSchema).default([]),
  entrada: PontoSchema,
  marcadores: z.array(MarcadorMapaSchema).default([]),
  neblina: z.array(NeblinaAreaSchema).default([]),
});

export type MapaCompacto = z.infer<typeof MapaCompactoSchema>;

export interface ResultadoValidacao {
  valido: boolean;
  mapa?: MapaCompacto;
  erros: string[];
}

function dentroDosLimites(x: number, y: number, largura: number, altura: number): boolean {
  return x >= 0 && y >= 0 && x < largura && y < altura;
}

export function validarMapaCompleto(dados: unknown): ResultadoValidacao {
  const parsed = MapaCompactoSchema.safeParse(dados);
  if (!parsed.success) {
    return {
      valido: false,
      erros: parsed.error.issues.map((i) => `${i.path.join('.') || 'raiz'}: ${i.message}`),
    };
  }

  const mapa = parsed.data;
  const erros: string[] = [];

  if (!ehTerrenoValido(mapa.base)) {
    erros.push(`base: terreno desconhecido "${mapa.base}".`);
  }

  if (!dentroDosLimites(mapa.entrada[0], mapa.entrada[1], mapa.largura, mapa.altura)) {
    erros.push(`entrada: ponto [${mapa.entrada[0]}, ${mapa.entrada[1]}] fora dos limites ${mapa.largura}x${mapa.altura}.`);
  }

  mapa.areas.forEach((area, idx) => {
    if (!ehTerrenoValido(area.tipo)) {
      erros.push(`areas[${idx}].tipo: terreno desconhecido "${area.tipo}".`);
    }
    if (area.x < 0 || area.y < 0 || area.x + area.l > mapa.largura || area.y + area.a > mapa.altura) {
      erros.push(`areas[${idx}]: retângulo (${area.x},${area.y} ${area.l}x${area.a}) excede ${mapa.largura}x${mapa.altura}.`);
    }
  });

  mapa.linhas.forEach((linha, idx) => {
    if (!ehPrefabValido(linha.prefab)) {
      erros.push(`linhas[${idx}].prefab: prefab desconhecido "${linha.prefab}".`);
    }
    if (!dentroDosLimites(linha.de[0], linha.de[1], mapa.largura, mapa.altura)) {
      erros.push(`linhas[${idx}].de: fora dos limites.`);
    }
    if (!dentroDosLimites(linha.ate[0], linha.ate[1], mapa.largura, mapa.altura)) {
      erros.push(`linhas[${idx}].ate: fora dos limites.`);
    }
  });

  const idsObjetos = new Set<string>();
  mapa.objetos.forEach((obj, idx) => {
    if (idsObjetos.has(obj.id)) {
      erros.push(`objetos[${idx}].id: ID duplicado "${obj.id}".`);
    }
    idsObjetos.add(obj.id);
    if (!ehPrefabValido(obj.prefab)) {
      erros.push(`objetos[${idx}].prefab: prefab desconhecido "${obj.prefab}".`);
    }
    if (!dentroDosLimites(obj.x, obj.y, mapa.largura, mapa.altura)) {
      erros.push(`objetos[${idx}]: posição (${obj.x}, ${obj.y}) fora dos limites.`);
    }
  });

  mapa.espalhar.forEach((esp, idx) => {
    if (!ehPrefabValido(esp.prefab)) {
      erros.push(`espalhar[${idx}].prefab: prefab desconhecido "${esp.prefab}".`);
    }
    const { x, y, l, a } = esp.area;
    if (x < 0 || y < 0 || x + l > mapa.largura || y + a > mapa.altura) {
      erros.push(`espalhar[${idx}].area: excede limites do mapa.`);
    }
  });

  const idsTokens = new Set<string>();
  mapa.tokens.forEach((tok, idx) => {
    if (idsTokens.has(tok.id)) {
      erros.push(`tokens[${idx}].id: ID duplicado "${tok.id}".`);
    }
    idsTokens.add(tok.id);
    if (!dentroDosLimites(tok.x, tok.y, mapa.largura, mapa.altura)) {
      erros.push(`tokens[${idx}]: posição (${tok.x}, ${tok.y}) fora dos limites.`);
    }
  });

  mapa.marcadores.forEach((m, idx) => {
    if (!dentroDosLimites(m.x, m.y, mapa.largura, mapa.altura)) {
      erros.push(`marcadores[${idx}]: posição (${m.x}, ${m.y}) fora dos limites.`);
    }
  });

  return erros.length === 0 ? { valido: true, mapa, erros: [] } : { valido: false, erros };
}
