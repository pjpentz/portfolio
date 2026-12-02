/**
 * What the music's two WebGL drawings share: the sun in the Music button (MusicSun)
 * and the palms behind the home hero (HeroPalms). Compiling a program, reading the
 * page's colours so they follow the theme, and the GLSL both use.
 */

export type Rgb = readonly [number, number, number];

/** The full-screen quad both draw on. */
export const VERTEX = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

/** Compiles and links a fragment shader over the quad; null if the browser refuses it. */
export function link(gl: WebGLRenderingContext, fragment: string) {
  const shader = (type: number, source: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = shader(gl.VERTEX_SHADER, VERTEX), fs = shader(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  return program;
}

/** A canvas and its program over the quad, ready to draw; null without WebGL. */
export function openCanvas(holder: HTMLElement, fragment: string) {
  const el = document.createElement('canvas');
  holder.appendChild(el);
  el.style.visibility = 'hidden';
  const gl = el.getContext('webgl', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  const program = gl && link(gl, fragment);
  if (!gl || !program) {
    el.remove();
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);
  return { el, gl, uniform: (name: string) => gl.getUniformLocation(program, name) };
}

/**
 * Lets the browser have a canvas's context back, a second after it's gone, rather
 * than waiting for it to collect: a page that opens and closes these can run out.
 */
export function closeCanvas(el: HTMLCanvasElement, gl: WebGLRenderingContext) {
  el.style.visibility = 'hidden';
  el.remove();
  const release = gl.getExtension('WEBGL_lose_context');
  window.setTimeout(() => release?.loseContext(), 1000);
}

/**
 * Reads a CSS colour (a custom property, say) as the page draws it now, as RGB from
 * 0 to 1, through a hidden element in `holder`. Colours come from the page so they
 * follow the theme and the tokens.
 */
export function colourReader(holder: HTMLElement) {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  holder.appendChild(probe);
  const swatch = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const read = (value: string): Rgb => {
    probe.style.color = value;
    if (!swatch) return [0, 0, 0];
    swatch.clearRect(0, 0, 1, 1);
    swatch.fillStyle = '#000';
    swatch.fillStyle = getComputedStyle(probe).color;
    swatch.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0] = swatch.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  return { read, dispose: () => probe.remove() };
}

/** Whether the page is drawn dark now, from its surface's colour. */
export const isDark = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;

/** Calls `change` when the theme changes: the page's own setting or the system's. */
export function onThemeChange(change: () => void) {
  const themes = new MutationObserver(change);
  themes.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-theme'] });
  const system = matchMedia('(prefers-color-scheme: dark)');
  system.addEventListener('change', change);
  return () => {
    themes.disconnect();
    system.removeEventListener('change', change);
  };
}

/** GLSL both drawings share: noise, a rounded box's distance, a turn, Oklab, and the music's twelve bands. */
export const GLSL_COMMON = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a*noise(p); p = p*2.03 + vec2(17.1, 9.2); a *= .5; } return v/.9375; }
float sdRound(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
mat2 turn(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }

// Twelve bands, low to high, four to a vector.
uniform vec4 uB0, uB1, uB2;
float pick(float k){
  vec4 v = k < 3.5 ? uB0 : k < 7.5 ? uB1 : uB2;
  float j = mod(k, 4.);
  return j < .5 ? v.x : j < 1.5 ? v.y : j < 2.5 ? v.z : v.w;
}
// How full the music is at t, 0 the lows to 1 the highs.
float band(float t){
  float at = clamp(t, 0., .999)*11., k = floor(at);
  return mix(pick(k), pick(k + 1.), at - k);
}
`;

/** Hands the twelve bands to GLSL_COMMON's uniforms. */
export function setBands(gl: WebGLRenderingContext, uniform: (name: string) => WebGLUniformLocation | null, bands: readonly number[]) {
  const b = (i: number) => bands[i] ?? 0;
  gl.uniform4f(uniform('uB0'), b(0), b(1), b(2), b(3));
  gl.uniform4f(uniform('uB1'), b(4), b(5), b(6), b(7));
  gl.uniform4f(uniform('uB2'), b(8), b(9), b(10), b(11));
}
