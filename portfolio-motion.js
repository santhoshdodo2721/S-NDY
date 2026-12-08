(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'sandy-decorative-motion';
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const button = document.querySelector('.pm-switch');
  const label = button?.querySelector('.pm-switch-text');
  const progress = document.querySelector('.pm-progress');
  const tracks = [...document.querySelectorAll('.pm-track')];
  const active = new Set();
  const byElement = new WeakMap();
  const seen = new WeakSet();
  const inViewTracks = new Set();
  let preference = 'on';
  let enabled = false;
  let progressFrame = 0;
  try { preference = localStorage.getItem(key) === 'off' ? 'off' : 'on'; } catch {}
  const stop = () => { for (const animation of active) animation.cancel(); active.clear(); };
  function play(el, order = 0, animationType = 'reveal') {
    if (!enabled || !el.animate || el.hidden || el.matches(':focus-within') || !el.getClientRects().length) return;
    byElement.get(el)?.cancel();
    const animation = el.animate(animationType === 'term'
      ? [{opacity:.57, translate:'-7px 0'}, {opacity:1, translate:'0 0'}]
      : [{opacity:.58, translate:'0 15px'}, {opacity:1, translate:'0 0'}],
      {duration:420, delay:Math.min(210, order * 55), easing:'cubic-bezier(.22,.64,.26,1)', fill:'backwards'});
    byElement.set(el, animation);
    active.add(animation);
    animation.addEventListener('finish', () => active.delete(animation), {once:true});
    animation.addEventListener('cancel', () => active.delete(animation), {once:true});
  }
  function updateTrack() {
    for (const track of tracks) track.classList.toggle('pm-playing', enabled && !document.hidden && inViewTracks.has(track));
  }
  function apply() {
    enabled = !media.matches && preference !== 'off';
    root.dataset.portfolioMotion = enabled ? 'on' : 'off';
    if (button && label) {
      button.hidden = false;
      button.disabled = media.matches;
      button.setAttribute('aria-pressed', String(!enabled));
      label.textContent = media.matches ? 'Motion: system off' : enabled ? 'Motion: on' : 'Motion: paused';
    }
    if (!enabled) stop();
    updateTrack();
  }
  apply();
  button?.addEventListener('click', () => {
    preference = enabled ? 'off' : 'on';
    try { localStorage.setItem(key, preference); } catch {}
    apply();
  });
  if (media.addEventListener) media.addEventListener('change', apply);
  else media.addListener?.(apply);
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    preference = event.newValue === 'off' ? 'off' : 'on';
    apply();
  });
  document.addEventListener('visibilitychange', updateTrack);
  document.addEventListener('focusin', event => {
    let el = event.target;
    while (el instanceof HTMLElement) {
      byElement.get(el)?.cancel();
      el = el.parentElement;
    }
  });

  if ('IntersectionObserver' in window) {
    const groups = new Map();
    const register = (selectors, group) => {
      [...document.querySelectorAll(selectors)].forEach((el, i) => groups.set(el, {order:i % 4, group}));
    };
    register('#home .hero-grid > *, .hero .wrap > *', 'hero');
    register('main > section:not(#home) > .wrap > .rv, .sk-card, .cert-card:not(.cert-hidden), .proj-card, .project-extra, .game-layout > *, .foot-grid > *, .records .entry, .private-note', 'sections');
    register('#termBody > .tl, #termBody > .to', 'term');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || !enabled || seen.has(entry.target)) continue;
        const {order, group}=groups.get(entry.target);
        play(entry.target, order, group);
        seen.add(entry.target);
        observer.unobserve(entry.target);
      }
    }, {threshold:.09});
    for (const el of groups.keys()) observer.observe(el);

    const trackObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) inViewTracks.add(entry.target);
        else inViewTracks.delete(entry.target);
      }
      updateTrack();
    }, {threshold:.10});
    tracks.forEach(track => trackObserver.observe(track));
  }

  function readProgress() {
    progressFrame = 0;
    if (!progress) return;
    const max = Math.max(1, root.scrollHeight - window.innerHeight);
    progress.style.transform = 'scaleX(' + Math.max(0, Math.min(1, window.scrollY / max)) + ')';
  }
  const scheduleProgress = () => {
    if (!progressFrame) progressFrame = requestAnimationFrame(readProgress);
  };
  addEventListener('scroll', scheduleProgress, {passive:true});
  addEventListener('resize', scheduleProgress, {passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(scheduleProgress).observe(document.body);
  readProgress();

  document.querySelector('.project-filters')?.addEventListener('click', event => {
    if (!event.target.closest('[data-filter]')) return;
    const cards = [...document.querySelectorAll('.proj-card:not([hidden])')];
    cards.forEach((el,i) => play(el,i % 4));
  });
  document.getElementById('showBtn')?.addEventListener('click', () => {
    [...document.querySelectorAll('.cert-hidden.show')].forEach((el,i) => play(el,i));
  });
})();
