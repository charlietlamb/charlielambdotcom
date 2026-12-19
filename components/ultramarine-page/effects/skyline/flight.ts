import { isUltramarine } from "@/lib/ultramarine";
import { atlas, PERIOD } from "./city";
import { cross, foldMode } from "./fold";
import { scenery } from "./scenery";
import { fragment, vertex } from "./shaders";
import { ambience } from "./sound";
import { screen, worlds } from "./variations";

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export async function prepare(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) throw Error("WebGL 2 unavailable");
  const [background, city] = await Promise.all([
    link(gl, screen, worlds),
    link(gl, vertex, fragment),
  ]);
  return () => fly(canvas, gl, city, background);
}

async function link(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram();
  for (const source of [vert, frag]) {
    const shader = gl.createShader(
      source === vert ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER,
    );
    if (!shader) throw Error("Shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  while (
    parallel &&
    !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
  )
    await new Promise(requestAnimationFrame);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "");
  return program;
}

function fly(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  background: WebGLProgram,
) {
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const location = (name: string) => gl.getUniformLocation(background, name);
  const viewSize = location("resolution"),
    angle = location("look"),
    eye = location("eye"),
    sceneTime = location("time"),
    room = location("room"),
    variation = location("mode"),
    surgeLevel = location("boost");
  const world = scenery();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  const lots = new Float32Array(128 * 3);
  const camera = uniform("camera"),
    centers = uniform("lots[0]"),
    count = uniform("lotCount"),
    zones = uniform("zones"),
    outskirts = uniform("outskirts"),
    whale = uniform("whale"),
    weather = uniform("weather"),
    recent = uniform("recent[0]"),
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
  let space = 0,
    mode = 0,
    tapped = -Infinity;
  let stillTheme: boolean | undefined;
  function resetView() {
    const vault = mode === foldMode;
    space = vault ? 2 : 0;
    x = vault ? -1.55 : 0;
    y = vault ? 73.45 : 72;
    z = vault ? -23.75 : 0;
    yaw = pitch = 0;
  }
  function select(next: number) {
    if (mode === next) return;
    mode = next;
    resetView();
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL program binding
    gl.useProgram(next ? background : program);
    if (next) gl.uniform1i(variation, next);
    stillTheme = undefined;
  }
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType !== "touch" || e.pointerId !== pointer || held > 0.24)
        return;
      if (e.timeStamp - tapped < 320) {
        select(mode === foldMode ? 1 : mode === 0 ? foldMode : (mode + 1) % 10);
        tapped = -Infinity;
      } else tapped = e.timeStamp;
    },
    { signal },
  );
  let sound: ReturnType<typeof ambience> | undefined;
  function silence() {
    sound?.stop();
    sound = undefined;
  }
  function toggleSound() {
    stillTheme = undefined;
    if (sound) silence();
    else if (typeof AudioContext !== "undefined") sound = ambience();
  }
  canvas.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 2) pointer = undefined;
    },
    { signal, passive: true },
  );
  canvas.addEventListener(
    "touchend",
    (e) => {
      if (e.touches.length + e.changedTouches.length === 2) toggleSound();
    },
    { signal, passive: true },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) silence();
    },
    { signal },
  );
  window.addEventListener("blur", silence, { signal });
  function clear() {
    stillTheme = undefined;
    keys.clear();
    path.fill(0);
    sampled = -1;
    world.reset();
    pointer = undefined;
    held = speed = boost = rush = gear = 0;
    if (mode) return;
    gl.uniform1f(launch, 0);
    gl.uniform2f(cursor, 0, 0);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !isUltramarine() ||
        !canvas.offsetWidth ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return;
      if (/^Digit[0-9]$/.test(e.code)) select(Number(e.code.at(-1)));
      if (e.code === "KeyF") select(foldMode);
      if (e.code === "KeyM" && !e.repeat) toggleSound();
      if (e.code === "KeyR") {
        clear();
        resetView();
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
      if (!mode && !reduced.matches)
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
  canvas.addEventListener(
    "pointerleave",
    () => {
      if (!mode) gl.uniform2f(cursor, 0, 0);
    },
    { signal },
  );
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
  const path = new Float32Array(4 * 8);
  let sampled = -1;
  let trailIndex = 0;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const dt = clamp((now - previous) / 1000, 0, 0.05);
    previous = now;
    if (!canvas.offsetWidth || document.hidden) return clear();
    sampleTime += dt;
    if (!reduced.matches && ++samples === 30) {
      if (sampleTime > 0.61) spacing = Math.min(8, spacing * 2);
      samples = sampleTime = 0;
    }
    const target = !mode || spacing === 2 ? 800 : spacing === 1 ? 1040 : 540;
    const pixel = Math.max(1, Math.round(canvas.clientWidth / target));
    const width = Math.ceil(canvas.clientWidth / pixel),
      height = Math.ceil(canvas.clientHeight / pixel);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      stillTheme = undefined;
    }
    const white = !document.documentElement.classList.contains("dark");
    if (
      reduced.matches &&
      !keys.size &&
      pointer === undefined &&
      Math.abs(speed) < 0.0001
    ) {
      if (stillTheme === white) return;
      stillTheme = white;
    } else stillTheme = undefined;
    yaw += axis("ArrowRight", "ArrowLeft") * dt * 2.45;
    pitch = clamp(pitch + axis("ArrowUp", "ArrowDown") * dt * 1.9, -1.45, 1.45);
    held = pointer === undefined ? 0 : held + dt;
    const shift = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const thrust = axis("KeyW", "KeyS") || Number(pointer !== undefined);
    const strafe = axis("KeyD", "KeyA");
    const climb = axis("KeyE", "KeyQ");
    const moving = thrust || strafe || climb;
    const nextGear = moving ? (shift ? 2 : 1) : 0;
    if (!mode && nextGear > gear && !reduced.matches)
      gl.uniform1f(launch, elapsed);
    gear = nextGear;
    const surge = shift && moving ? 1 : clamp((held - 0.3) * 0.36, 0, 0.42);
    boost += (surge - boost) * (1 - Math.exp(-dt * (shift ? 22 : 13)));
    speed += (thrust - speed) * (1 - Math.exp(-dt * (shift ? 24 : 15)));
    const pace = 112 + boost * (680 - 112);
    const step = dt * pace * (mode === foldMode ? 0.045 : 1);
    const ox = x,
      oy = y,
      oz = z;
    const forward = speed * Math.cos(pitch);
    x += step * (forward * Math.sin(yaw) + strafe * Math.cos(yaw));
    z += step * (forward * Math.cos(yaw) - strafe * Math.sin(yaw));
    y += step * (speed * Math.sin(pitch) + climb);
    if (mode === foldMode) {
      if (moving || speed)
        space = cross(space, [ox, oy - 72, oz], [x, y - 72, z]);
      gl.uniform1i(room, space);
    }
    rush += (Number(!!moving) - rush) * (1 - Math.exp(-dt * 10));
    const streaks = reduced.matches ? 0 : rush * 0.32 + boost * 0.68;
    if (!reduced.matches) elapsed += dt * (1 + streaks * 0.65);
    if (mode !== 0) {
      gl.uniform2f(viewSize, width, height);
      gl.uniform2f(angle, yaw, pitch);
      gl.uniform3f(eye, x, y - 72, z);
      gl.uniform1f(sceneTime, elapsed);
      gl.uniform1f(surgeLevel, streaks);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sound?.update(y, streaks, Infinity, 0);
      return;
    }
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
    const scene = world.frame(x, y, z, elapsed, streaks);
    sound?.update(y, streaks, scene.trainDistance, scene.trainBearing - yaw);
    gl.uniform4fv(zones, scene.zones.slice(0, 4));
    gl.uniform3fv(outskirts, scene.zones.slice(4));
    gl.uniform4fv(whale, scene.whaleCenter);
    gl.uniform3f(weather, scene.wet, scene.gravity, scene.lightning);
    if (elapsed - sampled > 0.1) {
      path.set([x, y, z, elapsed + 1], trailIndex * 4);
      trailIndex = (trailIndex + 1) % 8;
      sampled = elapsed;
    }
    gl.uniform4fv(recent, path);
    // Cull entire city blocks once for all five detail passes. Leave room for
    // overhanging bridges, folded roofs and swarms crossing the block boundary.
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw),
      tilt = Math.sin(pitch),
      level = Math.cos(pitch);
    const wrap = (n: number) => n - PERIOD * Math.floor(n / PERIOD + 0.5);
    let visible = 0;
    for (let i = 0; i < 128; i++) {
      const dx = wrap(((i % 8) - 3.5) * 60 - x),
        dy = wrap(60 + (i >> 6) * 240 - y),
        dz = wrap((((i >> 3) % 8) - 3) * 60 - z);
      if (dx * dx + dy * dy + dz * dz > 228 * 228) continue;
      const depth =
        level * (dx * sin + dz * cos) + dy * tilt + 90 + Math.abs(tilt) * 165;
      if (
        depth < 0 ||
        (Math.abs(dx * cos - dz * sin) - 87) * focal > depth * width
      )
        continue;
      lots[visible++] = dx;
      lots[visible++] = dy;
      lots[visible++] = dz;
    }
    gl.uniform3fv(centers, lots, 0, visible);
    visible /= 3;
    gl.uniform1i(count, visible);
    gl.uniform1i(light, Number(white));
    gl.clearColor(white ? 1 : 18 / 255, white ? 1 : 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(stride, spacing);
    gl.uniform1i(pass, 0);
    gl.drawArraysInstanced(gl.POINTS, 0, (320 * 64) / spacing, 19);
    gl.uniform1i(pass, 1);
    gl.drawArraysInstanced(gl.LINES, 0, 162, visible * (spacing < 4 ? 3 : 1));
    gl.uniform1i(pass, 2);
    gl.drawArraysInstanced(gl.LINES, 0, 48, 128 * 6);
    gl.uniform1i(pass, 3);
    gl.drawArraysInstanced(
      gl.POINTS,
      0,
      scene.zones[3] > 0.01 ? 96 : 24,
      visible,
    );
    if (streaks < 0.9) {
      gl.uniform1i(pass, 4);
      gl.drawArrays(gl.LINES, 0, 32 * visible * 10);
    }
    gl.uniform1i(pass, 7);
    gl.drawArrays(gl.LINES, 0, visible * 128);
    gl.uniform1i(pass, 8);
    gl.drawArrays(gl.POINTS, 0, visible * 80);
    gl.enableVertexAttribArray(1);
    gl.uniform1i(pass, 5);
    gl.bufferData(gl.ARRAY_BUFFER, scene.lines, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.LINES, 0, scene.lines.length / 4);
    if (scene.points.length) {
      gl.uniform1i(pass, 6);
      gl.bufferData(gl.ARRAY_BUFFER, scene.points, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, scene.points.length / 4);
    }
    gl.disableVertexAttribArray(1);
  }
  select(foldMode);
  clear();
  draw(previous);
  canvas.dataset.ready = "";
  return () => {
    delete canvas.dataset.ready;
    silence();
    events.abort();
    cancelAnimationFrame(frame);
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
  };
}
