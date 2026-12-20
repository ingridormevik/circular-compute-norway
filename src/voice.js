import { U } from './shared.js';

export function initVoice() {
  let ctx = null, on = false, cur = null, curId = null, curAt = 0, an = null, fb = null;
  const ch = {}, cache = new Map();
  function ensure() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (const k of ['narration', 'ambience', 'music']) { ch[k] = ctx.createGain(); ch[k].gain.value = k === 'narration' ? 1 : .6; ch[k].connect(ctx.destination); }
    an = ctx.createAnalyser(); an.fftSize = 64; fb = new Uint8Array(an.frequencyBinCount); ch.narration.connect(an); ch.music.connect(an);
  }
  async function load(url) {
    if (cache.has(url)) return cache.get(url);
    const p = fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b)).catch(e => { console.warn('voice', e.message); return null; });
    cache.set(url, p); return p;
  }
  function fadeOut(src, s = .4) { if (!src) return; const g = src.__g; g.gain.setTargetAtTime(0, ctx.currentTime, s / 3); setTimeout(() => { try { src.stop(); } catch (e) { } }, s * 1000 + 100); }
  async function play(cue) {
    const buf = await load(cue.audio); if (!buf || !on) return;
    if (cur) fadeOut(cur);
    const g = ctx.createGain(); g.gain.value = 1; g.connect(ch.narration);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(g); src.__g = g; src.start();
    src.onended = () => { if (cur === src) { cur = null; } };
    cur = src; curId = cue.id; curAt = performance.now();
  }
  addEventListener('narration', e => {
    const cue = e.detail; if (!on || !cue || !cue.audio) return;
    if (cue.id === curId && performance.now() - curAt < 20000) return;
    play(cue);
  });
  addEventListener('soundtoggle', e => { on = !!e.detail; if (on) { ensure(); ctx.resume(); } else if (cur) { fadeOut(cur); cur = null; curId = null; } });
  return {
    channels: ch,
    frame() { if (!an || !on) return; an.getByteFrequencyData(fb); let s = 0; for (let i = 1; i < 12; i++) s += fb[i]; const v = s / 11 / 255; U.audio.value = Math.max(U.audio.value, Math.min(1.2, v * 1.8)); },
  };
}
