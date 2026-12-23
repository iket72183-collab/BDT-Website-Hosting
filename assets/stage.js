/*
 * Homepage lighting: moves the hero silk and tracks a mouse across the metal
 * artwork. Decoration only. If anything here is unavailable the still image and
 * the plain artwork remain.
 */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const forced = matchMedia("(forced-colors: active)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");

  // A light that follows the mouse over banners, plaques, posters and portrait.
  for (const piece of document.querySelectorAll(".product-banner, .ledger-media, .editorial-frame")) {
    let frame;
    piece.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || reduced.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const { left, top } = piece.getBoundingClientRect();
        piece.style.setProperty("--x", event.clientX - left + "px");
        piece.style.setProperty("--y", event.clientY - top + "px");
        piece.classList.add("lit");
      });
    });
    const dim = () => {
      cancelAnimationFrame(frame);
      piece.classList.remove("lit");
    };
    piece.addEventListener("pointerleave", dim);
    piece.addEventListener("pointercancel", dim);
  }

  const stage = document.querySelector(".hero-light");
  const hero = document.querySelector(".hero");
  const image = stage?.querySelector("img");
  if (!image || !("IntersectionObserver" in window)) return;

  const VERTEX = `
    attribute vec2 p;
    varying vec2 uv;
    void main() { uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  // Billow the photograph with two slow, crossing waves, then read its own
  // brightness as relief so a travelling light can catch the folds.
  const FRAGMENT = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D silk;
    uniform float time;
    uniform vec2 light;
    uniform float touch;
    float tone(vec2 q) { return dot(texture2D(silk, q).rgb, vec3(.34, .5, .16)); }
    void main() {
      vec2 edge = smoothstep(0., .1, uv) * smoothstep(0., .1, 1. - uv);
      float a = sin(uv.x * 5.2 + uv.y * 3.1 - time * .42 + 1.4 * sin(uv.y * 2.6 + time * .17));
      float b = sin(uv.y * 6.4 - uv.x * 2.3 + time * .34 + 1.2 * sin(uv.x * 3.4 - time * .21));
      vec2 away = uv - light;
      float near = exp(-dot(away, away) * 16.) * touch;
      vec2 q = uv + vec2(a * .0115 + b * .005, b * .016 + a * .006) * (.35 + .65 * edge.x * edge.y)
        - away * near * .07;
      q = clamp(q, .002, .998);
      vec3 cloth = texture2D(silk, q).rgb;
      const float e = .0035;
      vec2 slope = vec2(tone(q + vec2(e, 0.)) - tone(q - vec2(e, 0.)), tone(q + vec2(0., e * 2.)) - tone(q - vec2(0., e * 2.)));
      vec3 normal = normalize(vec3(-slope * 5.5, 1.));
      vec3 toward = normalize(vec3(light - uv, .38));
      float body = tone(q);
      float sheen = pow(max(dot(normal, normalize(toward + vec3(0., 0., 1.))), 0.), 26.);
      float reach = exp(-dot(away, away) * 3.2);
      float swell = .5 + .5 * sin(uv.x * 3. + uv.y * 2. - time * .5);
      cloth *= .84 + .3 * swell + .34 * reach;
      cloth += vec3(1., .8, .54) * sheen * reach * smoothstep(.05, .5, body) * .34;
      gl_FragColor = vec4(cloth, 1.);
    }`;

  let canvas, gl, uniforms, frame, visible = false, failed = false;
  let painted = 0, began = 0, touch = 0, wanted = 0;
  const light = [.5, .3], aim = [.5, .3];

  function start() {
    canvas = document.createElement("canvas");
    gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    uniforms = Object.fromEntries(["time", "light", "touch"].map((name) => [name, gl.getUniformLocation(program, name)]));
    canvas.addEventListener("webglcontextlost", fall);
    image.after(canvas);
    resize();
    return true;
  }

  // Return to the still image for the rest of the visit.
  function fall() {
    failed = true;
    cancelAnimationFrame(frame);
    frame = null;
    stage.classList.remove("is-live");
    canvas?.remove();
  }

  function resize() {
    if (!canvas?.isConnected) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5, 1600 / Math.max(1, canvas.clientWidth));
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }

  function paint(now) {
    frame = requestAnimationFrame(paint);
    // The cloth moves slowly; 30 fps is enough unless a mouse is stirring it.
    if (now - painted < (touch > .02 ? 0 : 31)) return;
    const elapsed = Math.min(64, now - painted);
    painted = now;
    began = began || now;
    const time = (now - began) / 1000;
    if (!wanted) {
      aim[0] = .5 + .42 * Math.sin(time * .23);
      aim[1] = .42 + .3 * Math.cos(time * .17);
    }
    const ease = 1 - Math.exp(-elapsed * .0032);
    light[0] += (aim[0] - light[0]) * ease;
    light[1] += (aim[1] - light[1]) * ease;
    touch += (wanted - touch) * ease;
    gl.uniform1f(uniforms.time, time);
    gl.uniform2f(uniforms.light, light[0], light[1]);
    gl.uniform1f(uniforms.touch, touch);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    stage.classList.add("is-live");
  }

  function sync() {
    const run = visible && !failed && !document.hidden && !reduced.matches && !forced.matches;
    if (!run) {
      cancelAnimationFrame(frame);
      frame = null;
      if (reduced.matches || forced.matches) stage.classList.remove("is-live");
      return;
    }
    if (frame) return;
    if (!canvas && !start()) return fall();
    resize();
    frame = requestAnimationFrame(paint);
  }

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || !fine.matches) return;
    const box = stage.getBoundingClientRect();
    aim[0] = (event.clientX - box.left) / box.width;
    aim[1] = (event.clientY - box.top) / box.height;
    wanted = 1;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { wanted = 0; });
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  forced.addEventListener("change", sync);

  // Wait for the page and artwork, so the logo and headline always paint first.
  const ready = () => image.decode().then(() => {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
  }).catch(() => {});
  if (document.readyState === "complete") ready();
  else addEventListener("load", ready, { once: true });
})();
