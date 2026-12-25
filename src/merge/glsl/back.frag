// All around: a galaxy seen from inside, the danger ring of the board, and, when two suns have met, a black
// hole that bends all of it, and the worlds behind it too. Mode 0 paints the galaxy once, one side of a cube
// at a time; mode 1 draws the picture. Alpha is how much of the far sky still comes through, for the stars.
in vec2 u; out vec4 o; uniform int mode, face, np; uniform float danger, ring, dim; uniform vec4 hole; uniform vec3 N; uniform samplerCube S; uniform vec4 P[84]; uniform vec3 pal[11]; uniform float seed; uniform int nc;
vec3 cloud(vec3 d, vec3 at, float wide, vec3 inner, vec3 outer, float seed) { // a nebula: gas around a place in the sky, with bright edges
  float r = acos(clamp(dot(d, normalize(at)), -1., 1.)) / wide; if (r > 1.6) return vec3(0); vec3 w = vec3(fbm(d * 3.1 + seed, 5), fbm(d * 3.1 + seed + 9., 5), fbm(d * 3.1 + seed + 17., 5)) - .5; vec3 q = d + w * .42; float g = fbm(q * 4.2 + seed, 7), e = 1. - abs(fbm(q * 6.5 + seed * 2., 6) * 2. - 1.), f = smoothstep(1.5, .1, r + (g - .5) * 1.5);
  return mix(outer, inner, smoothstep(.95, .1, r + (g - .5) * .8)) * f * (smoothstep(.36, .74, g) * .8 + pow(e, 9.) * .9);
}
vec3 galaxy(vec3 d) { // its colours come from the universe it belongs to; with seed 0 it is the one at home
  float s0 = seed; d.xz = rot(s0 * .7) * d.xz; d.yz = rot(s0 * .43) * d.yz; vec3 G = normalize(vec3(.34, .80, -.50)), C = normalize(cross(G, vec3(.25, .3, 1.))); float b = dot(d, G), toward = dot(d, C); vec3 w = vec3(fbm(d * 2.3 + s0, 5), fbm(d * 2.3 + 11., 5), fbm(d * 2.3 + 23., 5)) - .5; float bb = abs(b + w.x * .30), gas = fbm(d * 3.4 + w * 1.6 + s0, 7), dust = fbm(d * 5.5 + w * 2.4 + 40., 7);
  float band = exp(-bb * 5.5), core = pow(max(toward, 0.), 5.) * exp(-bb * 5.); vec3 c = mix(pal[0], pal[1], smoothstep(.42, .62, gas)) * band * (.35 + 1.3 * smoothstep(.36, .72, gas)) * (.55 + .55 * toward);
  c += pal[2] * core * (.35 + .9 * gas) * .85; c *= 1. - .90 * smoothstep(.47, .60, dust) * smoothstep(.42, .02, bb); // lanes of dust, dark against the glow
  if (nc > 0) c += cloud(d, vec3(-.75, .28, -.62), .62, pal[3], pal[4], 3. + s0) * .34; if (nc > 1) c += cloud(d, vec3(.86, -.18, -.40), .55, pal[5], pal[6], 7. + s0) * .32; if (nc > 2) c += cloud(d, vec3(.30, .42, .86), .60, pal[7], pal[8], 13. + s0) * .32; if (nc > 3) c += cloud(d, vec3(-.55, -.45, .70), .50, pal[9], pal[10], 19. + s0) * .30;
  return c + vec3(.0035, .0045, .0085) * min(1., dot(pal[1], vec3(8.)));
}
vec3 sky(vec3 d) { return textureLod(S, d, 0.).rgb * dim; }
vec4 behind(vec3 x, vec3 v) { // the worlds behind the hole, along a line that has already been bent
  vec4 r = vec4(0); vec3 Y = normalize(V[1] - v * dot(V[1], v)), X = cross(v, Y);
  for (int i = 0; i < np; i++) { vec4 a = P[i * 7], c = P[i * 7 + 2]; vec3 at = vec3(a.xy, c.x), off = x - at; off -= v * dot(off, v); vec2 q = vec2(dot(off, X), dot(off, Y)) / a.z; if (max(abs(q.x), abs(q.y)) > 1.74) continue; vec4 k = world(q, v, X, Y, a.z * lens.z / length(at - eye), a, P[i * 7 + 1], c, vec4(P[i * 7 + 3].xyz * 0., P[i * 7 + 3].w), vec4(0., 0., 0., P[i * 7 + 4].w), vec4(0., 0., 0., P[i * 7 + 5].w), P[i * 7 + 6]); r = k + r * (1. - k.a); } return r;
}
void main() {
  if (mode == 0) { vec2 p = u * 2. - 1.; vec3 d = face == 0 ? vec3(1., -p.y, -p.x) : face == 1 ? vec3(-1., -p.y, p.x) : face == 2 ? vec3(p.x, 1., p.y) : face == 3 ? vec3(p.x, -1., -p.y) : face == 4 ? vec3(p.x, -p.y, 1.) : vec3(-p.x, -p.y, -1.); o = vec4(galaxy(normalize(d)), 1.); return; }
  vec3 d = ray(gl_FragCoord.xy), c; float far = 1.;
  if (hole.w > .001) { // light falls past the hole on its real path (Schwarzschild), through a thin glowing disc
    const float Z = 34.; vec3 x = (eye - hole.xyz) / hole.w, v = d, em = vec3(0); float tr = 1., tc = -dot(x, d); vec3 m = x + d * tc; float b = length(m); bool in_ = false;
    if (tc > 0. || dot(x, x) < Z * Z) {
      if (b < 18.) {
        x = m - d * min(tc, sqrt(Z * Z - b * b)); float h2 = dot(cross(x, v), cross(x, v)); vec3 U = normalize(cross(N, vec3(0., 0., 1.))), W = cross(N, U);
        for (int i = 0; i < 150; i++) {
          float r = length(x); if (r < 1.) { in_ = true; break; } if (r > Z + .5 && dot(x, v) > 0.) break; float st = clamp(r * .10, .04, 3.); vec3 y = x; v += -1.5 * h2 * x / pow(r, 5.) * st; x += v * st; float y0 = dot(y, N), y1 = dot(x, N);
          if (y0 * y1 < 0.) { vec3 k = mix(y, x, y0 / (y0 - y1)); float w = length(k); if (w > 2.4 && w < 8.5) { float g = (w - 2.4) / 6.1, an = atan(dot(k, W), dot(k, U)) + T * 3.2 / pow(w, 1.2), n = fbm(vec3(cos(an) * 2.2, sin(an) * 2.2, w * 2.8) * 1.6, 5), A = smoothstep(0., .06, g) * pow(1. - g, 1.7) * (.25 + 1.6 * n * n * 1.5), dp = pow(1. - .42 * dot(normalize(cross(N, k)), normalize(v)), 3.); em += tr * A * mix(vec3(1., .88, .72), vec3(1., .34, .07), pow(g, .45)) * dp * 1.9; tr *= 1. - min(A * .75, .95); } }
        }
      } else if (b < Z) { float l = sqrt(Z * Z - b * b); v = normalize(d - m / b * (b * l / (Z * Z * Z) + 2. * l / (b * Z))); x = m; }
    }
    if (in_) { c = em; far = 0.; } else { v = normalize(v); vec4 w = np > 0 ? behind(hole.xyz + x * hole.w, v) : vec4(0); c = em + tr * (sky(v) * (1. - w.a) + w.rgb); far = tr * tr * (1. - w.a); }
  } else c = sky(d);
  if (ring > .002) {
    vec2 p = eye.xy - d.xy * eye.z / d.z; float r = length(p), pw = eye.z / lens.z, an = atan(p.y, p.x), ds = smoothstep(.18, .24, abs(fract((an + T * .02) * 60. / (2. * PI)) - .5)); vec3 rc = mix(vec3(.42, .55, .75), vec3(1.9, .34, .07), danger); if (d.z > -.1) r = 9.; c *= 1. - .35 * ring * smoothstep(1.15, .2, r) * (1. - step(.001, hole.w));
    c += rc * ring * ds * smoothstep(pw * 1.6, pw * .4, abs(r - 1.)) * (.55 + danger * (.9 + .5 * sin(T * 9.))); c += rc * ring * danger * .30 * exp(-abs(r - 1.) * 16.); c += ring * vec3(.35, .5, .8) * .10 * smoothstep(pw * 1.4, 0., abs(r - 1.13));
  }
  o = vec4(c, far);
}
