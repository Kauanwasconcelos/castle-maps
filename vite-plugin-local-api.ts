import fs from 'node:fs/promises';
import { watch, type FSWatcher } from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const RAIZES_PERMITIDAS = ['public/maps', 'data', 'pedidos'] as const;
const REGEX_SEGMENTO = /^[a-zA-Z0-9._-]+$/;

export function resolverCaminhoSeguro(baseDir: string, caminhoRelativo: string): string {
  const normalizado = caminhoRelativo.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  if (!normalizado) {
    throw new Error('Caminho vazio não é permitido.');
  }

  const segmentos = normalizado.split('/');
  for (const seg of segmentos) {
    if (!seg || seg === '.' || seg === '..' || !REGEX_SEGMENTO.test(seg)) {
      throw new Error(`Segmento de caminho inválido: "${seg}".`);
    }
  }

  const raizPermitida = RAIZES_PERMITIDAS.find(
    (r) => normalizado === r || normalizado.startsWith(`${r}/`),
  );
  if (!raizPermitida) {
    throw new Error('Acesso negado: caminho fora de public/maps, data ou pedidos.');
  }

  const raizAbsoluta = path.resolve(baseDir, raizPermitida);
  const destinoAbsoluto = path.resolve(baseDir, normalizado);

  if (destinoAbsoluto !== raizAbsoluta && !destinoAbsoluto.startsWith(raizAbsoluta + path.sep)) {
    throw new Error('Acesso negado: tentativa de escape de diretório.');
  }

  return destinoAbsoluto;
}

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(dados));
}

async function lerCorpo(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf-8');
}

export function localApiPlugin(baseDir = process.cwd()): Plugin {
  return {
    name: 'castle-maps-local-api',
    configureServer(server) {
      const clientesSse = new Set<ServerResponse>();
      const watchers: FSWatcher[] = [];
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;

      const notificarClientes = (canal: 'mapas' | 'pedidos') => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          const payload = `data: ${JSON.stringify({ canal, ts: Date.now() })}\n\n`;
          for (const cli of clientesSse) {
            cli.write(payload);
          }
        }, 180);
      };

      const observarPasta = (rel: string, canal: 'mapas' | 'pedidos') => {
        const abs = path.resolve(baseDir, rel);
        void fs.mkdir(abs, { recursive: true }).then(() => {
          try {
            const w = watch(abs, () => notificarClientes(canal));
            watchers.push(w);
          } catch {
            // Fallback silencioso se fs.watch indisponível
          }
        });
      };

      if (!process.env.VITEST) {
        observarPasta('public/maps', 'mapas');
        observarPasta('pedidos/pendentes', 'pedidos');
        observarPasta('pedidos/feitos', 'pedidos');
        observarPasta('pedidos/erro', 'pedidos');
      }

      server.httpServer?.once('close', () => {
        for (const w of watchers) w.close();
        clientesSse.clear();
      });

      server.middlewares.use('/api', async (req, res, next) => {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost');
          const rota = url.pathname;

          if (rota === '/eventos' && req.method === 'GET') {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            res.write('data: {"canal":"conectado"}\n\n');
            clientesSse.add(res);
            req.on('close', () => clientesSse.delete(res));
            return;
          }

          if (rota === '/saude' && req.method === 'GET') {
            return responderJson(res, 200, { ok: true, servico: 'castle-maps' });
          }

          if (rota === '/arquivos' && req.method === 'GET') {
            const dirParam = url.searchParams.get('dir') ?? '';
            const dirAbs = resolverCaminhoSeguro(baseDir, dirParam);
            await fs.mkdir(dirAbs, { recursive: true });
            const entradas = await fs.readdir(dirAbs, { withFileTypes: true });
            const itens = await Promise.all(
              entradas.map(async (entrada) => {
                const stat = await fs.stat(path.join(dirAbs, entrada.name));
                return {
                  nome: entrada.name,
                  tipo: entrada.isDirectory() ? 'pasta' : 'arquivo',
                  tamanho: stat.size,
                  modificadoEm: stat.mtime.toISOString(),
                };
              }),
            );
            return responderJson(res, 200, { dir: dirParam, itens });
          }

          if (rota === '/arquivo') {
            const caminho = url.searchParams.get('caminho') ?? '';
            const arquivoAbs = resolverCaminhoSeguro(baseDir, caminho);

            if (req.method === 'GET') {
              const conteudo = await fs.readFile(arquivoAbs, 'utf-8');
              const isJson = arquivoAbs.endsWith('.json');
              res.statusCode = 200;
              res.setHeader(
                'Content-Type',
                isJson ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
              );
              res.end(conteudo);
              return;
            }

            if (req.method === 'PUT') {
              const encoding = url.searchParams.get('encoding');
              const corpo = await lerCorpo(req);
              await fs.mkdir(path.dirname(arquivoAbs), { recursive: true });
              if (encoding === 'base64') {
                const puro = corpo.replace(/^data:[^;]+;base64,/, '');
                await fs.writeFile(arquivoAbs, Buffer.from(puro, 'base64'));
              } else {
                await fs.writeFile(arquivoAbs, corpo, 'utf-8');
              }
              return responderJson(res, 200, { ok: true, caminho });
            }

            if (req.method === 'DELETE') {
              await fs.unlink(arquivoAbs);
              return responderJson(res, 200, { ok: true, caminho });
            }
          }

          next();
        } catch (erro) {
          const mensagem = erro instanceof Error ? erro.message : 'Erro interno na API local.';
          const status = mensagem.startsWith('Acesso negado') || mensagem.includes('inválido')
            ? 400
            : (erro as NodeJS.ErrnoException)?.code === 'ENOENT'
              ? 404
              : 500;
          responderJson(res, status, { erro: mensagem });
        }
      });
    },
  };
}
