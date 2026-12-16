import { atlas, PERIOD } from "./city";
import { fragment, vertex } from "./shaders";

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export function fly(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const source of [vertex, fragment]) {
    const shader = gl.createShader(
      source === vertex ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER,
    );
    if (!shader) throw Error("Shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) ?? "");
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "");
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const camera = uniform("camera"),
    sector = uniform("sector"),
    velocity = uniform("velocity"),
    look = uniform("look"),
    lens = uniform("lens"),
    time = uniform("time"),
    launch = uniform("launch"),
    light = uniform("light"),
    pass = uniform("passId"),
    stride = uniform("stride"),
    cursor = uniform("cursor"),
    resolution = uniform("resolution"),
    warp = uniform("boost");

  const keys = new Set<string>();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  let x = 0,
    y = 72,
    z = 0,
    yaw = 0,
    pitch = 0,
    speed = 0,
    boost = 0,
    gear = 0;
  let pointer: number | undefined,
    lastX = 0,
    lastY = 0,
    held = 0;
  function clear() {
    keys.clear();
    pointer = undefined;
    held = speed = boost = rush = gear = 0;
    gl.uniform1f(launch, 0);
    gl.uniform2f(cursor, 0, 0);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (!canvas.offsetWidth || e.metaKey || e.altKey || e.ctrlKey) return;
      if (e.code === "KeyR") {
        clear();
        x = z = yaw = pitch = 0;
        y = 72;
      }
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.add(e.code);
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  window.addEventListener("blur", clear, { signal });
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      pointer = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!reduced.matches)
        gl.uniform2f(
          cursor,
          (e.clientX * canvas.width) / canvas.clientWidth,
          ((canvas.clientHeight - e.clientY) * canvas.height) /
            canvas.clientHeight,
        );
      if (e.pointerId !== pointer) return;
      const sensitivity = 3 / Math.min(canvas.clientWidth, canvas.clientHeight);
      yaw += (e.clientX - lastX) * sensitivity;
      pitch -= (e.clientY - lastY) * sensitivity;
      lastX = e.clientX;
      lastY = e.clientY;
    },
    { signal },
  );
  canvas.addEventListener("pointerleave", () => gl.uniform2f(cursor, 0, 0), {
    signal,
  });
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      pointer = undefined;
    },
    { signal },
  );
  const axis = (a: string, b: string) =>
    Number(keys.has(a)) - Number(keys.has(b));
  let frame = 0,
    spacing = 1,
    samples = 0,
    sampleTime = 0,
    rush = 0,
    previous = performance.now(),
    elapsed = 0;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const dt = clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    if (!canvas.offsetWidth || document.hidden) return clear();
    sampleTime += dt;
    if (++samples === 36) {
      if (sampleTime > 1.2) spacing = 2;
      samples = sampleTime = 0;
    }
    const pixel = Math.max(1, Math.round(canvas.clientWidth / 800));
    const width = Math.ceil(canvas.clientWidth / pixel),
      height = Math.ceil(canvas.clientHeight / pixel);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    yaw += axis("ArrowRight", "ArrowLeft") * dt * 2.45;
    pitch = clamp(pitch + axis("ArrowUp", "ArrowDown") * dt * 1.9, -1.45, 1.45);
    held = pointer === undefined ? 0 : held + dt;
    const shift = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const thrust = axis("KeyW", "KeyS") || Number(pointer !== undefined);
    const strafe = axis("KeyD", "KeyA");
    const climb = axis("KeyE", "KeyQ");
    const moving = thrust || strafe || climb;
    const nextGear = moving ? (shift ? 2 : 1) : 0;
    if (nextGear > gear && !reduced.matches) gl.uniform1f(launch, elapsed);
    gear = nextGear;
    const surge = shift && moving ? 1 : clamp((held - 0.3) * 0.36, 0, 0.42);
    boost += (surge - boost) * (1 - Math.exp(-dt * (shift ? 22 : 13)));
    speed += (thrust - speed) * (1 - Math.exp(-dt * (shift ? 24 : 15)));
    const pace = 112 + boost * (680 - 112);
    const step = dt * pace;
    const forward = speed * Math.cos(pitch);
    x += step * (forward * Math.sin(yaw) + strafe * Math.cos(yaw));
    z += step * (forward * Math.cos(yaw) - strafe * Math.sin(yaw));
    y += step * (speed * Math.sin(pitch) + climb);
    rush += (Number(!!moving) - rush) * (1 - Math.exp(-dt * 10));
    const streaks = reduced.matches ? 0 : rush * 0.32 + boost * 0.68;
    if (!reduced.matches) elapsed += dt * (1 + streaks * 0.65);
    const focal = Math.min(1.53 * height, 1.58 * width) / (1 + streaks * 0.43);
    gl.uniform2f(resolution, width, height);
    gl.uniform2f(lens, focal / width, focal / height);
    const sx = Math.round(x / PERIOD),
      sy = Math.round(y / PERIOD),
      sz = Math.round(z / PERIOD);
    gl.uniform3f(sector, sx, sy, sz);
    gl.uniform3f(camera, x - sx * PERIOD, y - sy * PERIOD, z - sz * PERIOD);
    const blur = reduced.matches ? 0 : pace;
    gl.uniform3f(
      velocity,
      strafe * blur,
      climb * Math.cos(pitch) * blur,
      (speed + climb * Math.sin(pitch)) * blur,
    );
    gl.uniform2f(look, yaw, pitch);
    gl.uniform1f(time, elapsed);
    gl.uniform1f(warp, streaks);
    const white = !document.documentElement.classList.contains("dark");
    gl.uniform1i(light, Number(white));
    gl.clearColor(white ? 1 : 18 / 255, white ? 1 : 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(stride, spacing);
    gl.uniform1i(pass, 0);
    gl.drawArraysInstanced(gl.POINTS, 0, (320 * 64) / spacing, 19);
    gl.uniform1i(pass, 1);
    gl.drawArraysInstanced(gl.LINES, 0, 162, 128 * 3);
    gl.uniform1i(pass, 2);
    gl.drawArraysInstanced(gl.LINES, 0, 48, 128 * 4);
    gl.uniform1i(pass, 3);
    gl.drawArraysInstanced(gl.POINTS, 0, 24, 128);
    if (streaks < 0.9) {
      gl.uniform1i(pass, 4);
      gl.drawArrays(gl.LINES, 0, 32 * 128 * 9);
    }
  }
  frame = requestAnimationFrame(draw);
  return () => {
    events.abort();
    cancelAnimationFrame(frame);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
}
