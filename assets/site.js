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

// Hero: a square whose sides are visitors and conversion rate, and whose area is orders.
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
  if (calm) draw(1.4, 1.4);
  else {
    const ease = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;
    let start;
    const tick = now => {
      start ??= now;
      const t = now - start;
      draw(1 + .4 * ease((t - 300) / 800), 1 + .4 * ease((t - 900) / 900));
      if (t < 1800) intro = requestAnimationFrame(tick);
    };
    draw(1, 1);
    intro = requestAnimationFrame(tick);
  }
}

// Home: pointing at a service swaps the artwork beside the list.
const links = $$('[data-art]');
links.forEach(a => ['mouseenter', 'focus'].forEach(ev => a.addEventListener(ev, () => {
  if (a.classList.contains('on')) return;
  links.forEach(l => l.classList.toggle('on', l === a));
  $$('.preview .art').forEach(p => p.classList.toggle('on', p.dataset.for === a.dataset.art));
})));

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
