type Point = [number, number, number];
const { sin, cos, floor, round, hypot, PI } = Math;
const tau = PI * 2;
function fade(a: number, b: number, x: number) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export function districts(x: number, y: number, z: number) {
  const weights = [0, 0, 0, 0, 0, fade(-52, -210, y), fade(190, 350, y)];
  const i = floor(x / 720),
    j = floor(z / 720);
  const dx = fade(0.28, 0.72, x / 720 - i),
    dz = fade(0.28, 0.72, z / 720 - j);
  for (let a = 0; a <= 1; a++) {
    for (let b = 0; b <= 1; b++) {
      const zone = ((((i + a) * 2 + j + b) % 5) + 5) % 5;
      weights[zone] +=
        (a ? dx : 1 - dx) * (b ? dz : 1 - dz) * (1 - weights[5] - weights[6]);
    }
  }
  return weights;
}

// Thin lines and glyphs use the same camera and palette as the particle field.
export function scenery() {
  const lines = new Float32Array(65536),
    points = new Float32Array(32768);
  let l = 0,
    p = 0;
  function line(a: Point, b: Point, ink: number) {
    if (ink <= 0.005) return;
    for (const v of [a, b]) {
      lines[l++] = v[0];
      lines[l++] = v[1];
      lines[l++] = v[2];
      lines[l++] = ink;
    }
  }
  function glyph(x: number, y: number, z: number, ink: number) {
    points[p++] = x;
    points[p++] = y;
    points[p++] = z;
    points[p++] = ink;
  }
  function trace(n: number, at: (u: number) => Point, ink: number) {
    let a = at(0);
    for (let i = 1; i <= n; i++) {
      const b = at(i / n);
      line(a, b, ink);
      a = b;
    }
  }

  // World-space samples survive a turn, a stop and a sector boundary.
  const wake: { pos: Point; t: number }[] = [];
  function frame(x: number, y: number, z: number, t: number, boost: number) {
    l = p = 0;
    const zones = districts(x, y, z);
    const [central, transit, industrial, digital, , below, sky] = zones;
    const level = round((y - 60) / 240) * 240;
    const wet =
      fade(
        0.35,
        1.18,
        sin(x * 0.008 + t * 0.077) + sin(z * 0.013 - t * 0.044),
      ) *
      (1 - 0.75 * sky);
    const gravity = fade(
      0.92,
      0.99,
      sin(t * 0.137 + x * 0.0019 - z * 0.0012 - 2.8),
    );
    const pulse = t % 27;
    const lightning = wet * fade(0, 0.18, pulse) * fade(1.2, 0.2, pulse);
    if (lightning > 0) {
      const bx = round((x - 75) / 360) * 360 + 75 - x,
        bz = round((z - 141) / 360) * 360 + 141 - z;
      const bolt = (u: number): Point => [
        bx + sin(u * 30) * 3 + sin(u * 17) * 9,
        level + 180 - y - u * 151,
        bz + cos(37 * u) * 6,
      ];
      trace(26, bolt, lightning * 0.65);
      trace(
        12,
        (u) => {
          const [a, b, c] = bolt(0.38 + u * 0.4);
          return [a + 27 * u, b, c - 12 * u];
        },
        lightning * 0.39,
      );
    }

    // Each carriage follows the same curved rails at a different distance.
    let trainDistance = Infinity,
      trainBearing = 0;
    function railway(cross: boolean, lane: number, strength: number) {
      const h = (cross ? 53 : 92) - y;
      const vertical = h - round(h / 240) * 240;
      strength *= fade(120, 80, Math.abs(vertical));
      if (strength < 0.01) return;
      const origin = cross ? x : z;
      const side = lane - (cross ? z : x);
      if (Math.abs(side) > 206) return;
      const dir = cross ? 1 : -1;

      function track(s: number, offset = 0, up = 0): Point {
        const u = s - origin,
          v = side + 11 * sin(s * 0.018) + offset;
        const height = vertical + 5 * cos(s * 0.014) + up;
        return cross ? [u, height, v] : [v, height, u];
      }
      for (const offset of [-2, 2]) {
        trace(
          44,
          (u) => track(origin + 440 * u - 220, offset),
          0.36 * strength,
        );
      }
      for (let s = round(origin / 9) * 9 - 216; s <= origin + 216; s += 9) {
        line(track(s, -2), track(s, 2), 0.2 * strength);
        if (s % 54 === 0) line(track(s), track(s, 0, -94), 0.2 * strength);
      }
      const gate = round((origin - 112) / 396) * 396 + 112;
      const vanish =
        fade(198, 152, Math.abs(gate - origin)) *
        (central + digital + transit) *
        fade(0.58, 0.94, sin(0.21 * t + lane * 0.3 - 1.8));
      if (vanish > 0.02 && Math.abs(gate - origin) < 190) {
        for (let i = 0; i < 240; i++) {
          const [a, b, c] = track(
            gate + sin(i * 31) * 2,
            7 * sin(i * 7),
            ((((i * 3.13 - t * 11) % 24) + 24) % 24) - 9,
          );
          glyph(a, b, c, vanish * (0.3 + 0.45 * cos(i) ** 2));
        }
      }
      const head = dir * t * 24 + lane * 0.8 + 22;
      const near = head + 396 * round((origin - head) / 396);
      for (let j = -1; j <= 1; j++) {
        for (let i = 0; i < 6; i++) {
          const s = near + j * 396 - dir * (i * 9.6);
          if (Math.abs(s - origin) > 206) continue;
          const a = strength * (1 - vanish * fade(-5, 5, (s - gate) * dir));
          const [tx, ty, tz] = track(s);
          const dist = hypot(tx, ty, tz);
          if (a > 0.01 && dist / a < trainDistance) {
            trainDistance = dist / a;
            trainBearing = Math.atan2(tx, tz);
          }
          for (const w of [-1.75, 1.75]) {
            for (const dy of [0.48, 3.8]) {
              line(track(s - 4.5, w, dy), track(s + 4.5, w, dy), a * 0.69);
              line(
                track(s + w * dir * 2.57, -1.75, dy),
                track(s + w * dir * 2.57, 1.75, dy),
                a * 0.49,
              );
            }
            for (const sign of [-1, 1])
              line(
                track(s + 4.5 * sign, w, 0.48),
                track(s + 4.5 * sign, w, 3.8),
                0.6 * a,
              );
            for (let k = -3; k <= 3; k += 2)
              line(
                track(s + k - 0.68, w, 2.45),
                track(s + k + 0.68, w, 2.45),
                a * 0.96,
              );
          }
        }
      }
    }
    const rail =
      0.68 * central +
      transit +
      0.48 * industrial +
      0.58 * digital +
      0.75 * below;
    const lane = round((z - 90) / 240) * 240 + 90;
    railway(true, lane, rail);
    railway(true, lane + (z > lane ? 240 : -240), rail);
    for (let i = -1; i <= 1; i++)
      railway(false, (round(x / 120) + i) * 120, transit + 0.32 * industrial);

    if (below > 0.01) {
      const cx = round(x / 120) * 120 - x,
        cy = round((y - 72) / 240) * 240 + 72 - y;
      const tunnel =
        below * fade(60, 38, Math.abs(cx)) * fade(120, 88, Math.abs(cy));
      const tube = (u: number, s: number): Point => [
        cx + 27 * sin(tau * u),
        cy + 24 * cos(tau * u),
        s,
      ];
      for (let i = -13; i <= 13; i++)
        trace(16, (u) => tube(u, 16 * (i + round(z / 16)) - z), tunnel * 0.51);
      for (let i = 0; i < 12; i++)
        trace(16, (u) => tube(i / 12, u * 416 - 208), tunnel * 0.42);
    }

    // A tilted gyroscope passing through the upper air.
    const orbit =
      sky * 0.84 + (1 - sky) * fade(0.8, 0.97, sin(t * 0.091 - 2.7));
    if (orbit > 0.01) {
      const cx = round(x / 360) * 360 - x,
        cy = round((y - 144) / 240) * 240 + 144 - y,
        cz = round((z - 90) / 360) * 360 + 90 - z;
      const visibility =
        orbit *
        fade(180, 132, Math.max(Math.abs(cx), Math.abs(cz))) *
        fade(120, 90, Math.abs(cy));
      for (let i = 0; i < 3; i++) {
        const angle = t * 0.18 + i * 1.03;
        const ring = (u: number, r: number): Point => [
          cx + r * cos(u * tau),
          cy + r * sin(u * tau) * sin(angle),
          cz + r * sin(u * tau) * cos(angle),
        ];
        for (const r of [63, 65])
          trace(96, (u) => ring(u, r - i * 6), visibility * 0.51);
        for (let j = 0; j < 36; j++) {
          const u = j / 36 + t * 0.017;
          line(ring(u, 63 - i * 6), ring(u, 68 - i * 6), visibility * 0.56);
        }
      }
    }

    // Elliptical ribs follow a travelling sine wave from snout to flukes.
    let whaleCenter = [0, 0, 0, 0];
    const age = (t % 64) - 12;
    if (age > 0 && age < 24) {
      const offset = x - 12 * (age - 12);
      const cx = round(offset / 420) * 420 - offset,
        cy = round((y - 95) / 240) * 240 + 95 - y,
        cz = round((z - 112) / 420) * 420 + 112 - z;
      const a =
        fade(120, 88, Math.abs(cy)) *
        fade(0, 4, age) *
        fade(24, 20, age) *
        fade(192, 135, hypot(cx, cy, cz)) *
        fade(9, 55, hypot(cx, cy, cz));
      whaleCenter = [cx, cy, cz, a];
      function whale(u: number, v: number, wing = 0, drop = 0): Point {
        const radius =
          15 * Math.max(0, 1 - (2 * u - 1) ** 2) ** 0.39 * (1.14 - u);
        return [
          cx + 41 - u * 82,
          cy + cos(v * tau) * radius + u * u * 9 * sin(t * 1.65 - 7 * u) + drop,
          cz + sin(v * tau) * radius * 1.16 + wing + 6 * sin(t * 0.5 - 3 * u),
        ];
      }
      for (let i = 0; i < 12; i++)
        trace(26, (u) => whale(u, i / 12), a * (i % 6 === 0 ? 0.95 : 0.5));
      line(whale(0.56, 0), whale(0.64, 0, 0, 5), a);
      line(whale(0.64, 0, 0, 5), whale(0.66, 0), a);
      for (const side of [-1, 1])
        line(whale(0.12, side * 0.27), whale(0.14, side * 0.27), a);
      for (let i = 1; i < 20; i++) trace(20, (v) => whale(i / 20, v), a * 0.29);
      for (const side of [-1, 1]) {
        for (const u of [0.27, 0.97]) {
          const tail = u > 0.9;
          const fin = [
            whale(u, side * 0.25),
            whale(
              u + 0.15,
              side * 0.25,
              side * (tail ? 16 : 12),
              tail ? side * 8 : -15,
            ),
            whale(u + 0.12, side * 0.25, side * 5, tail ? side * 3 : -9),
            whale(u + 0.07, side * 0.25),
          ];
          trace(3, (v) => fin[round(v * 3)], a * 0.8);
        }
      }
    }

    if (boost > 0.58 && t !== wake.at(-1)?.t) wake.push({ pos: [x, y, z], t });
    while (wake.length && t - wake[0].t > 1.4) wake.shift();
    for (let i = 1; i < wake.length; i++) {
      const pos = wake[i].pos,
        prev = wake[i - 1].pos,
        age = t - wake[i].t;
      if (wake[i].t - wake[i - 1].t > 0.11) continue;
      const dx = pos[0] - prev[0],
        dy = pos[1] - prev[1],
        dz = pos[2] - prev[2];
      const yaw = Math.atan2(dx, dz),
        pitch = Math.atan2(dy, hypot(dx, dz));
      if (hypot(pos[0] - x, pos[1] - y, pos[2] - z) > 250) continue;
      const steps = Math.max(1, Math.ceil(hypot(dx, dy, dz) / 3));
      for (let k = 0; k < steps; k++)
        for (let j = 0; j < 5; j++) {
          const u = k / steps;
          const phase =
              (wake[i].t - u * (wake[i].t - wake[i - 1].t)) * 18 +
              (j * tau) / 5,
            radius = 3 + age * 13;
          const w = radius * sin(phase),
            h = radius * cos(phase);
          glyph(
            pos[0] - x - dx * u + w * cos(yaw) - h * sin(yaw) * sin(pitch),
            pos[1] - y - dy * u + h * cos(pitch),
            pos[2] - z - dz * u - w * sin(yaw) - h * cos(yaw) * sin(pitch),
            0.72 * fade(1.4, 0.1, age),
          );
        }
    }
    return {
      lines: lines.subarray(0, l),
      points: points.subarray(0, p),
      whaleCenter,
      zones,
      wet,
      gravity,
      lightning,
      trainDistance,
      trainBearing,
    };
  }
  return {
    frame,
    reset: () => {
      wake.length = 0;
    },
  };
}
