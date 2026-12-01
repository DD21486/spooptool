// Synthesized one-offs for the games: the cannon when a spoop falls, countdown ticks, and the horn at GO.
export function createSfx(isOn) {
  let ctx = null;
  let master = null;

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise(c, secs, curve) {
    const len = Math.floor(c.sampleRate * secs);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, curve);
    const src = c.createBufferSource();
    src.buffer = buf;
    return src;
  }

  // A far-off cannon: a low thump, a dull roar, and the echo rolling back off the hills.
  function cannon() {
    const c = ac();
    if (!c || !isOn()) return;
    const now = c.currentTime + 0.02;
    const out = c.createGain();
    out.gain.value = 1;
    const echo = c.createDelay(1);
    echo.delayTime.value = 0.42;
    const fb = c.createGain();
    fb.gain.value = 0.32;
    const echoLp = c.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.value = 400;
    out.connect(master);
    out.connect(echo);
    echo.connect(echoLp);
    echoLp.connect(fb);
    fb.connect(echo);
    echoLp.connect(master);

    const roar = noise(c, 2.6, 3);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    lp.frequency.exponentialRampToValueAtTime(70, now + 1.4);
    const rg = c.createGain();
    rg.gain.setValueAtTime(0.0001, now);
    rg.gain.exponentialRampToValueAtTime(1.1, now + 0.012);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    roar.connect(lp);
    lp.connect(rg);
    rg.connect(out);
    roar.start(now);

    const thump = c.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(95, now);
    thump.frequency.exponentialRampToValueAtTime(30, now + 0.7);
    const tg = c.createGain();
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.exponentialRampToValueAtTime(1.3, now + 0.01);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    thump.connect(tg);
    tg.connect(out);
    thump.start(now);
    thump.stop(now + 1.2);
  }

  function tick(high) {
    const c = ac();
    if (!c || !isOn()) return;
    const now = c.currentTime + 0.01;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = high ? 1320 : 880;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(high ? 0.5 : 0.32, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g);
    g.connect(master);
    o.start(now);
    o.stop(now + 0.25);
  }

  // The start horn: a brassy chord that swells and fades.
  function horn() {
    const c = ac();
    if (!c || !isOn()) return;
    const now = c.currentTime + 0.01;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, now);
    lp.frequency.linearRampToValueAtTime(2200, now + 0.35);
    lp.frequency.linearRampToValueAtTime(900, now + 1.8);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.32, now + 0.18);
    g.gain.setValueAtTime(0.32, now + 1.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    lp.connect(g);
    g.connect(master);
    [174.6, 220, 261.6, 349.2].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 6;
      o.connect(lp);
      o.start(now);
      o.stop(now + 2.3);
    });
  }

  // A supply drop coming: two bright bell notes, like a ship's call.
  function chime() {
    const c = ac();
    if (!c || !isOn()) return;
    const now = c.currentTime + 0.01;
    [[784, 0], [1046.5, 0.22]].forEach(([f, at]) => {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const o2 = c.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = f * 2.76;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now + at);
      g.gain.exponentialRampToValueAtTime(0.28, now + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + at + 1.3);
      const g2 = c.createGain();
      g2.gain.value = 0.18;
      o.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(master);
      o.start(now + at);
      o2.start(now + at);
      o.stop(now + at + 1.4);
      o2.stop(now + at + 1.4);
    });
  }

  // A crate hitting the ground: a heavy wooden thud, a rattle of planks and a puff of dirt.
  function thud() {
    const c = ac();
    if (!c || !isOn()) return;
    const now = c.currentTime + 0.01;
    const body = c.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(130, now);
    body.frequency.exponentialRampToValueAtTime(45, now + 0.25);
    const bg = c.createGain();
    bg.gain.setValueAtTime(0.0001, now);
    bg.gain.exponentialRampToValueAtTime(1.0, now + 0.008);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    body.connect(bg);
    bg.connect(master);
    body.start(now);
    body.stop(now + 0.5);
    const crack = noise(c, 0.5, 4);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 1.4;
    const cg = c.createGain();
    cg.gain.value = 0.9;
    crack.connect(bp);
    bp.connect(cg);
    cg.connect(master);
    crack.start(now);
    const rattle = noise(c, 0.35, 2);
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const rg = c.createGain();
    rg.gain.value = 0.18;
    rattle.connect(hp);
    hp.connect(rg);
    rg.connect(master);
    rattle.start(now + 0.07);
  }

  return { cannon, tick, horn, chime, thud, unlock: ac };
}
