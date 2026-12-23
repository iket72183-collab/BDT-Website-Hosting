/* Interactive Lead Alerts demo stage. Runs regardless of reduced motion. */
(() => {
  const stage = document.querySelector('.lead-stage');
  if (!stage) return;

  const tabs = [...stage.querySelectorAll('[role="tab"]')];
  const panels = [...stage.querySelectorAll('[role="tabpanel"]')];
  const handleToggle = stage.querySelector('[data-lead-handle-toggle]');
  const toggleLabel = stage.querySelector('[data-lead-toggle-label]');
  const stateLabel = stage.querySelector('[data-lead-state-label]');
  const reminderStatus = stage.querySelector('[data-lead-reminder-status]');
  const reminderTitle = stage.querySelector('[data-lead-reminder-title]');
  const reminderCopy = stage.querySelector('[data-lead-reminder-copy]');
  const pendingTitle = reminderTitle?.textContent;
  const pendingCopy = reminderCopy?.textContent;
  const liveRegion = stage.querySelector('[data-lead-live]');
  const calm = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');

  // Act out the chosen step once: a light leaves the inbox, wakes the lamp and
  // reaches the phone. A new choice replaces whatever is still playing.
  let playing = [];
  function animate(selector, frames, options) {
    stage.querySelectorAll(selector).forEach((element, i) => {
      if (!element.animate) return;
      const { stagger = 0, delay = 0, ...rest } = options;
      playing.push(element.animate(frames, {
        easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards', ...rest, delay: delay + i * stagger,
      }));
    });
  }
  function ring(node, delay, iterations = 1) {
    animate(node, [
      { boxShadow: '0 0 0 0 rgb(255 226 170 / 70%)' },
      { boxShadow: '0 0 0 20px rgb(255 226 170 / 0%)' },
    ], { duration: 760, delay, iterations });
  }
  function travel(spark, delay) {
    animate(spark, [
      { opacity: 0, transform: 'translateX(-60px)' },
      { opacity: 1, offset: .2 },
      { opacity: 1, offset: .8 },
      { opacity: 0, transform: 'translateX(60px)' },
    ], { duration: 520, delay, easing: 'ease-in-out' });
  }
  function act(step) {
    playing.forEach(animation => animation.cancel());
    playing = [];
    if (calm.matches) return;
    animate(`#lead-panel-${step} .lead-panel-body > *`, [
      { opacity: 0, transform: 'translateY(9px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 380, stagger: 65 });
    if (step === 'inbox') ring('.lead-node-inbox', 0);
    if (step === 'sms') {
      travel('.lead-spark-left', 0);
      animate('.lead-artifact', [
        { filter: 'none' },
        { filter: 'brightness(1.5) drop-shadow(0 0 16px rgb(255 190 92 / 70%))' },
        { filter: 'none' },
      ], { duration: 640, delay: 420 });
      travel('.lead-spark-right', 720);
      ring('.lead-node-sms', 1140);
    }
    if (step === 'reminder') {
      animate('.lead-node-sms .icon', [
        { rotate: '0deg' }, { rotate: '-14deg' }, { rotate: '12deg' }, { rotate: '-8deg' }, { rotate: '0deg' },
      ], { duration: 560, delay: 120 });
      ring('.lead-node-sms', 120);
    }
  }

  function selectTab(nextTab, moveFocus = false) {
    const index = tabs.indexOf(nextTab);
    if (index === -1) return;
    const changed = nextTab.getAttribute('aria-selected') !== 'true';
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      const panel = panels[i];
      if (panel) {
        panel.hidden = !active;
        if (active) panel.setAttribute('tabindex', '0');
        else panel.removeAttribute('tabindex');
      }
    });
    stage.dataset.stage = nextTab.dataset.stageTarget || 'inbox';
    if (changed) act(stage.dataset.stage);
    if (moveFocus) nextTab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      let targetIndex;
      if (event.key === 'ArrowRight') targetIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') targetIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') targetIndex = 0;
      else if (event.key === 'End') targetIndex = tabs.length - 1;
      if (targetIndex === undefined) return;
      event.preventDefault();
      selectTab(tabs[targetIndex], true);
    });
  });

  if (handleToggle) {
    handleToggle.addEventListener('click', () => {
      const handled = handleToggle.getAttribute('aria-pressed') !== 'true';
      handleToggle.setAttribute('aria-pressed', String(handled));
      stage.dataset.handled = String(handled);
      if (toggleLabel) toggleLabel.textContent = handled ? 'Reset sample' : 'Mark as handled';
      if (stateLabel) stateLabel.textContent = handled ? 'Handled' : 'Awaiting review';
      if (reminderStatus) reminderStatus.textContent = handled ? 'Reminder cleared' : 'Reminder pending';
      if (reminderTitle) {
        reminderTitle.textContent = handled
          ? 'No reminder needed'
          : pendingTitle;
      }
      if (reminderCopy) {
        reminderCopy.textContent = handled
          ? 'You marked the walkway request handled, so you’d get no reminder for it.'
          : pendingCopy;
      }
      if (liveRegion) {
        liveRegion.textContent = handled
          ? 'Demo updated: sample request marked handled and next-day reminder cleared.'
          : 'Demo reset: sample request waiting for review with one next-business-day reminder queued.';
      }
    });
  }
})();

/* Landing-page decoration only. The artwork is complete without this script. */
(() => {
  if (!('IntersectionObserver' in window)) return;

  const quiet = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const hero = document.querySelector('.hero');
  const stage = hero.querySelector('.hero-stage');
  const backdrop = hero.querySelector('.hero-backdrop');
  const lettering = stage.querySelector('h1 span');
  const fan = hero.querySelector('.showroom');
  const services = document.querySelector('.services');
  const cards = [...services.querySelectorAll('.card')];
  const surfaces = document.querySelectorAll('[data-spotlight]');
  const scenes = document.querySelectorAll(
    '.hero, .hero-stage, .workflow-cards, .services, .exhibit, .lead-alerts-section, #how, .consultation-section, .call-option, .inquiry-form .button'
  );
  let running = false;
  let frame;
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
      backdrop.append(dust);
      dustFrame = requestAnimationFrame(paintDust);
    } else dust.remove();
  }

  function highlight(group, active) {
    group.forEach(item => item.classList.toggle('is-active', item === active));
  }

  // Ease every part of the fan together as its center rises from the fold.
  // Reversing the scroll retraces the same positions without a trailing tween.
  function updateHero() {
    const viewport = Math.min(backdrop.offsetHeight || innerHeight, stage.offsetHeight);
    const { top, height } = fan.getBoundingClientRect();
    const t = clamp((viewport - top - height / 2) / Math.min(560, viewport * .6));
    const progress = t * t * (3 - 2 * t);
    fan.style.setProperty('--open', progress.toFixed(3));
    lettering.style.setProperty('--reflection', clamp(scrollY / 320).toFixed(3));
    if (!pointer.matches) breezeY = -14 * progress;
  }

  function updateScroll() {
    frame = null;
    if (active) {
      box = active.getBoundingClientRect();
      move(point);
    }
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
      const threshold = target === hero ? .08 : target.matches('.exhibit') ? .4 : 0;
      const visible = isIntersecting && intersectionRatio >= threshold;
      if (target.classList.contains('is-lit') === visible) continue;
      target.classList.toggle('is-lit', visible);
      if (target === hero) showDust(visible);
      if (target === services && !visible) highlight(cards, null);
    }
    scheduleScroll();
  }, { rootMargin: '-68px 0px 0px', threshold: [0, .08, .4] });

  // Read geometry on entry and scroll/resize only. Paint the most recent point.
  let active, box, point, paint, tracking;
  function move(event) {
    if (event.pointerType === 'touch') return;
    if (!active) {
      active = event.currentTarget;
      box = active.getBoundingClientRect();
      active.classList.add('is-active');
    }
    point = event;
    if (paint) return;
    paint = requestAnimationFrame(() => {
      paint = null;
      const x = point.clientX - box.left, y = point.clientY - box.top;
      active.style.setProperty('--mx', x + 'px');
      active.style.setProperty('--my', y + 'px');
      if (active === stage) {
        backdrop.style.setProperty('--drift', (16 - 32 * x / box.width) + 'px');
        breezeX = 22 * (x / box.width - .5);
        breezeY = 22 * (y / box.height - .5);
      } else if (active.matches('.card, .nav-contact, .button')) {
        active.style.setProperty('--x', (2 * x / box.width - 1).toFixed(2));
        active.style.setProperty('--y', (2 * y / box.height - 1).toFixed(2));
      }
    });
  }
  function leave() {
    cancelAnimationFrame(paint);
    active?.classList.remove('is-active');
    if (active === stage) backdrop.style.removeProperty('--drift');
    active = point = paint = null;
    breezeX = breezeY = 0;
  }
  function syncPointer() {
    tracking?.abort();
    leave();
    highlight(cards, null);
    if (!running || !pointer.matches) return;
    tracking = new AbortController();
    const options = { passive: true, signal: tracking.signal };
    for (const surface of surfaces) {
      surface.addEventListener('pointerenter', move, options);
      surface.addEventListener('pointermove', move, options);
      surface.addEventListener('pointerleave', leave, options);
      surface.addEventListener('pointercancel', leave, options);
    }
  }

  services.addEventListener('click', event => {
    if (running && !pointer.matches) highlight(cards, event.target.closest('.card'));
  });

  function syncMotion() {
    running = !quiet.matches && !document.hidden;
    syncPointer();
    if (running) {
      // Set the initial fold before the first observer callback.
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
      fan.style.removeProperty('--open');
      lettering.style.removeProperty('--reflection');
    }
  }

  quiet.addEventListener('change', syncMotion);
  pointer.addEventListener('change', () => {
    syncPointer();
    scheduleScroll();
  });
  document.addEventListener('visibilitychange', syncMotion);
  document.fonts.ready.then(scheduleScroll);
  syncMotion();
})();
