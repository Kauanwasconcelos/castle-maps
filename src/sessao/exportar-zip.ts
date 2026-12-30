import JSZip from 'jszip';
import type { MapaCompacto } from '../dados/schema-mapa';
import { validarMapaCompleto } from '../dados/schema-mapa';
import { criarMapaLocal, type MapaComArquivo } from '../dados/api-local';

function baixarBlob(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportarMapaZip(mapa: MapaCompacto): Promise<void> {
  const zip = new JSZip();
  zip.file(`${mapa.id}.json`, JSON.stringify(mapa, null, 2));
  const blob = await zip.generateAsync({ type: 'blob' });
  baixarBlob(blob, `${mapa.id}.zip`);
}

export async function exportarCampanhaZip(mapas: MapaComArquivo[]): Promise<void> {
  const zip = new JSZip();
  const pasta = zip.folder('maps');
  for (const item of mapas) {
    pasta?.file(item.arquivo, JSON.stringify(item.mapa, null, 2));
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  baixarBlob(blob, `castle-maps-campanha.zip`);
}

export async function importarZipMapas(arquivoZip: File): Promise<number> {
  const zip = await JSZip.loadAsync(arquivoZip);
  let importados = 0;

  for (const entrada of Object.values(zip.files)) {
    if (entrada.dir || !entrada.name.endsWith('.json')) continue;
    try {
      const texto = await entrada.async('string');
      const json: unknown = JSON.parse(texto);
      const val = validarMapaCompleto(json);
      if (val.valido && val.mapa) {
        await criarMapaLocal(val.mapa);
        importados++;
      }
    } catch {
      // Ignora arquivos inválidos no ZIP
    }
  }
  return importados;
}

export async function importarArquivosMapas(arquivos: FileList | File[]): Promise<number> {
  let importados = 0;
  for (const arq of Array.from(arquivos)) {
    const nome = arq.name.toLowerCase();
    if (nome.endsWith('.zip')) {
      importados += await importarZipMapas(arq);
    } else if (nome.endsWith('.json')) {
      try {
        const texto = await arq.text();
        const json: unknown = JSON.parse(texto);
        const val = validarMapaCompleto(json);
        if (val.valido && val.mapa) {
          await criarMapaLocal(val.mapa);
          importados++;
        }
      } catch {
        // Ignora JSON inválido
      }
    }
  }
  return importados;
}
