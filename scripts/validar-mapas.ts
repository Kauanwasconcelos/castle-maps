import fs from 'node:fs/promises';
import path from 'node:path';
import { validarMapaCompleto } from '../src/dados/schema-mapa';

async function main(): Promise<void> {
  const pastaMapas = path.resolve(process.cwd(), 'public', 'maps');
  let entradas: string[] = [];

  try {
    const itens = await fs.readdir(pastaMapas, { withFileTypes: true });
    entradas = itens
      .filter((i) => i.isFile() && i.name.endsWith('.json'))
      .map((i) => i.name)
      .sort();
  } catch (erro) {
    console.error(`Não foi possível ler ${pastaMapas}:`, erro);
    process.exit(1);
  }

  if (entradas.length === 0) {
    console.log('Nenhum mapa .json encontrado em public/maps.');
    return;
  }

  let totalErros = 0;

  for (const nome of entradas) {
    const caminho = path.join(pastaMapas, nome);
    try {
      const texto = await fs.readFile(caminho, 'utf-8');
      const json: unknown = JSON.parse(texto);
      const resultado = validarMapaCompleto(json);

      if (resultado.valido && resultado.mapa) {
        console.log(`✓ ${nome} (${resultado.mapa.nome} — ${resultado.mapa.largura}x${resultado.mapa.altura})`);
      } else {
        totalErros += resultado.erros.length;
        console.error(`✗ ${nome}:`);
        for (const err of resultado.erros) {
          console.error(`  - ${err}`);
        }
      }
    } catch (erro) {
      totalErros += 1;
      const msg = erro instanceof Error ? erro.message : String(erro);
      console.error(`✗ ${nome}: JSON inválido (${msg})`);
    }
  }

  if (totalErros > 0) {
    console.error(`\nValidação falhou com ${totalErros} erro(s).`);
    process.exit(1);
  }

  console.log(`\nTodos os ${entradas.length} mapa(s) validados com sucesso.`);
}

main();
