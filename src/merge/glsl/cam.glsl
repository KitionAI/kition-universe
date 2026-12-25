// The eye: where it is, how it is turned (columns: right, up, back), and its lens (middle of the picture
// and focal length, in pixels).
uniform mat3 V; uniform vec3 eye, lens; uniform vec2 R; uniform float T;
vec3 ray(vec2 p) { return normalize(V * vec3((p - lens.xy) / lens.z, -1.)); }
vec4 clip(vec3 v) { return vec4((lens.xy * 2. / R - 1.) * -v.z + v.xy * lens.z * 2. / R, 0., -v.z); }
