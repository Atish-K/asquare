// Home page flight: one orange cube travels from the hero to the closing mark as the page scrolls.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const q = s => document.querySelector(s);
  const root = document.documentElement, HEAD = 72;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const smooth = t => t * t * (3 - 2 * t);
  const ORANGE = [255, 106, 43], PINK = [255, 184, 210], MINT = [160, 222, 192], LEAF = [27, 122, 90];

  const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
  const cube = (ctx, x, y, size, ax, ay, rgb, alpha = 1) => {
    if (size < .6) return;
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), h = size / 2;
    const turn = ([a, b, c]) => { const u = a * cy + c * sy, w = c * cy - a * sy; return [u, b * cx - w * sx, b * sx + w * cx]; };
    ctx.globalAlpha = alpha;
    for (const [n, u, v] of FACES) {
      let N = turn(n);
      const side = N[2] >= 0 ? 1 : -1, U = turn(u), V = turn(v);
      N = N.map(k => k * side);
      const light = clamp(.62 - N[1] * .42 + N[0] * -.16 + N[2] * .12, .42, 1.12);
      ctx.fillStyle = 'rgb(' + rgb.map(c => Math.min(255, Math.round(c * light))).join() + ')';
      ctx.beginPath();
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ctx.lineTo(x + (N[0] + U[0] * i + V[0] * j) * h, y + (N[1] + U[1] * i + V[1] * j) * h);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  const fit = (canvas, w, h) => {
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * d; canvas.height = h * d;
    canvas.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  };

  const flyer = document.createElement('canvas');
  flyer.className = 'flyer';
  flyer.setAttribute('aria-hidden', 'true');
  document.body.append(flyer);
  const sky = flyer.getContext('2d'), gates = q('.gates'), tunnel = q('.tunnel'), deep = tunnel.getContext('2d');
  const items = [...document.querySelectorAll('.gates .steps li')], finale = q('.finale'), giant = q('.giant svg'), landing = q('.giant .cube');
  gates.classList.add('fly');

  let W, H, TH, keys = [], gateTop = 0, gateRun = 1, homeAt = 0, trail = [], last = null, eased = scrollY, before = 0, clock = 0;
  const SHIP_Y = .64, focal = () => Math.min(W * .5, TH * .95);
  const measure = () => {
    W = root.clientWidth; H = innerHeight; TH = H - HEAD;
    gates.style.height = TH + H * .85 * items.length + 'px';
    fit(flyer, W, H); fit(tunnel, W, TH);
    const top = s => q(s).getBoundingClientRect().top + scrollY;
    const wide = W > 960, small = wide ? 28 : 16, edge = W - Math.max(26, (W - 1248) / 4);
    const st = q('.stage').getBoundingClientRect(), land = st.top + scrollY + st.height / 2;
    const g = giant.getBoundingClientRect(), max = root.scrollHeight - H;
    const say = top('.say'), hero = q('.hero').offsetHeight;
    const settle = land - H * .58;
    gateTop = top('.gates') - HEAD; gateRun = gates.offsetHeight - TH;
    const out = gateTop + gateRun, gx = g.left + g.width / 2, gy = g.top + scrollY + g.height * .6;
    homeAt = Math.min(max - 4, gy - H * .55);
    // each key: scroll position, then where the cube is on screen and how big
    keys = [
      wide ? [0, W * .885, HEAD + hero * .13, 46] : [0, W * .8, hero - 330 + HEAD, 30],
      [say - H * .75, W * .86, H * .3, wide ? 80 : 34],
      [say - H * .3, W * (wide ? .83 : .85), H * (wide ? .5 : .2), wide ? 140 : 40],
      [settle - H * .3, W * (wide ? .86 : .88), H * .3, wide ? 90 : 36],
      [settle, st.left + st.width / 2, land - settle, 34],
      [settle + H * .06, st.left + st.width / 2, land - settle - H * .06, 0],
      [out, W / 2, HEAD + TH * .46 + SHIP_Y * focal() / 2.3, 0],
      [out + 1, W / 2, HEAD + TH * .46 + SHIP_Y * focal() / 2.3, .24 * focal() / 2.3],
      [out + H * .25, W * .62, H * .5, wide ? 80 : 34],
      [out + H * .7, edge, H * .3, small],
      [Math.max(out + H * .8, homeAt - H * .7), edge, H * .66, small],
      [homeAt, gx, gy - homeAt, g.width * .3],
      [homeAt + 1, gx, gy - homeAt, 0],
    ];
  };
  const place = s => {
    if (s <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [a, b] = [keys[i - 1], keys[i]], t = smooth(clamp((s - a[0]) / (b[0] - a[0] || 1)));
      const bow = Math.sin(t * Math.PI) * Math.min(60, Math.abs(b[1] - a[1]) * .18);
      return [mix(a[1], b[1], t), mix(a[2], b[2], t) - bow, mix(a[3], b[3], t)];
    }
    return [0, 0, 0];
  };

  const flight = () => {
    sky.clearRect(0, 0, W, H);
    const [x, y, size] = place(eased), docY = y + eased;
    if (size > 6 && last && Math.hypot(x - last[0], docY - last[1]) > 20) {
      const spread = size * .35;
      trail.push({ x: x + (Math.random() - .5) * spread, y: docY + (Math.random() - .5) * spread, s: size * (.16 + Math.random() * .2), t: clock, r: Math.random() * 6, c: [ORANGE, PINK, LEAF][trail.length % 3] });
      last = [x, docY];
    }
    if (!last || size <= 6) last = [x, docY];
    trail = trail.filter(p => clock - p.t < 1.5).slice(-90);
    for (const p of trail) {
      const age = (clock - p.t) / 1.5;
      cube(sky, p.x, p.y - scrollY + age * 26, p.s * (1 - age), p.r + age * 3, p.r + age * 4, p.c);
    }
    const spin = eased / 260 + clock * .5;
    cube(sky, x, y + eased - scrollY + Math.sin(clock * 1.6) * Math.min(6, size * .1), size, .6 + Math.sin(spin * .7) * .5, spin, ORANGE);
  };

  // Tunnel: square gates ahead of the camera, with the cube steered by the pointer.
  const GAP = 1.15, DEPTH = 17, aim = { x: 0, y: 0 }, ship = { x: 0, y: SHIP_Y };
  let sparks = [];
  const debris = Array.from({ length: 70 }, (_, i) => {
    const a = i * 2.4, r = 2.3 + (i * 37 % 10) / 6;
    return { x: Math.cos(a) * r * 1.25, y: Math.sin(a) * r, z: i * .62, s: .1 + (i * 13 % 7) / 28, c: [LEAF, MINT, PINK, LEAF, ORANGE][i % 5] };
  });
  const SPAN = 70 * .62;
  const fly = () => {
    const p = clamp((eased - gateTop) / gateRun), n = items.length, cam = p * 26 + clock * .25;
    const cx = W / 2 - ship.x * W * .04, cy = TH * .46 - ship.y * TH * .03, f = focal();
    deep.clearRect(0, 0, W, TH);
    const list = [];
    const first = Math.ceil((cam + .35) / GAP);
    for (let i = first; i * GAP < cam + DEPTH; i++) list.push([i * GAP - cam, 0, i]);
    for (const d of debris) list.push([((d.z - cam) % SPAN + SPAN) % SPAN + .3, 1, d]);
    sparks = sparks.filter(s => s.z > cam + .3 && clock - s.t < 3);
    for (const s of sparks) list.push([s.z - cam, 2, s]);
    if (eased <= gateTop + gateRun) list.push([2.3, 3]);
    list.push([2.5, 4]);
    list.sort((a, b) => b[0] - a[0]);
    for (const [z, kind, o] of list) {
      const k = f / z, fog = clamp(1 - z / DEPTH) * clamp((z - .3) / .5);
      if (kind === 0) {
        const major = o % 6 === 0, tw = z * .045 + Math.sin(clock * .3) * .05, half = (major ? 1.32 : 1.5) * k, c = Math.cos(tw), s = Math.sin(tw);
        deep.globalAlpha = fog * (major ? .95 : .5);
        deep.strokeStyle = major ? (o % 12 ? 'rgb(255,184,210)' : 'rgb(255,106,43)') : 'rgb(45,150,113)';
        deep.lineWidth = Math.max(.6, (major ? .07 : .022) * k);
        deep.beginPath();
        for (const [a, b] of [[-1.35, -1], [1.35, -1], [1.35, 1], [-1.35, 1]]) deep.lineTo(cx + (a * c - b * s) * half, cy + (a * s + b * c) * half);
        deep.closePath();
        deep.stroke();
        deep.globalAlpha = 1;
      } else if (kind === 1) cube(deep, cx + o.x * k, cy + o.y * k, o.s * k, clock * .4 + o.z, clock * .5 + o.z * 2, o.c, fog * .9);
      else if (kind === 2) cube(deep, cx + o.x * k, cy + o.y * k, o.s * k * clamp(1 - (clock - o.t) / 3), o.r + clock, o.r - clock, o.c, clamp((z - .3) / .6));
      else if (kind === 4) {
        const w = Math.min(W * .5, 620), g = deep.createRadialGradient(0, 0, 0, 0, 0, w);
        g.addColorStop(0, 'rgba(8,51,42,.9)'); g.addColorStop(.55, 'rgba(8,51,42,.75)'); g.addColorStop(1, 'rgba(8,51,42,0)');
        deep.save(); deep.translate(W / 2, TH * .4); deep.scale(1, .42); deep.fillStyle = g; deep.fillRect(-w, -w, w * 2, w * 2); deep.restore();
      } else cube(deep, cx + ship.x * k, cy + ship.y * k, .24 * k, .55 + ship.y * .4, cam * .8 + ship.x, ORANGE);
    }
    ship.x += (aim.x * .95 * clamp((1 - p) * 12) - ship.x) * .07;
    ship.y += (SHIP_Y + aim.y * .14 * clamp((1 - p) * 12) - ship.y) * .07;
    const lastSpark = sparks[sparks.length - 1];
    if (!lastSpark || cam + 2.2 - lastSpark.z > .09) sparks.push({ x: ship.x + (Math.random() - .5) * .08, y: ship.y + (Math.random() - .5) * .08, z: cam + 2.2, s: .03 + Math.random() * .05, t: clock, r: Math.random() * 6, c: [ORANGE, PINK, MINT][sparks.length % 3] });

    items.forEach((li, i) => {
      const t = p * n - i, end = i === n - 1;
      const come = smooth(clamp((t + .12) / .34)), go = end ? 0 : clamp((t - .74) / .2);
      li.style.opacity = i === 0 && t < .2 ? 1 : come * (1 - go);
      const scale = (i === 0 ? 1 : mix(.25, 1, come)) + clamp(t) * .06 + go * go * 2.2;
      li.style.transform = `translate(-50%,-50%) scale(${scale.toFixed(3)})`;
    });
  };
  gates.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { aim.x = e.clientX / W * 2 - 1; aim.y = e.clientY / H * 2 - 1; }
  });

  const frame = now => {
    const dt = Math.min(.05, (now - before) / 1000);
    before = now;
    if (!root.classList.contains('still')) clock += dt;
    const gap = scrollY - eased;
    eased = Math.abs(gap) > H * 1.5 ? scrollY : eased + gap * (1 - Math.exp(-dt * 11));
    if (Math.abs(scrollY - eased) < .4) eased = scrollY;
    flight();
    if (eased > gateTop - H && eased < gateTop + gateRun + H) fly();
    const f = finale.getBoundingClientRect();
    if (f.top < H) {
      const start = homeAt - H * .55;
      giant.style.setProperty('--p', smooth(clamp((eased - start) / (homeAt - start))).toFixed(3));
      landing.style.setProperty('--c', eased >= homeAt ? 1 : 0);
    }
    requestAnimationFrame(frame);
  };
  measure();
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  document.fonts.ready.then(measure);
  requestAnimationFrame(frame);
})();
