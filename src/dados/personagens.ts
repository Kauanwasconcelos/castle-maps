import { z } from 'zod';
import { lerArquivoJson, salvarArquivoJson } from './api-local';

export const PersonagemSchema = z.object({
  id: z.string().min(1),
  nome: z.string().min(1),
  faccao: z.enum(['aliado', 'inimigo', 'neutro', 'chefe']).default('aliado'),
  imagem: z.string().optional(),
  resistencia: z.number().int().min(1).max(30).default(5),
  ferimentos: z.number().int().min(0).max(10).default(0),
  fadiga: z.number().int().min(0).max(5).default(0),
  notas: z.string().default(''),
});

export type PersonagemBiblioteca = z.infer<typeof PersonagemSchema>;

const CAMINHO_BIBLIOTECA = 'data/personagens/biblioteca.json';

export async function carregarBibliotecaPersonagens(): Promise<PersonagemBiblioteca[]> {
  try {
    const bruto = await lerArquivoJson<unknown>(CAMINHO_BIBLIOTECA);
    const parsed = z.array(PersonagemSchema).safeParse(bruto);
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

export async function salvarBibliotecaPersonagens(lista: PersonagemBiblioteca[]): Promise<void> {
  await salvarArquivoJson(CAMINHO_BIBLIOTECA, lista);
}
