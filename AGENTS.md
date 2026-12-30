# CASTLE Maps — Guia do Agente

Tabuleiro virtual 2.5D local para RPG de mesa (SWADE), fantasia sombria, horror e mitologia japonesa. Interface em pt-BR, 100% offline.

## Stack
- **Frontend:** React 19, TypeScript, Vite
- **3D/2.5D:** Three.js via `@react-three/fiber` e `@react-three/drei`
- **Estado & Validação:** Zustand, Zod
- **Testes & Scripts:** Vitest, `tsx` (para `scripts/validar-mapas.ts`)
- **Backend local:** Plugin do servidor do Vite (`vite-plugin-local-api.ts`) expondo `/api/*` para ler/gravar arquivos. Sem backend externo e sem login.

## Estrutura de Pastas
- `src/cena/` — Cena 2.5D (câmera isométrica, terreno, iluminação, prefabs, partículas, LOD)
- `src/editor/` — Ferramentas de edição, paleta, seleção, desfazer/refazer, prefabs customizados
- `src/sessao/` — Modo Jogo, Visão dos Jogadores, BroadcastChannel, neblina, SWADE, gatilhos
- `src/ia/` — Aba Gerar com IA, leitura/escrita de `pedidos/`
- `src/dados/` — Schemas Zod, catálogo de peças/terrenos, cliente da API local, expansor de mapa
- `src/ui/` — Componentes de interface (tema escuro, vermelho sangue `#8b1e24`, dourado `#d4af37`)
- `public/maps/` — Mapas salvos (`.json`) e `public/maps/originais/` (cópias para restaurar)
- `public/assets/` — PNGs, modelos GLB e áudios locais do usuário
- `data/` — `personagens/`, `campanha/`, `backups/`
- `pedidos/` — `pendentes/`, `feitos/`, `erro/`
- `scripts/validar-mapas.ts` — Validador CLI de todos os mapas em `public/maps`

## Formato Compacto de Mapa (Zod)
Nunca escreva tile por tile. Use áreas, linhas e espalhamento; o editor expande para tiles ao carregar e salva edições por cima (`edicoes` opcional ou camadas compactas).
```json
{
  "versao": 1,
  "id": "slug-unico",
  "nome": "Nome do Mapa",
  "grupo": "Ato 1",
  "largura": 60,
  "altura": 45,
  "ambiente": { "luz": "lua", "cor": "#8fa8c8", "nevoa": 0.3, "clima": "cinzas" },
  "base": "pedra",
  "areas": [{ "tipo": "agua", "x": 2, "y": 2, "l": 10, "a": 6, "nivel": -1 }],
  "linhas": [{ "prefab": "muralha", "de": [0, 0], "ate": [20, 0] }],
  "objetos": [{ "id": "obj-1", "prefab": "torii", "x": 10, "y": 10, "rot": 0, "escala": 1, "estado": "intacto", "pv": 40, "notas": "" }],
  "espalhar": [{ "prefab": "cerejeira", "area": { "x": 0, "y": 0, "l": 20, "a": 20 }, "qtd": 8, "semente": 42 }],
  "tokens": [],
  "entrada": [10, 12],
  "marcadores": [{ "x": 10, "y": 10, "titulo": "Entrada", "nota": "...", "secreto": true }],
  "neblina": []
}
```

## Regras de Engenharia & Segurança
- **Tamanho de arquivo:** máximo ~300 linhas por arquivo; divida por responsabilidade.
- **Edições cirúrgicas:** não reescreva arquivos inteiros para mudanças pequenas.
- **Segurança da API local:** validar nomes (`^[a-zA-Z0-9._-]+$` e subcaminhos sem `..`) e restringir estritamente escrita/leitura a `public/maps`, `data` e `pedidos`. Nunca gravar fora dessas pastas.
- **Catálogo extensível:** um arquivo por categoria em `src/dados/catalogo/` (`terrenos.ts`, `construcoes.ts`, `objetos.ts`, `natureza-horror.ts`).
- **Bibliotecas prontas:** usar `three`, `@react-three/fiber`, `@react-three/drei`, `zustand`, `zod`, `jszip` (quando necessário na fase 5), sem reinventar.
- **Fases:** ao fim de cada fase, rodar `npm run build`, `npm test` e `npm run validar-mapas`, corrigir falhas, explicar como testar em até 5 linhas e PARAR.

## Decisões Registradas
- **Projeto:** criado em `C:\Users\kauan\.gemini\antigravity\scratch\castle-maps`.
- **Node/TS:** ESM (`"type": "module"`), TypeScript estrito, `tsx` para executar scripts TS.
- **CSS:** CSS puro modularizado com variáveis de tema em `src/ui/tema.css` (evita overhead de configuração extra e mantém bundle leve).
- **Lixeira de mapas:** exclusão move/salva cópia em `data/backups/lixeira/` em vez de apagar definitivamente sem aviso.
- **Validador:** `scripts/validar-mapas.ts` valida schema Zod, limites de coordenadas `[0..largura-1, 0..altura-1]`, IDs únicos e referências válidas ao catálogo de terrenos e prefabs.
- **Estética Carmesim Padrão (`src/cena/tema-carmesim.ts`):** padrão de todos os mapas atuais e futuros (`ambiente.intensidadeCarmesim` de 0 a 100%, padrão 70%). Paleta: sombras em vinho quase preto (`#16080d`), céu/névoa em carmesim profundo (`#1e0b12`), pedra e madeira escuras com leve tom avermelhado, detalhes em dourado envelhecido (`#c8a24a`), água escura com reflexo vermelho, abismo com brilho carmesim no fundo, lanternas âmbar (`#ffb347`) para contraste e luz principal de lua rosada suave (`#ebd0d8`) com luz de borda carmesim (`#d9384a`) sem tingir tudo nem estourar, mantendo legibilidade em TV em sala iluminada.
- **Padrão High-Poly Estilizado (`src/cena/materiais-pbr.ts`, `geo-{primitivas,construcoes,objetos,natureza-horror,guerra-vida}.ts`):** toda peça e terreno usa silhueta detalhada (telhados curvos, galhos retorcidos `TubeGeometry`, rochas esculpidas, bordas chanfradas), texturas PBR + normal map + AO gerados por código (parseando sRGB direto do hex para evitar double-gamma), versões `intacto`, `danificado` e `destruido`, blocos 16×16 com frustum culling no terreno (mapas até 90×70), sombras focadas perto da câmera, LOD em 3 níveis (`baixa`, `media`, `alta` — meta 60 fps na Média, contador de FPS no Editor) e controle de violência por mapa (`nenhum`, `moderado`, `intenso`, aplicado também na Janela TV).
- **Qualidade de Mapas Gerados:** estética carmesim + high-poly, terreno orgânico (sem blocos retos nem espalhamento aleatório sem contexto), 4–6 zonas nomeadas, 3 rotas, 3 níveis de altura, área de combate 12×12, 20+ objetos destrutíveis, 2 perigos/interativos só do Mestre, história contada no cenário + marcadores secretos (o que houve, 3 pistas, 1 complicação), sem resolver mistérios nem inventar nomes próprios. Fazer backup antes de refazer mapa existente.
