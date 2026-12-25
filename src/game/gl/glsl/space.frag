// Space: stars, up to 17 planets, one of them close by with its air, its ring and, in the
// story, its inside. Everything here is one full-screen pass, drawn at its own resolution.
out vec4 o;
uniform vec2 R, sh; uniform float T, fl;
uniform vec3 ro, cw, cu, cv, sun;
uniform int n, near;
uniform vec4 C[17];                 // centre and radius
uniform vec3 lo[17], mi[17], hi[17];
uniform vec4 K[17];                 // sea level, clouds, gas bands, city lights
uniform vec4 E[17];                 // seed, ring, lit 0..1, beat
uniform float cut, core, wave;      // the opened planet, its new core, the shock wave that rebuilds the surface
uniform mat3 PB;                    // the opened planet's own frame
uniform mat3 SB; uniform float burn; uniform vec3 so; // the probe's frame, its exhaust, its place

float relief(vec3 p, float sd, int oc) { vec3 q = p * 1.9 + sd; float w = fbm(q * 1.2, 3); return fbm(q + vec3(w, w * .6, -w) * 1.5, oc); }

// Surface colour of planet i at unit normal p, seen from v. px is the size of a pixel on the unit sphere.
vec3 ground(int i, vec3 p, vec3 v, vec3 l, int oc, float px, vec4 k) {
  float sd = E[i].x, beat = E[i].w, e = .0035 + px, wet = 0., land = 1.;
  float n0 = dot(p, l), h = relief(p, sd, oc);
  vec3 al, nn = p;
  if (k.z > .01) { // a gas giant: sheared bands with storms
    float w = fbm(p * vec3(2.2, 5., 2.2) + sd, oc > 5 ? 5 : 3), y = p.y * k.z * 7. + (w - .5) * 2.6 + (h - .5) * 1.1;
    float b = .5 + .5 * sin(y * 2.1), b2 = fbm(vec3(y * 1.7, sd, w * 2.), 4);
    al = mix(lo[i], mi[i], smoothstep(.15, .75, b)); al = mix(al, hi[i], smoothstep(.5, .85, b2) * .75);
    al *= .82 + .36 * fbm(p * vec3(5., 26., 5.) + w * 3., 4);
    al *= 1. + beat * .55 * smoothstep(.55, .95, sin(y * 2.1 + beat * 3.));
  } else {
    land = smoothstep(k.x - .006, k.x + .006, h);
    if (n0 > -.2) {
      vec3 g = vec3(relief(p + vec3(e, 0, 0), sd, oc), relief(p + vec3(0, e, 0), sd, oc), relief(p + vec3(0, 0, e), sd, oc)) - h;
      g -= p * dot(g, p); nn = normalize(p - g / e * .16 * land);
    }
    float t = clamp((h - k.x) / (.78 - k.x), 0., 1.);
    al = mix(lo[i], mi[i], smoothstep(.0, .42, t)); al = mix(al, hi[i], smoothstep(.45, .95, t + .18 * (fbm(p * 22. + sd, 3) - .5)));
    al *= .78 + .44 * fbm(p * 31. + sd, 3);
    al = mix(mix(vec3(.006, .02, .045), vec3(.02, .09, .13), smoothstep(k.x - .12, k.x, h)), al, land); wet = 1. - land;
  }
  float day = smoothstep(-.06, .16, n0);
  vec3 c = al * max(dot(nn, l), 0.) * day * 3.1;
  c += wet * pow(max(dot(p, normalize(l + v)), 0.), 190.) * day * vec3(1., .86, .68) * 2.4;
  if (k.y > .01) {
    vec3 q = p * 2.7 + sd * 1.7 + vec3(T * .0035, 0, 0); float w = fbm(q * 1.1, 3);
    float cl = smoothstep(.62 - k.y * .25, .86 - k.y * .2, fbm(q + vec3(w * 1.9, w * .4, w) * 1.1, oc));
    c = mix(c, vec3(.93, .95, 1.) * max(n0 + .05, 0.) * day * 2.7, cl * .94); land *= 1. - cl;
  }
  float nt = 1. - smoothstep(-.16, .03, n0);
  if (k.w > .01 && nt > 0.) {
    float city = smoothstep(.55, .76, fbm(p * 9. + sd, 5)) * pow(vn(p * 310.), 2.) * (.25 + 1.9 * smoothstep(.55, .9, vn(p * 760.))) * land;
    c += nt * city * k.w * vec3(1., .62, .28) * 3.2;
  }
  return c + al * .004;
}
vec3 stars(vec3 d) {
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float s = 170. + float(i) * 150.; vec3 p = d * s, id = floor(p); float r = h13(id + float(i) * 17.);
    if (r > .9965) { vec3 q = fract(p) - .5; float m = pow(h13(id + 3.3), 9.) * 7. + .16; c += m * smoothstep(.34, .0, length(q)) * mix(vec3(.72, .82, 1.), vec3(1., .82, .62), h13(id + 9.1)); }
  }
  float b = exp(-pow(dot(d, normalize(vec3(.35, .85, .4))) * 3.2, 2.)), f = fbm(d * 4. + 2., 5);
  return c + b * vec3(.018, .017, .021) * smoothstep(.35, .8, f) * 1.6;
}
vec2 sph(vec3 a, vec3 d, float r) { float b = dot(a, d), c = dot(a, a) - r * r, h = b * b - c; if (h < 0.) return vec2(-1); h = sqrt(h); return vec2(-b - h, -b + h); }

// ── the opened planet: crust, mantle, core ──
vec3 strata(vec3 q, float r) {
  float f = fbm(q * 7., 4); vec3 c, old = mix(vec3(.05, .045, .04), vec3(.16, .14, .125), fbm(q * 13., 5));
  if (r > .985) c = vec3(.5, .62, .75) * .35;
  else if (r > .80) { float l = smoothstep(.35, .5, abs(fract((r - .8) * 28.) - .5)); c = mix(vec3(.11, .075, .05), vec3(.36, .2, .1), l * .55 + .3 * f); }
  else {
    float k = (r - .40) / .40, l = smoothstep(.42, .5, abs(fract(k * 9.) - .5)), th = atan(q.y, length(q.xz)) * 18., g = smoothstep(.46, .5, abs(fract(th) - .5));
    c = mix(vec3(.10, .045, .02), vec3(.62, .2, .05), pow(1. - k, 2.2)) * (.6 + .7 * f); c += (l * .5 + g * .35) * vec3(1., .55, .2) * (1.15 - k) * .55;
  }
  return mix(old, c, core);
}
vec4 opened(vec3 po, vec3 d, float R_, float tN) {
  float e = R_ * (1. - cut) * .72; vec3 q = po + d * tN; if (cut < .01 || q.x < e || q.y < e || q.z < e) return vec4(0);
  float best = 1e9; vec3 c = vec3(0); vec2 cs = sph(po, d, R_ * .40);
  for (int i = 0; i < 3; i++) {
    float dn = i == 0 ? d.x : i == 1 ? d.y : d.z, on = i == 0 ? po.x : i == 1 ? po.y : po.z; if (abs(dn) < 1e-5) continue;
    float t = (e - on) / dn; if (t < tN || t > best) continue; vec3 p = po + d * t;
    vec3 u = i == 0 ? vec3(e + 1e-3, p.y, p.z) : i == 1 ? vec3(p.x, e + 1e-3, p.z) : vec3(p.x, p.y, e + 1e-3);
    if (u.x < e || u.y < e || u.z < e) continue; float r = length(p) / R_; if (r > 1.) continue;
    best = t; vec3 col = strata(p / R_, r); float glow = exp(-(r - .4) * 5.5); vec3 nn = i == 0 ? vec3(1, 0, 0) : i == 1 ? vec3(0, 1, 0) : vec3(0, 0, 1);
    float lit = max(dot(nn, PB * sun), 0.) * .55 + .10; c = col * lit * 1.5 + core * glow * vec3(1., .34, .08) * .55 + core * col * glow * 1.6;
  }
  if (cs.x > tN && cs.x < best) {
    best = cs.x; vec3 p = (po + d * cs.x) / (R_ * .40); vec2 g = vec2(atan(p.z, p.x) * 16. / PI, asin(clamp(p.y, -1., 1.)) / PI * 16.), f = abs(fract(g) - .5);
    float seam = smoothstep(.40, .47, max(f.x, f.y)), tw = .65 + .35 * sin(T * 1.7 + h13(vec3(floor(g), 3.)) * 20.), nv = max(dot(p, -d), 0.);
    vec3 hot = mix(vec3(1., .42, .1), vec3(1., .82, .52), pow(nv, 1.6)) * (1.4 + 1.5 * tw) * (1. - seam * .82), cold = mix(vec3(.05), vec3(.17, .15, .14), fbm(p * 6., 5)) * (.3 + nv);
    c = mix(cold, hot, core);
  }
  return best < 1e8 ? vec4(c, best) : vec4(0);
}
vec3 plume(vec3 wo, vec3 wd, float far) {
  if (burn < .01) return vec3(0);
  vec3 a_ = SB * (wo - so), d_ = SB * wd; vec2 bs = sph(a_ + vec3(5.2, 0, 0), d_, 4.3); if (bs.y < 0.) return vec3(0);
  float a = max(bs.x, 0.), b = min(bs.y, far); if (b <= a) return vec3(0); vec3 c = vec3(0); float st = (b - a) / 26., j = h13(vec3(gl_FragCoord.xy, T));
  for (int i = 0; i < 26; i++) {
    vec3 p = a_ + d_ * (a + st * (float(i) + j)); float x = -p.x - 2.; if (x < 0.) continue; float r = length(p.yz), w = .16 + x * .17;
    c += (exp(-r * r / (w * w)) * exp(-x * .62) * (.6 + .4 * cos(x * 9. - T * 3.) * exp(-x * .9)) * vec3(.32, .5, 1.) * .9 + exp(-r * r / .012) * exp(-x * 1.5) * vec3(1., .86, .72) * 6.) * st;
  }
  return c * burn * 2.1;
}
void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - R) / R.y - sh;
  vec3 rd = normalize(uv.x * cu + uv.y * cv + fl * cw), c = stars(rd);
  float far = 1e6, sd = dot(rd, sun), blk = 1., pix = 2. / (R.y * fl);
  int hit = -1; vec3 halo = vec3(0);
  for (int i = 0; i < n; i++) {
    if (E[i].z < .004) continue; // not lit yet: nothing there
    vec3 a = ro - C[i].xyz; float r = C[i].w, b = dot(a, rd); vec2 h = sph(a, rd, r);
    if (h.x > 0. && h.x < far) { far = h.x; hit = i; }
    vec2 q = sph(a, sun, r * 1.004); if (q.y > 0. && q.x > 0.) blk = 0.;
    if (i != near && b < 0.) { // a far planet's air is a thin glow just outside its edge
      vec3 m = a - rd * b; float e = length(m) / r - 1.; if (e > 0. && e < .5) halo += exp(-e * 15.) * max(dot(m / length(m), sun) + .3, 0.) * mix(hi[i], vec3(.45, .68, 1.), .45) * .34 * E[i].z;
    }
  }
  c += smoothstep(.99985, .99993, sd) * vec3(60.);
  if (hit >= 0) c = vec3(0);
  if (hit >= 0 && hit != near) {
    vec3 p = (ro + rd * far - C[hit].xyz) / C[hit].w; float px = far * pix / C[hit].w;
    float g = pow(1. - max(dot(p, -rd), 0.), 3.) * max(dot(p, sun) + .25, 0.), aa = smoothstep(0., px * 3., dot(p, -rd) * dot(p, -rd));
    c = (ground(hit, p, -rd, sun, px > .02 ? 4 : 5, px * .6, K[hit]) + g * mix(hi[hit], vec3(.6, .8, 1.), .5) * .8) * aa * E[hit].z + vec3(.004, .005, .007) * (1. - E[hit].z) * aa;
  }
  if (near >= 0) {
    int i = near; vec3 po = ro - C[i].xyz, A = K[i].z > 0. ? mix(hi[i], vec3(.35, .6, 1.), .5) : vec3(.32, .6, 1.); float Rp = C[i].w;
    vec2 at = sph(po, rd, Rp * 1.028);
    if (hit == i) {
      vec3 p = (po + rd * far) / Rp, ln = PB * p; vec4 op = opened(PB * po, PB * rd, Rp, far);
      if (op.w > 0.) { c = op.rgb; far = op.w; at = vec2(-1); }
      else {
        float px = far * pix / Rp, wv = acos(clamp(ln.y, -1., 1.)) / PI; vec3 g;
        if (wave < .999 && wv > wave) { // the old world: flat tiles, as a screenshot would show it
          vec3 b = normalize((floor(ln * 11.) + .5) / 11.), a = ground(i, transpose(PB) * b, -rd, sun, 4, .02, vec4(K[i].x, 0., K[i].z, 0.)), ed = abs(fract(ln * 11.) - .5);
          g = floor(dot(a, vec3(.3, .6, .1)) * 7. + .5) / 7. * vec3(.62, .66, .7) * mix(.55, 1., smoothstep(.5, .46, max(max(ed.x, ed.y), ed.z))) + .004;
        } else g = ground(i, p, -rd, sun, px < .0016 ? 7 : 6, px * .6, K[i]);
        if (wave < .999) { float w = abs(wv - wave); g += exp(-w * 90.) * vec3(1., .5, .18) * 5. + exp(-w * 14.) * step(wv, wave) * vec3(1., .4, .12) * .5; }
        c = g * E[i].z;
      }
    }
    if (at.y > 0. && at.x < far) { // single scattering through a thin shell
      float a = max(at.x, 0.), b = min(at.y, far), st = (b - a) / 12., od = 0., Hh = Rp * .0062; vec3 sc = vec3(0), be = A * vec3(.9, 1., 1.15) * 1.25;
      for (int j = 0; j < 12; j++) {
        vec3 p = po + rd * (a + st * (float(j) + .5)); float r = length(p), de = exp(-(r - Rp) / Hh) * st / (Rp * .035); od += de;
        float mu = dot(p / r, sun), path = 1. / (max(mu, 0.) + .09) * exp(-(r - Rp) / Hh) * .42;
        sc += de * smoothstep(-.13, .06, mu) * exp(-(vec3(.18, .5, 1.25) * path * 1.5) - od * .22);
      }
      float ph = .75 * (1. + sd * sd) * .5 + .9 * pow(max(sd, 0.), 9.), q = clamp(1. - wave, 0., 1.);
      sc = mix(sc, vec3(dot(sc, vec3(.33))), q * .8) * (1. - .6 * q);
      c = c * exp(-od * vec3(.05, .1, .2)) + sc * be * ph * .62 * (1. + E[i].w * 1.4) * E[i].z;
    }
  }
  for (int i = 0; i < n; i++) if (E[i].y > .01) {
    vec3 po = ro - C[i].xyz, rn = normalize(vec3(.28, 1., .18)); float t = -dot(po, rn) / dot(rd, rn);
    if (t > 0. && t < far) {
      vec3 p = po + rd * t; float r = length(p) / C[i].w;
      if (r > 1.28 && r < 2.25) {
        float k = (r - 1.28) / .97, d = (.35 + .65 * fbm(vec3(k * 34., 1., E[i].x), 4)) * smoothstep(0., .05, k) * smoothstep(1., .93, k) * (1. - .85 * smoothstep(.02, .0, abs(k - .62) - .012));
        vec2 s = sph(p, sun, C[i].w); c = mix(c, mix(mi[i], hi[i], .6) * 1.35 * (s.y > 0. && s.x > 0. ? .03 : 1.) * (.35 + .65 * abs(dot(rn, sun)) + .25), d * .86 * E[i].z);
      }
    }
  }
  if (hit < 0) c += halo;
  c += plume(ro, rd, far);
  if (blk > .5) { float g = max(sd, 0.); c += (pow(g, 2600.) * 5. + pow(g, 240.) * .42 + pow(g, 22.) * .05) * vec3(1., .86, .68); }
  o = vec4(min(c, vec3(40.)), 1.);
}
