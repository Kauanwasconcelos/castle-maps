let ctxAudio: AudioContext | null = null;

function obterAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctxAudio) ctxAudio = new AudioCtx();
  if (ctxAudio.state === 'suspended') void ctxAudio.resume();
  return ctxAudio;
}

function tocarVapor(ctx: AudioContext, duracao: number, ganhoMax: number): void {
  const tamanho = Math.floor(ctx.sampleRate * duracao);
  const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < tamanho; i++) {
    dados[i] = (Math.random() * 2 - 1) * (1 - i / tamanho);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 1800;
  filtro.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(ganhoMax, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracao);

  src.connect(filtro).connect(gain).connect(ctx.destination);
  src.start();
}

export function tocarSomAlavanca(mudo: boolean): void {
  if (mudo) return;
  const ctx = obterAudio();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.16);
  gain.gain.setValueAtTime(0.14, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.19);

  tocarVapor(ctx, 0.24, 0.09);
}

export function tocarSomEmbaralhar(mudo: boolean): void {
  if (mudo) return;
  const ctx = obterAudio();
  if (!ctx) return;

  for (let i = 0; i < 8; i++) {
    const t = ctx.currentTime + i * 0.045;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240 + (i % 3) * 90, t);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }
}

export function tocarSomCarta(mudo: boolean): void {
  if (mudo) return;
  const ctx = obterAudio();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(520, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(190, ctx.currentTime + 0.07);
  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.09);
}

export function tocarSomCuringa(mudo: boolean): void {
  if (mudo) return;
  const ctx = obterAudio();
  if (!ctx) return;

  const notas = [330, 440, 554.37, 659.25];
  notas.forEach((freq, idx) => {
    const t = ctx.currentTime + idx * 0.05;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.48);
  });

  tocarVapor(ctx, 0.55, 0.14);
}
