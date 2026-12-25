// Gas with depth: clouds and whole galaxies that you can fly into. Painted small, and laid over the sky.
in vec2 u; out vec4 o; uniform mediump sampler3D Q; uniform vec4 P[16]; uniform int ng; 
void main() {
  vec3 d = ray(u * R), sum = vec3(0); float tr = 1., jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  for (int i = 0; i < ng; i++) { // the nearest first
    vec4 a = P[i * 4], b = P[i * 4 + 1], c = P[i * 4 + 2], n = P[i * 4 + 3]; vec3 q = eye - a.xyz; float k = dot(q, d), h = k * k - dot(q, q) + a.w * a.w; if (h < 0. || tr < .03) continue; h = sqrt(h); float t1 = h - k; if (t1 < 0.) continue; float t0 = max(-h - k, 0.); bool disc = b.w > .5; int N = disc ? 30 : 26;
    float st = (t1 - t0) / float(N), t = t0 + st * jit, ds = st / a.w * 26.; vec3 e1 = normalize(cross(n.xyz, vec3(.31, .1, 1.))), e2 = cross(n.xyz, e1);
    for (int j = 0; j < N; j++, t += st) {
      vec3 p = (q + d * t) / a.w; float r = length(p), D, near = smoothstep(.0, .10, t / a.w); vec3 e;
      if (disc) { float y = dot(p, n.xyz), w = length(p - n.xyz * y); if (abs(y) > .30 || w > 1.) continue; float an = atan(dot(p, e2), dot(p, e1)), arm = pow(.5 + .5 * cos(2. * an - 7.5 * log(w + .06)), 2.2); vec4 g = texture(Q, p * 1.7 + c.w); float body = exp(-w * 3.4) * exp(-abs(y) * (26. + 30. * w)) * smoothstep(1., .75, w), core = exp(-r * 15.);
        D = body * (.10 + 1.5 * arm * g.r) * 1.1; e = mix(c.rgb * 1.5, b.rgb, smoothstep(.6, .05, w)) * D * 5.5 + vec3(1., .82, .6) * core * 1.6; e += b.rgb * pow(g.b, 8.) * body * arm * 9.; D += body * smoothstep(.5, .9, g.a) * .8; }
      else { vec3 w = texture(Q, p * .55 + c.w).rga - .5; vec4 g = texture(Q, p * .8 + w * .42 + c.w), g2 = texture(Q, p * 2.3 + w * .5); float f = g.r * .72 + g2.g * .28; D = smoothstep(.40, .78, f + .26 - r * .52) * smoothstep(1., .72, r); if (D < .002) continue; float lit = exp(-r * 2.6), thread = pow(g.b * .65 + g2.b * .35, 9.);
        e = mix(c.rgb, b.rgb, clamp(lit * 1.5 + (f - .5) * 1.4, 0., 1.)) * (.18 + 1.6 * lit) + (b.rgb * .8 + .2) * thread * (.5 + 2. * lit); e *= D * .62; D *= .16 + .9 * smoothstep(.5, .85, g.a) * smoothstep(.2, .6, r); }
      sum += tr * e * ds * .11 * near * n.w; tr *= exp(-D * ds * .30 * near * n.w);
    }
  }
  o = vec4(sum, 1. - tr);
}
