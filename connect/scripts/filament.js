/* The hero's ribbon, carried down the page to the consultation form.
   Decoration only: the page is complete without this script. With reduced motion
   the finished ribbon is drawn as still artwork. */
(() => {
  const main = document.querySelector('#main');
  const contact = document.querySelector('.consultation-section');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!main || !contact || !ctx || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 901px)');
  const find = selector => main.querySelector(selector);
  const all = selector => [...main.querySelectorAll(selector)];

  const room = document.createElement('div');
  room.className = 'filament';
  room.setAttribute('aria-hidden', 'true');
  room.append(canvas);
  main.append(room);

  const STEP = 9;      // distance between samples along the ribbon
  const CHUNK = 2;     // samples that share one brightness
  const LEVELS = 26;
  const LAYERS = 3;    // separate strokes, so crossing strands add up
  const smooth = t => (t = Math.min(1, Math.max(0, t))) * t * (3 - 2 * t);

  // Copper through brass to near white, matching the filaments in the artwork.
  const palette = Array.from({ length: LEVELS }, (_, i) => {
    const t = i / (LEVELS - 1);
    const stops = [[186, 116, 66], [236, 178, 112], [255, 242, 212]];
    const from = stops[t < .5 ? 0 : 1], to = stops[t < .5 ? 1 : 2];
    const k = (t % .5) * 2 || (t === 1 ? 1 : 0);
    return `rgb(${from.map((c, n) => Math.round(c + (to[n] - c) * k)).join(' ')} / ${(.1 + .82 * t ** 1.25).toFixed(3)})`;
  });

  let path, roomTop = 0, roomHeight = 0, width = 0;
  let viewHeight = 0, canvasHeight = 0, margin = 0, density = 1;
  let head = 0, connected, visible = false, frame, last = 0, drawn = 0, dirty = true;
  let pointerX = 0, pointerY = 0, pointerAt = -1e5, push = 0;

  const spark = document.createElement('canvas');
  spark.width = spark.height = 192;
  {
    const s = spark.getContext('2d');
    const glow = s.createRadialGradient(96, 96, 0, 96, 96, 96);
    glow.addColorStop(0, 'rgb(255 240 205 / .95)');
    glow.addColorStop(.08, 'rgb(255 214 140 / .6)');
    glow.addColorStop(.3, 'rgb(240 160 84 / .18)');
    glow.addColorStop(1, 'rgb(190 80 90 / 0)');
    s.fillStyle = glow;
    s.fillRect(0, 0, 192, 192);
  }

  function box(element) {
    const rect = element.getBoundingClientRect();
    const top = rect.top + scrollY - roomTop;
    return {
      left: rect.left, right: rect.right, top, bottom: top + rect.height,
      w: rect.width, h: rect.height, cx: rect.left + rect.width / 2, cy: top + rect.height / 2,
    };
  }

  /* Waypoints are [x, y, width, light]. Bright passes run through gutters, gaps
     and behind the glass; the ribbon thins and dims wherever it nears text. */
  function route() {
    const cards = all('.services .card').map(box);
    const lead = box(find('.lead-alerts-section'));
    const stage = box(find('.lead-stage'));
    const how = box(find('#how'));
    const steps = all('.process-list > li').map(box);
    const list = box(find('.faq-list'));
    const heading = box(find('#faq-title'));
    const W = width, H = roomHeight;

    if (!wide.matches) {
      const points = [[W * .8, -20, .5, .5], [W * .97, cards[0].top - 40, .6, .5]];
      cards.forEach((card, i) => {
        points.push([W * (i % 2 ? .02 : .98), card.cy, 1, 1]);
        points.push([W * .5, card.bottom + (i < 2 ? 25 : 34), 1, 1]);
      });
      points.push(
        [W * .02, lead.top + 40, .5, .5],
        [W * .012, (lead.top + stage.top) / 2, .35, .3],
        [W * .04, stage.top - 30, .4, .4],
        [W * .2, stage.top + 60, .9, 1],
        [W * .97, stage.cy, 1, 1],
        [W * .5, stage.bottom + 34, 1, 1],
        [W * .03, how.top + 26, .5, .5],
        [W * .02, steps[0].top - 40, .4, .35],
        [W * .6, steps[0].bottom + 10, .9, 1],
        [W * .98, steps[1].cy, .9, 1],
        [W * .4, steps[2].top - 10, .9, 1],
        [W * .03, steps[2].cy, .9, 1],
        [W * .5, steps[2].bottom + 34, .9, .9],
        [W * .985, list.top - 50, .4, .35],
        [W * .99, list.cy, .3, .3],
        [W * .985, list.bottom - 24, .3, .4],
        [W * .84, list.bottom + 34, .7, .8],
        [W * .5, H, .8, 1],
      );
      return points;
    }

    const L = cards[0].left, R = cards[2].right, gutter = L;
    const [one, two, three] = cards;
    const gap = (one.bottom + lead.top) / 2;
    const points = [
      [W * .8, -30, .5, .5],
      [R + gutter * .2, three.top - 70, .8, .7],
      [R + gutter * .42, three.top + three.h * .3, 1, 1],
      [three.cx, three.top + three.h * .72, 1, 1],
      [two.cx, two.top + two.h * .6, 1, 1],
      [one.cx, one.top + one.h * .42, 1, 1],
      [L - gutter * .45, one.top + one.h * .74, 1, 1],
      [L + one.w * .3, gap + 6, 1, 1],
      [W * .56, gap + 26, 1, 1],
      [stage.right + gutter * .3, stage.top + stage.h * .16, 1, 1],
      [stage.cx, stage.top + stage.h * .62, 1, 1],
      [stage.left + stage.w * .16, stage.bottom + 34, 1, 1],
      [W * .6, how.top + 74, .7, .7],
      [W * .63, steps[1].top - 60, .7, .6],
      [steps[1].cx, steps[1].top + steps[1].h * .5, 1, 1],
      [steps[0].cx, steps[0].top + steps[0].h * .62, 1, 1],
      [L - gutter * .4, steps[0].bottom + 4, 1, 1],
      [L + steps[0].w * .45, how.bottom - 34, 1, 1],
    ];

    // Tie the figure eight from the artwork in the open space beside the answers.
    const right = list.left - 58;
    const reach = (right - L) / 2;
    const ceiling = list.top + heading.h + 56;
    const rise = Math.min(reach * .5, Math.max(44, (H - 46 - ceiling) / 2));
    const middle = ceiling + rise;
    points.push([right - 26, list.top + 10, .7, .8]);
    for (let i = 0; i <= 16; i++) {
      const t = i / 16 * Math.PI * 2;
      points.push([
        L + reach + reach * Math.cos(t), middle + rise * Math.sin(2 * t),
        .8, i ? 1 : .9,
      ]);
    }
    points.push([right + 8, H, .7, 1]);
    return points;
  }

  // Centripetal Catmull–Rom through the waypoints, resampled to even steps.
  function build() {
    const mainTop = main.getBoundingClientRect().top + scrollY;
    const hero = find('.hero');
    roomTop = mainTop + hero.offsetTop + hero.offsetHeight;
    roomHeight = contact.getBoundingClientRect().top + scrollY - roomTop;
    room.style.top = roomTop - mainTop + 'px';
    room.style.height = roomHeight + 'px';
    width = room.clientWidth;

    const points = route();
    const dense = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i], p2 = points[i + 1];
      const p0 = points[i - 1] || p1.map((v, n) => n < 2 ? 2 * v - p2[n] : v);
      const p3 = points[i + 2] || p2.map((v, n) => n < 2 ? 2 * v - p1[n] : v);
      const knot = (a, b) => Math.max(1, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
      const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
      for (let n = 0; n < 48; n++) {
        const t = t1 + (t2 - t1) * n / 48;
        const at = axis => {
          const a1 = ((t1 - t) * p0[axis] + t * p1[axis]) / t1;
          const a2 = ((t2 - t) * p1[axis] + (t - t1) * p2[axis]) / (t2 - t1);
          const a3 = ((t3 - t) * p2[axis] + (t - t2) * p3[axis]) / (t3 - t2);
          const b1 = ((t2 - t) * a1 + t * a2) / t2;
          const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
          return ((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1);
        };
        const mix = smooth(n / 48);
        dense.push([at(0), at(1), p1[2] + (p2[2] - p1[2]) * mix, p1[3] + (p2[3] - p1[3]) * mix]);
      }
    }
    dense.push(points.at(-1));

    const samples = [dense[0]];
    let carry = 0;
    for (let i = 1; i < dense.length; i++) {
      const a = dense[i - 1], b = dense[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (carry + STEP <= length) {
        carry += STEP;
        samples.push(a.map((v, n) => v + (b[n] - v) * carry / length));
      }
      carry -= length;
    }

    const count = samples.length;
    const half = wide.matches ? Math.min(54, width * .036) : 25;
    const next = {
      count,
      x: new Float32Array(count), y: new Float32Array(count),
      nx: new Float32Array(count), ny: new Float32Array(count),
      half: new Float32Array(count), light: new Float32Array(count),
      twist: new Float32Array(count), key: new Float32Array(count),
    };
    const turn = wide.matches ? .0062 : .0098;
    let lowest = -Infinity;
    const reached = samples.map(([, y]) => lowest = Math.max(lowest, y));
    for (let i = 0; i < count; i++) {
      const before = samples[Math.max(0, i - 2)], after = samples[Math.min(count - 1, i + 2)];
      const dx = after[0] - before[0], dy = after[1] - before[1], d = Math.hypot(dx, dy) || 1;
      const s = i * STEP;
      next.x[i] = samples[i][0];
      next.y[i] = samples[i][1];
      next.nx[i] = -dy / d;
      next.ny[i] = dx / d;
      next.half[i] = half * samples[i][2];
      next.light[i] = samples[i][3] * smooth(i / 44);
      next.twist[i] = s * turn + .7 * Math.sin(s * .0023);
      // Scroll position that brings the tip here. Averaging turns the level
      // passes into steady travel; it never decreases along the ribbon.
      let sum = 0;
      for (let k = -28; k <= 28; k += 4) sum += reached[Math.min(count - 1, Math.max(0, i + k))];
      next.key[i] = sum / 15;
    }
    const ratio = path ? head / path.count : 0;
    path = next;
    head = ratio * count;
    contact.style.setProperty('--arrival', next.x[count - 1] + 'px');

    // Mobile toolbars resize the viewport constantly; only grow the canvas for real changes.
    const height = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, wide.matches ? 1.5 : 2);
    if (canvas.width !== Math.round(width * scale) || height > viewHeight + 120 || height < viewHeight - 160 || scale !== density) {
      density = scale;
      viewHeight = height;
      margin = wide.matches ? 240 : 320;
      canvasHeight = viewHeight + 2 * margin;
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(canvasHeight * density);
      canvas.style.width = width + 'px';
      canvas.style.height = canvasHeight + 'px';
    }
    dirty = true;
  }

  const motes = Array.from({ length: 110 }, () => ({
    at: Math.random(), side: (Math.random() - .5) * 5, size: .5 + Math.random() ** 3 * 1.5,
    beat: Math.random() * 6.3,
  }));

  function indexAt(front) {
    let low = 0, high = path.count - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (path.key[mid] < front) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  function advance(elapsed) {
    const top = scrollY - roomTop;
    const end = path.count - 1;
    if (reduced.matches) head = end;
    else {
      const target = indexAt(top + innerHeight * .74);
      // Skip travel nobody can see after an anchor jump, in either direction.
      head = Math.min(Math.max(head, indexAt(top - 260)), Math.max(target, indexAt(top + innerHeight + 260)));
      const limit = elapsed * .36;
      head += Math.min(limit, Math.max(-limit * 2, (target - head) * (1 - Math.exp(-elapsed * .0042))));
      if (Math.abs(target - head) > .4) dirty = true;
    }
    const arrived = head >= end - 3;
    if (arrived !== connected) {
      connected = arrived;
      contact.classList.toggle('is-connected', arrived);
    }
  }

  function draw(time) {
    // The canvas sits in the document and scrolls with it, so the ribbon stays
    // registered to the cards between frames.
    const offset = Math.round(scrollY - roomTop - margin);
    canvas.style.transform = `translateY(${offset}px)`;
    ctx.setTransform(density, 0, 0, density, 0, -offset * density);
    ctx.clearRect(0, offset, width, canvasHeight);
    ctx.globalCompositeOperation = 'lighter';

    const { x, y, nx, ny, half, light, twist } = path;
    const tip = Math.floor(head);
    const strands = wide.matches ? 21 : 13;
    const batches = Array.from({ length: LEVELS * LAYERS }, () => []);
    const floor = offset + canvasHeight + 90, ceiling = offset - 90;
    const cursorX = pointerX, cursorY = pointerY + scrollY - roomTop;
    const pulse = time * .16 % 2100;

    for (let start = 0; start < tip; start += CHUNK) {
      const stop = Math.min(tip, start + CHUNK);
      const mid = (start + stop) >> 1;
      if (y[mid] < ceiling || y[mid] > floor) continue;
      const near = push > .02 && Math.abs(y[mid] - cursorY) < 260 && Math.abs(x[mid] - cursorX) < 260;
      const angle = twist[mid] + time * .00022;
      const beam = Math.exp(-((((mid * STEP - pulse) % 2100 + 2100) % 2100 / 170) ** 2));
      const glow = light[mid] * (.45 + .55 * smooth((head - mid) / 10));
      for (let strand = 0; strand < strands; strand++) {
        const u = strand / (strands - 1) * 2 - 1;
        const facing = Math.max(0, Math.cos(angle * 2 - u * 1.15 - .6)) ** 5;
        const edge = Math.abs(u) > .93 ? .2 : 0;
        const grain = .1 * Math.sin(strand * 12.9898);
        const value = (.27 + grain + edge + .6 * facing + .3 * beam) * glow;
        const level = Math.min(LEVELS - 1, Math.max(0, Math.round(value * (LEVELS - 1))));
        if (value < .025) continue;
        const line = [];
        // Offset alternate strands so no brightness step lines up across the ribbon.
        const from = Math.max(0, start - strand % 2), to = stop === tip ? tip : stop - strand % 2;
        for (let i = from; i <= to; i++) {
          const a = twist[i] + time * .00022;
          const spread = half[i] * smooth((head - i) / 40);
          const shift = spread * (u * Math.cos(a) + .36 * (1 - u * u) * Math.sin(a))
            + spread * .035 * Math.sin(i * .21 + strand * 1.7);
          let px = x[i] + nx[i] * shift, py = y[i] + ny[i] * shift;
          if (near) {
            const dx = px - cursorX, dy = py - cursorY, d = Math.hypot(dx, dy) || 1;
            const force = push * 34 * Math.exp(-((d / 95) ** 2)) / d;
            px += dx * force;
            py += dy * force;
          }
          line.push(px, py);
        }
        batches[level * LAYERS + strand % LAYERS].push(line);
      }
    }

    ctx.lineJoin = 'round';
    batches.forEach((lines, key) => {
      if (!lines.length) return;
      const level = Math.floor(key / LAYERS);
      ctx.beginPath();
      for (const line of lines) {
        ctx.moveTo(line[0], line[1]);
        for (let i = 2; i < line.length; i += 2) ctx.lineTo(line[i], line[i + 1]);
      }
      // A satin plum body under the filaments.
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgb(120 30 80 / .03)';
      ctx.stroke();
      ctx.lineWidth = level > LEVELS * .62 ? 1.2 : .85;
      ctx.strokeStyle = palette[level];
      ctx.stroke();
    });

    ctx.fillStyle = '#ffdf9c';
    for (const { at, side, size, beat } of motes) {
      const i = Math.floor(at * (path.count - 1));
      if (i > tip - 8 || y[i] < ceiling || y[i] > floor) continue;
      const drift = side * half[i] * .5 + 7 * Math.sin(time * .0005 + beat);
      ctx.globalAlpha = light[i] * (.4 + .35 * Math.sin(time * .0015 + beat));
      ctx.beginPath();
      ctx.arc(x[i] + nx[i] * drift, y[i] + ny[i] * drift, size, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The tip: the same brass diamond that marks the page's labels.
    if (tip > 6 && !reduced.matches) {
      const px = x[tip], py = y[tip], fade = smooth(tip / 40);
      const swell = 1 + .08 * Math.sin(time * .004);
      ctx.globalAlpha = fade;
      ctx.drawImage(spark, px - 84 * swell, py - 84 * swell, 168 * swell, 168 * swell);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.moveTo(px, py - 5.5);
      ctx.lineTo(px + 4.5, py);
      ctx.lineTo(px, py + 5.5);
      ctx.lineTo(px - 4.5, py);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function tick(time) {
    frame = null;
    if (!visible || document.hidden || forced.matches) return;
    const elapsed = Math.min(64, time - last || 16);
    last = time;
    advance(elapsed);
    const wanted = pointer.matches && time - pointerAt < 900 ? 1 : 0;
    push += (wanted - push) * (1 - Math.exp(-elapsed * .006));
    if (push > .02) dirty = true;
    // Full rate while something is being moved; 30 fps for the idle shimmer.
    if (dirty || (!reduced.matches && time - drawn > 1000 / 30 - 2)) {
      dirty = false;
      drawn = time;
      draw(reduced.matches ? 0 : time);
      advance(0);
    }
    if (!reduced.matches) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function refresh() {
    dirty = true;
    request();
  }

  let rebuild;
  function remeasure() {
    if (rebuild) return;
    rebuild = requestAnimationFrame(() => {
      rebuild = null;
      build();
      request();
    });
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refresh();
  }, { rootMargin: '120px 0px' }).observe(room);
  new ResizeObserver(remeasure).observe(main);
  addEventListener('resize', remeasure);
  addEventListener('scroll', refresh, { passive: true });
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerAt = performance.now();
  }, { passive: true });
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  forced.addEventListener('change', refresh);
  document.fonts.ready.then(remeasure);
  build();
})();
