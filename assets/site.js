// Change this one line to your real address. It updates every page and the contact form.
const EMAIL = 'hello@asquare.example';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

$$('[data-mail]').forEach(a => { a.href = `mailto:${EMAIL}`; a.textContent = EMAIL; });

const menu = $('.menu'), nav = $('.nav');
const setMenu = open => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  menu.textContent = open ? 'Close' : 'Menu';
};
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); }
});

// A square whose sides are visitors and conversion rate, and whose area is orders.
const stage = $('.stage');
if (stage) {
  const visitors = $('#visitors'), rate = $('#rate'), handle = $('.handle');
  let intro;
  const draw = (x, y) => {
    stage.style.setProperty('--x', x);
    stage.style.setProperty('--y', y);
    visitors.value = Math.round(x * 100);
    rate.value = Math.round(y * 100);
    const px = visitors.value - 100, py = rate.value - 100;
    const total = Math.round((visitors.value * rate.value) / 100 - 100);
    const orders = Math.round((visitors.value * rate.value) / 50);
    $('#v-out').textContent = (visitors.value * 100).toLocaleString('en-IN');
    $('#r-out').textContent = (rate.value / 50).toFixed(1) + '%';
    visitors.setAttribute('aria-valuetext', $('#v-out').textContent + ' visitors');
    rate.setAttribute('aria-valuetext', $('#r-out').textContent + ' of visitors buy');
    $('.result').innerHTML = px && py
      ? `<strong>${orders} orders a month, up ${total}%.</strong> The <span class="key"></span> corner is ${Math.round((px * py) / 100)} of those points, and you only get it when both sides grow.`
      : px || py
        ? `<strong>${orders} orders a month, up ${total}%.</strong> Only one side is growing. Move the other and see what happens.`
        : `<strong>${orders} orders a month.</strong> This is an example business today. Drag the corner to grow it.`;
  };
  const stop = () => cancelAnimationFrame(intro);
  const fromInputs = () => { stop(); draw(visitors.value / 100, rate.value / 100); };
  visitors.addEventListener('input', fromInputs);
  rate.addEventListener('input', fromInputs);
  handle.addEventListener('pointerdown', e => { stop(); handle.setPointerCapture(e.pointerId); e.preventDefault(); });
  handle.addEventListener('pointermove', e => {
    if (!handle.hasPointerCapture(e.pointerId)) return;
    const r = stage.getBoundingClientRect(), side = v => Math.min(2, Math.max(1, v * 2));
    draw(side((e.clientX - r.left) / r.width), side((r.bottom - e.clientY) / r.height));
  });
  draw(calm ? 1.4 : 1, calm ? 1.4 : 1);
  if (!calm) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;
    let start;
    const tick = now => {
      start ??= now;
      const t = now - start;
      draw(1 + .4 * ease((t - 300) / 800), 1 + .4 * ease((t - 900) / 900));
      if (t < 1800) intro = requestAnimationFrame(tick);
    };
    intro = requestAnimationFrame(tick);
  }, { threshold: .5 }).observe(stage);
}

let paused = calm;
const motion = $('.motion');
motion?.addEventListener('click', () => {
  paused = !paused;
  document.documentElement.classList.toggle('still', paused);
  motion.textContent = paused ? 'Play motion' : 'Pause motion';
});

// Block field: an isometric grid whose heights follow a shape, a slow wave and the pointer.
const SHAPES = {
  ramp: (i, j, n) => Math.max(0, (i - j) / n + .35) ** 1.7 * 5.2,
  steps: (i, j, n) => Math.floor((i / n) * 4) * 1.1,
  wave: (i, j) => 1.6 + Math.sin(i * .75) * Math.cos(j * .6) * 1.5,
  peak: (i, j, n) => Math.max(0, 5 - Math.max(Math.abs(i - n / 2 + .5), Math.abs(j - n / 2 + .5)) * .95),
};
const STOPS = [[27, 122, 90], [92, 184, 148], [211, 241, 226], [255, 184, 210], [255, 106, 43]];
const RAMP = Array.from({ length: 64 }, (_, k) => {
  const p = (k / 63) * (STOPS.length - 1), q = Math.min(STOPS.length - 2, Math.floor(p)), f = p - q;
  const rgb = STOPS[q].map((v, c) => v + (STOPS[q + 1][c] - v) * f);
  return [1, .74, .52].map(m => 'rgb(' + rgb.map(v => Math.round(v * m)).join() + ')');
});

$$('.field').forEach(canvas => {
  const ctx = canvas.getContext('2d'), host = canvas.parentElement, shape = SHAPES[canvas.dataset.shape];
  const N = canvas.dataset.shape === 'ramp' ? 15 : 10;
  const bump = Array.from({ length: N * N }, () => 0);
  let W, H, a, ox, oy, visible = true, pointer = null, ripples = [], clock = $('.intro') && !document.documentElement.classList.contains('seen') ? -1.2 : 0, last = 0;

  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1);
    W = host.clientWidth; H = host.clientHeight;
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const wide = W > 960;
    a = wide ? Math.min(W * .56, H * 1.25) / (2 * N) : Math.min(W * .94, 560) / (2 * N);
    ox = wide ? W * (N === 15 ? .7 : .77) : W / 2;
    oy = wide ? H * .6 - N * a * .5 : H - N * a - a * 2.2;
  };
  const face = (fill, pts) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
  };
  const paint = () => {
    ctx.clearRect(0, 0, W, H);
    const b = a / 2, g = .9;
    for (let s = 0; s < 2 * N - 1; s++) for (let i = Math.max(0, s - N + 1); i <= Math.min(s, N - 1); i++) {
      const j = s - i, k = i * N + j;
      let target = 0;
      if (pointer) target = 2.6 * Math.exp(-((i - pointer[0]) ** 2 + (j - pointer[1]) ** 2) / 5);
      bump[k] += (target - bump[k]) * .1;
      const enter = calm ? 1 : 1 - (1 - Math.min(1, Math.max(0, (clock - .15 - s * .045) / .9))) ** 4;
      let h = shape(i, j, N) + .55 * (1 + Math.sin(clock * 1.1 + i * .55 - j * .4)) + bump[k];
      for (const r of ripples) {
        const t = clock - r.t, d = Math.hypot(i - r.i, j - r.j);
        h += 2.4 * Math.exp(-((d - t * 9) ** 2) / 2) * Math.max(0, 1 - t / 1.8);
      }
      h = .25 + h * enter;
      const tone = RAMP[Math.min(63, Math.max(0, Math.round(h / 7.2 * 63)))];
      const x = ox + (i - j) * a, y = oy + (i + j + 1) * b, z = h * a * .95, A = a * g, B = b * g;
      face(tone[1], [[x - A, y - z], [x, y + B - z], [x, y + B], [x - A, y]]);
      face(tone[2], [[x + A, y - z], [x, y + B - z], [x, y + B], [x + A, y]]);
      face(tone[0], [[x, y - B - z], [x + A, y - z], [x, y + B - z], [x - A, y - z]]);
    }
  };
  const cell = e => {
    const r = canvas.getBoundingClientRect();
    const u = (e.clientX - r.left - ox) / a, v = (e.clientY - r.top - oy + a * 1.5) / (a / 2) - 1;
    return [(u + v) / 2, (v - u) / 2];
  };
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    if (visible && !paused) {
      clock += dt;
      ripples = ripples.filter(r => clock - r.t < 1.8);
      paint();
    }
    requestAnimationFrame(frame);
  };
  size();
  paint();
  new ResizeObserver(() => { size(); paint(); }).observe(host);
  if (calm) return;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pointer = cell(e); });
  host.addEventListener('pointerleave', () => { pointer = null; });
  host.addEventListener('pointerdown', e => { const [i, j] = cell(e); ripples.push({ i, j, t: clock }); });
  requestAnimationFrame(frame);
});

// Phone scenes: .live starts one, and it replays while it stays on screen.
const sets = $$('.set');
const count = el => {
  const to = +el.dataset.to, start = performance.now();
  const tick = now => {
    const t = Math.min(1, (now - start) / 1800);
    el.textContent = Math.round(to * (1 - (1 - t) ** 3)).toLocaleString('en-IN');
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const timers = new Map();
const play = (set, on) => {
  clearInterval(timers.get(set));
  set.classList.remove('live');
  if (!on || calm) return;
  const run = () => {
    if (paused && set.classList.contains('live')) return;
    set.classList.remove('live');
    void set.offsetWidth;
    set.classList.add('live');
    $$('.count', set).forEach(count);
  };
  run();
  timers.set(set, setInterval(run, 11000));
};
const inView = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting !== e.target.classList.contains('live')) play(e.target, e.isIntersecting);
}), { threshold: .3 });
if (!calm) sets.forEach(set => {
  set.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = set.getBoundingClientRect(), phone = $('.phone', set);
    phone.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
    phone.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg');
  });
  set.addEventListener('pointerleave', () => $('.phone', set).removeAttribute('style'));
});

// Home: a sentence that lights up word by word, then the pinned customer story.
const say = $('.say p'), story = $('.story');
if (say && !calm) say.innerHTML = say.textContent.split(' ').map(w => '<span>' + w + '</span>').join(' ');
const words = say ? $$('span', say) : [];
const roomy = matchMedia('(min-width: 1180px) and (min-height: 600px)');
const scenes = $$('.scene'), stops = $$('.stops button');
let pinned = null, scene = -1;
const stride = () => innerHeight * .8;
const onScroll = () => {
  if (words.length) {
    const r = say.getBoundingClientRect(), p = (innerHeight * .85 - r.top) / (r.height + innerHeight * .25);
    words.forEach((w, i) => w.style.setProperty('--o', Math.min(1, Math.max(.16, p * words.length * 1.1 - i)).toFixed(2)));
  }
  if (!pinned) return;
  const r = story.getBoundingClientRect();
  const next = r.top > innerHeight * .6 || r.bottom < 72 ? -1 : Math.min(scenes.length - 1, Math.max(0, Math.floor((72 - r.top) / stride())));
  if (next === scene) return;
  if (scene >= 0) play($('.set', scenes[scene]), false);
  scene = next;
  if (next < 0) return;
  scenes.forEach((s, i) => s.classList.toggle('on', i === next));
  stops.forEach((b, i) => i === next ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  play($('.set', scenes[next]), true);
};
const layout = () => {
  const pin = roomy.matches && !calm;
  if (pin !== pinned) {
    pinned = pin;
    scene = -1;
    story.classList.toggle('pinned', pin);
    sets.forEach(s => { play(s, false); pin ? inView.unobserve(s) : inView.observe(s); });
  }
  story.style.height = pin ? innerHeight - 72 + stride() * scenes.length + 'px' : '';
  onScroll();
};
if (story) {
  stops.forEach((b, i) => b.addEventListener('click', () =>
    scrollTo({ top: story.getBoundingClientRect().top + scrollY - 72 + stride() * (i + .3), behavior: 'instant' })));
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', layout);
  layout();
} else sets.forEach(s => inView.observe(s));

const steps = $('.steps');
if (steps && !calm) {
  steps.classList.add('wait');
  new IntersectionObserver(([e], o) => {
    if (e.isIntersecting) { steps.classList.remove('wait'); o.disconnect(); }
  }, { threshold: .25 }).observe(steps);
}

const form = $('form');
form?.addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(form);
  const body = [...d].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Enquiry from ' + d.get('Name'))}&body=${encodeURIComponent(body)}`;
  $('.hint').textContent = `Your email app should now be open with the details filled in. If it isn't, write to ${EMAIL}.`;
});
