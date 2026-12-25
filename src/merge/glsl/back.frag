// What is behind: a slowly turning galaxy, the danger ring, and, when two suns have met, a black hole
// that bends all of it. Mode 0 paints the galaxy once into a square; mode 1 draws the picture.
in vec2 u; out vec4 o; uniform int mode; uniform vec4 cam; uniform vec2 R; uniform float T, danger, ring, turn; uniform vec4 hole; uniform sampler2D S;
vec3 galaxy(vec2 p) {
  float r = length(p), a = atan(p.y, p.x), s = a * 2. + log(r + .05) * 5.2; vec2 w = vec2(fbm(vec3(p * 2.2, 1.), 5), fbm(vec3(p * 2.2, 8.), 5)) - .5; vec2 q = p + w * .35;
  float arm = pow(.5 + .5 * sin(s + w.x * 4.5), 1.6), dust = fbm(vec3(q * 5., 3.), 7), gas = fbm(vec3(q * 2.3, 12.), 6), f = exp(-r * 1.15);
  vec3 c = mix(vec3(.05, .11, .34), vec3(.34, .13, .30), smoothstep(.44, .66, gas)) * arm * f * smoothstep(.30, .74, dust) * .42; c += vec3(1., .66, .36) * exp(-r * 4.2) * .16 * (.5 + dust); c += vec3(.05, .07, .15) * smoothstep(.46, .78, gas) * .30 * exp(-r * .5);
  c *= 1. - .72 * smoothstep(.52, .68, fbm(vec3(q * 4.2, 20.), 6)) * smoothstep(.05, .5, r); return c;
}
vec3 stars(vec2 p) {
  vec3 c = vec3(0); for (int i = 0; i < 3; i++) { float s = 26. + float(i) * 24.; vec2 g = p * s, id = floor(g); float r = h21(id + float(i) * 31.7); if (r > .955) { vec2 k = fract(g) - .5 - (vec2(h21(id + 7.1), h21(id + 3.9)) - .5) * .6; float m = pow(h21(id + 11.3), 10.), z = s / cam.z; c += (m * 3.2 + .07) * smoothstep(1.25 + m * 1.7, .2, length(k) / z) * mix(vec3(.66, .80, 1.), vec3(1., .78, .56), h21(id + 5.5)) * (.75 + .25 * sin(T * (1. + r * 3.) + r * 90.)); } } return c;
}
vec3 sky(vec2 p) { float c = cos(turn), s = sin(turn); p = mat2(c, s, -s, c) * p; return texture(S, p / 7. + .5).rgb * 1.15 + stars(p); }
void main() {
  if (mode == 0) { o = vec4(galaxy((u - .5) * 7.), 1.); return; }
  vec2 p = (u * R - cam.xy) / cam.z; vec3 c; float shown = 1.;
  vec2 h = (p - hole.xy) / max(hole.z, 1e-4); float hr = length(h);
  if (hole.z > .001 && hr < 16.) { // light falls past the hole on its real path (Schwarzschild), through a thin glowing disc
    float el = .20, ce = cos(el), se = sin(el); vec3 X = vec3(1, 0, 0), D = vec3(0, -se, -ce), Y = cross(X, D) * -1.; if (Y.y < 0.) Y = -Y; vec3 x = X * h.x + Y * h.y - D * 18., v = D, em = vec3(0); float tr = 1., h2 = dot(cross(x, v), cross(x, v)); bool in_ = false;
    for (int i = 0; i < 130; i++) {
      float r = length(x); if (r < 1.) { in_ = true; break; } if (r > 19. && dot(x, v) > 0.) break; float st = clamp(r * .11, .04, 1.2); vec3 y = x; v += -1.5 * h2 * x / pow(r, 5.) * st; x += v * st;
      if (y.y * x.y < 0.) { vec3 k = mix(y, x, y.y / (y.y - x.y)); float w = length(k.xz); if (w > 2.4 && w < 8.5) { float g = (w - 2.4) / 6.1, an = atan(k.z, k.x) + T * 3.2 / pow(w, 1.2), n = fbm(vec3(cos(an) * 2.2, sin(an) * 2.2, w * 2.8) * 1.6, 5), A = smoothstep(0., .06, g) * pow(1. - g, 1.7) * (.25 + 1.6 * n * n * 1.5), dp = pow(1. + .42 * dot(normalize(vec3(-k.z, 0., k.x)), -normalize(v)) * -1., 3.); em += tr * A * mix(vec3(1., .88, .72), vec3(1., .34, .07), pow(g, .45)) * dp * 1.9; tr *= 1. - min(A * .75, .95); } }
    }
    vec3 bg = vec3(0); if (!in_) { vec3 dv = normalize(v); vec2 e = vec2(dot(dv, X), dot(dv, Y)); bg = sky(hole.xy + (h + e * 14.) * hole.z); } c = mix(sky(p), em + bg * tr, smoothstep(16., 12., hr) * hole.w);
  } else c = sky(p);
  float r = length(p), pw = 1. / cam.z, an = atan(p.y, p.x), ds = smoothstep(.18, .24, abs(fract((an + T * .02) * 60. / (2. * PI)) - .5)); vec3 rc = mix(vec3(.42, .55, .75), vec3(1.9, .34, .07), danger);
  c += rc * ring * ds * smoothstep(pw * 1.6, pw * .4, abs(r - 1.)) * (.55 + danger * (.9 + .5 * sin(T * 9.))); c += rc * ring * danger * .30 * exp(-abs(r - 1.) * 16.); c += ring * vec3(.35, .5, .8) * .10 * smoothstep(pw * 1.4, 0., abs(r - 1.13)); c *= 1. - .30 * ring * smoothstep(1., .2, r) * (1. - step(.001, hole.z));
  o = vec4(c, 1.);
}
