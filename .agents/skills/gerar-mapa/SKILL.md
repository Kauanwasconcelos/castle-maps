---
name: gerar-mapa
description: Processa pedidos pendentes de geração ou alteração de mapas em pedidos/pendentes/, gera JSON compacto validado por scripts/validar-mapas.ts e move o pedido para feitos ou erro.
---

# Skill: Processar Pedidos de Mapas (CASTLE Maps)

Use esta skill sempre que o usuário pedir **"processar pedidos"** (ou similar).

## Passo a Passo

1. **Ler pendentes**
   - Liste todos os arquivos `.md` em `pedidos/pendentes/` (ignore `.gitkeep`).
   - Se existirem imagens de referência ao lado do arquivo `.md`, leia-as para guiar a composição.
   - Se o arquivo contiver múltiplos pedidos separados pelo número do mapa, processe cada um individualmente.

2. **Interpretar o pedido**
   - Identifique: `tipo` (`novo mapa`, `alterar mapa aberto`, `nova peça`), `id` (slug seguro `[a-z0-9-]`), `nome`, `grupo`, `largura` x `altura`, `ambiente` (`luz`, `cor`, `nevoa`, `clima`), descrição narrativa e elementos desejados.
   - Consulte os IDs válidos do catálogo em `src/dados/catalogo/` (`terrenos.ts`, `construcoes.ts`, `objetos.ts`, `natureza-horror.ts`).

3. **Gerar ou alterar o mapa (formato compacto)**
   - **Nunca escreva tile por tile.** Use `base`, `areas`, `linhas`, `objetos` e `espalhar` (com `semente` determinística).
   - Para `alterar mapa aberto`:
     1. Faça backup do arquivo atual em `data/backups/<id>-<timestamp>.json` antes de alterar.
     2. Preserve tudo que o usuário **não** pediu para remover ou alterar.
   - Para `novo mapa`:
     - Salve em `public/maps/<id>.json`.
     - Salve cópia idêntica em `public/maps/originais/<id>.json`.
   - Para `nova peça`:
     - Salve definição de prefab customizado em `data/campanha/prefabs.json` (ou conforme estrutura vigente) sem quebrar peças existentes.
   - **Estética Carmesim Padrão:** todos os mapas usam `ambiente.cor: "#ebd0d8"` (lua rosada suave), `ambiente.nevoa: 0.2`, `ambiente.intensidadeCarmesim: 70` e `ambiente.violencia: "moderado"` (tema central em `src/cena/tema-carmesim.ts`).
   - **Qualidade de Composição (até 90×70):** terreno orgânico (sem blocos retos nem objetos espalhados ao acaso), 4–6 zonas nomeadas, 3 rotas, 3 níveis de altura, área de combate livre de 12×12, 20+ objetos destrutíveis, 2 perigos/interativos acionados só pelo Mestre, e peças de Vida e Guerra (`guerra-vida.ts`). História no cenário; texto em marcadores secretos com: o que houve, 3 pistas acháveis e 1 complicação. Não resolva mistérios nem invente nomes próprios.
   - **Padrão High-Poly Estilizado para Peças Novas:** ao criar peças novas (`nova-peca` ou extensão do catálogo), seguir `src/cena/geo-{primitivas,construcoes,objetos,natureza-horror,guerra-vida}.ts` e `src/cena/materiais-pbr.ts` (geometria detalhada com chanfros/curvas, textura + normal map + AO por código, LOD por qualidade e estados `intacto`/`danificado`/`destruido`).
   - Elementos secretos (armadilhas, notas de mestre, emboscadas) devem nascer com `secreto: true` ou ocultos.

4. **Validar e corrigir**
   - Execute `npm run validar-mapas` (que roda `scripts/validar-mapas.ts`).
   - Se houver erros de schema, coordenadas fora dos limites, IDs duplicados ou prefabs inexistentes, corrija o JSON e reexecute até passar sem erros.

5. **Finalizar o pedido**
   - **Sucesso:** mova o arquivo `.md` (e imagens anexas, se houver) de `pedidos/pendentes/` para `pedidos/feitos/` e adicione ao final do `.md` um resumo de 1 linha (`Resolvido: <resumo curto> -> public/maps/<id>.json`).
   - **Falha irremediável:** mova o arquivo para `pedidos/erro/` e adicione ao final o motivo claro em português (`Erro: <motivo>`).
   - O site observa `public/maps` automaticamente; não reinicie o servidor.
