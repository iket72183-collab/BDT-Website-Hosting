/* Landing-page decoration only. The artwork is complete without this script. */
(() => {
  if (!('IntersectionObserver' in window)) return;

  const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const toggle = document.querySelector('.motion-toggle');
  const hero = document.querySelector('.hero');
  const stage = hero.querySelector('.hero-stage');
  const lettering = stage.querySelector('h1 span');
  const fan = hero.querySelector('.showroom');
  const services = document.querySelector('.services');
  const cards = [...services.querySelectorAll('.card')];
  const steps = [...document.querySelectorAll('.workflow-card')];
  const surfaces = document.querySelectorAll('[data-spotlight]');
  const scenes = document.querySelectorAll(
    '.hero, .hero-stage, .workflow-cards, .services, .exhibit, .process-list li, .consultation-section, .call-option, .inquiry-form .button'
  );
  let running = false;
  let frame, tapTimer;
  const clamp = value => Math.min(1, Math.max(0, value));

  // Use the poster's 1440 × 960 coordinates and the same cover crop, including
  // its quarter turn on phones. The dust follows two sides of a tilted figure 8.
  const dust = document.createElement('canvas');
  dust.width = 1440;
  dust.height = 960;
  dust.className = 'light-loop dust';
  let ctx;
  const motes = Array.from({ length: 96 }, () => ({
    phase: Math.random() * Math.PI * 2,
    drift: (Math.random() - .5) * 148,
    size: .7 + Math.random() ** 3 * 2,
  }));
  let dustFrame, lastPaint = 0;
  let breezeX = 0, breezeY = 0, offsetX = 0, offsetY = 0;

  function paintDust(time) {
    dustFrame = requestAnimationFrame(paintDust);
    if (time - lastPaint < 1000 / 30 - 1) return;
    lastPaint = time;
    offsetX += (breezeX - offsetX) * .08;
    offsetY += (breezeY - offsetY) * .08;
    ctx.clearRect(0, 0, dust.width, dust.height);
    ctx.fillStyle = '#ffdf9c';
    for (const { phase, drift, size } of motes) {
      const t = phase + time * .000053 + drift * .001;
      const x = 720 + 642 * Math.sin(t) + drift * .48 + offsetX * size;
      const y = 468 - 232 * Math.sin(t) + 246 * Math.sin(2 * t) + drift + offsetY * size;
      const light = .55 + .4 * Math.sin(time * .0016 + drift);
      ctx.globalAlpha = light * .14;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = light;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function showDust(visible) {
    cancelAnimationFrame(dustFrame);
    if (visible) {
      ctx = ctx || dust.getContext('2d');
      if (!ctx) return;
      hero.querySelector('.hero-backdrop').append(dust);
      dustFrame = requestAnimationFrame(paintDust);
    } else dust.remove();
  }

  function highlight(group, active) {
    group.forEach(item => item.classList.toggle('is-active', item === active));
  }

  // Scroll sampling also works in browsers without CSS scroll timelines.
  function updateHero() {
    const start = Math.min(innerHeight, stage.offsetHeight + 40);
    const progress = clamp((start - fan.getBoundingClientRect().bottom) / Math.min(390, innerHeight * .46));
    fan.style.setProperty('--open', progress.toFixed(3));
    lettering.style.setProperty('--reflection', clamp(scrollY / 320).toFixed(3));
    if (!pointer.matches) breezeY = -14 * progress;
  }

  function updateScroll() {
    frame = null;
    if (hero.classList.contains('is-lit')) updateHero();
    if (!pointer.matches && services.classList.contains('is-lit')) {
      // In a single column, light the exhibit nearest the middle of the screen.
      // Side-by-side tablet cards stay equally lit until a tap.
      if (cards[0].offsetTop === cards[1].offsetTop) return;
      let nearest, offset = innerHeight * .42;
      for (const card of cards) {
        const rect = card.getBoundingClientRect();
        const delta = rect.top + rect.height / 2 - innerHeight * .55;
        if (Math.abs(delta) < Math.abs(offset)) {
          nearest = card;
          offset = delta;
        }
      }
      if (nearest) nearest.style.setProperty('--y', (offset / (innerHeight * .42)).toFixed(2));
      highlight(cards, nearest);
    }
  }

  function scheduleScroll() {
    if (running && !frame) frame = requestAnimationFrame(updateScroll);
  }

  const observer = new IntersectionObserver(entries => {
    if (!running) return;
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      // The last strip of the hero fades to solid ink underneath the workflow.
      const threshold = target === hero ? .08 : target.matches('.workflow-cards, .exhibit, .process-list li') ? .4 : 0;
      const visible = isIntersecting && intersectionRatio >= threshold;
      if (target.classList.contains('is-lit') === visible) continue;
      target.classList.toggle('is-lit', visible);
      if (target === hero) showDust(visible);
      if (target === services && !visible) highlight(cards, null);
      if (target.matches('.workflow-cards') && !visible) highlight(steps, null);
    }
    scheduleScroll();
  }, { rootMargin: '-68px 0px 0px', threshold: [0, .08, .4] });

  // These are visual accents on illustrations, with no change to tab order or scrolling.
  for (const group of [cards, steps]) {
    for (const item of group) {
      item.addEventListener('pointerenter', event => {
        if (running && pointer.matches && event.pointerType !== 'touch') highlight(group, item);
      });
      item.addEventListener('pointerleave', event => {
        if (event.pointerType !== 'touch') item.classList.remove('is-active');
      });
      item.addEventListener('pointerup', event => {
        if (!running || event.pointerType !== 'touch') return;
        highlight(group, item);
        if (group === steps) {
          clearTimeout(tapTimer);
          tapTimer = setTimeout(() => highlight(steps, null), 2200);
        }
      });
    }
  }

  const resetLights = [];
  for (const surface of surfaces) {
    let paint;
    surface.addEventListener('pointermove', event => {
      if (!running || !pointer.matches || event.pointerType === 'touch' || paint) return;
      paint = requestAnimationFrame(() => {
        paint = null;
        const box = surface.getBoundingClientRect();
        const x = event.clientX - box.left, y = event.clientY - box.top;
        surface.style.setProperty('--spot-x', x + 'px');
        surface.style.setProperty('--spot-y', y + 'px');
        if (surface === stage) {
          breezeX = 22 * (x / box.width - .5);
          breezeY = 22 * (y / box.height - .5);
        } else if (surface.matches('.card')) {
          surface.style.setProperty('--x', (2 * x / box.width - 1).toFixed(2));
          surface.style.setProperty('--y', (2 * y / box.height - 1).toFixed(2));
        }
      });
    }, { passive: true });
    function reset() {
      cancelAnimationFrame(paint);
      paint = null;
      for (const name of ['--spot-x', '--spot-y', '--x', '--y']) surface.style.removeProperty(name);
      if (surface === stage) breezeX = breezeY = 0;
    }
    surface.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch') reset();
    });
    resetLights.push(reset);
  }

  function syncMotion() {
    toggle.hidden = quiet.matches;
    const paused = toggle.classList.contains('paused');
    toggle.title = paused ? 'Play animations' : 'Pause animations';
    toggle.setAttribute('aria-label', toggle.title);
    running = !quiet.matches && !paused && !document.hidden;
    if (running) {
      // Set the initial fold before transitions are enabled by the observer.
      updateHero();
      scenes.forEach(scene => observer.observe(scene));
      window.addEventListener('scroll', scheduleScroll, { passive: true });
      window.addEventListener('resize', scheduleScroll);
    } else {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('resize', scheduleScroll);
      cancelAnimationFrame(frame);
      frame = null;
      showDust(false);
      scenes.forEach(scene => scene.classList.remove('is-lit'));
      highlight(cards, null);
      highlight(steps, null);
      clearTimeout(tapTimer);
      resetLights.forEach(reset => reset());
      fan.style.removeProperty('--open');
      lettering.style.removeProperty('--reflection');
    }
  }

  toggle.addEventListener('click', () => {
    toggle.classList.toggle('paused');
    syncMotion();
  });
  quiet.addEventListener('change', syncMotion);
  pointer.addEventListener('change', () => {
    resetLights.forEach(reset => reset());
    highlight(cards, null);
    highlight(steps, null);
    scheduleScroll();
  });
  document.addEventListener('visibilitychange', syncMotion);
  document.fonts.ready.then(scheduleScroll);
  syncMotion();
})();
