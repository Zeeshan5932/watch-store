// Draws a watch in 3D with WebGL. One unit is half the case. x goes right, y goes down, z comes to the visitor.
import type { Mark } from "./wrist.ts";

export type Look = { metal: boolean; strap: string; case: string };
/** wrist: half the wrist, for a watch worn on a photo. Then only the front of the strap is made. sun: where the light comes from. tone: colour of the light. */
export type WatchModel = { src: string; mark: Mark; square: boolean; look: Look; wrist?: number; sun?: [number, number, number]; tone?: [number, number, number] };
/** How many units fit in the height of the canvas. */
export const VIEW = 4.1;

const V0 = 0.86, V1 = 1.1, V2 = 1.55, PIVOT = 0.55, THIN = 0.085;
const METAL = 0, FACE = 1, STRAP = 2, UNDER = 3;

const VERTEX = `attribute vec3 p; attribute vec3 n; attribute vec3 t; uniform vec2 turn; uniform float wide; varying vec3 N; varying vec3 T; varying vec3 P;
vec3 spin(vec3 v) { float a = turn.y, b = turn.x; v = vec3(v.x * cos(a) + v.z * sin(a), v.y, v.z * cos(a) - v.x * sin(a)); return vec3(v.x, v.y * cos(b) - v.z * sin(b), v.y * sin(b) + v.z * cos(b)); }
void main() { N = spin(n); T = t; vec3 q = spin(p + vec3(0, 0, ${PIVOT})) - vec3(0, 0, ${PIVOT}); P = q; float w = (9. - q.z) / 9.;
  gl_Position = vec4(q.x * 2. / wide, -q.y * 2. / ${VIEW}, 3.333 * w - 3.033, w); }`;
const FRAGMENT = `precision highp float; varying vec3 N; varying vec3 T; varying vec3 P; uniform sampler2D face; uniform sampler2D band; uniform vec3 metal; uniform vec3 strap; uniform vec3 sun; uniform vec3 tone;
float box(vec3 r) { return smoothstep(.72, .93, dot(r, normalize(sun * vec3(1.4, .95, .9)))) + .55 * exp(-pow((r.x + sign(sun.x) * .62) * 6., 2.)) * smoothstep(-.5, .3, r.z); }
void main() { vec3 n = normalize(N), v = normalize(vec3(0., 0., 9.) - P), r = reflect(-v, n); float light = .5 + .5 * dot(n, normalize(sun)); vec3 c;
  if (T.z < .5) c = metal * (.24 + .72 * smoothstep(-.7, .9, r.y * sign(sun.y)) + .25 * light) + mix(metal, vec3(1.), .55) * box(r) * .5;
  else if (T.z < 1.5) c = texture2D(face, T.xy).rgb * (.72 + .32 * light) + vec3(1.) * box(r) * .13;
  else if (T.z < 2.5) c = texture2D(band, T.xy).rgb * (.38 + .7 * light) + vec3(1.) * box(r) * .06;
  else c = strap * (.2 + .5 * light);
  gl_FragColor = vec4(c * tone, 1.); }`;

/** Triangles for the whole watch. Each corner: place, direction, texture place, material. */
function shape(square: boolean, half: number, photo: boolean, wrist?: number) {
  const out: number[] = [], index: number[] = [];
  const corner = (p: number[], n: number[], u: number, v: number, m: number) => { out.push(...p, ...n, u, v, m); return out.length / 9 - 1; };
  const strip = (a: number[], b: number[]) => { for (let i = 0; i + 1 < a.length; i++) index.push(a[i], b[i], a[i + 1], a[i + 1], b[i], b[i + 1]); };

  // The outline of the case, with the direction it faces.
  const N = 144, line = Array.from({ length: N + 1 }, (_, i) => {
    const a = ((i % N) / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (!square) return [c, s, c, s];
    const r = 0.36;
    return [Math.sign(c) * (0.86 - r) * (Math.abs(c) > 1e-6 ? 1 : 0) + r * c, Math.sign(s) * (1 - r) * (Math.abs(s) > 1e-6 ? 1 : 0) + r * s, c, s];
  });
  const ring = (size: number, z: number, out2: number, forward: number, m = METAL) => line.map(([x, y, nx, ny]) => corner([x * size, y * size, z], [nx * out2, ny * out2, forward], (x * size + 1) / 2, (y * size + 1) / 2, m));
  const side: [number, number, number, number][] = [[0.8, -0.23, 0.5, -0.86], [0.96, -0.16, 0.7, -0.7], [1, -0.08, 1, 0], [1, 0.12, 1, 0], [0.985, 0.2, 0.75, 0.66], [0.97, 0.215, 0.5, 0.86]];
  for (let i = 0; i + 1 < side.length; i++) strip(ring(...side[i]), ring(...side[i + 1]));
  // Front, with the photo, and the back, slightly curved.
  const middle = corner([0, 0, 0.215], [0, 0, 1], 0.5, 0.5, FACE), edge = ring(0.97, 0.215, 0, 1, FACE);
  for (let i = 0; i < N; i++) index.push(middle, edge[i], edge[i + 1]);
  strip(ring(0.76, -0.235, 0.3, -0.95), ring(0.8, -0.23, 0.5, -0.86));
  const behind = corner([0, 0, -0.26], [0, 0, -1], 0, 0, METAL), last = ring(0.76, -0.235, 0.22, -0.97);
  for (let i = 0; i < N; i++) index.push(behind, last[i], last[i + 1]);

  // Crown on the right, with grooves.
  const from = square ? 0.85 : 0.99, G = 48, round = (x: number, r: number) => Array.from({ length: G + 1 }, (_, i) => { const a = (i / G) * Math.PI * 2, g = a + (i % 2 ? 0.5 : -0.5), k = r * (i % 2 ? 1 : 0.94); return corner([x, Math.cos(a) * k, Math.sin(a) * k], [0, Math.cos(g), Math.sin(g)], 0, 0, METAL); });
  strip(round(from, 0.125), round(from + 0.13, 0.125));
  const cap = corner([from + 0.14, 0, 0], [1, 0, 0], 0, 0, METAL), rim = Array.from({ length: G + 1 }, (_, i) => { const a = (i / G) * Math.PI * 2; return corner([from + 0.13, Math.cos(a) * 0.12, Math.sin(a) * 0.12], [0.8, Math.cos(a) * 0.6, Math.sin(a) * 0.6], 0, 0, METAL); });
  for (let i = 0; i < G; i++) index.push(cap, rim[i], rim[i + 1]);

  // The strap: a loop from under the case to the middle of the back, once down and once up.
  // Seen from the front, the edge of the wrist is further away and looks smaller, so the loop is made a little wider.
  const wide = wrist ? Math.max(1.02, wrist * 1.12) : 1.45, deep = 1.15, power = 2 / 2.4, half2 = (t: number) => [wide * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** power, deep * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** power];
  const first = Math.acos((V0 / wide) ** (1 / power)), end = wrist ? -0.25 : -Math.PI / 2, up = half2(first)[1], path: number[][] = [];
  let far = 0;
  for (let i = 0; i <= 1200; i++) { const [y, z] = half2(first - ((first - end) * i) / 1200), q = path[path.length - 1]; if (q) far += Math.hypot(y - q[0], z - up - q[1]); path.push([y, z - up, far]); }
  const points: number[][] = [path[0]];
  for (const q of path) if (q[2] - points[points.length - 1][2] >= 0.03) points.push(q);
  points[points.length - 1] = path[1200];
  for (const s of [1, -1]) {
    const rows: number[][] = Array.from({ length: 10 }, () => []);
    points.forEach(([y, z, d], i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ny = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      const w = half * (photo && d < 0.2 ? 1.12 : 1 - (0.16 * d) / far);
      // Beyond what the photo shows, the same piece of strap goes on, there and back.
      const m = V2 - V1, over = Math.max(0, V0 + d - V1) % (2 * m), v = V0 + d < V1 ? V0 + d : V1 + (over < m ? over : 2 * m - over);
      const put = (row: number, x: number, down: number, nx: number, n: number, mat: number) => rows[row].push(corner([x, s * (y - ny * down), z - nz * down], [nx, s * ny * n, nz * n], (x / (half * 1.15) + 1) / 4 + (s < 0 ? 0.5 : 0), (v - V0) / (V2 - V0), mat));
      put(0, -w, 0.02, -0.75, 0.66, STRAP); put(1, -w * 0.9, 0, 0, 1, STRAP); put(2, w * 0.9, 0, 0, 1, STRAP); put(3, w, 0.02, 0.75, 0.66, STRAP);
      put(4, w, 0.02, 1, 0, UNDER); put(5, w, THIN, 1, 0, UNDER); put(6, w, THIN, 0, -1, UNDER); put(7, -w, THIN, 0, -1, UNDER); put(8, -w, THIN, -1, 0, UNDER); put(9, -w, 0.02, -1, 0, UNDER);
    });
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 5], [6, 7], [8, 9]]) strip(rows[a], rows[b]);
  }
  return { corners: new Float32Array(out), index: new Uint16Array(index) };
}

/** The photo, turned so that 12 is on top and sized so that the case fills one unit. */
function lay(c: CanvasRenderingContext2D, img: HTMLImageElement, m: Mark) {
  c.scale(1, m.tall); c.rotate((m.turn * Math.PI) / 180); c.scale(1 / m.r, 1 / m.r); c.translate(-m.x, -m.y);
  c.drawImage(img, 0, 0, 1, img.naturalHeight / img.naturalWidth);
}
function pictures(img: HTMLImageElement, { mark, look, square }: WatchModel, half: number) {
  const make = () => { const e = document.createElement("canvas"); e.width = e.height = 1024; return e; };
  const face = make(), f = face.getContext("2d")!;
  f.fillStyle = look.case; f.fillRect(0, 0, 1024, 1024); f.setTransform(512, 0, 0, 512, 512, 512); lay(f, img, mark);
  const band = make(), b = band.getContext("2d")!, w = half * 1.15, long = V2 - V0;
  for (const s of [1, -1]) {
    b.save(); b.beginPath(); b.rect(s < 0 ? 512 : 0, 0, 512, 1024); b.clip();
    b.fillStyle = look.strap; b.fillRect(0, 0, 1024, 1024);
    b.translate(s < 0 ? 768 : 256, 0); b.scale(256 / w, 1024 / long); b.translate(0, -V0);
    if (mark.band) { b.scale(1, s); lay(b, img, mark); }
    else if (look.metal) {
      const step = (V2 - V1) / 4;
      for (let v = V1 - step * 3, i = 0; v < V2 + step; v += step, i++) {
        b.fillStyle = "rgb(0 0 0 / .5)"; b.fillRect(-w, v - 0.008, w * 2, 0.012); b.fillStyle = "rgb(255 255 255 / .3)"; b.fillRect(-w, v + 0.004, w * 2, 0.014);
        b.fillStyle = "rgb(0 0 0 / .35)"; for (const x of [-0.4, 0.4]) b.fillRect(x * half - 0.005, v, 0.01, step);
      }
    } else if (!square) {
      b.fillStyle = "rgb(255 255 255 / .5)";
      for (let v = V0; v < V2; v += 0.05) for (const x of [-0.84, 0.84]) b.fillRect(x * half - 0.008, v, 0.016, 0.03);
    }
    b.restore();
  }
  return [face, band];
}
const color = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Draws the watch at an angle in degrees. Null when the browser cannot do it, or when it is not needed any more: two drawers must never set up the same canvas. */
export async function watchDrawer(canvas: HTMLCanvasElement, model: WatchModel, stopped: () => boolean) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return null;
  const img = new Image();
  img.src = model.src;
  await img.decode();
  if (stopped() || gl.isContextLost()) return null;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); gl.deleteShader(s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.error("3D watch:", gl.getProgramInfoLog(program)); return null; }
  gl.useProgram(program);
  const half = model.mark.band || (model.square ? 0.62 : 0.52), buffers = [gl.createBuffer(), gl.createBuffer()];
  let count = 0;
  const fit = (wrist?: number) => {
    const { corners, index } = shape(model.square, half, model.mark.band > 0, wrist);
    count = index.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]); gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  };
  fit(model.wrist);
  ["p", "n", "t"].forEach((name, i) => { const at = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 36, i * 12); });
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const textures = pictures(img, model, half).map((c, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  });
  const u = (name: string) => gl.getUniformLocation(program, name), turn = u("turn"), wide = u("wide");
  gl.uniform1i(u("face"), 0); gl.uniform1i(u("band"), 1); gl.uniform3f(u("metal"), ...color(model.look.case)); gl.uniform3f(u("strap"), ...color(model.look.strap));
  gl.uniform3f(u("sun"), ...(model.sun ?? [-0.35, -0.65, 0.68])); gl.uniform3f(u("tone"), ...(model.tone ?? [1, 1, 1]));
  gl.enable(gl.DEPTH_TEST);
  return {
    /** Bends the strap for another wrist. */
    fit,
    draw(x: number, y: number) {
      const k = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(turn, (x * Math.PI) / 180, (y * Math.PI) / 180); gl.uniform1f(wide, (VIEW * w) / Math.max(1, h));
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    },
    free() { buffers.forEach((b) => gl.deleteBuffer(b)); textures.forEach((t) => gl.deleteTexture(t)); gl.deleteProgram(program); },
  };
}
