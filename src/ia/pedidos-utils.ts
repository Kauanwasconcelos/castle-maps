import { slugSeguro } from '../dados/api-local';

export type TipoPedidoIa = 'novo-mapa' | 'alterar-mapa' | 'nova-peca';
export type StatusPedidoIa = 'pendentes' | 'feitos' | 'erro';

export interface PedidoIaDados {
  id: string;
  nome: string;
  tipo: TipoPedidoIa;
  mapaAlvo?: string;
  grupo: string;
  largura: number;
  altura: number;
  luz: string;
  clima: string;
  descricao: string;
  imagemRef?: string;
}

export interface PedidoIaRegistro extends PedidoIaDados {
  arquivo: string;
  status: StatusPedidoIa;
  resumoOuErro?: string;
  conteudoBruto: string;
}

export function gerarNomeArquivoPedido(nome: string, data = new Date()): string {
  const iso = data.toISOString().slice(0, 10);
  const slug = slugSeguro(nome);
  return `${iso}-${slug}.md`;
}

export function formatarPedidoMarkdown(dados: PedidoIaDados): string {
  const linhas = [
    `# Pedido: ${dados.nome}`,
    '',
    `- **id:** ${dados.id || slugSeguro(dados.nome)}`,
    `- **tipo:** ${dados.tipo}`,
    ...(dados.mapaAlvo ? [`- **mapaAlvo:** ${dados.mapaAlvo}`] : []),
    `- **grupo:** ${dados.grupo || 'Campanha'}`,
    `- **tamanho:** ${dados.largura}x${dados.altura}`,
    `- **luz:** ${dados.luz}`,
    `- **clima:** ${dados.clima}`,
    ...(dados.imagemRef ? [`- **imagem:** ${dados.imagemRef}`] : []),
    '',
    '## Descrição',
    dados.descricao.trim(),
    '',
  ];
  return linhas.join('\n');
}

export function parsearPedidoMarkdown(
  arquivo: string,
  status: StatusPedidoIa,
  conteudo: string,
): PedidoIaRegistro {
  const pegar = (campo: string): string | undefined => {
    const rx = new RegExp(`^-\\s*\\*\\*${campo}:\\*\\*\\s*(.+)$`, 'mi');
    return conteudo.match(rx)?.[1]?.trim();
  };

  const titulo = conteudo.match(/^#\s*Pedido:\s*(.+)$/m)?.[1]?.trim() ?? arquivo.replace(/\.md$/, '');
  const tam = pegar('tamanho')?.match(/(\d+)\s*x\s*(\d+)/i);
  const descMatch = conteudo.match(/##\s*Descri[cç][aã]o\s*\n([\s\S]*?)(?:\n(?:Resolvido|Erro):|$)/i);
  const resumoMatch = conteudo.match(/^(?:Resolvido|Erro):\s*(.+)$/m);

  const tipoRaw = pegar('tipo');
  const tipo: TipoPedidoIa =
    tipoRaw === 'alterar-mapa' || tipoRaw === 'nova-peca' ? tipoRaw : 'novo-mapa';

  return {
    arquivo,
    status,
    id: pegar('id') ?? slugSeguro(titulo),
    nome: titulo,
    tipo,
    mapaAlvo: pegar('mapaAlvo'),
    grupo: pegar('grupo') ?? 'Campanha',
    largura: tam ? Number(tam[1]) : 28,
    altura: tam ? Number(tam[2]) : 22,
    luz: pegar('luz') ?? 'lua',
    clima: pegar('clima') ?? 'cinzas',
    imagemRef: pegar('imagem'),
    descricao: (descMatch?.[1] ?? conteudo).trim(),
    resumoOuErro: resumoMatch?.[0]?.trim(),
    conteudoBruto: conteudo,
  };
}

/**
 * Divide texto colado com múltiplos pedidos separados pelo número do mapa:
 * Ex.: "1. Ponte da Névoa: ..." ou "Mapa 2 - Templo Submerso\n..."
 */
export function dividirLotePedidos(
  texto: string,
  padrao: { grupo: string; largura: number; altura: number; luz: string; clima: string },
): PedidoIaDados[] {
  const limpo = texto.trim();
  if (!limpo) return [];

  const blocos = limpo
    .split(/(?:^|\n)(?=(?:mapa\s*)?\d+\s*[.):\-–]\s*)/i)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocos.map((bloco, idx) => {
    const semNumero = bloco.replace(/^(?:mapa\s*)?\d+\s*[.):\-–]\s*/i, '').trim();
    const primeiraLinha = semNumero.split('\n')[0].trim();
    const [parteNome, ...restoLinha] = primeiraLinha.split(/\s*[:\-–]\s*/);
    const nome = (parteNome || `Mapa ${idx + 1}`).slice(0, 60).trim();
    const demaisLinhas = semNumero.split('\n').slice(1).join('\n').trim();
    const descricao = [restoLinha.join(' - '), demaisLinhas].filter(Boolean).join('\n') || semNumero;

    const tamMatch = semNumero.match(/(\d{2,3})\s*[x×]\s*(\d{2,3})/i);
    const largura = tamMatch ? Math.min(120, Math.max(8, Number(tamMatch[1]))) : padrao.largura;
    const altura = tamMatch ? Math.min(120, Math.max(8, Number(tamMatch[2]))) : padrao.altura;

    return {
      id: slugSeguro(nome),
      nome,
      tipo: 'novo-mapa',
      grupo: padrao.grupo,
      largura,
      altura,
      luz: padrao.luz,
      clima: padrao.clima,
      descricao,
    };
  });
}
