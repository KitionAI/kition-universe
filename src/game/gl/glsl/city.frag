// The city: one block is one spreadsheet cell. `P` holds the time at which each block got its power back.
in vec3 w; flat in vec3 nn; flat in vec4 A, B; out vec4 o;
uniform vec3 eye; uniform float T, gnd, lights; uniform highp sampler2D P;
float on(vec2 c, float s) {
  ivec2 i = clamp(ivec2(c + vec2(26., 40.) + .5), ivec2(0), ivec2(52, 49)); float t = T - texelFetch(P, i, 0).r - s * .35;
  return t < 0. ? 0. : t < .35 ? step(.45, fract(sin(floor(t * 26.) + s * 50.) * 43.7)) : 1.;
}
float river(vec2 p) { return abs(p.y + 7.3 + sin(p.x * .32) * .9); }
void main() {
  vec3 c; float D = length(w - eye); vec3 moon = normalize(vec3(-.5, .62, -.35));
  if (gnd > .5) {
    vec2 g = w.xz, r = abs(fract(g + .5) - .5), id = floor(g + .5); float P_ = on(id, h21(id) * .6), fw = max(fwidth(g.x), fwidth(g.y)), nf = 1. / (1. + fw * fw * 900.);
    c = mix(vec3(.010, .013, .017) + .006 * vn2(g * 9.), vec3(.006, .007, .009), max(smoothstep(.10 + fw, .085, r.x), smoothstep(.10 + fw, .085, r.y))) * vec3(1., 1.1, 1.35);
    float lp = 0., pool = 0.;
    for (int k = 0; k < 2; k++) { vec2 q = k == 0 ? g : g.yx; float s = abs(fract(q.x + .5) - .5), a = (fract(q.y * 4.) - .5) / 4., e = length(vec2(s - .088, a)); lp += smoothstep(.016 + fw * .8, .0, e); pool += exp(-e * e * 340.) + exp(-s * s * 60.) * .16; }
    c += P_ * (lp * vec3(1., .66, .32) * 4.6 * nf + pool * mix(.55, 1., nf) * vec3(1., .5, .17) * .30);
    for (int k = 0; k < 2; k++) { // cars: white one way, red the other
      vec2 q = k == 0 ? g : g.yx; float ln = floor(q.x + .5), big = step(.45, h21(vec2(ln, float(k) + 4.)));
      for (int j = 0; j < 2; j++) {
        float dir = j == 0 ? 1. : -1., s = q.x - ln - dir * .034, u = q.y * 1.9 + dir * T * (.55 + .4 * h21(vec2(ln, float(j)))), f = fract(u) - .5, ex = step(.42, h21(vec2(floor(u), ln * 3. + float(j))));
        float hd = exp(-pow(s / (.013 + fw * .4), 2.)) * exp(-pow(f / (.05 + fw), 2.)), tr = exp(-pow(s / (.02 + fw * .4), 2.)) * smoothstep(.45, .0, f * -dir) * step(0., f * -dir) * .22;
        c += ex * (.35 + .65 * big) * (hd + tr) * (j == 0 ? vec3(1., .92, .78) : vec3(1., .10, .04)) * mix(.7, 1.7, P_) * nf;
      }
    }
    float rv = river(g);
    if (rv < .95) {
      float bank = smoothstep(.95, .9, rv), P2 = on(vec2(floor(g.x + .5), -9.), .3), st = pow(vn2(vec2(g.x * 7., g.y * 1.2 + T * .05)), 3.) * vn2(vec2(g.x * 18.9 + 4., g.y * 3.6 + T * .15)), bx = abs(g.x - round(g.x / 6.) * 6.);
      c = mix(c, vec3(.004, .008, .014) + P2 * (st * vec3(1., .55, .22) * 1.6 * (.4 + .6 * smoothstep(.9, .1, rv)) + vec3(.02, .012, .006)), bank);
      c = mix(c, vec3(.02) + P_ * vec3(1., .6, .28) * (.25 + 2. * smoothstep(.05, .0, abs(bx - .085)) * step(.6, fract(g.y * 6.))), step(bx, .10) * bank);
    }
  } else {
    float s = B.y, P_ = on(B.zw, s), ml = max(dot(nn, moon), 0.); vec2 sz = vec2(.036 + .014 * fract(s * 7.), .046 + .01 * fract(s * 13.));
    c = mix(vec3(.020, .024, .030), vec3(.038, .034, .030), fract(s * 5.)) * (.18 + ml * 1.15) * vec3(.75, .95, 1.3);
    if (nn.y > .5) {
      float e = min(A.z * .5 - abs(w.x - A.x), A.w * .5 - abs(w.z - A.y)); c *= e < .012 ? 1.7 : .8; c += P_ * vec3(1., .55, .22) * .018;
      vec2 q = abs(w.xz - A.xy - vec2(.2, -.15) * A.zw); if (q.x < A.z * .13 && q.y < A.w * .16) c *= 1.8;
      if (B.x > 1.15) c += smoothstep(.03, .0, length(w.xz - A.xy)) * vec3(1., .06, .03) * 9. * (.25 + .75 * step(.5, fract(T * .6 + s)));
    } else {
      vec2 uv = vec2(nn.x != 0. ? w.z - A.y : w.x - A.x, w.y) / sz, f = fract(uv) - .5, i = floor(uv), aw = fwidth(uv); float far = smoothstep(.35, .95, max(aw.x, aw.y));
      float m = mix(smoothstep(.36 + aw.x * .5, .30 - aw.x * .3, abs(f.x)) * smoothstep(.34 + aw.y * .5, .26 - aw.y * .3, abs(f.y)), .40, far);
      float den = .16 + .42 * fract(s * 11.), lit = mix(step(h21(i + s * 91. + nn.xz * 7.), den + step(.86, h21(vec2(i.y, s * 31.))) * .55), den, far), t = h21(i.yx + s * 17.);
      vec3 k = t < .55 ? vec3(1., .63, .30) : t < .85 ? vec3(1., .84, .62) : vec3(.66, .83, 1.); if (fract(s * 23.) > .72) k = mix(k, vec3(.72, .88, 1.), .75); k = mix(k, vec3(1., .72, .44), far);
      c += P_ * m * lit * k * mix(.35 + 1.9 * pow(h21(i * 1.7 + s), 2.5), .72, far) * 1.35; c *= mix(1., .72 + .28 * m, .5); c += P_ * vec3(1., .48, .16) * exp(-w.y * 11.) * .17;
      if (B.x > 1.5) c += P_ * smoothstep(.09, .0, B.x - w.y) * mix(vec3(.5, .75, 1.), vec3(1., .7, .4), step(.5, fract(s * 3.))) * .8;
    }
    c *= mix(.45, 1., smoothstep(0., .10, w.y));
  }
  c = mix(c, mix(vec3(.007, .012, .021), vec3(.050, .034, .026), lights), 1. - exp(-max(D - 7., 0.) * .030));
  o = vec4(c, 1.);
}
