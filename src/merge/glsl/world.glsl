// One world: a true sphere in its light, in the shade of its neighbours, lit by any sun close by. `q` is the
// place on its disc (1 is the rim), seen along rd with X to the right and Y up; `pr` its radius in pixels.
uniform mediump sampler2DArray G; uniform sampler2D I; uniform vec4 suns[4]; uniform int ns; uniform vec3 K; uniform float fill;
mat2 rot(float x) { float c = cos(x), s = sin(x); return mat2(c, s, -s, c); }
vec3 turn(vec3 n, vec4 b, float tilt) { n.xy = rot(-b.x) * n.xy; n.yz = rot(tilt) * n.yz; n.xz = rot(b.y) * n.xz; return n; }
vec4 map(vec3 p, float l, float lod) { return textureLod(G, vec3(atan(p.z, p.x) / (2. * PI) + .5, asin(clamp(p.y, -1., 1.)) / PI + .5, l), lod); }
void near(vec4 k, vec3 n, vec3 L, inout float ao, inout float sh) { // a neighbour: takes sky away where it is close, and throws a shadow
  if (k.z < .001) return; vec3 v = vec3(k.xy, 0.) - n; float d = length(v), s = min(k.z / d, 1.); ao *= 1. - .85 * s * s * max(dot(n, v / d), 0.);
  float h = dot(v, L); if (h > 0.) sh *= smoothstep(.80, 1.12, length(v - L * h) / k.z);
}
float bands(float k, float t) { return .30 + .85 * fbm(vec3(k * (t > 11. ? 9. + t : 26.), 2. + t - 8., 7.), 4); }
// A world made for its universe (t from 12) has no neighbours to shade it; it keeps its air in n0, its glow in n1, its ring and whether
// it is hollow in n2, and in n3 how it shines, how much it glows by day, and how it leans.
vec4 world(vec2 q, vec3 rd, vec3 X, vec3 Y, float pr, vec4 a, vec4 b, vec4 c4, vec4 n0, vec4 n1, vec4 n2, vec4 n3) {
  vec3 L = c4.yzw; float d = length(q), px = 1.3 / pr; int id = int(a.w + .5) % 1000, kind = id / 100, t = id % 100; float fl = float(t);
  if (kind == 3) { float w = smoothstep(.16, .0, abs(d - .84)) * smoothstep(1., .93, d); return vec4(mix(vec3(1., .75, .5), vec3(.7, .85, 1.), fl / 10.) * w * b.z, 0.); } // a shock wave
  float edge = 1.; if (t == 0) { float an = atan(q.y, q.x) - b.x; edge = .93 + .10 * (vn(vec3(cos(an), sin(an), a.z) * 2.1) - .5) + .05 * (vn(vec3(cos(an), sin(an), 4.) * 5.) - .5); }
  float al = smoothstep(edge + px * .5, edge - px * .5, d); vec3 c = vec3(0), halo = vec3(0);
  bool own = t > 11; float ri = own ? n2.x : t == 8 ? 1.22 : 0., rw = own ? n2.y : .44, tilt = own ? n3.z : t == 7 ? 1.35 : t == 8 ? .34 : t == 5 ? .40 : .25; vec3 axis = vec3(0., cos(tilt), sin(tilt)); axis.xy = rot(b.x) * axis.xy;
  if (d < edge + px) {
    vec2 qq = q / max(edge, d); float z = sqrt(max(1. - dot(qq, qq), 0.)); vec3 n = X * qq.x + Y * qq.y - rd * z, p = turn(n, b, tilt); float lod = max(0., log2(163. / (pr * max(z, .3))));
    if (kind == 1) { float f = pow(1. - z, 2.5); c = vec3(.05, .06, .075) + f * vec3(.20, .23, .28); } // not met yet
    else if (t == 10) {
      vec3 p2 = p; p2.xz = rot(T * .03) * p2.xz; vec3 m = map(p, 10., lod).rgb, m2 = map(p2.zyx, 10., lod).rgb; float f = m.r * m.r * .55 + m2.r * m2.r * .55, g = pow(m.g * m2.g, 4.), s = smoothstep(.36, .22, m.b * m.b + (m2.r - .7) * .25);
      c = mix(vec3(.75, .07, .004), vec3(2.3, .78, .11), smoothstep(.16, .62, f)); c += g * vec3(2.6, 1.3, .4); c *= (.42 + .75 * pow(z, .55)) * (1. - .75 * s); c += pow(1. - z, 3.) * vec3(1.5, .36, .04); c *= c4.yzw;
    } else {
      vec4 m = map(p, fl, lod); vec3 A = m.rgb * m.rgb; if (n3.w >= 0.) { vec3 D = vec3(n0.w, n1.w, n2.w); float l = dot(A, vec3(.3, .55, .15)), k = dot(D, vec3(.3, .55, .15)); A = mix(A, (D / max(k, .03) * .62 + .06) * l * .82 + l * l * .16, fract(n3.w)); } /* the kit's colour, on the same ground */ float e = max(px * 1.1, .010), k = t == 0 ? .20 : t < 4 || own ? .115 : t == 5 ? .035 : .012; vec3 tx = normalize(vec3(n.z, 0., -n.x) + 1e-5), ty = cross(n, tx);
      vec3 nn = normalize(n - k / .012 * .10 * (tx * (map(turn(normalize(n + tx * e), b, tilt), fl, lod).a - m.a) + ty * (map(turn(normalize(n + ty * e), b, tilt), fl, lod).a - m.a)) / e * .1 * 1.2);
      float ao = 1., sh = 1.; if (!own) { near(n0, n, L, ao, sh); near(n1, n, L, ao, sh); near(n2, n, L, ao, sh); near(n3, n, L, ao, sh); }
      float dl = dot(n, L), day = smoothstep(-.12, .22, dl), li = max(dot(nn, L), 0.) * mix(day, 1., .3), sea = t == 5 ? 1. - smoothstep(.02, .10, m.a) : 0.; 
      vec3 cl = vec3(0); if (t == 5) { vec3 pc = p; pc.xz = rot(T * .012) * pc.xz; cl = map(pc, 11., lod).rgb; float w = cl.r * .92; A = mix(A, vec3(.86, .89, .93), w); sea *= 1. - w; li = mix(li, max(dl, 0.), w); }
      c = A * (li * sh * K + ao * (vec3(.03, .04, .07) + .055 * vec3(.6, .7, 1.) * (n.y * .5 + .5) + fill * vec3(.75, .80, 1.) * (.35 + .65 * z)));
      vec3 hv = normalize(L - rd); c += sea * pow(max(dot(n, hv), 0.), 90.) * sh * vec3(1., .93, .82) * 2.2;
      if (own) {
        c += n3.x * pow(max(dot(n, hv), 0.), 50.) * (m.a < .5 ? 1. : .25) * vec3(1., .95, .88); float g = smoothstep(.24, .10, m.a);
        if (n2.z > .5) { float b = dot(n, rd), s = b * b - .68; vec3 hn = n + rd * (-b - sqrt(max(s, 0.))); c = mix(c, s > 0. ? n1.xyz * (.35 + 1.5 * pow(max(-dot(hn, rd), 0.) / .57, 1.5)) : n1.xyz * (.05 + .16 * smoothstep(-1., -.1, b)), g); } // the core, seen through the holes
        else c += n1.xyz * g * mix(1. - day, 1., n3.y);
      }
      if (t == 0) c += smoothstep(.25, .8, A.r - A.b * 3.) * vec3(1.9, .42, .04) * (.7 + .3 * sin(T * 3. + a.x * 40.));
      if (t == 5) c += cl.g * (1. - smoothstep(-.18, .10, dl)) * (1. - cl.r) * vec3(1., .62, .26) * 1.8;
      for (int i = 0; i < ns; i++) { vec3 v = vec3((suns[i].xy - a.xy) / a.z, 0.) - n; float r = suns[i].z / a.z, D = length(v); c += A * max(dot(nn, v / D) * .85 + .15, 0.) * min(r * r / (D * D), 1.) * vec3(1., .46, .15) * 2.3 * suns[i].w; }
      vec3 air = own ? n0.xyz : t == 5 ? vec3(.25, .55, 1.) : t == 4 ? vec3(1., .78, .42) * .7 : t == 6 ? vec3(.18, .40, 1.) : t == 7 ? vec3(.55, .95, 1.) * .7 : t == 3 ? vec3(.95, .50, .30) * .35 : t > 7 ? vec3(1., .82, .60) * .28 : vec3(0);
      float f = pow(1. - z, 2.6); c += air * f * (smoothstep(-.35, .6, dl) * 1.9 * sh + .10) * ao; c *= mix(1., .55 + .45 * smoothstep(0., .42, z), t > 5 ? .8 : .35);
      if (ri > 0.) { float up = dot(L, axis), s = up == 0. ? 0. : -dot(n, axis) / up; if (s > 0.) { float k = (length(n + L * s) - ri) / rw; if (k > 0. && k < 1.) c *= 1. - .62 * min(1., bands(k, fl)) * smoothstep(0., .06, k) * smoothstep(1., .94, k); } } // the ring's shadow
    }
    if (kind == 0 && n3.w >= 0. && n3.w < 16.) { // the kit's icon, wrapped on the ball and always upright
      vec2 e = q * (d > .001 ? asin(min(d, 1.)) / d : 1.); e.y -= pr > 34. ? .12 : 0.; e = e / 1.24 + .5; float id = floor(n3.w); if (all(greaterThan(e, vec2(.02))) && all(lessThan(e, vec2(.98)))) {
        vec2 at = (vec2(mod(id, 4.), floor(id / 4.)) + vec2(e.x, 1. - e.y)) / 4.; float l2 = max(0., log2(256. / (1.24 * pr))) - .4, k = textureLod(I, at, l2).a, s = textureLod(I, at - vec2(-.0035, .006), l2 + 1.5).a; s = max(s, textureLod(I, at - vec2(-.003, .005), l2 + 3.).a * .8); c *= 1. - .62 * s; c = mix(c, vec3(1.42, 1.45, 1.5) * (.66 + .34 * smoothstep(-.3, .5, dot(n, L))), k * .97); }
    }
    float rim = pow(1. - z, 1.8); c += b.z > 0. ? b.z * (rim * vec3(.85, .95, 1.) * 1.5 + .06) : -b.z * (rim * vec3(1., .16, .04) * 3.2 + vec3(.42, .03, .0));
  }
  if (kind == 1) return vec4(c, 1.) * al * b.w;
  if (d > edge - px) {
    float e = max(d - 1., 0.);
    if (t == 10) { float an = atan(q.y, q.x), r = .72 + .5 * fbm(vec3(cos(an) * 2.6, sin(an) * 2.6, T * .12 - d * .8), 4); halo = vec3(1., .36, .08) * (exp(-e * 5.5) * .95 * r + exp(-e * 1.9) * .10) * smoothstep(1.9, .7, e) * c4.yzw; }
    else if (own || t == 5 || t == 6 || t == 7 || t == 4) halo = (own ? n0.xyz : t == 5 ? vec3(.25, .55, 1.) : t == 6 ? vec3(.12, .3, 1.) : t == 7 ? vec3(.4, .85, .95) * .6 : vec3(1., .7, .35) * .5) * exp(-e * 22.) * max(dot(q / d, vec2(dot(L, X), dot(L, Y))) + .45, 0.) * .55;
    halo += (b.z > 0. ? b.z * vec3(.7, .85, 1.) * .35 : -b.z * vec3(1., .16, .04) * .9) * exp(-e * 16.);
  }
  vec4 r = vec4(c * al + halo * (1. - al), al);
  if (ri > 0.) { // the ring, a real one: where the line of sight meets its plane
    vec3 off = X * q.x + Y * q.y; float g = dot(rd, axis); if (abs(g) > 1e-3) {
      float s = -dot(off, axis) / g; vec3 h = off + rd * s; float w = length(h), k = (w - ri) / rw, w1 = px * 2.5 / max(abs(g), .08);
      if (k > 0. && k < 1.) {
        float l = bands(k, fl), A = l * smoothstep(0., .04 + w1, k) * smoothstep(1., .96 - w1, k) * (1. - .85 * smoothstep(.035 + w1, .015, abs(k - .66))), al2 = dot(h, L), lit = al2 > 0. ? 1. : mix(.16, 1., smoothstep(.93, 1.03, length(h - L * al2)));
        vec4 g4 = vec4((own ? mix(n0.xyz + n1.xyz * .3, vec3(1.), .25 + .4 * l) : mix(vec3(.62, .46, .27), vec3(1., .88, .66), l)) * (1.15 * lit * (K / 2.2) + .06), 1.) * clamp(A, 0., .92); if (s < 0. || d > 1.) r = g4 + r * (1. - g4.a); else r = r + g4 * (1. - r.a);
      }
    }
  }
  return r * b.w;
}
