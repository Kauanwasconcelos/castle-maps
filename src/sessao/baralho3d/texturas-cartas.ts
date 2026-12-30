import * as THREE from 'three';
import type { CartaBaralho } from '../swade-utils';

const cacheTexturas = new Map<string, THREE.CanvasTexture>();

function desenharEngrenagem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  raioExt: number,
  raioInt: number,
  dentes: number,
  cor: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  const passo = (Math.PI * 2) / dentes;
  for (let i = 0; i < dentes; i++) {
    const a0 = i * passo;
    const a1 = a0 + passo * 0.25;
    const a2 = a0 + passo * 0.5;
    const a3 = a0 + passo * 0.75;
    ctx.lineTo(Math.cos(a0) * raioInt, Math.sin(a0) * raioInt);
    ctx.lineTo(Math.cos(a1) * raioExt, Math.sin(a1) * raioExt);
    ctx.lineTo(Math.cos(a2) * raioExt, Math.sin(a2) * raioExt);
    ctx.lineTo(Math.cos(a3) * raioInt, Math.sin(a3) * raioInt);
  }
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3a2410';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, raioInt * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#1d1612';
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function desenharMolduraLatao(ctx: CanvasRenderingContext2D, w: number, h: number, brilho = false): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, brilho ? '#f3cf7a' : '#b88b3d');
  grad.addColorStop(0.5, brilho ? '#c99738' : '#7d5b24');
  grad.addColorStop(1, brilho ? '#f0c467' : '#a87d32');

  ctx.strokeStyle = grad;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  ctx.strokeStyle = '#3a2612';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Rebites nos 4 cantos
  const cantos: [number, number][] = [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ];
  for (const [rx, ry] of cantos) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#e5be6c';
    ctx.fill();
    ctx.strokeStyle = '#2d1c0c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function obterTexturaVersoCarta(): THREE.CanvasTexture {
  const cached = cacheTexturas.get('__verso__');
  if (cached) return cached;

  const w = 256;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 210);
  bg.addColorStop(0, '#33221a');
  bg.addColorStop(1, '#140d0a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  desenharMolduraLatao(ctx, w, h);
  desenharEngrenagem(ctx, w / 2, h / 2, 74, 58, 14, '#b88635');
  desenharEngrenagem(ctx, w / 2 - 48, h / 2 - 68, 30, 22, 9, '#915c2d');
  desenharEngrenagem(ctx, w / 2 + 48, h / 2 + 68, 30, 22, 9, '#915c2d');

  ctx.fillStyle = '#e0b865';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CASTLE • SWADE', w / 2, 54);
  ctx.fillText('CHRONO DECK', w / 2, h - 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cacheTexturas.set('__verso__', tex);
  return tex;
}

export function obterTexturaFrenteCarta(carta: CartaBaralho): THREE.CanvasTexture {
  const cached = cacheTexturas.get(carta.id);
  if (cached) return cached;

  const w = 256;
  const h = 360;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (carta.ehCuringa) {
    const vermelho = carta.id.includes('vermelho');
    const bg = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, 220);
    bg.addColorStop(0, vermelho ? '#5c181d' : '#2b241d');
    bg.addColorStop(1, '#120c0c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    desenharMolduraLatao(ctx, w, h, true);
    // Aura de engrenagens atrás do autômato
    desenharEngrenagem(ctx, w / 2, h / 2 - 12, 86, 70, 16, '#d4a23d');

    // Cabeça do Autômato
    ctx.fillStyle = '#c89b44';
    ctx.strokeStyle = '#2a1a0d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 42, h / 2 - 58, 84, 92, 16);
    ctx.fill();
    ctx.stroke();

    // Olhos brilhantes
    const corOlho = vermelho ? '#ff4d4d' : '#ffb830';
    ctx.fillStyle = corOlho;
    ctx.shadowColor = corOlho;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(w / 2 - 17, h / 2 - 20, 9, 0, Math.PI * 2);
    ctx.arc(w / 2 + 17, h / 2 - 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Grade vocal do autômato
    ctx.strokeStyle = '#332010';
    ctx.lineWidth = 3;
    for (let i = -20; i <= 20; i += 8) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i, h / 2 + 4);
      ctx.lineTo(w / 2 + i, h / 2 + 22);
      ctx.stroke();
    }

    ctx.fillStyle = '#f5d27a';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ CURINGA ★', w / 2, 58);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(vermelho ? 'AUTÔMATO RUBI' : 'AUTÔMATO LATÃO', w / 2, h - 42);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#e8dcc2');
    bg.addColorStop(1, '#cbb68e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    desenharMolduraLatao(ctx, w, h);

    const corNaipe =
      carta.naipe === 'copas' || carta.naipe === 'ouros' ? '#8f1d24' : '#1b1d24';
    const simbolo = carta.rotulo.slice(-1);
    const valorTxt = carta.rotulo.slice(0, -1);

    // Engrenagem sutil de fundo + naipe mecânico central
    desenharEngrenagem(ctx, w / 2, h / 2, 66, 52, 12, 'rgba(138, 102, 46, 0.35)');

    ctx.fillStyle = corNaipe;
    ctx.font = 'bold 92px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(simbolo, w / 2, h / 2 + 4);

    // Cantos superior esquerdo e inferior direito
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(valorTxt, 30, 28);
    ctx.font = '28px Georgia, serif';
    ctx.fillText(simbolo, 32, 64);

    ctx.save();
    ctx.translate(w - 30, h - 28);
    ctx.rotate(Math.PI);
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(valorTxt, 0, 0);
    ctx.font = '28px Georgia, serif';
    ctx.fillText(simbolo, 2, 36);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cacheTexturas.set(carta.id, tex);
  return tex;
}
