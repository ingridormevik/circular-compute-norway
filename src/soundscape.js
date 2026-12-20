import { U } from './shared.js';

export function initSoundscape() {
  let ctx = null, on = false, master, an, fbuf, tbuf, nodes = {}, curWorld = '';
  const music = new Audio();
  music.preload = 'metadata'; music.loop = false; music.playbackRate = 1;
const noMusic = true;
  const lvl = { water: .6, machinery: 0, electrical: 0, wind: .3, data: 0, uw: 0, drone: 1 };
  const sm = { lo: 0, mi: 0, hi: 0 }, meter = { lo: 0, mi: 0, hi: 0, rms: 0, state: 'none' };
  function noiseBuf(kind) { const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * .5; } return b; }
  function loop(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function osc(type, f) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }
  function lfo(f, depth, target) { const o = osc('sine', f), g = ctx.createGain(); g.gain.value = depth; o.connect(g).connect(target); return o; }
  function modulation(f, depth) { const g = ctx.createGain(); g.gain.value = 1; lfo(f, depth, g.gain); return g; }
  function build(offCtx) {
    ctx = offCtx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; nodes.comp = comp;
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
    const output = ctx.createGain(); output.gain.value = 1; comp.connect(output).connect(ctx.destination); nodes.output = output;
    if (!offCtx) { const musicSource = ctx.createMediaElementSource(music); musicSource.connect(output); nodes.musicSource = musicSource; }
    an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .5; fbuf = new Float32Array(an.frequencyBinCount); tbuf = new Float32Array(an.fftSize); output.connect(an);
    const uwLP = ctx.createBiquadFilter(); uwLP.type = 'lowpass'; uwLP.frequency.value = 9000; uwLP.connect(master); nodes.uwLP = uwLP;
    const brown = noiseBuf('brown'), white = noiseBuf('white');
    const seaLP = ctx.createBiquadFilter(); seaLP.type = 'lowpass'; seaLP.frequency.value = 650; const seaG = ctx.createGain(); seaG.gain.value = 0;
    loop(brown).connect(seaLP).connect(modulation(.08, .12 / .32)).connect(seaG).connect(uwLP); nodes.sea = seaG; nodes.seaLP = seaLP;
    const prLP = ctx.createBiquadFilter(); prLP.type = 'lowpass'; prLP.frequency.value = 110; const prG = ctx.createGain(); prG.gain.value = 0;
    const prMod = modulation(.05, .08 / .3);
    loop(brown).connect(prLP).connect(prMod).connect(prG).connect(master); const sub = ctx.createGain(); sub.gain.value = .25; osc('sine', 38).connect(sub).connect(prMod); osc('sine', 55.5).connect(sub); nodes.pressure = prG;
    const mPan = ctx.createStereoPanner(), mLP = ctx.createBiquadFilter(); mLP.type = 'lowpass'; mLP.frequency.value = 420; const mG = ctx.createGain(); mG.gain.value = 0;
    for (const [f, a] of [[50, .5], [100, .35], [150, .18], [200, .08]]) { const g = ctx.createGain(); g.gain.value = a; osc(f === 50 ? 'sawtooth' : 'sine', f).connect(g).connect(mLP); }
    mLP.connect(modulation(2.7, .15 / .09)).connect(mG).connect(mPan).connect(uwLP); nodes.mach = mG; nodes.mPan = mPan;
    const eBP = ctx.createBiquadFilter(); eBP.type = 'bandpass'; eBP.frequency.value = 3600; eBP.Q.value = 2.5; const eG = ctx.createGain(); eG.gain.value = 0;
    loop(white).connect(eBP).connect(eG).connect(mPan); nodes.elec = eG;
    const wBP = ctx.createBiquadFilter(); wBP.type = 'bandpass'; wBP.frequency.value = 650; wBP.Q.value = .6; const wG = ctx.createGain(); wG.gain.value = 0;
    loop(white).connect(wBP).connect(modulation(.06, .1 / .16)).connect(wG).connect(uwLP); lfo(.023, 220, wBP.frequency); nodes.wind = wG;
    const rev = ctx.createConvolver(), irL = ctx.sampleRate * 4.2, ir = ctx.createBuffer(2, irL, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < irL; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irL, 3.2) * (i < ctx.sampleRate * .02 ? i / (ctx.sampleRate * .02) : 1); }
    rev.buffer = ir; const revG = ctx.createGain(); revG.gain.value = .55; rev.connect(revG).connect(uwLP); nodes.rev = rev;
    const dLP = ctx.createBiquadFilter(); dLP.type = 'lowpass'; dLP.frequency.value = 900; const dG = ctx.createGain(); dG.gain.value = 0;
    dLP.connect(dG); dG.connect(uwLP); dG.connect(rev); lfo(.031, .01, dG.gain); lfo(.017, 300, dLP.frequency);
    nodes.voices = []; const amps = [.5, .32, .22, .14];
    for (let k = 0; k < 4; k++) for (const side of [-1, 1]) { const o = osc(k === 0 ? 'triangle' : 'sine', 73.42), g = ctx.createGain(), pn = ctx.createStereoPanner();
      g.gain.value = amps[k] * .5; pn.pan.value = side * (.25 + .15 * k); o.detune.value = side * (3 + k); lfo(.011 + k * .007 + (side > 0 ? .004 : 0), 4, o.detune);
      o.connect(g).connect(pn).connect(dLP); nodes.voices.push({ o, k }); }
    nodes.drone = dG;
    const shG = ctx.createGain(); shG.gain.value = 0; shG.connect(uwLP); shG.connect(rev); nodes.shimmer = shG; nodes.partials = [];
    for (const [mult, pf] of [[4, .07], [6, .043]]) { const o = osc('sine', 73.42 * mult), g = ctx.createGain(), pn = ctx.createStereoPanner(); g.gain.value = .5; lfo(pf, .35, g.gain); lfo(pf * .7, .9, pn.pan); o.connect(g).connect(pn).connect(shG); nodes.partials.push({ o, mult }); }
    const aBP = ctx.createBiquadFilter(); aBP.type = 'bandpass'; aBP.frequency.value = 6200; aBP.Q.value = 1.4; const aG = ctx.createGain(); aG.gain.value = .6; const aPn = ctx.createStereoPanner();
    loop(white).connect(aBP).connect(aG).connect(aPn).connect(shG); lfo(.05, .8, aPn.pan); lfo(.09, .35, aG.gain);
    nodes.sea.connect(rev);
  }
  let resumeRequest = null, resumeAt = -Infinity;
  function resumeContext(force = false) {
    const now = performance.now();
    if (!ctx || ctx.state !== 'suspended' || resumeRequest || (!force && now - resumeAt < 1000)) return;
    resumeAt = now;
    resumeRequest = ctx.resume();
    resumeRequest.catch(e => { meter.contextError = String(e); }).finally(() => { resumeRequest = null; });
  }
  function set(on2) {
    if (on2 && !ctx) build();
    on = on2; if (!ctx) return;
    if (on) { resumeContext(true); if (!noMusic && !music.ended) music.play().catch(e => { meter.musicError = String(e); }); } else music.pause(); master.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .6);
  }
  const _v = { x: 0, y: 0, z: 0 };
  let rec = null, bandsFn = null;
  const snapshot = o => { const s = o.snd || {}, e = o.cam && o.cam.matrixWorld.elements;
    return { snd: o.snd ? { water: s.water, machinery: s.machinery, electrical: s.electrical, wind: s.wind } : null, world: o.world, uw: o.uw || 0,
      src: o.src ? [o.src.x, o.src.y, o.src.z] : null, cam: o.cam ? [o.cam.position.x, o.cam.position.y, o.cam.position.z, e[0], e[1], e[2]] : null }; };
  const unsnap = r => ({ snd: r.snd, world: r.world, uw: r.uw, src: r.src ? { x: r.src[0], y: r.src[1], z: r.src[2] } : null,
    cam: r.cam ? { position: { x: r.cam[0], y: r.cam[1], z: r.cam[2] }, matrixWorld: { elements: [r.cam[3], r.cam[4], r.cam[5]] } } : null });
  function apply(o, dt) {
      const s = o.snd || {}, w = o.world, t = ctx.currentTime, k = .4;
      master.gain.setTargetAtTime(!noMusic && !music.paused && !music.ended ? 0 : .9, t, .15);
      const target = {
        water: s.water ?? (w === 'land' ? .25 : w === 'micro' ? .2 : .7), machinery: s.machinery ?? 0, electrical: s.electrical ?? (w === 'hall' ? .6 : 0),
        wind: s.wind ?? (w === 'land' ? .5 : w === 'sea' ? .35 : 0), data: s.electrical ?? (w === 'micro' ? .3 : 0) };
      for (const key in target) lvl[key] += (target[key] - lvl[key]) * Math.min(1, dt * 1.5);
      lvl.uw += ((o.uw || 0) - lvl.uw) * Math.min(1, dt * 2);
      let pan = 0, near = 1;
      if (o.src && o.cam) { const dx = o.src.x - o.cam.position.x, dy = o.src.y - o.cam.position.y, dz = o.src.z - o.cam.position.z, d = Math.hypot(dx, dy, dz) || 1;
        _v.x = 1; _v.y = 0; _v.z = 0; const e = o.cam.matrixWorld.elements; pan = Math.max(-1, Math.min(1, (dx * e[0] + dy * e[1] + dz * e[2]) / d)); near = 1 / (1 + d / 40); }
      nodes.sea.gain.setTargetAtTime(.32 * lvl.water * (1 - .5 * lvl.uw), t, k);
      nodes.seaLP.frequency.setTargetAtTime(650 - 420 * lvl.uw, t, k);
      nodes.pressure.gain.setTargetAtTime(.3 * lvl.uw, t, k);
      nodes.mach.gain.setTargetAtTime(.09 * lvl.machinery * (.35 + .65 * near), t, k);
      nodes.elec.gain.setTargetAtTime(.022 * lvl.electrical * (.35 + .65 * near), t, k);
      nodes.wind.gain.setTargetAtTime(.16 * lvl.wind * (1 - lvl.uw), t, k);
      const world = lvl.uw > .5 ? 'under' : o.world, CH = { land: [73.42, 110, 146.83, 185], sea: [73.42, 110, 164.81, 220], under: [55, 82.41, 110, 130.81], hall: [73.42, 110, 146.83, 196], micro: [146.83, 220, 329.63, 493.88] }, ch = CH[world] || CH.sea;
      if (world !== curWorld) { curWorld = world; for (const v of nodes.voices) v.o.frequency.setTargetAtTime(ch[v.k], t, 2.6); for (const p of nodes.partials) p.o.frequency.setTargetAtTime(ch[0] * p.mult, t, 2.6); }
      nodes.drone.gain.setTargetAtTime(.034 + .01 * (world === 'micro' ? 1 : 0), t, 1.5);
      nodes.shimmer.gain.setTargetAtTime(.006 + .02 * Math.max(lvl.electrical, lvl.data) + (world === 'micro' ? .012 : 0), t, 1.2);
      nodes.mPan.pan.setTargetAtTime(pan * .8, t, .2);
      nodes.uwLP.frequency.setTargetAtTime(9000 - 7600 * lvl.uw, t, k);
  }
  function analyse(dt) {
      an.getFloatTimeDomainData(tbuf); meter.rms = Math.sqrt(tbuf.reduce((a, v) => a + v * v, 0) / tbuf.length);
      an.getFloatFrequencyData(fbuf); const hz = ctx.sampleRate / an.fftSize;
      const band = (a, b) => { let s2 = 0, n = 0; for (let i = Math.max(1, Math.round(a / hz)); i <= Math.round(b / hz); i++) { s2 += Math.pow(10, fbuf[i] / 10); n++; } const db = 10 * Math.log10(s2 / Math.max(1, n) + 1e-12); return Math.max(0, Math.min(1, (db + 78) / 48)); };
      const lo = band(20, 150), mi = band(150, 2000), hi = band(2000, 8000);
      for (const [key, v] of [['lo', lo], ['mi', mi], ['hi', hi]]) { const r = 1 - Math.exp(-dt * (v > sm[key] ? 20 : 3)); sm[key] += (v - sm[key]) * r; meter[key] = v; }
  }
  const setBands = (lo, mi, hi) => { U.bands.value.set(lo, mi, hi); U.audio.value = Math.min(1.2, lo * .5 + mi * .35 + hi * .15); };
  return {
    get music() { return music; }, get on() { return on; }, get context() { return ctx; }, meter,
    tap() { if (!ctx) return null; const d = ctx.createMediaStreamDestination(); nodes.output.connect(d); return d.stream; },
    toggle() { set(!on); return on; }, start() { if (!on) set(true); },
    record(arr) { rec = arr; }, useBands(fn) { bandsFn = fn; },
    frame(o, dt) {
      if (rec) rec.push(snapshot(o));
      if (bandsFn) { const b = bandsFn(); if (b) { setBands(b[0], b[1], b[2]); return; } }
      if (ctx) meter.state = ctx.state;
      if (ctx && on && ctx.state === 'suspended') resumeContext();
      if (!ctx || !on) { const kd = Math.exp(-dt * 3); U.bands.value.multiplyScalar(kd); U.audio.value *= kd; return; }
      apply(o, dt); analyse(dt); setBands(sm.lo, sm.mi, sm.hi);
    },
    async renderOffline(frames, fps, sampleRate = 48000) {
      const dur = frames.length / fps + 4;
      build(new OfflineAudioContext(2, Math.ceil(dur * sampleRate), sampleRate)); on = true;
      const bands = new Array(frames.length), dt = 1 / fps;
      const step = n => { apply(unsnap(frames[n]), dt); analyse(dt); bands[n] = [+sm.lo.toFixed(4), +sm.mi.toFixed(4), +sm.hi.toFixed(4)]; };
      step(0);
      for (let n = 1; n < frames.length; n++) ctx.suspend(n / fps).then(() => { step(n); ctx.resume(); });
      const buffer = await ctx.startRendering();
      return { buffer, bands };
    },
  };
}
