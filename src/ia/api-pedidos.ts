import { deletarArquivo, listarArquivos, slugSeguro } from '../dados/api-local';
import {
  formatarPedidoMarkdown,
  gerarNomeArquivoPedido,
  parsearPedidoMarkdown,
  type PedidoIaDados,
  type PedidoIaRegistro,
  type StatusPedidoIa,
} from './pedidos-utils';

async function lerTextoLocal(caminho: string): Promise<string> {
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}`);
  if (!res.ok) throw new Error('Falha ao ler pedido.');
  return res.text();
}

async function salvarTextoLocal(caminho: string, texto: string, encoding?: 'base64'): Promise<void> {
  const q = encoding ? `&encoding=${encoding}` : '';
  const res = await fetch(`/api/arquivo?caminho=${encodeURIComponent(caminho)}${q}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: texto,
  });
  if (!res.ok) throw new Error('Falha ao salvar pedido.');
}

export async function listarTodosPedidos(): Promise<PedidoIaRegistro[]> {
  const pastas: StatusPedidoIa[] = ['pendentes', 'feitos', 'erro'];
  const resultado: PedidoIaRegistro[] = [];

  for (const status of pastas) {
    const itens = await listarArquivos(`pedidos/${status}`).catch(() => []);
    const mds = itens
      .filter((i) => i.tipo === 'arquivo' && i.nome.endsWith('.md'))
      .sort((a, b) => b.nome.localeCompare(a.nome));

    for (const arq of mds) {
      try {
        const conteudo = await lerTextoLocal(`pedidos/${status}/${arq.nome}`);
        resultado.push(parsearPedidoMarkdown(arq.nome, status, conteudo));
      } catch {
        // Ignora arquivo ilegível
      }
    }
  }
  return resultado;
}

export async function salvarPedidoPendente(
  dados: PedidoIaDados,
  arquivoExistente?: string,
  imagemBase64?: string,
): Promise<string> {
  const arquivo = arquivoExistente ?? gerarNomeArquivoPedido(dados.nome);
  const baseNome = arquivo.replace(/\.md$/i, '');
  let imagemRef = dados.imagemRef;

  if (imagemBase64) {
    imagemRef = `${baseNome}-ref.png`;
    await salvarTextoLocal(`pedidos/pendentes/${imagemRef}`, imagemBase64, 'base64');
  }

  const md = formatarPedidoMarkdown({
    ...dados,
    id: dados.id || slugSeguro(dados.nome),
    imagemRef,
  });
  await salvarTextoLocal(`pedidos/pendentes/${arquivo}`, md);
  return arquivo;
}

export async function excluirPedido(status: StatusPedidoIa, arquivo: string): Promise<void> {
  await deletarArquivo(`pedidos/${status}/${arquivo}`);
}

export async function reenviarPedido(registro: PedidoIaRegistro): Promise<void> {
  const limpo = registro.conteudoBruto
    .replace(/\n(?:Resolvido|Erro):.*$/gm, '')
    .trim() + '\n';
  await salvarTextoLocal(`pedidos/pendentes/${registro.arquivo}`, limpo);
  if (registro.status !== 'pendentes') {
    await deletarArquivo(`pedidos/${registro.status}/${registro.arquivo}`);
  }
}
