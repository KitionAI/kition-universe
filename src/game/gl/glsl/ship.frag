in vec3 w, nn, m, mn; flat in float mat; in vec4 lp; out vec4 o;
uniform vec3 eye, sun, planet, air, glow; uniform float shade, burn, T; uniform mat3 N[6]; uniform mediump sampler2DShadow S;
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }
float lit() {
  vec3 q = lp.xyz / lp.w * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; float s = 0.;
  for (int i = 0; i < 9; i++) s += texture(S, vec3(q.xy + (vec2(i % 3, i / 3) - 1.) / 2600., q.z - .0026)); return s / 9.;
}
vec3 env(vec3 d, float r) { // what a shiny part sees: the planet below, the sun, a little fill
  float pf = smoothstep(.05 - r * .6, .45 + r * .6, dot(d, planet));
  vec3 c = mix(air, vec3(.7), .3) * .62 * pf * max(dot(-planet, sun) * .6 + .5, .12);
  c += vec3(.05, .055, .065) * smoothstep(-.2, .9, dot(d, normalize(vec3(.3, .8, .5))));
  return c + pow(max(dot(d, sun), 0.), mix(900., 7., sqrt(r))) * vec3(1., .93, .82) * mix(20., .5, sqrt(r)) + .006;
}
void main() {
  if (shade > .5) { o = vec4(0); return; }
  vec3 v = normalize(eye - w), n = normalize(nn), al = vec3(.5), em = vec3(0); if (dot(n, v) < 0.) n = -n;
  float ro = .5, me = 0., fw = length(fwidth(m)); mat3 B = N[0];
  if (mat < 1.5) { // gold foil: creases that fade before they turn to sparkle
    float f1 = 1. - smoothstep(.02, .07, fw), f2 = 1. - smoothstep(.008, .03, fw);
    vec3 a = vec3(vn(m * 17.), vn(m * 17. + 9.), vn(m * 17. + 21.)) - .5, b = vec3(vn(m * 43.), vn(m * 43. + 9.), vn(m * 43. + 21.)) - .5;
    n = normalize(n + a * .62 * f1 + b * .3 * f2); al = vec3(1., .62, .24); ro = mix(.38, .27, f1); me = 1.;
    float s = smoothstep(.012, .0, abs(fract(m.x * 2.1 + .5) - .5) / 2.1) + smoothstep(.01, .0, abs(abs(m.y) - .23)); al *= 1. - .55 * min(s, 1.);
  } else if (mat < 2.5) { vec3 a = vec3(vn(m * 30.), vn(m * 30. + 9.), vn(m * 30. + 21.)) - .5; n = normalize(n + a * .10); al = vec3(.66, .66, .65); ro = .40; me = .85; }
  else if (mat < 3.5) { al = vec3(.42, .43, .45) * (.8 + .4 * vn(m * 60.)); ro = .42; me = .9; }
  else if (mat < 4.5) { al = vec3(.09, .085, .08); ro = .38; me = .7; float h = smoothstep(-1.3, -2.05, m.x); em += burn * h * vec3(1., .32, .08) * 2.2; al = mix(al, vec3(.34, .24, .2), smoothstep(-1.4, -2., m.x) * .5); }
  else if (mat < 5.5) { // solar cells on one side, a pale frame on the other
    float z = abs(m.z) - 1.1, pn = floor(z / 1.02); vec2 u = vec2(m.x / .62, mod(z, 1.02) / .99), g = vec2(u.x * 4. + .5, u.y * 7.), c = fract(g), id = floor(g), aw = fwidth(g);
    float ln = min(mix(smoothstep(.04 - aw.x * .6, .04 + aw.x * .6, min(c.x, 1. - c.x)), .92, smoothstep(.3, .8, aw.x)), mix(smoothstep(.05 - aw.y * .6, .05 + aw.y * .6, min(c.y, 1. - c.y)), .90, smoothstep(.3, .8, aw.y)));
    al = mix(vec3(.45, .4, .33), vec3(.012, .018, .07) * (.7 + .8 * h13(vec3(id, pn * 7. + sign(m.z)))), ln); al = mix(vec3(.3), al, mix(1., smoothstep(.0, .03 + aw.x, abs(c.x - .33)) * smoothstep(.0, .03 + aw.x, abs(c.x - .67)), .6 * (1. - smoothstep(.15, .5, aw.x)))); ro = .17; me = .35;
    if (mn.y < -.5) { al = vec3(.5, .47, .42) * (.8 + .2 * step(.08, min(fract(u.x * 2.), fract(u.y * 3.)))); ro = .6; me = .1; }
  } else if (mat < 6.5) { al = vec3(.83, .83, .81) * (.93 + .1 * vn(m * 24.)); ro = .55; }
  else { al = vec3(.02); em += vec3(1., .12, .05) * 9. * step(.86, fract(T * .55)); }
  vec3 f0 = mix(vec3(.04), al, me), h = normalize(sun + v); float nl = max(dot(n, sun), 0.), nv = max(dot(n, v), .02), nh = max(dot(n, h), 0.), vh = max(dot(v, h), 0.);
  float s = nl > 0. ? lit() : 0., a = ro * ro, k = (ro + 1.) * (ro + 1.) / 8., G = 1. / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
  vec3 F = f0 + (1. - f0) * pow(1. - vh, 5.), c = (al * (1. - me) / PI + F * min(ggx(nh, a) * G * .25, 4.)) * nl * s * vec3(1., .95, .88) * 6.2;
  float pd = .5 + .5 * dot(n, planet); c += al * (1. - me * .55) * mix(air, vec3(.8), .4) * (pd * pd * .34 + .035);
  c += (f0 + (max(vec3(1. - ro), f0) - f0) * pow(1. - nv, 5.)) * env(reflect(-v, n), ro) * mix(.35, 1., s);
  o = vec4(min(c + em + glow * (.25 + pow(1. - nv, 2.)), vec3(24.)), 1.);
}
