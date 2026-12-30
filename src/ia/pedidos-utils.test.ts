import { describe, expect, it } from 'vitest';
import {
  dividirLotePedidos,
  formatarPedidoMarkdown,
  parsearPedidoMarkdown,
} from './pedidos-utils';

describe('Pedidos com IA (Markdown e lote)', () => {
  it('formata e parseia pedido mantendo metadados e descrição', () => {
    const md = formatarPedidoMarkdown({
      id: 'ponte-nevoa',
      nome: 'Ponte da Névoa',
      tipo: 'novo-mapa',
      grupo: 'Ato 2',
      largura: 24,
      altura: 18,
      luz: 'lua',
      clima: 'chuva',
      descricao: 'Uma ponte antiga sobre rio escuro com duas lanternas.',
    });

    const parsed = parsearPedidoMarkdown('2026-12-30-ponte-nevoa.md', 'pendentes', md);
    expect(parsed.id).toBe('ponte-nevoa');
    expect(parsed.nome).toBe('Ponte da Névoa');
    expect(parsed.largura).toBe(24);
    expect(parsed.altura).toBe(18);
    expect(parsed.clima).toBe('chuva');
    expect(parsed.descricao).toContain('ponte antiga');
  });

  it('divide vários pedidos colados de uma vez separados pelo número do mapa', () => {
    const texto = `
1. Floresta de Bambu: trilha estreita 30x20 com santuário em ruínas.
2. Cripta de Ossos: corredor subterrâneo com altar e crânios.
Mapa 3 - Porto Sombrio: docas de madeira sobre água escura.
    `;
    const lote = dividirLotePedidos(texto, {
      grupo: 'Campanha',
      largura: 28,
      altura: 22,
      luz: 'lua',
      clima: 'cinzas',
    });

    expect(lote.length).toBe(3);
    expect(lote[0].nome).toBe('Floresta de Bambu');
    expect(lote[0].largura).toBe(30);
    expect(lote[0].altura).toBe(20);
    expect(lote[1].nome).toBe('Cripta de Ossos');
    expect(lote[2].nome).toBe('Porto Sombrio');
  });
});
