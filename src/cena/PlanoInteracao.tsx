import { useEffect, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useEditorStore } from '../editor/store-editor';
import { useSessaoStore } from '../sessao/store-sessao';

interface PropsPlanoInteracao {
  largura: number;
  altura: number;
}

export function PlanoInteracao({ largura, altura }: PropsPlanoInteracao) {
  const {
    ferramenta,
    selecionados,
    tokenSelecionadoId,
    configArea,
    mapa,
    selecionar,
    selecionarNaCaixa,
    adicionarObjeto,
    adicionarLinhaParede,
    moverSelecionados,
    moverToken,
    pintarTerreno,
    aplicarBalde,
    apagarTerreno,
    alterarAltura,
    adicionarMarcador,
    aplicarDestruicaoArea,
    aplicarMutacao,
  } = useEditorStore();

  const { modo, ferramentaSessao, setRegua } = useSessaoStore();

  const [inicioArraste, setInicioArraste] = useState<[number, number] | null>(null);
  const [cursorTile, setCursorTile] = useState<[number, number] | null>(null);

  useEffect(() => {
    setCursorTile(null);
    setInicioArraste(null);
  }, [ferramenta, ferramentaSessao, modo]);

  const extrairTile = (e: ThreeEvent<PointerEvent>): [number, number] => [
    Math.max(0, Math.min(largura - 1, Math.round(e.point.x))),
    Math.max(0, Math.min(altura - 1, Math.round(e.point.z))),
  ];

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return;
    const [tx, ty] = extrairTile(e);

    if (modo === 'jogo' && ferramentaSessao !== 'nenhuma') {
      e.stopPropagation();
      if (ferramentaSessao === 'regua') {
        setInicioArraste([tx, ty]);
        setRegua({ de: [tx, ty], ate: [tx, ty] });
      } else if (ferramentaSessao === 'neblina-cobrir') {
        aplicarMutacao((m) => {
          const nx = Math.max(0, tx - 1);
          const ny = Math.max(0, ty - 1);
          m.neblina.push({
            x: nx,
            y: ny,
            l: Math.min(4, m.largura - nx),
            a: Math.min(4, m.altura - ny),
            revelada: false,
          });
          return m;
        });
      } else if (ferramentaSessao === 'neblina-revelar') {
        aplicarMutacao((m) => {
          for (const n of m.neblina) {
            if (tx >= n.x && tx < n.x + n.l && ty >= n.y && ty < n.y + n.a) {
              n.revelada = true;
            }
          }
          return m;
        });
      }
      return;
    }

    if (ferramenta === 'selecionar') {
      if (e.shiftKey) {
        e.stopPropagation();
        setInicioArraste([tx, ty]);
      } else {
        selecionar([]);
      }
      return;
    }

    e.stopPropagation();

    if (ferramenta === 'adicionar') {
      adicionarObjeto(tx, ty);
    } else if (ferramenta === 'mover' && tokenSelecionadoId && mapa) {
      const tok = mapa.tokens.find((t) => t.id === tokenSelecionadoId);
      if (tok) moverToken(tok.id, tx - tok.x, ty - tok.y);
    } else if (ferramenta === 'mover' && selecionados.length > 0 && mapa) {
      const refObj = mapa.objetos.find((o) => o.id === selecionados[0]);
      if (refObj) moverSelecionados(tx - refObj.x, ty - refObj.y);
    } else if (ferramenta === 'destruir-area') {
      aplicarDestruicaoArea(tx, ty, 0);
    } else if (ferramenta === 'pincel') {
      pintarTerreno(tx, ty, tx, ty);
      setInicioArraste([tx, ty]);
    } else if (ferramenta === 'retangulo' || ferramenta === 'parede') {
      setInicioArraste([tx, ty]);
    } else if (ferramenta === 'balde') {
      aplicarBalde(tx, ty);
    } else if (ferramenta === 'borracha') {
      apagarTerreno(tx, ty);
    } else if (ferramenta === 'subir') {
      alterarAltura(tx, ty, 1);
    } else if (ferramenta === 'baixar') {
      alterarAltura(tx, ty, -1);
    } else if (ferramenta === 'marcador') {
      const titulo = window.prompt('Título do marcador:', 'Ponto de Interesse');
      if (titulo) adicionarMarcador(tx, ty, titulo);
    }
  };

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const [tx, ty] = extrairTile(e);
    setCursorTile((prev) => (prev && prev[0] === tx && prev[1] === ty ? prev : [tx, ty]));
    if (inicioArraste && modo === 'jogo' && ferramentaSessao === 'regua' && (e.buttons & 1) === 1) {
      setRegua({ de: inicioArraste, ate: [tx, ty] });
      return;
    }
    if (inicioArraste && ferramenta === 'pincel' && (e.buttons & 1) === 1) {
      if (tx !== inicioArraste[0] || ty !== inicioArraste[1]) {
        pintarTerreno(tx, ty, tx, ty);
        setInicioArraste([tx, ty]);
      }
    }
  };

  const onPointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!inicioArraste) return;
    const [tx, ty] = extrairTile(e);

    if (ferramenta === 'retangulo') {
      pintarTerreno(inicioArraste[0], inicioArraste[1], tx, ty);
    } else if (ferramenta === 'parede') {
      adicionarLinhaParede(inicioArraste, [tx, ty]);
    } else if (ferramenta === 'selecionar') {
      selecionarNaCaixa(inicioArraste[0], inicioArraste[1], tx, ty);
    }
    setInicioArraste(null);
  };

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(largura - 1) / 2, 0.01, (altura - 1) / 2]}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerOut={() => setCursorTile(null)}
      >
        <planeGeometry args={[largura, altura]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {cursorTile && ferramenta !== 'selecionar' && ferramenta !== 'destruir-area' && (
        <mesh position={[cursorTile[0], 0.08, cursorTile[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.48, 4]} />
          <meshBasicMaterial color="#d4af37" transparent opacity={0.85} />
        </mesh>
      )}

      {cursorTile && ferramenta === 'destruir-area' && (
        <mesh position={[cursorTile[0], 0.14, cursorTile[1]]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[configArea.raio, 28]} />
          <meshBasicMaterial color="#dc2626" transparent opacity={0.32} />
        </mesh>
      )}

      {inicioArraste && cursorTile && (ferramenta === 'retangulo' || ferramenta === 'selecionar') && (
        <mesh
          position={[
            (inicioArraste[0] + cursorTile[0]) / 2,
            0.12,
            (inicioArraste[1] + cursorTile[1]) / 2,
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry
            args={[
              Math.abs(cursorTile[0] - inicioArraste[0]) + 1,
              Math.abs(cursorTile[1] - inicioArraste[1]) + 1,
            ]}
          />
          <meshBasicMaterial color="#d4af37" transparent opacity={0.28} />
        </mesh>
      )}
    </group>
  );
}
