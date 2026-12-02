import { GLSL_COMMON } from './webgl.ts';

/**
 * The Music button while music plays (MusicSun): a sun on a horizon with the pause
 * inside it, its light on the water below, and a line on the button's edge that
 * brightens with each beat. Drawn smooth, per pixel, in the text's ink and the
 * project's colour.
 *
 * The sun comes up from behind the horizon when the music starts and goes down on a
 * pause. Now and then, with the music's interludes (music/analysis.ts), it has a
 * moment: rings travel up the sky, it thins to an eclipse's ring, or its light spreads
 * across the whole width of the water and draws back. In the small buttons (the rail
 * and the phone's header) it's simpler: no slits and no moments, and standing a little
 * higher, so the pause's bars clear its top.
 */
export const SUN_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
// The canvas in CSS pixels, and the screen's pixels to each.
uniform vec2 uSize;
uniform float uDpr;
// The Music button in the canvas: left, top, width, height, and its corner radius.
uniform vec4 uBox;
uniform float uRadius;
// How far the light is up, the sun's own clock, the beat and the lows, the pointer over the button.
uniform float uOn, uTime, uBeat, uBass, uHover;
// How far the sun has come up: 0 behind the horizon, 1 risen.
uniform float uRise;
// 1 in the small buttons: simpler and a little higher, with no moments.
uniform float uSmall;
// The moment (1 the water, 2 rings, 3 an eclipse) and how far in it is.
uniform float uMoment, uMomentK;
// The text's ink and the project's colour.
uniform vec3 uInk, uAccent;
${GLSL_COMMON}
void main(){
  // CSS pixels from the canvas's top left.
  vec2 p = vec2(gl_FragCoord.x, uSize.y*uDpr - gl_FragCoord.y)/uDpr;
  vec2 centre = uBox.xy + uBox.zw*.5, q = p - centre;
  float d = sdRound(q, uBox.zw*.5, uRadius), px = .75/uDpr;
  float inside = smoothstep(.5, -.5, d + 1.5);
  float a = 0., amount = 0.;

  // The sun grown and set low enough that the pause sits whole inside it. Sized by the button's shape: in a square
  // button it's narrower, with room each side, and its horizon a little higher.
  float r0 = min(uBox.w*.5, uBox.z*.36), hz = min(uBox.w*.21, r0 - uBox.w*.2);
  float r = r0*(1. + .06*uBass + .03*uBeat + .024*uHover);
  float lift = uSmall > .5 ? uBox.w*.065 : 0.;
  vec2 s = vec2(q.x, hz - q.y);
  float sunk = (1. - uRise)*(r*1.05 + lift) - lift;
  float dd = length(s + vec2(0., sunk));
  if (s.y > 0.) {
    float rel = clamp(s.y/r, 0., 1.);
    // Fine slits low on the sun, below the icon, drifting down into the water.
    float open = .5 - .36*(1. - rel/.13);
    float slit = smoothstep(open, open + .14, abs(fract(rel*11. + uTime*.12) - .5)*2.);
    float disc = smoothstep(r + px, r - px, dd)*mix(slit, 1., max(uSmall, smoothstep(.08, .13, rel)));
    float sky = exp(-max(dd - r, 0.)/(uBox.w*.26))*(.16 + .14*uBass + .1*uBeat)*uRise;
    float more = 0.;
    if (uMomentK > 0. && uMoment > 1.5) {
      if (uMoment < 2.5) {
        // Rings: its outline repeats up the sky and travels out, fainter as it goes.
        float w = abs(fract((dd - r)/(uBox.w*.2) - uTime*.45) - .5)*2.;
        more = smoothstep(.3, .1, w)*.6*uMomentK*exp(-(dd - r)/(uBox.w*.5))*step(r + 1.5, dd);
      } else {
        // An eclipse: the sun thins to a ring of light, the pause inside it, and the glow widens.
        disc *= mix(1., smoothstep(r - uBox.w*.085, r - uBox.w*.045, dd), uMomentK);
        sky *= 1. + 1.6*uMomentK;
      }
    }
    a = max(max(disc*.95, sky), more);
    amount = 1.;
  } else {
    float v = -s.y/(uBox.w*.29);
    float row = fract(v*3.3 - uTime*.25);
    // The light on the water follows the sun up: nearest the horizon first, widening as it clears.
    float wide = r*(.92 - .5*v)*(.5 + .6*band(v*.9))*smoothstep(v*.6, v*.6 + .4, uRise) + 1.5*sin(v*20. + uTime*2.)*uRise;
    // The water's moment: the light spreads along each line to the button's edges, the far ends broken and glinting, and draws back in.
    float sea = uMoment < 1.5 ? uMomentK : 0.;
    float full = uBox.z*.5 - 5.;
    float reach = mix(wide, max(wide, full*(1. - .12*v)), sea);
    float glint = mix(1., .45 + .55*sin(abs(s.x)*.42 - uTime*2.2 + v*7.), sea*smoothstep(wide*.8, wide*1.5 + 4., abs(s.x)));
    a = smoothstep(.34, .2, abs(row - .5))*smoothstep(reach + 1., reach - 3. - 6.*sea, abs(s.x))*(.75 - .45*v + .2*sea)*step(.5, wide)*glint;
    amount = 1. - .5*v;
  }
  // A hair of a horizon.
  float line = smoothstep(.7, .2, abs(s.y))*.22;
  amount = mix(amount, 0., step(a, line));
  a = clamp(max(a, line), 0., 1.)*inside;
  vec4 acc = vec4(mix(uInk, uAccent, clamp(amount, 0., 1.))*a, a);

  // A line on the button's edge, a glint going round it, brighter with each beat, and a soft glow outside on the beat.
  float around = atan(q.y, q.x)/6.2831853 + .5;
  float glint = pow(.5 + .5*cos(6.2831853*(around - uTime*.05)), 4.);
  float edge = smoothstep(1., .3, abs(d + .5))*(.24 + .5*uBeat + .26*glint);
  vec3 lc = mix(uInk, uAccent, min(1., uBeat*1.2));
  acc = acc*(1. - edge) + vec4(lc*edge, edge);
  float halo = step(0., d)*exp(-max(d, 0.)/3.5)*uBeat*.16;
  acc += vec4(lc*halo, halo)*(1. - acc.a);
  gl_FragColor = acc*uOn;
}`;
