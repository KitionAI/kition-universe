// Paints one world as a map (longitude across, latitude up). Colour as a square root, height in alpha.
in vec2 u; out vec4 o; uniform int t;
float crater(vec3 p, float s, float dens) { // bowls with a bright rim, at one size
  vec3 q = p * s, id = floor(q); float h = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = id + vec3(x, y, z); if (h13(c + s) > dens) continue; vec3 k = c + .2 + .6 * vec3(h13(c + 1.7), h13(c + 5.1), h13(c + 9.3));
    float r = .22 + .3 * h13(c + 3.3), d = length(q - k) / r; h += d < 1. ? -(1. - d * d) * .9 + smoothstep(.72, 1., d) * .7 : .7 * exp(-(d - 1.) * 6.);
  } return h;
}
float ridge(vec3 p, int n) { return 1. - abs(fbm(p, n) * 2. - 1.); }
void main() {
  float lo = u.x * 2. * PI - PI, la = (u.y - .5) * PI; vec3 p = vec3(cos(la) * cos(lo), sin(la), cos(la) * sin(lo)), c; float h = .5;
  if (t == 0) { // a stone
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
