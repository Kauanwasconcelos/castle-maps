import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

export function MonitorFps({ onFps }: { onFps: (fps: number) => void }) {
  const frames = useRef(0);
  const acum = useRef(0);

  useFrame((_, delta) => {
    frames.current += 1;
    acum.current += delta;
    if (acum.current >= 0.5) {
      const fps = Math.round(frames.current / acum.current);
      frames.current = 0;
      acum.current = 0;
      onFps(fps);
    }
  });

  return null;
}
