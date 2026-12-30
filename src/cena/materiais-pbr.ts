import * as THREE from 'three';

export type TipoMaterialPbr =
  | 'madeira-laca'
  | 'madeira-morta'
  | 'pedra-muralha'
  | 'rocha-natural'
  | 'telha-japonesa'
  | 'dourado-envelhecido'
  | 'tecido-sombrio'
  | 'metal-forjado'
  | 'osso-antigo'
  | 'folhagem'
  | 'organico-horror'
  | 'tatami-trama'
  | 'areia-zen'
  | 'favo-organico';

const cacheMateriais = new Map<string, THREE.MeshStandardMaterial>();
const cacheTexturasTerreno = new Map<string, { map: THREE.CanvasTexture; normalMap?: THREE.CanvasTexture }>();

function gerarNormalDeAltura(
  altura: Float32Array,
  tamanho: number,
  forca: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = tamanho;
  canvas.height = tamanho;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(tamanho, tamanho);

  const at = (x: number, y: number) =>
    altura[((y + tamanho) % tamanho) * tamanho + ((x + tamanho) % tamanho)];

  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * forca;
      const dy = (at(x, y + 1) - at(x, y - 1)) * forca;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const inv = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * tamanho + x) * 4;
      img.data[idx] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function parseHexSrgb(corBase: string): [number, number, number] {
  const hex = corBase.replace('#', '');
  return [
    parseInt(hex.slice(0, 2), 16) || 120,
    parseInt(hex.slice(2, 4), 16) || 110,
    parseInt(hex.slice(4, 6), 16) || 110,
  ];
}

export function criarTexturasPbr(
  tipo: TipoMaterialPbr,
  corBase: string,
  usarNormal: boolean,
): { map: THREE.CanvasTexture; normalMap?: THREE.CanvasTexture } {
  const tam = 128;
  const canvas = document.createElement('canvas');
  canvas.width = tam;
  canvas.height = tam;
  const ctx = canvas.getContext('2d')!;
  const [r0, g0, b0] = parseHexSrgb(corBase);

  const altura = new Float32Array(tam * tam);
  const img = ctx.createImageData(tam, tam);

  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      let h = 0.5;
      let ao = 1.0;

      if (tipo === 'madeira-laca' || tipo === 'madeira-morta') {
        const freq = tipo === 'madeira-morta' ? 0.35 : 0.22;
        const onda = Math.sin(x * freq + Math.sin(y * 0.08) * 3.5) * 0.5 + 0.5;
        const fibra = hash2d(Math.floor(x / 2), Math.floor(y / 8));
        h = onda * 0.65 + fibra * 0.35;
        ao = tipo === 'madeira-morta' ? 0.72 + h * 0.35 : 0.85 + h * 0.2;
      } else if (tipo === 'pedra-muralha') {
        const lin = Math.floor(y / 24);
        const offset = (lin % 2) * 24;
        const bx = (x + offset) % 48;
        const by = y % 24;
        const rejunte = bx < 3 || by < 3;
        const varBloco = hash2d(Math.floor((x + offset) / 48), lin) * 0.24 - 0.12;
        const grao = (hash2d(x, y) - 0.5) * 0.12;
        h = rejunte ? 0.12 : 0.72 + varBloco + grao;
        ao = rejunte ? 0.44 : 0.92 + varBloco * 0.6;
      } else if (tipo === 'rocha-natural') {
        const n1 = Math.sin(x * 0.14 + y * 0.09) * Math.cos(y * 0.16 - x * 0.07);
        const n2 = hash2d(Math.floor(x / 3), Math.floor(y / 3));
        h = 0.5 + n1 * 0.28 + (n2 - 0.5) * 0.28;
        ao = 0.74 + h * 0.36;
      } else if (tipo === 'telha-japonesa') {
        const col = Math.sin((x / 16) * Math.PI * 2) * 0.5 + 0.5;
        const degrau = (y % 22) / 22;
        const sombraDegrau = y % 22 < 3 ? 0.54 : 1.0;
        h = col * 0.65 + degrau * 0.35;
        ao = sombraDegrau * (0.82 + col * 0.22);
      } else if (tipo === 'tecido-sombrio') {
        const trama = ((x % 4 === 0 ? 0.1 : 0) + (y % 4 === 0 ? 0.1 : 0));
        const dobra = Math.sin(x * 0.12) * 0.15;
        h = 0.5 + trama + dobra;
        ao = 0.85 + dobra * 0.6;
      } else if (tipo === 'metal-forjado') {
        const risco = (hash2d(Math.floor(x / 6), y) - 0.5) * 0.18;
        const rebite = (x % 32 < 4 && y % 32 < 4) ? 0.3 : 0;
        h = 0.55 + risco + rebite;
        ao = 0.82 + h * 0.25;
      } else if (tipo === 'osso-antigo') {
        const poro = hash2d(Math.floor(x / 2), Math.floor(y / 2));
        const fenda = Math.sin(x * 0.25 + y * 0.1) * 0.12;
        h = 0.55 + (poro - 0.5) * 0.2 + fenda;
        ao = 0.82 + h * 0.24;
      } else if (tipo === 'folhagem') {
        const folha = hash2d(Math.floor(x / 5), Math.floor(y / 5));
        const onda = Math.sin(x * 0.2) * Math.cos(y * 0.2) * 0.2;
        h = 0.5 + (folha - 0.5) * 0.4 + onda;
        ao = 0.72 + h * 0.4;
      } else if (tipo === 'organico-horror') {
        const veia = Math.abs(Math.sin(x * 0.15 + Math.sin(y * 0.12) * 2.5));
        h = 0.35 + veia * 0.55;
        ao = 0.68 + veia * 0.42;
      } else if (tipo === 'tatami-trama') {
        const borda = y < 8 || y > tam - 8;
        const fio = (x % 3 === 0 ? 0.12 : 0) + (y % 6 === 0 ? 0.08 : 0);
        h = borda ? 0.35 : 0.6 + fio;
        ao = borda ? 0.42 : 0.9 + fio * 0.5;
      } else if (tipo === 'areia-zen') {
        const sulco = Math.sin(y * 0.45) * 0.5 + 0.5;
        const grao = (hash2d(x, y) - 0.5) * 0.1;
        h = sulco * 0.8 + grao;
        ao = 0.84 + sulco * 0.2;
      } else if (tipo === 'favo-organico') {
        const gx = Math.sin(x * 0.32);
        const gy = Math.sin(y * 0.32 + (Math.floor(x / 10) % 2) * 1.5);
        const cel = Math.max(0, gx * gy);
        h = 0.25 + cel * 0.65;
        ao = 0.65 + cel * 0.45;
      } else {
        // dourado-envelhecido
        const patina = hash2d(Math.floor(x / 4), Math.floor(y / 4));
        h = 0.6 + (patina - 0.5) * 0.2;
        ao = 0.85 + patina * 0.2;
      }

      altura[y * tam + x] = h;
      const idx = (y * tam + x) * 4;
      img.data[idx] = Math.min(255, Math.max(0, Math.round(r0 * ao)));
      img.data[idx + 1] = Math.min(255, Math.max(0, Math.round(g0 * ao)));
      img.data[idx + 2] = Math.min(255, Math.max(0, Math.round(b0 * ao)));
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;

  if (!usarNormal) return { map };
  const forca = tipo === 'pedra-muralha' ? 3.2 : tipo === 'areia-zen' ? 2.4 : 2.1;
  return { map, normalMap: gerarNormalDeAltura(altura, tam, forca) };
}

export function obterTexturaTerreno(
  tipoTerreno: string,
  corFinal: string,
  usarNormal: boolean,
): { map: THREE.CanvasTexture; normalMap?: THREE.CanvasTexture } | null {
  if (typeof document === 'undefined') return null;
  const mapaTipo: Record<string, TipoMaterialPbr> = {
    pedra: 'pedra-muralha',
    terra: 'rocha-natural',
    grama: 'folhagem',
    'areia-rastelada': 'areia-zen',
    madeira: 'madeira-laca',
    tatami: 'tatami-trama',
    metal: 'metal-forjado',
    osso: 'osso-antigo',
    lama: 'rocha-natural',
    favo: 'favo-organico',
    lava: 'organico-horror',
  };
  const pbr = mapaTipo[tipoTerreno];
  if (!pbr) return null;

  const chave = `terr:${tipoTerreno}:${corFinal}:${usarNormal ? 'N' : 'S'}`;
  const cached = cacheTexturasTerreno.get(chave);
  if (cached) return cached;
  const criado = criarTexturasPbr(pbr, corFinal, usarNormal);
  cacheTexturasTerreno.set(chave, criado);
  return criado;
}

export function obterMaterialPbr(
  tipo: TipoMaterialPbr | undefined,
  cor: string,
  usarNormal: boolean,
  emissivo?: string,
  rugosidade?: number,
  metalico?: number,
): THREE.MeshStandardMaterial {
  if (!tipo || typeof document === 'undefined') {
    const chaveSimples = `simples:${cor}:${emissivo ?? ''}:${rugosidade ?? 0.8}:${metalico ?? 0.08}`;
    const cached = cacheMateriais.get(chaveSimples);
    if (cached) return cached;
    const mat = new THREE.MeshStandardMaterial({
      color: cor,
      roughness: rugosidade ?? 0.8,
      metalness: metalico ?? 0.08,
      emissive: emissivo ?? '#000000',
      emissiveIntensity: emissivo ? 1.1 : 0,
    });
    cacheMateriais.set(chaveSimples, mat);
    return mat;
  }

  const chave = `${tipo}:${cor}:${usarNormal ? 'N' : 'S'}:${emissivo ?? ''}`;
  const existente = cacheMateriais.get(chave);
  if (existente) return existente;

  const { map, normalMap } = criarTexturasPbr(tipo, cor, usarNormal);
  const isMetal = tipo === 'dourado-envelhecido' || tipo === 'metal-forjado';
  const isTelha = tipo === 'telha-japonesa';

  const mat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: rugosidade ?? (isMetal ? 0.34 : isTelha ? 0.45 : tipo === 'madeira-laca' ? 0.5 : 0.82),
    metalness: metalico ?? (isMetal ? 0.78 : isTelha ? 0.18 : 0.06),
    emissive: emissivo ?? '#000000',
    emissiveIntensity: emissivo ? 1.1 : 0,
  });

  cacheMateriais.set(chave, mat);
  return mat;
}
