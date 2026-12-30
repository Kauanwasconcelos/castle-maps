import { validarMapaCompleto, type MapaCompacto } from './schema-mapa';
import {
  deletarArquivoWeb,
  detectarModoLocal,
  ehModoWebSync,
  lerTextoWeb,
  listarArquivosWeb,
  salvarTextoWeb,
} from './storage-web';

export { detectarModoLocal, ehModoWebSync };

export interface ItemArquivoLocal {
  nome: string;
  tipo: 'arquivo' | 'pasta';
  tamanho: number;
  modificadoEm: string;
}

export interface MapaComArquivo {
  arquivo: string;
  mapa: MapaCompacto;
}

export interface PrefabCustom {
  id: string;
  nome: string;
  tipo: 'composto' | 'png';
  corBase: string;
  pngUrl?: string;
  partes?: Array<{ prefab: string; dx: number; dy: number; rot: number; escala: number }>;
}

export function slugSeguro(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'mapa';
}

export async function listarArquivos(dir: string): Promise<ItemArquivoLocal[]> {
  if (!(await detectarModoLocal())) {
    return listarArquivosWeb(dir);
  }
  const res = await fetch(`/api/arquivos?dir=${encodeURIComponent(dir)}`);
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao listar arquivos.' }));
    throw new Error(erro.erro ?? 'Falha ao listar arquivos.');
  }
  const dados = (await res.json()) as { itens: ItemArquivoLocal[] };
  return dados.itens;
}

export async function lerTextoArquivo(caminho: string): Promise<string> {
  if (!(await detectarModoLocal())) {
    return lerTextoWeb(caminho);
  }
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}`);
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao ler arquivo.' }));
    throw new Error(erro.erro ?? 'Falha ao ler arquivo.');
  }
  return res.text();
}

export async function salvarTextoArquivo(
  caminho: string,
  texto: string,
  encoding?: 'base64',
): Promise<void> {
  if (!(await detectarModoLocal())) {
    await salvarTextoWeb(caminho, texto);
    return;
  }
  const q = encoding ? `&encoding=${encoding}` : '';
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}${q}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: texto,
  });
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao salvar arquivo.' }));
    throw new Error(erro.erro ?? 'Falha ao salvar arquivo.');
  }
}

export async function lerArquivoJson<T>(caminho: string): Promise<T> {
  if (!(await detectarModoLocal())) {
    const texto = await lerTextoWeb(caminho);
    return JSON.parse(texto) as T;
  }
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}`);
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao ler arquivo.' }));
    throw new Error(erro.erro ?? 'Falha ao ler arquivo.');
  }
  return (await res.json()) as T;
}

export async function salvarArquivoJson(caminho: string, dados: unknown): Promise<void> {
  const texto = JSON.stringify(dados, null, 2);
  if (!(await detectarModoLocal())) {
    await salvarTextoWeb(caminho, texto);
    return;
  }
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: texto,
  });
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao salvar arquivo.' }));
    throw new Error(erro.erro ?? 'Falha ao salvar arquivo.');
  }
}

export async function deletarArquivo(caminho: string): Promise<void> {
  if (!(await detectarModoLocal())) {
    await deletarArquivoWeb(caminho);
    return;
  }
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const erro = await res.json().catch(() => ({ erro: 'Falha ao excluir arquivo.' }));
    throw new Error(erro.erro ?? 'Falha ao excluir arquivo.');
  }
}

export async function carregarMapasLocais(): Promise<MapaComArquivo[]> {
  const itens = await listarArquivos('public/maps');
  const arquivosJson = itens
    .filter((i) => i.tipo === 'arquivo' && i.nome.endsWith('.json'))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  const mapas: MapaComArquivo[] = [];
  for (const arq of arquivosJson) {
    try {
      const bruto = await lerArquivoJson<unknown>(`public/maps/${arq.nome}`);
      const validacao = validarMapaCompleto(bruto);
      if (validacao.valido && validacao.mapa) {
        mapas.push({ arquivo: arq.nome, mapa: validacao.mapa });
      }
    } catch {
      // Ignora JSON corrompido na listagem
    }
  }
  return mapas;
}

const slotBackupPorMapa = new Map<string, number>();

export async function salvarMapaComBackup(arquivo: string, mapa: MapaCompacto): Promise<void> {
  const validacao = validarMapaCompleto(mapa);
  if (!validacao.valido) {
    throw new Error(`Mapa inválido: ${validacao.erros[0]}`);
  }
  await salvarArquivoJson(`public/maps/${arquivo}`, mapa);

  // Backup rotativo (5 slots por mapa)
  const atual = slotBackupPorMapa.get(mapa.id) ?? 0;
  const proximo = (atual % 5) + 1;
  slotBackupPorMapa.set(mapa.id, proximo);
  await salvarArquivoJson(`data/backups/${mapa.id}-b${proximo}.json`, mapa).catch(() => undefined);
}

export async function criarMapaLocal(mapa: MapaCompacto): Promise<MapaComArquivo> {
  const arquivo = `${slugSeguro(mapa.id)}.json`;
  const validacao = validarMapaCompleto(mapa);
  if (!validacao.valido) {
    throw new Error(`Mapa inválido: ${validacao.erros[0]}`);
  }
  await salvarArquivoJson(`public/maps/${arquivo}`, mapa);
  await salvarArquivoJson(`public/maps/originais/${arquivo}`, mapa);
  return { arquivo, mapa };
}

export async function excluirMapaParaLixeira(item: MapaComArquivo): Promise<void> {
  const ts = Date.now();
  await salvarArquivoJson(`data/backups/lixeira/${item.mapa.id}-${ts}.json`, item.mapa);
  await deletarArquivo(`public/maps/${item.arquivo}`);
}

export async function restaurarMapaOriginal(arquivo: string): Promise<MapaCompacto> {
  const bruto = await lerArquivoJson<unknown>(`public/maps/originais/${arquivo}`);
  const validacao = validarMapaCompleto(bruto);
  if (!validacao.valido || !validacao.mapa) {
    throw new Error('Cópia original inválida ou ausente.');
  }
  await salvarArquivoJson(`public/maps/${arquivo}`, validacao.mapa);
  return validacao.mapa;
}

export async function carregarPrefabsCustom(): Promise<PrefabCustom[]> {
  try {
    return await lerArquivoJson<PrefabCustom[]>('data/campanha/prefabs.json');
  } catch {
    return [];
  }
}

export async function salvarPrefabsCustom(lista: PrefabCustom[]): Promise<void> {
  await salvarArquivoJson('data/campanha/prefabs.json', lista);
}
