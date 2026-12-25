// Paints one world as a map (longitude across, latitude up). Colour as a square root, height in alpha.
in vec2 u; out vec4 o; uniform int t, way; uniform float sd; uniform vec3 ca, cb, cc, cg;
float crater(vec3 p, float s, float dens) { // bowls with a bright rim, at one size
  vec3 q = p * s, id = floor(q); float h = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = id + vec3(x, y, z); if (h13(c + s) > dens) continue; vec3 k = c + .2 + .6 * vec3(h13(c + 1.7), h13(c + 5.1), h13(c + 9.3));
    float r = .22 + .3 * h13(c + 3.3), d = length(q - k) / r; h += d < 1. ? -(1. - d * d) * .9 + smoothstep(.72, 1., d) * .7 : .7 * exp(-(d - 1.) * 6.);
  } return h;
}
float ridge(vec3 p, int n) { return 1. - abs(fbm(p, n) * 2. - 1.); }
vec3 cells(vec3 p) { // how far to the nearest point, how much farther to the next one, and a number for the cell
  vec3 i = floor(p); float a = 9., b = 9., k = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = i + vec3(x, y, z), d = c + vec3(h13(c), h13(c + 7.), h13(c + 13.)) - p; float l = dot(d, d); if (l < a) { b = a; a = l; k = h13(c + 3.); } else b = min(b, l); } return vec3(sqrt(a), sqrt(b) - sqrt(a), k);
}
vec3 some(float k) { return normalize(vec3(h13(vec3(sd, k, 1.)), h13(vec3(sd, k, 2.)), h13(vec3(sd, k, 3.))) - .5); }
// A world nobody has seen: fourteen ways to make ground, with three colours. A height under .2 is where it glows, or where it is open.
void wild(vec3 p, out vec3 c, out float h) {
  vec3 s = vec3(sd, sd * 1.7, -sd), v; float r = h13(s), f = fbm(p * 2.2 + s, 6), w = fbm(p * 1.3 + s.zxy, 4), k; h = .4 + .45 * f; c = mix(ca, cb, smoothstep(.3, .7, f));
  if (way == 0) { v = cells(p * (2. + 2.5 * r) + f * .7 + s); k = smoothstep(.10, .02, v.y); c *= .6 + .9 * v.z; h = mix(h, .04, k); c = mix(c, cg, k); } // cracked, and hot under it
  else if (way == 1) { // bands and storms
    k = fbm(vec3(p.x * 2., p.y * 14., p.z * 2.) + w * 2.5 + s, 5); c = mix(ca, cb, smoothstep(-.5, .6, sin(p.y * (9. + 18. * r) + w * 6.) + k - .5)); c = mix(c, cc, smoothstep(.56, .74, k)); h = .45 + .08 * k;
    for (float i = 0.; i < 4.; i++) { vec3 d = some(i); d.y *= .5; d = normalize(d); float z = .10 + .22 * h13(vec3(sd, i, 9.)), a = length((p - d) * vec3(1., 1.8, 1.)) / z; c = mix(c, mix(cc, ca, .5 + .5 * sin(a * 9. + f * 14.)), smoothstep(1.1, .85, a)); }
  } else if (way == 2) { // an eye that always looks at its sun
    vec3 d = some(1.), y = normalize(cross(d, vec3(.3, 1., .2))); float a = acos(clamp(dot(p, d), -1., 1.)) + (f - .5) * .16, an = atan(dot(p, y), dot(p, cross(d, y))), z = .22 + .2 * r; k = vn(vec3(cos(an) * 14., sin(an) * 14., a * 2.)); c = mix(vec3(.80, .82, .84), cb, .25 * f + smoothstep(.6, .75, fbm(p * 5. + s, 5)) * .5); c = mix(c, mix(cb, cc, k) * (.5 + k), smoothstep(z * 2.9, z * 2.7, a)); c = mix(c, ca * .12, smoothstep(z * 1.12, z, a)); c = mix(c, cg, smoothstep(.05, .0, abs(a - z * 1.12)) * .8); h = .45 + .3 * k * step(a, z * 2.8);
  } else if (way == 3) { // seas and lands, in colours of its own
    k = fbm(p * 1.6 + w * 1.4 + s, 8); float l = smoothstep(.50, .512, k + (r - .5) * .12), m = smoothstep(.5, .68, k); c = mix(ca * mix(.35, 1., smoothstep(.36, .5, k)), mix(cb, cc, m), l); h = l > .5 ? .42 + .5 * m : .3; float q = fbm(p * 2.4 + fbm(p * 3. - s, 5) * 2.4 + 5., 7); c = mix(c, vec3(.88), smoothstep(.54, .72, q) * .85);
  } else if (way == 4) { v = cells(p * (3. + 5. * r) + s); c = mix(mix(ca, cb, v.z), cc, step(.82, v.z)) * (.55 + .7 * v.y + .3 * f); h = .32 + .5 * v.z - .10 * smoothstep(.07, .0, v.y) + .1; } // crystals
  else if (way == 5) { k = 1. - abs(sin(p.y * 17. + p.x * 7. + w * 21.)); c = mix(ca, cb, k); c = mix(c, cc, smoothstep(.5, .72, fbm(p * 1.2 - s, 5)) * .8) * (.7 + .5 * f); h = .32 + .4 * k * k; } // dunes
  else if (way == 6) { k = smoothstep(-.05, .05, dot(p, some(2.)) + (fbm(p * 2.6 + s, 7) - .5) * .8); c = mix(ca * (.15 + .4 * f), mix(cb, cc, f), k); h = .35 + .4 * f + crater(p, 4., .5) * .1; } // two faces
  else if (way == 7) { v = cells(p * 5. + s); vec3 q = cells(p * 17. + s); k = smoothstep(.44, .58, w + r * .1); float g = max(smoothstep(.05, .01, v.y), max(smoothstep(.07, .02, q.y) * .7, smoothstep(.16, .06, q.x)) * step(.35, v.z)) * k; c = mix(ca * .5, cb * .5, f) * (.7 + .5 * v.z * k); h = mix(.45 + .2 * q.z * k, .04, step(.4, g)); c = mix(c, cg, g); } // somebody lives there
  else if (way == 8) { k = 0.; for (float i = 0.; i < 5.; i++) { float a = acos(clamp(dot(p, some(i + 4.)), -1., 1.)), z = 2. + 5. * h13(vec3(sd, i, 4.)); k += sin(a * z * 9. + f) * exp(-a * z * .8); } c = mix(c, cc, smoothstep(.05, .6, k)); c *= 1. - .5 * smoothstep(.05, .6, -k); h = .5 + .3 * k; } // rings of old blows
  else if (way == 9) { float a = fbm(p * 1.4 + s, 5), b = fbm(p * 1.5 + a * 4. + s, 5); k = fbm(p * 1.1 + b * 4.5, 6); c = mix(ca, cb, smoothstep(.34, .62, k)); c = mix(c, cc, smoothstep(.52, .68, b)); c *= .5 + a; h = .42 + .1 * k; } // ink in water
  else if (way == 10) { c = mix(vec3(.74, .78, .82), cb, .16 + .3 * smoothstep(.45, .7, f)); h = .7; for (float i = 0.; i < 14.; i++) { k = smoothstep(.016, .003, abs(dot(p, some(i + 20.)) + (fbm(p * 2.5 + i, 4) - .5) * .5 + .3 * sin(i * 9.))); c = mix(c, i < 9. ? ca : cc, k * .85); h -= .16 * k; } h = max(h, .3); } // ice, full of cracks
  else if (way == 11) { k = fbm(p * 1.9 + s, 6); float q = smoothstep(.495, .47, k + .04 * r); c = mix(c, cc, smoothstep(.56, .50, k) * .7); h = mix(.45 + .45 * f, .02, q); } // a shell, open
  else if (way == 12) { v = cells(p * 8. + s); k = max(smoothstep(.24, .08, v.x) * step(.45, v.z), smoothstep(.91, .97, ridge(p * 2. + s, 5))); c = mix(ca * .25, cb * .3, f); h = mix(.45 + .2 * f, .04, k); c = mix(c, cg, k); } // it glows in the dark
  else { k = fbm(p * 1.7 + s, 5) * 13.; float q = floor(k); c = mix(mix(ca, cb, h13(vec3(q, sd, 1.))), cc, step(.68, h13(vec3(q, sd, 2.)))) * (.65 + .5 * fract(k)); h = .3 + .55 * fract(q * .37); } // terraces
}
void main() {
  float lo = u.x * 2. * PI - PI, la = (u.y - .5) * PI; vec3 p = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo)), c; float h = .5;
  if (t > 11) wild(p, c, h);
  else if (t == 0) { // a stone
    float f = fbm(p * 2.6, 6), k = crater(p, 2.2, .7) * .5 + crater(p, 5., .6) * .25; h = f * .9 + k * .35; c = mix(vec3(.035, .028, .03), vec3(.17, .13, .125), f * f * 1.7); float hot = smoothstep(.90, .985, ridge(p * 2.4 + 6., 4)); c = mix(c, vec3(1., .30, .03), hot); h -= hot * .25;
  } else if (t == 1) { // the Moon
    float f = fbm(p * 2., 6), m = smoothstep(.47, .58, fbm(p * 1.35 + 3.1, 5)), k = crater(p, 3., .5) + crater(p, 7., .6) * .6 + crater(p, 15., .6) * .35 + crater(p, 32., .5) * .2;
    h = f * .4 + k * .25 * (1. - m * .7) + .3; c = mix(vec3(.66, .67, .70), vec3(.23, .245, .28), m * .85) * (.75 + .5 * fbm(p * 9., 5)) * (1. + k * .10);
    float a = acos(clamp(dot(p, normalize(vec3(.6, -.62, .5))), -1., 1.)); vec3 y = normalize(cross(p, vec3(.6, -.62, .5))); c += .25 * smoothstep(1.1, .06, a) * smoothstep(.55, .8, vn(y * 14.)); c = mix(c, vec3(.9), smoothstep(.07, .05, a));
  } else if (t == 2) { // Mercury: bronze, beaten all over
    float f = fbm(p * 3. + 8., 6), k = crater(p, 3.6, .75) + crater(p, 8., .7) * .6 + crater(p, 17., .7) * .4 + crater(p, 36., .6) * .22; h = f * .3 + k * .28 + .3;
    c = mix(vec3(.13, .075, .10), vec3(.40, .25, .27), f) * (1. + k * .30); c = mix(c, vec3(.16, .15, .30), smoothstep(.55, .68, fbm(p * 1.8 + 2., 4)) * .5);
  } else if (t == 3) { // Mars
    float f = fbm(p * 2.2 + 1.4, 7), g = ridge(p * 2.6 + 5., 6); h = f * .7 + g * .25 + crater(p, 6., .35) * .10; c = mix(vec3(.26, .035, .012), vec3(.72, .17, .045), smoothstep(.3, .66, f)); c = mix(c, vec3(.13, .035, .025), smoothstep(.52, .66, fbm(p * 1.7 + 9., 6)) * .8);
    c *= .75 + .5 * fbm(p * 14., 4); float v = smoothstep(.035, .0, abs(p.y + .12 + .05 * sin(lo * 2.) + (fbm(p * 7., 4) - .5) * .14)) * smoothstep(1.2, .4, abs(lo - .6)); c *= 1. - v * .6; h -= v * .3;
    float ice = smoothstep(.0, .04, abs(p.y) - (p.y > 0. ? .87 : .92) + (fbm(p * 6., 4) - .5) * .12); c = mix(c, vec3(.93, .92, .90), ice);
  } else if (t == 4) { // Venus: nothing but cloud
    vec3 q = p; q.y += .28 * abs(sin(lo * .5 + .6)); float w = fbm(vec3(q.x * 1.4, q.y * 4., q.z * 1.4), 5), b = fbm(vec3(q.x * 1.2 + w * 1.6, q.y * 6.5 + w * 2.2, q.z * 1.2), 6); c = mix(vec3(.55, .27, .04), vec3(.96, .68, .20), smoothstep(.25, .72, b)); c = mix(c, vec3(.42, .17, .03), smoothstep(.55, .75, w) * .45); h = b * .25;
  } else if (t == 5) { // Earth, without its clouds
    float w = fbm(p * 1.5 + 11., 4), f = fbm(p * 1.55 + vec3(w, w * .5, -w) * 1.0 + 3.7, 8), l = smoothstep(.515, .522, f), m = smoothstep(.52, .70, f + .10 * ridge(p * 7., 5) - .05); h = l * (.35 + m * .65);
    float dry = smoothstep(.55, .15, abs(abs(p.y) - .36) * 3.) * smoothstep(.40, .62, fbm(p * 2.6 + 21., 5)); vec3 g = mix(vec3(.045, .17, .035), vec3(.11, .25, .06), fbm(p * 12., 4)); g = mix(g, vec3(.62, .46, .24), dry); g = mix(g, vec3(.36, .29, .22), m * m); g = mix(g, vec3(.92), smoothstep(.75, .95, m));
    vec3 s = mix(vec3(.008, .045, .16), vec3(.02, .22, .34), smoothstep(.40, .52, f)); c = mix(s, g, l); float ice = smoothstep(.0, .05, abs(p.y) - .84 + (fbm(p * 5., 5) - .5) * .2); c = mix(c, vec3(.90, .94, .98), ice); if (l < .5) h = ice * .2;
  } else if (t == 6 || t == 7) { // Neptune, Uranus
    float w = fbm(vec3(p.x * 1.6, p.y * 5., p.z * 1.6), 5), b = fbm(vec3(w * 2.4, p.y * 9. + w * 2., 1.), 5);
    if (t == 6) { c = mix(vec3(.008, .035, .36), vec3(.04, .18, .74), smoothstep(.3, .7, b)); vec2 e = vec2(lo - .5, (la + .36) * 2.1); float d = length(e) / .42; c = mix(c, vec3(.012, .03, .20), smoothstep(1.1, .6, d) * .85); float s = smoothstep(.60, .74, fbm(vec3(p.x * 3. + w, p.y * 26., p.z * 3.), 5)); c = mix(c, vec3(.85, .93, 1.), (s * .75 + smoothstep(.13, .0, abs(d - 1.12)) * step(la, -.36) * .7) * .8); h = b * .2 + s * .2; }
    else { c = mix(vec3(.12, .50, .54), vec3(.36, .76, .74), smoothstep(.2, .8, b * .5 + .5 * p.y + .25)); c = mix(c, vec3(.88, .99, .97), smoothstep(.55, .98, p.y) * .55); h = b * .05; }
  } else if (t == 8) { // Saturn
    float w = fbm(vec3(p.x * 2., p.y * 9., p.z * 2.), 5), y = p.y * 15. + (w - .5) * 1.1, b = .5 + .5 * sin(y), b2 = fbm(vec3(1., p.y * 24. + w, 2.), 4); c = mix(vec3(.42, .26, .10), vec3(.82, .63, .34), b * .55 + b2 * .5); c = mix(c, vec3(.48, .47, .36), smoothstep(.72, .96, p.y) * .7); h = b2 * .1;
  } else if (t == 9) { // Jupiter
    float w = fbm(vec3(p.x * 2.6, p.y * 7., p.z * 2.6) + 2., 6), e = sin(la * 9.) * .35, y = p.y * 13.5 + (w - .5) * 1.9 * (.6 + abs(e)), b = smoothstep(-.35, .55, sin(y)), k = fbm(p * vec3(6., 30., 6.) + w * 5., 6);
    c = mix(vec3(.36, .135, .05), vec3(.72, .55, .38), b); c = mix(c, vec3(.55, .25, .10), smoothstep(.45, .75, k) * .55 * (1.2 - b)); c *= .82 + .36 * k; c = mix(c, vec3(.45, .40, .38), smoothstep(.70, .95, abs(p.y)) * .75);
    vec2 q = vec2(lo - .35, (la + .36) * 1.75); float d = length(q) / .36, sw = fbm(vec3(atan(q.y, q.x) * 1.2 + d * 7., d * 5., 3.), 4); c = mix(c, vec3(.78, .64, .48), smoothstep(1.35, 1.05, d) * .8); c = mix(c, mix(vec3(.80, .20, .07), vec3(.58, .12, .05), sw), smoothstep(1.02, .84, d)); h = k * .18;
  } else if (t == 10) { float w = fbm(p * 4., 5); c = vec3(fbm(p * 9. + w * 2., 6), ridge(p * 5. + w, 6), fbm(p * 2.2, 5)); h = w; } // the Sun: three noises, coloured while it boils
  else { // over the Earth: clouds, and the lights of its nights
    vec3 q = p * 2.3; float w = fbm(q * 1.3 + 4., 5), s = sin(la * 6.); float k = smoothstep(.50, .70, fbm(q + vec3(w * 2.2 + s * .3, w * .5, w * 1.6), 8)); float f1 = fbm(p * 1.5 + 11., 4), f = fbm(p * 1.55 + vec3(f1, f1 * .5, -f1) * 1.0 + 3.7, 8);
    float l = smoothstep(.518, .53, f) * smoothstep(.78, .6, abs(p.y)); c = vec3(k, l * smoothstep(.50, .72, fbm(p * 8., 5)) * pow(vn(p * 120.), 3.) * 1.6, 0.); o = vec4(c, 1.); return;
  }
  o = vec4(sqrt(clamp(c, 0., 1.)), clamp(h, 0., 1.));
}
