import { GLSL_COMMON } from '../MusicControl/webgl.ts';

/**
 * The palms behind the home hero while music plays (HeroPalms): date palms in a
 * breeze, drawn in small crosses on a fixed grid, in the page's grays, and low mist
 * between them.
 *
 * Each palm answers its own part of the music: the near ones lean with the kick, the
 * far ones shiver with the highs, and a gust crosses the stand with the music's wave.
 * The pointer brushes the fronds aside as it passes; a click sends a ring through them
 * and lights some of their marks around it in the project's colour; each beat's ring
 * lights marks in that colour too. They arrive as a wave from the hero's Music button.
 * Clear of the headline and the controls, gone before every edge and above Select
 * work's divider.
 *
 * Drawn in two passes, since the palms cost the most: each cell of the grid worked out
 * once into a small texture (four readings a cell, so a mark's size is how much of the
 * palm it covers), then the marks drawn from it.
 */
export const PALMS_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
// The canvas in CSS pixels, and the screen's pixels to each.
uniform vec2 uSize;
uniform float uDpr;
// The hero's Music button in the canvas (left, top, width, height): the grid is centred on it and the palms arrive from it.
uniform vec4 uBox;
// The grid's pitch, how far the light is up, the breeze's clock, the beat, the music's swell.
uniform float uPitch, uOn, uTime, uBeat, uSwell;
// Seconds since each of the last three beats; while the music's rings play, how far in.
uniform vec3 uAges;
uniform float uRung;
// How bright it is (bright as it arrives, then settling), and how far its first wave has gone.
uniform float uLevel, uFront;
// The headline and the controls as one box, kept clear, and how far the clear space fades out.
uniform vec4 uContent;
uniform float uClear;
// The pointer: where, and how much it stirs.
uniform vec3 uPointer;
// Where the header's background ends, or far above when it has none; Select work's divider.
uniform float uTop, uFloor;
// The palms (x, height, lean, seed; weight, far, part), and how many.
uniform vec4 uTrees[10];
uniform vec4 uTreeB[10];
uniform float uTreeN;
// The parts of the music the palms answer (the kick, the middle, the highs), and a gust: where it is and how strong.
uniform vec3 uParts;
uniform vec2 uGust;
// The brush's wake: where the pointer passed (x, y) and its speed (px a second) there, and how long ago.
uniform vec4 uTrail[8];
uniform float uTrailAge[8];
// The last click: x, y, age, and whether there's one.
uniform vec4 uClick;
// The grays, low to high; the project's colour, its specks, and how many marks take them.
uniform vec3 uP1, uP2, uP3, uP4, uAccent, uAccent2;
uniform float uSpeck;
// 1 the cells into a texture, 2 the marks from it; the first cell's index, the texture's size.
uniform float uPass;
uniform vec2 uLo, uGrid;
uniform sampler2D uCells;
${GLSL_COMMON}
// What the palm being drawn answers: the breeze, its crown's lean in px, a shiver. The cell being drawn.
float gSwell, gLean, gShiver;
vec2 gCell;

// Oklab, as CSS's color-mix(in oklab) blends the grays.
vec3 toLinear(vec3 c){ return mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
vec3 toOklab(vec3 c){
  c = toLinear(c);
  vec3 lms = pow(max(vec3(
    .4122214708*c.r + .5363325363*c.g + .0514459929*c.b,
    .2119034982*c.r + .6806995451*c.g + .1073969566*c.b,
    .0883024619*c.r + .2817188376*c.g + .6299787005*c.b), 0.), vec3(1./3.));
  return vec3(
    .2104542553*lms.x + .7936177850*lms.y - .0040720468*lms.z,
    1.9779984951*lms.x - 2.4285922050*lms.y + .4505937099*lms.z,
    .0259040371*lms.x + .7827717662*lms.y - .8086757660*lms.z);
}
vec3 fromOklab(vec3 l){
  vec3 lms = vec3(
    l.x + .3963377774*l.y + .2158037573*l.z,
    l.x - .1055613458*l.y - .0638541728*l.z,
    l.x - .0894841775*l.y - 1.2914855480*l.z);
  lms = lms*lms*lms;
  return toSrgb(clamp(vec3(
    4.0767416621*lms.x - 3.3077115913*lms.y + .2309699292*lms.z,
    -1.2684380046*lms.x + 2.6097574011*lms.y - .3413193965*lms.z,
    -.0041960863*lms.x - .7034186147*lms.y + 1.7076998372*lms.z), 0., 1.));
}
vec3 ramp(float t){
  float at = clamp(t, 0., .9999)*3., k = floor(at), f = at - k;
  vec3 a = k < .5 ? uP1 : k < 1.5 ? uP2 : uP3;
  vec3 b = k < .5 ? uP2 : k < 1.5 ? uP3 : uP4;
  return fromOklab(mix(toOklab(a), toOklab(b), f));
}
// The project's colour for this cell, a few cells taking its speck colour.
vec3 accentHere(){ return hash(gCell*1.37 + 3.1) < uSpeck ? uAccent2 : uAccent; }

// One cross in its cell: v from the cell's centre in CSS pixels, size 0 to 1. Small, it's a dot; its arms grow with size.
float mark(vec2 v, float size){
  float aa = .75/uDpr;
  if (size < .03) return 0.;
  float arm = size*uPitch*.34, th = max(.42, uPitch*.085)*smoothstep(0., .35, size);
  vec2 a = abs(v), dir = vec2(.70710678);
  float d = length(a - dir*clamp(dot(a, dir), 0., arm));
  return smoothstep(th + aa, th - aa, d);
}

// Each of the last beats as a ring leaving the button, how strong at distance d (px).
float beatRings(float d, float speed, float width, float life){
  float w = 0.;
  for (int i = 0; i < 3; i++) w += exp(-pow((d - uAges[i]*speed)/width, 2.))*exp(-uAges[i]/life);
  return w;
}

// A frond in a breeze, on this clock, which rises a little with the music's swell.
float swayAt(float seed, float s){
  float t = uTime*.5, breeze = .9 + .7*gSwell;
  float swing = .05*sin(t*.5 + seed*6.3) + .028*sin(t*1.25 + seed*2.1);
  float wave = .03*sin(t*1.7 + seed*4.1 - s*2.8)*s;
  return breeze*(swing*(.35 + .65*s) + wave);
}
float frond(vec2 p, vec2 base, float ang, float len, float fall, float seed){
  vec2 rel = p - base;
  if (dot(rel, rel) > len*len*1.3) return 0.;
  vec2 dir0 = vec2(cos(ang), sin(ang)), prev = base, bn = vec2(0., 1.);
  float best = 1e5, bs = 0.;
  for (int k = 1; k <= 10; k++){
    float sk = float(k)/10.;
    vec2 d = normalize(turn(swayAt(seed, sk))*dir0 + vec2(0., fall*sk*1.6));
    vec2 pt = prev + d*len/10.;
    vec2 pa = p - prev, ba = pt - prev;
    float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.);
    vec2 q = pa - ba*h;
    float dd = length(q);
    if (dd < best){ best = dd; bs = (float(k - 1) + h)/10.; bn = dd > .01 ? q/dd : vec2(0., 1.); }
    prev = pt;
  }
  float lower = bn.y;
  float reach = len*.25*pow(sin(3.1416*pow(bs, .72)), .85)*(1. - .22*bs)*(.82 + .3*lower);
  if (best > reach + 12.) return 0.;
  float u = clamp(best/max(reach, 1.), 0., 1.);
  float flutter = .2*u*sin(uTime*1.3 + bs*16. + seed*5. + lower*2.)*.4;
  float gap = clamp(len*.06, 7., 17.);
  float phase = (bs*len - best*(.85 + .25*lower) - best*best/max(reach, 1.)*.6*lower)/gap + seed*3. + flutter;
  float g = abs(fract(phase) - .5)*2.;
  float duty = .68*(1. - .35*u);
  float leaf = 1. - smoothstep(duty - .16, duty + .16, g);
  leaf *= 1. - smoothstep(.75, 1., u + .12*noise(vec2(phase*2., seed)));
  leaf *= smoothstep(0., .05, bs)*(1. - smoothstep(.82, .98, bs));
  float rib = (1. - smoothstep(1., 2.6, best))*(1. - .6*bs);
  return max(leaf*mix(1., .7, u), rib*.8);
}

// One date palm: a trunk rising from base, h tall, leaning, bowed and swaying at the top, with rings down it, and a
// crown of fronds streaming a little with the breeze. far draws shorter fronds.
float palm(vec2 p, vec2 base, float h, float lean, float seed, float far){
  float sway = h*(.014*sin(uTime*.42 + seed*3.1) + .007*sin(uTime*.97 + seed))*(.8 + .8*gSwell) + gLean;
  vec2 top = base + vec2(lean*h + sway, -h);
  vec2 bow = base + vec2(lean*h*.3 - lean*h*.35 + sway*.25, -h*.55);
  float tone = 0.;
  float wide = h*.04 + 6.;
  if (p.y > top.y - 6. && p.x > min(base.x, top.x) - wide - 30. && p.x < max(base.x, top.x) + wide + 30.) {
    vec2 prev = base;
    float best = 1e5, bt = 0.;
    for (int k = 1; k <= 8; k++){
      float s = float(k)/8.;
      vec2 pt = mix(mix(base, bow, s), mix(bow, top, s), s);
      vec2 pa = p - prev, ba = pt - prev;
      float hh = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.);
      float dd = length(pa - ba*hh);
      if (dd < best){ best = dd; bt = (float(k - 1) + hh)/8.; }
      prev = pt;
    }
    float th = mix(h*.03 + 4., h*.016 + 3., bt);
    float rings = .75 + .25*step(.45, fract(bt*h/max(7., h*.018)));
    tone = (1. - smoothstep(th - 1., th + 1.5, best))*.75*rings;
  }
  float L = h*mix(.5, .4, far);
  if (length(p - top) < L*1.3) {
    // A full crown, streaming a little with the breeze, which comes from the left.
    float lean2 = .07*(.7 + .6*gSwell)*(.6 + .4*sin(uTime*.23 + seed)) + gShiver*.03*sin(uTime*7. + seed*3.);
    tone = max(tone, frond(p, top, 2.95 + lean2, L, .55, seed + .1));
    tone = max(tone, frond(p, top, 3.45 + lean2, L*.95, .65, seed + .15));
    tone = max(tone, frond(p, top, 3.95 + lean2, L*.88, .75, seed + .2));
    tone = max(tone, frond(p, top, 4.55 + lean2, L*.78, .85, seed + .3));
    tone = max(tone, frond(p, top, 5.15 + lean2, L*.86, .75, seed + .5));
    tone = max(tone, frond(p, top, 5.7 + lean2, L*.95, .62, seed + .55));
    tone = max(tone, frond(p, top, 6.2 + lean2, L, .5, seed + .6));
    tone = max(tone, frond(p, top, 2.35 + lean2, L*.88, .3, seed + .7));
    tone = max(tone, frond(p, top, .7 + lean2, L*.85, .32, seed + .8));
    tone = max(tone, (1. - smoothstep(h*.012 + 2., h*.025 + 4., length((p - top)*vec2(1., 1.3))))*.6);
  }
  return tone;
}

// Soft shapes that gather, drift and dissolve: the low mist.
float haze(vec2 c){
  vec2 q = c/360.;
  vec2 w = vec2(fbm(q*.6 + vec2(uTime*.018, 0.)), fbm(q*.6 + vec2(5.2, -uTime*.014)));
  float n = fbm(q + 1.5*w + vec2(uTime*.022, -uTime*.016));
  float th = .56 + .06*sin(uTime*.08 + q.x*1.3 - q.y*.7);
  return smoothstep(th, th + .2, n);
}

// The stand, each palm answering its own part of the music and a gust that crosses it, and a click's ring bowing it;
// and the low mist.
float scene(vec2 c){
  float g = uSize.y + 30., t = 0.;
  for (int i = 0; i < 10; i++){
    if (float(i) >= uTreeN) break;
    vec4 a = uTrees[i], b = uTreeB[i];
    float part = b.z < .5 ? uParts.x : b.z < 1.5 ? uParts.y : uParts.z;
    float away = (a.x - uGust.x)/(uSize.x*.2), gust = uGust.y*exp(-away*away);
    gSwell = uSwell*.6 + .5*part + .9*gust;
    gLean = a.y*(.022*part + .04*gust);
    gShiver = b.z > 1.5 ? part : .3*part;
    vec2 base = vec2(a.x, g), crown = vec2(a.x + a.z*a.y, g - a.y);
    if (uClick.w > .5) {
      float d = length(crown - uClick.xy);
      float ring = exp(-pow((d - uClick.z*520.)/110., 2.))*exp(-uClick.z/1.4);
      gLean += a.y*.06*ring*(crown.x < uClick.x ? -1. : 1.);
    }
    t = max(t, palm(c, base, a.y, a.z, a.w, b.y)*b.x);
  }
  float H = uSize.y;
  float mist = smoothstep(H*mix(.86, .5, .45), H*.98, c.y)*haze(c*1.2 + vec2(0., 400.))*.55*.45;
  return max(t, mist);
}

// The cell centred at c: how lit its mark is, how much of the project's colour it takes from the beat and from a
// click, and where its gray sits.
vec4 cell(vec2 c, vec2 centre){
  vec2 rb = c - centre;
  vec2 dp = c - uPointer.xy;
  float near = exp(-dot(dp, dp)/(170.*170.))*uPointer.z;
  // Every beat barely; while the music's rings play, they carry on out through the palms.
  float waves = beatRings(length(rb), 460., 90., 1.6)*mix(.25, 1.6, uRung)*.4;
  // The brush: where the pointer has just passed, the fronds are pushed the way it went, a wake that eases back over
  // about a second, so nothing moves far or snaps.
  float brushed = 0.;
  vec2 push = vec2(0.);
  for (int i = 0; i < 8; i++){
    float age = uTrailAge[i];
    if (age > 1.6) continue;
    vec2 d = c - uTrail[i].xy;
    float w = exp(-dot(d, d)/(90.*90.))*exp(-age/.45);
    vec2 vel = uTrail[i].zw/1500.;
    float sp = min(1., length(vel));
    push += (sp > 0. ? normalize(vel) : vec2(0.))*w*sp;
    brushed = max(brushed, w*sp);
  }
  vec2 at = c - push/max(1., length(push))*14.;
  // A click's ring, out from where it landed.
  float clickRing = uClick.w > .5 ? exp(-pow((length(c - uClick.xy) - uClick.z*520.)/70., 2.))*exp(-uClick.z/1.2) : 0.;
  // Soft edges: four readings in the cell, so the mark's size is how much of the palm it covers.
  float o = uPitch*.25;
  float tone = .25*(scene(at + vec2(o, o)) + scene(at + vec2(-o, o)) + scene(at + vec2(o, -o)) + scene(at - vec2(o, o)));
  float level = smoothstep(.03, .62, tone);
  float hot = waves*tone + near*tone*.5;
  // The palms catch a little light near the pointer.
  level = min(1., level*(1. + .25*near));
  // A click's colour: some of the palm's fuller marks around it light in the colour, spreading a little and fading
  // out over about three seconds.
  float glow = 0.;
  if (uClick.w > .5) {
    float d = length(c - uClick.xy), r = 80. + 80.*uClick.z;
    float around = exp(-d*d/(r*r))*exp(-uClick.z/1.5);
    float some = step(hash(gCell*1.91 + 7.3), .35 + .4*around);
    glow = around*some*smoothstep(.2, .7, level);
    level = min(1., level*(1. + .8*glow));
  }
  level = min(1., level*(1. + .35*brushed + .8*clickRing));
  hot += (brushed*.6 + clickRing)*tone;
  // Arriving as a wave from the button, a few marks running ahead of it.
  level *= smoothstep(uFront, uFront - 260., length(rb))*uLevel;
  level = max(level, exp(-pow((length(rb) - uFront)/50., 2.))*.4*step(hash(c), .2)*step(uFront, 3000.));
  // Clear of the headline and the controls, so it never frames them, gone before every edge so nothing ends in a line,
  // and gone above Select work's divider.
  float clear = smoothstep(16., uClear, sdRound(c - (uContent.xy + uContent.zw*.5), uContent.zw*.5 + 8., 16.));
  float edges = smoothstep(0., 28., c.x)*smoothstep(0., 28., uSize.x - c.x)*smoothstep(max(0., uTop), max(70., uTop + 90.), c.y)*smoothstep(0., 150., uSize.y - c.y);
  if (uFloor > 0.) edges *= 1. - smoothstep(uFloor - 96., uFloor - 12., c.y);
  level = min(1., level*(.92 + .16*uBeat*.4))*clear*edges;
  float t = clamp(c.x/uSize.x + (hash(c) - .5)*.05, 0., 1.);
  return vec4(level, clamp(hot, 0., 1.), clamp(glow, 0., 1.), t);
}

void main(){
  gSwell = uSwell; gLean = 0.; gShiver = 0.;
  // CSS pixels from the canvas's top left.
  vec2 p = vec2(gl_FragCoord.x, uSize.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 centre = uBox.xy + uBox.zw*.5;
  // The grid, centred in the button, and this pixel's cell.
  vec2 origin = uBox.xy + mod(uBox.zw, uPitch)*.5;
  vec2 c = (floor((p - origin)/uPitch) + .5)*uPitch + origin, v = p - c;
  gCell = floor((p - origin)/uPitch);
  if (uPass < 1.5) {
    // The cells' pass: one pixel of the small texture for each cell of the grid.
    vec2 cellAt = floor(gl_FragCoord.xy) + uLo;
    gCell = cellAt;
    gl_FragColor = cell((cellAt + .5)*uPitch + origin, centre);
    return;
  }
  // The marks' pass reads its cell.
  vec4 k = texture2D(uCells, (gCell - uLo + .5)/uGrid);
  float level = k.x, hot = k.y, glow = k.z, t = k.w;
  // Most of the canvas is empty: nothing more to work out there.
  if (level < .03) { gl_FragColor = vec4(0.); return; }
  float a = min(1., mark(v, level)*(.25 + .75*level)*.42*(1. + 2.6*glow));
  if (a < .002) { gl_FragColor = vec4(0.); return; }
  vec3 col = mix(ramp(t), accentHere(), clamp(hot*1.4, 0., 1.));
  col = mix(col, accentHere(), glow);
  gl_FragColor = vec4(col*a, a)*uOn;
}`;
