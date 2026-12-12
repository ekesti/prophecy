import type { Scene } from '../frames/frames.ts'
import {
  GLYPH_COUNT,
  GLYPH_H,
  GLYPH_W,
  build_atlas,
} from './glyph-atlas.ts'

const SCENE_ID: Record<Scene, number> = {
  none: 0,
  forest: 1,
  dusk: 2,
}

/**
 * The redraw interval while resting on a scene, in ms: film's 24 frames a
 * second, enough for the slow drift to read as motion, not steps.
 */
const AMBIENT_MS = 1000 / 24 - 1

/**
 * Duration of the dither-spread transition between scenes, in ms.
 */
const TRANSITION_MS = 620

/**
 * The scenes' white point: the finished colour of every scene is scaled by
 * this, so the brightest cell lands here and everything below it keeps its
 * place in the range. Lower it to darken the scenes as a whole.
 */
const WHITE_POINT = 0.65

const VERTEX = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D u_atlas;
uniform sampler2D u_forest;
uniform sampler2D u_dusk;
uniform vec2 u_res;
uniform vec2 u_forest_size;
uniform vec2 u_dusk_size;
uniform vec2 u_cell;
uniform float u_time;
uniform float u_from;
uniform float u_to;
uniform float u_mix;

const float GLYPHS = ${GLYPH_COUNT}.0;
const float WHITE_POINT = ${WHITE_POINT.toFixed(3)};

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Smooth value noise, and three octaves of it: the slow, uneven motion
// the scenes are given, so nothing moves in step or repeats in a pattern.
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + 17.0;
    a *= 0.5;
  }
  return v / 0.875;
}

// A drifting cloud: noise bent by noise, moving with flow. 0 clear, 1 thick.
float cloud(vec2 q, vec2 flow, float t) {
  vec2 warp = vec2(
    fbm(q + vec2(t * 0.05, 0.0)),
    fbm(q + vec2(5.2, -t * 0.04))
  );
  return fbm(q + warp * 1.5 + flow * t);
}

// The glyphs churn in slow clusters, as grain boils on a print.
float boil(vec2 cell_id, float seed) {
  float t = u_time;
  float n = vnoise(cell_id * 0.16 + vec2(seed + t * 0.55, seed - t * 0.35));
  return (n - 0.5) * 0.11 + (hash(cell_id + seed) - 0.5) * 0.03;
}

// 8x8 ordered Bayer-style dither threshold in [0, 48/64], WebGL 1 compatible.
float bayer2(vec2 p) {
  vec2 q = mod(floor(p), 2.0);
  return mod(q.x * 2.0 + q.y * 3.0, 4.0) * 0.25;
}

float bayer8(vec2 p) {
  return bayer2(p) * 0.75
    + bayer2(floor(p * 0.5)) * 0.1875
    + bayer2(floor(p * 0.25)) * 0.0625;
}

vec2 cover_uv(vec2 uv, vec2 photo_size) {
  float screen_aspect = u_res.x / u_res.y;
  float photo_aspect = photo_size.x / photo_size.y;
  vec2 scale = screen_aspect > photo_aspect
    ? vec2(1.0, photo_aspect / screen_aspect)
    : vec2(screen_aspect / photo_aspect, 1.0);
  return (uv - 0.5) * scale + 0.5;
}

vec3 posterize(vec3 col, float steps) {
  return floor(col * steps + 0.5) / steps;
}

// 02: misty pine forest graded into smoky slate-pine so light type stays crisp.
vec3 render_forest(vec2 cell_id, vec2 local, vec2 cell_uv, float gain) {
  float t = u_time;
  // The canopy sways in a light wind, most at the top, never in step.
  float crown = smoothstep(0.85, 0.05, cell_uv.y);
  float sway = (fbm(vec2(cell_uv.y * 3.0 + cell_uv.x, t * 0.09)) - 0.5) * 0.011;
  vec2 uv = cover_uv(cell_uv + vec2(sway * crown, 0.0), u_forest_size);
  vec3 raw = texture2D(u_forest, clamp(uv, 0.0, 1.0)).rgb;
  float luma = dot(raw, vec3(0.299, 0.587, 0.114));

  vec3 mist = vec3(0.175, 0.192, 0.184);
  vec3 foliage = mix(vec3(luma), raw, 0.85) * vec3(0.76, 0.86, 0.78);
  foliage = mix(vec3(0.088, 0.084, 0.078), foliage, 0.88);
  vec3 graded = mix(foliage, mist, smoothstep(0.58, 0.94, luma));
  // Mist drifts through the trunks, thicker low down, and thins the type.
  float drift = cloud(cell_uv * vec2(2.2, 4.5), vec2(0.035, 0.004), t);
  float veil = smoothstep(0.48, 0.86, drift) * smoothstep(0.15, 0.75, cell_uv.y);
  graded = mix(graded, mist * 1.12, veil * 0.42);
  vec3 cell_col = posterize(graded, 14.0);

  float jitter = boil(cell_id, 0.0) - veil * 0.2;
  float base_d = clamp((1.0 - luma) * 1.18 - 0.06 + jitter, 0.0, 0.999);
  float idx = floor(clamp(base_d * gain, 0.0, 0.999) * GLYPHS);
  float glyph = texture2D(u_atlas, vec2((idx + local.x) / GLYPHS, local.y)).r;

  float shadow_lift = smoothstep(0.45, 0.12, luma);
  vec3 glyph_col = mix(
    cell_col * 0.62,
    mix(cell_col, vec3(0.44, 0.48, 0.44), 0.36),
    shadow_lift
  );
  vec3 col = mix(cell_col, glyph_col, glyph * 0.85);
  return mix(col, graded, smoothstep(0.84, 0.97, luma) * 0.72 * gain);
}

// 03: teal-to-amber dusk fog rolling over a dark ridge, graded to preserve
// the glowing sunset band, cool teal zenith and rich charcoal hillside.
vec3 render_dusk(vec2 cell_id, vec2 local, vec2 cell_uv, float gain) {
  float t = u_time;
  // The air over the ridge wavers a little, most at the horizon's glow.
  float heat = (vnoise(vec2(cell_uv.y * 38.0, t * 0.9)) - 0.5) * 0.0045;
  float horizon = smoothstep(0.25, 0.5, cell_uv.y) * smoothstep(0.75, 0.5, cell_uv.y);
  vec2 uv = cover_uv(cell_uv + vec2(heat * horizon, 0.0), u_dusk_size);
  vec3 raw = texture2D(u_dusk, clamp(uv, 0.0, 1.0)).rgb;
  float luma = dot(raw, vec3(0.299, 0.587, 0.114));

  // Keep the sunset amber glow and cool teal sky rich while gently taming
  // peak brightness so light paper margin type reads crisply over the horizon.
  vec3 rich = mix(vec3(luma), raw, 1.08);
  vec3 graded = pow(clamp(rich, 0.0, 1.0), vec3(1.24)) * vec3(0.76, 0.72, 0.70);
  graded = mix(vec3(0.072, 0.068, 0.066), graded, 0.94);
  // The sunset breathes, slowly and unevenly across the sky.
  float breath = fbm(cell_uv * vec2(2.5, 1.5) + vec2(t * 0.03, 0.0));
  float glow = smoothstep(0.32, 0.7, luma);
  graded *= 1.0 + glow * (sin(t * 0.42 + breath * 5.0) * 0.06 + 0.02);
  // A fog bank rolls along the ridge, warm grey, and thins the type.
  float drift = cloud(cell_uv * vec2(1.8, 5.5), vec2(-0.03, 0.002), t + 40.0);
  float bank = smoothstep(0.38, 0.62, cell_uv.y) * smoothstep(1.0, 0.72, cell_uv.y);
  float fog = smoothstep(0.46, 0.84, drift) * bank;
  graded = mix(graded, vec3(0.30, 0.27, 0.26), fog * 0.38);
  vec3 cell_col = posterize(graded, 14.0);

  float jitter = boil(cell_id, 19.0) - fog * 0.18;
  float base_d = clamp((0.86 - luma) * 1.18 + jitter, 0.0, 0.999);
  float idx = floor(clamp(base_d * gain, 0.0, 0.999) * GLYPHS);
  float glyph = texture2D(u_atlas, vec2((idx + local.x) / GLYPHS, local.y)).r;

  float shadow_lift = smoothstep(0.38, 0.08, luma);
  vec3 glyph_col = mix(
    cell_col * 0.62,
    mix(cell_col, vec3(0.52, 0.44, 0.40), 0.34),
    shadow_lift
  );
  vec3 col = mix(cell_col, glyph_col, glyph * 0.85);
  // Keep the upper teal-to-amber sky soft and atmospheric above the fog bank.
  float sky = smoothstep(0.42, 0.10, cell_uv.y) * smoothstep(0.26, 0.54, luma);
  return mix(col, graded, sky * 0.58 * gain);
}

vec3 render_scene(
  float id,
  vec2 cell_id,
  vec2 local,
  vec2 cell_uv,
  float gain
) {
  if (id < 1.5) {
    return render_forest(cell_id, local, cell_uv, gain);
  }
  return render_dusk(cell_id, local, cell_uv, gain);
}

vec3 finish(vec3 col, vec2 px, vec2 cell_uv) {
  float grain = (hash(floor(px * 0.5)) - 0.5) * 0.022;
  vec2 centered = cell_uv - 0.5;
  float vig = 1.0 - dot(centered, centered) * 0.55;
  return (col * WHITE_POINT + grain) * clamp(vig, 0.72, 1.0);
}

void main() {
  if (u_from < 0.5 && u_to < 0.5) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 cell_id = floor(px / u_cell);
  vec2 local = fract(px / u_cell);
  vec2 cell_uv = (cell_id + 0.5) * u_cell / u_res;

  if (u_mix >= 0.999) {
    if (u_to < 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }
    vec3 col = finish(
      render_scene(u_to, cell_id, local, cell_uv, 1.0),
      px,
      cell_uv
    );
    gl_FragColor = vec4(col, 1.0);
    return;
  }

  // Clean radial + 8x8 Bayer ordered dither-level spread.
  float aspect = u_res.x / u_res.y;
  float dist = length((cell_uv - 0.5) * vec2(aspect, 1.0));
  float radial = clamp(dist * 0.42, 0.0, 0.46);
  float dither = bayer8(cell_id) * 0.46 + hash(cell_id * 1.7) * 0.08;

  float spread = u_to < 0.5 ? (0.46 - radial) : radial;
  float cell_t = spread + dither;
  float band = 0.30;
  float p = clamp((u_mix * (1.0 + band) - cell_t) / band, 0.0, 1.0);

  vec3 col = vec3(0.0);
  float alpha = 1.0;

  if (u_from < 0.5) {
    // Nothing -> photo: ordered Bayer clusters step up through glyph levels.
    alpha = smoothstep(0.0, 0.18, p);
    float gain = floor(p * 4.0 + 0.5) / 4.0;
    col = render_scene(u_to, cell_id, local, cell_uv, gain);
  } else if (u_to < 0.5) {
    // Photo -> nothing: step down through glyph levels in Bayer clusters.
    float keep = 1.0 - p;
    alpha = smoothstep(0.0, 0.18, keep);
    float gain = floor(keep * 4.0 + 0.5) / 4.0;
    col = render_scene(u_from, cell_id, local, cell_uv, gain);
  } else if (p < 0.5) {
    // Photo -> photo (trailing): gently thin glyphs before flipping.
    float gain = mix(1.0, 0.45, p * 2.0);
    col = render_scene(u_from, cell_id, local, cell_uv, gain);
  } else {
    // Photo -> photo (leading): flip in 8x8 Bayer clusters and resolve.
    float gain = mix(0.45, 1.0, (p - 0.5) * 2.0);
    col = render_scene(u_to, cell_id, local, cell_uv, gain);
  }

  col = finish(col, px, cell_uv);
  gl_FragColor = vec4(col * alpha, alpha);
}
`

interface Uniforms {
  atlas: WebGLUniformLocation | null
  forest: WebGLUniformLocation | null
  dusk: WebGLUniformLocation | null
  res: WebGLUniformLocation | null
  forest_size: WebGLUniformLocation | null
  dusk_size: WebGLUniformLocation | null
  cell: WebGLUniformLocation | null
  time: WebGLUniformLocation | null
  from: WebGLUniformLocation | null
  to: WebGLUniformLocation | null
  mix: WebGLUniformLocation | null
}

/**
 * WebGL renderer for the per-frame glyph-dithered film backdrops (`none`,
 * `forest`, `dusk`) with calm 8×8 Bayer dither-level spread transitions.
 * Runs at 60 fps only during transitions, at 24 fps while resting on a
 * photo scene, where mist, fog, wind and the glyphs' grain drift on slow
 * noise, and stops completely (0% CPU/GPU) when settled on `none` or under
 * reduced motion.
 */
export class GlyphBackdrop {
  readonly #canvas: HTMLCanvasElement
  readonly #gl: WebGLRenderingContext
  readonly #program: WebGLProgram
  readonly #buffer: WebGLBuffer
  readonly #atlas: WebGLTexture
  readonly #forest: WebGLTexture
  readonly #dusk: WebGLTexture
  readonly #u: Uniforms
  readonly #observer: ResizeObserver

  #forest_size: [number, number] = [1, 1]
  #dusk_size: [number, number] = [1, 1]
  #from = 0
  #to = 0
  #mix = 1
  #mix_start = 0
  #reduced = false
  #raf: number | undefined
  #clock = 0
  #last_draw = 0

  constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.#canvas = canvas
    this.#gl = gl
    this.#program = create_program(gl)
    this.#buffer = create_quad(gl, this.#program)
    this.#atlas = create_atlas_texture(gl)
    this.#forest = create_photo_texture(gl)
    this.#dusk = create_photo_texture(gl)
    this.#u = lookup_uniforms(gl, this.#program)
    this.#observer = new ResizeObserver(() => {
      this.#resize()
    })
    this.#observer.observe(canvas)
    this.#resize()
  }

  static create(canvas: HTMLCanvasElement): GlyphBackdrop | undefined {
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    })
    if (!gl) {
      return undefined
    }
    return new GlyphBackdrop(canvas, gl)
  }

  load(sources: { forest: string; dusk: string }): void {
    this.#load_photo(sources.forest, this.#forest, (w, h) => {
      this.#forest_size = [w, h]
    })
    this.#load_photo(sources.dusk, this.#dusk, (w, h) => {
      this.#dusk_size = [w, h]
    })
  }

  set_state(scene: Scene, reduced: boolean): void {
    const next = SCENE_ID[scene]
    this.#reduced = reduced
    if (next !== this.#to) {
      this.#start_transition(next)
    }
    this.#sync_loop()
  }

  destroy(): void {
    this.#stop()
    this.#observer.disconnect()
    const gl = this.#gl
    gl.deleteTexture(this.#atlas)
    gl.deleteTexture(this.#forest)
    gl.deleteTexture(this.#dusk)
    gl.deleteBuffer(this.#buffer)
    gl.deleteProgram(this.#program)
  }

  #start_transition(next: number): void {
    const now = performance.now()
    this.#from = this.#mix < 0.5 ? this.#from : this.#to
    this.#to = next
    if (this.#reduced || this.#from === this.#to) {
      this.#from = next
      this.#mix = 1
      this.#draw(now)
      return
    }
    this.#mix = 0
    this.#mix_start = now
    this.#draw(now)
  }

  #keep_running(transitioning: boolean): boolean {
    return transitioning || (!this.#reduced && this.#to > 0)
  }

  #sync_loop(): void {
    if (this.#keep_running(this.#mix < 1)) {
      this.#ensure_loop()
    } else {
      this.#stop()
      this.#draw(performance.now())
    }
  }

  #load_photo(
    src: string,
    texture: WebGLTexture,
    set_size: (w: number, h: number) => void,
  ): void {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      set_size(img.naturalWidth || 1, img.naturalHeight || 1)
      const gl = this.#gl
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
      this.#draw(performance.now())
    }
    img.src = src
  }

  #resize(): void {
    const dpr = pixel_ratio()
    const width = Math.max(1, Math.round(this.#canvas.clientWidth * dpr))
    const height = Math.max(1, Math.round(this.#canvas.clientHeight * dpr))
    if (this.#canvas.width !== width || this.#canvas.height !== height) {
      this.#canvas.width = width
      this.#canvas.height = height
      this.#gl.viewport(0, 0, width, height)
    }
    this.#draw(performance.now())
  }

  #ensure_loop(): void {
    if (this.#raf !== undefined) {
      return
    }
    if (!this.#clock) {
      this.#clock = performance.now()
    }
    this.#last_draw = 0
    this.#raf = requestAnimationFrame(this.#tick)
  }

  #stop(): void {
    if (this.#raf !== undefined) {
      cancelAnimationFrame(this.#raf)
      this.#raf = undefined
    }
  }

  #tick = (now: number): void => {
    this.#raf = undefined
    const transitioning = this.#advance_mix(now)
    if (transitioning || now - this.#last_draw >= AMBIENT_MS) {
      this.#last_draw = now
      this.#draw(now)
    }
    if (this.#keep_running(transitioning)) {
      this.#raf = requestAnimationFrame(this.#tick)
    }
  }

  #advance_mix(now: number): boolean {
    if (this.#mix >= 1) {
      return false
    }
    const linear = Math.min(1, (now - this.#mix_start) / TRANSITION_MS)
    this.#mix = 1 - (1 - linear) ** 3
    if (this.#mix >= 1) {
      this.#from = this.#to
      return false
    }
    return true
  }

  #draw(now: number): void {
    const gl = this.#gl
    const dpr = pixel_ratio()
    const time = this.#clock ? (now - this.#clock) / 1000 : 0
    gl.useProgram(this.#program)
    bind_unit(gl, 0, this.#atlas, this.#u.atlas)
    bind_unit(gl, 1, this.#forest, this.#u.forest)
    bind_unit(gl, 2, this.#dusk, this.#u.dusk)
    gl.uniform2f(this.#u.res, this.#canvas.width, this.#canvas.height)
    gl.uniform2f(this.#u.forest_size, ...this.#forest_size)
    gl.uniform2f(this.#u.dusk_size, ...this.#dusk_size)
    gl.uniform2f(this.#u.cell, GLYPH_W * dpr, GLYPH_H * dpr)
    gl.uniform1f(this.#u.time, time)
    gl.uniform1f(this.#u.from, this.#from)
    gl.uniform1f(this.#u.to, this.#to)
    gl.uniform1f(this.#u.mix, this.#mix)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

function bind_unit(
  gl: WebGLRenderingContext,
  unit: number,
  texture: WebGLTexture,
  location: WebGLUniformLocation | null,
): void {
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.uniform1i(location, unit)
}

function pixel_ratio(): number {
  return Math.min(devicePixelRatio || 1, 2)
}

function compile(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) {
    throw new Error('Could not create WebGL shader')
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compile error')
  }
  return shader
}

function create_program(gl: WebGLRenderingContext): WebGLProgram {
  const program = gl.createProgram()
  if (!program) {
    throw new Error('Could not create WebGL program')
  }
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX)
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Program link error')
  }
  return program
}

function create_quad(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
): WebGLBuffer {
  const buffer = gl.createBuffer()
  if (!buffer) {
    throw new Error('Could not create WebGL buffer')
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  )
  const loc = gl.getAttribLocation(program, 'a_pos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  return buffer
}

function configure_texture(
  gl: WebGLRenderingContext,
  filter: number,
): WebGLTexture {
  const texture = gl.createTexture()
  if (!texture) {
    throw new Error('Could not create WebGL texture')
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
  return texture
}

function create_atlas_texture(gl: WebGLRenderingContext): WebGLTexture {
  const atlas = build_atlas()
  const texture = configure_texture(gl, gl.NEAREST)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    atlas.width,
    atlas.height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    atlas.data,
  )
  return texture
}

function create_photo_texture(gl: WebGLRenderingContext): WebGLTexture {
  const texture = configure_texture(gl, gl.LINEAR)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGB,
    1,
    1,
    0,
    gl.RGB,
    gl.UNSIGNED_BYTE,
    new Uint8Array([23, 22, 20]),
  )
  return texture
}

function lookup_uniforms(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
): Uniforms {
  return {
    atlas: gl.getUniformLocation(program, 'u_atlas'),
    forest: gl.getUniformLocation(program, 'u_forest'),
    dusk: gl.getUniformLocation(program, 'u_dusk'),
    res: gl.getUniformLocation(program, 'u_res'),
    forest_size: gl.getUniformLocation(program, 'u_forest_size'),
    dusk_size: gl.getUniformLocation(program, 'u_dusk_size'),
    cell: gl.getUniformLocation(program, 'u_cell'),
    time: gl.getUniformLocation(program, 'u_time'),
    from: gl.getUniformLocation(program, 'u_from'),
    to: gl.getUniformLocation(program, 'u_to'),
    mix: gl.getUniformLocation(program, 'u_mix'),
  }
}
