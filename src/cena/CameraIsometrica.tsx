import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MapControls } from '@react-three/drei';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';

interface PropsCameraIsometrica {
  centroInicial: [number, number];
  larguraMapa: number;
  alturaMapa: number;
  passoGiro: number;
  gatilhoCentralizar: number;
  zoomComando: { seq: number; delta: number };
  habilitarArrastar: boolean;
  onFocoMudar: (foco: [number, number]) => void;
}

const DISTANCIA_ISO = 42;
const ALTURA_ISO = 34;

export function CameraIsometrica({
  centroInicial,
  larguraMapa,
  alturaMapa,
  passoGiro,
  gatilhoCentralizar,
  zoomComando,
  habilitarArrastar,
  onFocoMudar,
}: PropsCameraIsometrica) {
  const controlsRef = useRef<MapControlsImpl>(null);
  const { camera, size } = useThree();
  const teclas = useRef<Set<string>>(new Set());
  const anguloAtual = useRef(Math.PI / 4);
  const ultimoFoco = useRef<[number, number]>(centroInicial);

  const calcularZoomEnquadrado = () => {
    const diag = (larguraMapa + alturaMapa) * 0.72;
    const zoomW = size.width / Math.max(12, diag);
    const zoomH = size.height / Math.max(10, diag * 0.62);
    return THREE.MathUtils.clamp(Math.min(zoomW, zoomH) * 1.08, 18, 72);
  };

  const posicionarCamera = (cx: number, cz: number, angulo: number, ajustarZoom: boolean) => {
    camera.position.set(
      cx + Math.cos(angulo) * DISTANCIA_ISO,
      ALTURA_ISO,
      cz + Math.sin(angulo) * DISTANCIA_ISO,
    );
    camera.lookAt(cx, 0, cz);
    if (ajustarZoom && camera instanceof THREE.OrthographicCamera) {
      camera.zoom = calcularZoomEnquadrado();
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      controlsRef.current.target.set(cx, 0, cz);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const angulo = Math.PI / 4 + passoGiro * (Math.PI / 2);
    anguloAtual.current = angulo;
    posicionarCamera(centroInicial[0], centroInicial[1], angulo, true);
    ultimoFoco.current = centroInicial;
    onFocoMudar(centroInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centroInicial[0], centroInicial[1], gatilhoCentralizar, larguraMapa, alturaMapa]);

  useEffect(() => {
    if (zoomComando.seq === 0) return;
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * zoomComando.delta, 12, 95);
      camera.updateProjectionMatrix();
    }
  }, [zoomComando, camera]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      teclas.current.add(e.key.toLowerCase());
    };
    const onUp = (e: KeyboardEvent) => teclas.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    // Interpolação suave do giro em passos de 90°
    const anguloAlvo = Math.PI / 4 + passoGiro * (Math.PI / 2);
    const diff = anguloAlvo - anguloAtual.current;
    if (Math.abs(diff) > 0.002) {
      anguloAtual.current += diff * Math.min(1, delta * 10);
      const t = controls.target;
      camera.position.set(
        t.x + Math.cos(anguloAtual.current) * DISTANCIA_ISO,
        ALTURA_ISO,
        t.z + Math.sin(anguloAtual.current) * DISTANCIA_ISO,
      );
      camera.lookAt(t);
      controls.update();
    }

    // Pan por teclado (WASD / Setas)
    const keys = teclas.current;
    let dx = 0;
    let dz = 0;
    if (keys.has('w') || keys.has('arrowup')) dz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dz += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;

    if (dx !== 0 || dz !== 0) {
      const vel = 18 * Math.min(delta, 0.05);
      const frente = new THREE.Vector3();
      camera.getWorldDirection(frente);
      frente.y = 0;
      frente.normalize();
      const direita = new THREE.Vector3().crossVectors(frente, new THREE.Vector3(0, 1, 0)).normalize();

      const mov = new THREE.Vector3()
        .addScaledVector(direita, dx * vel)
        .addScaledVector(frente, -dz * vel);

      camera.position.add(mov);
      controls.target.add(mov);
      controls.update();
    }

    // Notifica foco se moveu > 2 tiles (para recalcular as 4 luzes mais próximas)
    const distFoco = Math.hypot(
      controls.target.x - ultimoFoco.current[0],
      controls.target.z - ultimoFoco.current[1],
    );
    if (distFoco > 2.0) {
      ultimoFoco.current = [controls.target.x, controls.target.z];
      onFocoMudar([controls.target.x, controls.target.z]);
    }
  });

  return (
    <MapControls
      ref={controlsRef}
      makeDefault
      enablePan={habilitarArrastar}
      enableRotate={false}
      enableDamping
      dampingFactor={0.12}
      screenSpacePanning={false}
      minZoom={12}
      maxZoom={95}
    />
  );
}
