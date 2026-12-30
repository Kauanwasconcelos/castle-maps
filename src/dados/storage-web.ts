import type { ItemArquivoLocal } from './api-local';

const PREFIXO_VFS = 'castle-maps:vfs:';
const CHAVE_SEMEADO = 'castle-maps:semeado-v1';
const MAPAS_EXEMPLO = ['templo-teste.json', 'galeria.json'];

let modoLocalPromessa: Promise<boolean> | null = null;
let modoWebDetectado = false;
let sementePromessa: Promise<void> | null = null;

function normalizarCaminho(caminho: string): string {
  return caminho.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
}

export function ehModoWebSync(): boolean {
  return modoWebDetectado;
}

export function detectarModoLocal(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return Promise.resolve(true);
  }
  if (!modoLocalPromessa) {
    modoLocalPromessa = fetch('/api/arquivos?dir=public/maps', { cache: 'no-store' })
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        const ok = res.ok && ct.includes('application/json');
        modoWebDetectado = !ok;
        return ok;
      })
      .catch(() => {
        modoWebDetectado = true;
        return false;
      });
  }
  return modoLocalPromessa;
}

async function garantirSementesWeb(): Promise<void> {
  if (typeof localStorage === 'undefined') return;
  if (localStorage.getItem(CHAVE_SEMEADO) === '1') return;

  if (!sementePromessa) {
    sementePromessa = (async () => {
      for (const arquivo of MAPAS_EXEMPLO) {
        try {
          const res = await fetch(`./maps/${arquivo}`);
          if (!res.ok) continue;
          const texto = await res.text();
          const chaveMapa = `${PREFIXO_VFS}public/maps/${arquivo}`;
          const chaveOrig = `${PREFIXO_VFS}public/maps/originais/${arquivo}`;
          if (!localStorage.getItem(chaveMapa)) localStorage.setItem(chaveMapa, texto);
          if (!localStorage.getItem(chaveOrig)) localStorage.setItem(chaveOrig, texto);
        } catch {
          // Ignora se algum exemplo estiver ausente
        }
      }
      localStorage.setItem(CHAVE_SEMEADO, '1');
    })();
  }
  await sementePromessa;
}

export async function listarArquivosWeb(dir: string): Promise<ItemArquivoLocal[]> {
  await garantirSementesWeb();
  const base = normalizarCaminho(dir);
  const prefixoBusca = `${PREFIXO_VFS}${base}/`;
  const vistos = new Map<string, ItemArquivoLocal>();

  for (let i = 0; i < localStorage.length; i++) {
    const chave = localStorage.key(i);
    if (!chave || !chave.startsWith(prefixoBusca)) continue;
    const resto = chave.slice(prefixoBusca.length);
    if (!resto) continue;

    const barra = resto.indexOf('/');
    if (barra === -1) {
      const valor = localStorage.getItem(chave) ?? '';
      vistos.set(resto, {
        nome: resto,
        tipo: 'arquivo',
        tamanho: valor.length,
        modificadoEm: new Date().toISOString(),
      });
    } else {
      const pasta = resto.slice(0, barra);
      if (!vistos.has(pasta)) {
        vistos.set(pasta, {
          nome: pasta,
          tipo: 'pasta',
          tamanho: 0,
          modificadoEm: new Date().toISOString(),
        });
      }
    }
  }

  return Array.from(vistos.values());
}

export async function lerTextoWeb(caminho: string): Promise<string> {
  await garantirSementesWeb();
  const norm = normalizarCaminho(caminho);
  const valor = localStorage.getItem(`${PREFIXO_VFS}${norm}`);
  if (valor === null) {
    throw new Error(`Arquivo não encontrado no navegador: ${norm}`);
  }
  return valor;
}

export async function salvarTextoWeb(caminho: string, texto: string): Promise<void> {
  await garantirSementesWeb();
  const norm = normalizarCaminho(caminho);
  try {
    localStorage.setItem(`${PREFIXO_VFS}${norm}`, texto);
  } catch {
    // Se faltar espaço por backups rotativos, limpa backups antigos e tenta novamente
    const chavesBackup: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${PREFIXO_VFS}data/backups/`)) chavesBackup.push(k);
    }
    for (const k of chavesBackup) localStorage.removeItem(k);
    localStorage.setItem(`${PREFIXO_VFS}${norm}`, texto);
  }
}

export async function deletarArquivoWeb(caminho: string): Promise<void> {
  await garantirSementesWeb();
  const norm = normalizarCaminho(caminho);
  localStorage.removeItem(`${PREFIXO_VFS}${norm}`);
}
