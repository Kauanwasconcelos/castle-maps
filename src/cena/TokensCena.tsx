import { Suspense } from 'react';
import { Billboard, Html, useTexture } from '@react-three/drei';
import type { MapaCompacto } from '../dados/schema-mapa';
import type { TileExpandido } from '../dados/expansor-mapa';
import { ALTURA_NIVEL } from './TerrenoCena';

const COR_FACCAO: Record<MapaCompacto['tokens'][number]['faccao'], string> = {
  aliado: '#22c55e',
  inimigo: '#dc2626',
  neutro: '#d4af37',
  chefe: '#a855f7',
};

function SpriteImagemToken({ url, oculto }: { url: string; oculto: boolean }) {
  const textura = useTexture(url);
  return (
    <mesh position={[0, 0.85, 0]} castShadow>
      <planeGeometry args={[1.05, 1.4]} />
      <meshStandardMaterial
        map={textura}
        transparent
        opacity={oculto ? 0.45 : 1}
        alphaTest={0.15}
      />
    </mesh>
  );
}

function SilhuetaToken({ cor, oculto }: { cor: string; oculto: boolean }) {
  return (
    <group position={[0, 0.75, 0]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshStandardMaterial
          color="#252128"
          emissive={cor}
          emissiveIntensity={0.25}
          transparent={oculto}
          opacity={oculto ? 0.45 : 1}
        />
      </mesh>
      <mesh position={[0, -0.15, 0]} castShadow>
        <coneGeometry args={[0.38, 0.9, 10]} />
        <meshStandardMaterial
          color="#252128"
          emissive={cor}
          emissiveIntensity={0.2}
          transparent={oculto}
          opacity={oculto ? 0.45 : 1}
        />
      </mesh>
    </group>
  );
}

interface PropsTokensCena {
  tokens: MapaCompacto['tokens'];
  tiles: TileExpandido[];
  largura: number;
  tokenSelecionadoId?: string | null;
  onClicarToken?: (id: string) => void;
}

export function TokensCena({
  tokens,
  tiles,
  largura,
  tokenSelecionadoId,
  onClicarToken,
}: PropsTokensCena) {
  return (
    <group name="tokens-cena">
      {tokens.map((tok) => {
        const tx = Math.max(0, Math.min(largura - 1, Math.round(tok.x)));
        const tz = Math.max(0, Math.round(tok.y));
        const tile = tiles[tz * largura + tx];
        const yBase = (tile?.nivel ?? 0) * ALTURA_NIVEL + 0.04;
        const cor = COR_FACCAO[tok.faccao];
        const sel = tok.id === tokenSelecionadoId;

        return (
          <group
            key={tok.id}
            position={[tok.x, yBase, tok.y]}
            onClick={(e) => {
              if (!onClicarToken) return;
              e.stopPropagation();
              onClicarToken(tok.id);
            }}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[0.36, 0.48, 24]} />
              <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={0.6} />
            </mesh>
            {sel && (
              <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.52, 0.64, 24]} />
                <meshBasicMaterial color="#d4af37" />
              </mesh>
            )}
            <Billboard follow lockX={false} lockY={false} lockZ={false}>
              {tok.imagem ? (
                <Suspense fallback={<SilhuetaToken cor={cor} oculto={tok.oculto} />}>
                  <SpriteImagemToken url={tok.imagem} oculto={tok.oculto} />
                </Suspense>
              ) : (
                <SilhuetaToken cor={cor} oculto={tok.oculto} />
              )}
            </Billboard>
            <Html
              position={[0, 1.7, 0]}
              center
              zIndexRange={[5, 0]}
              style={{ pointerEvents: 'none' }}
            >
              <span className="token-rotulo">
                {tok.nome}
                {tok.oculto ? ' (Oculto)' : ''}
              </span>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
