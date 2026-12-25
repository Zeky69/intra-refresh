// Signatures : le code partagé par les cinq dessins (hasard, bruit, reflets du studio, couleur choisie).
globalThis.I42.gl.common = /* glsl */ `
uniform float uT, uP;        // secondes ; avancement de l'arrivée, de 0 à 1
uniform vec3 uSpot;          // la photo : centre et rayon, en pixels de la toile
uniform vec4 uTint;          // couleur choisie (linéaire), et 1 s'il y en a une
uniform vec2 uMouse;         // la souris, en rayons de photo depuis le centre de la photo
uniform sampler2D uStudio;
const float TAU = 6.2831853;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 hash3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float noise(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
const mat2 TURN = mat2(.8, .6, -.6, .8);
float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = TURN * p * 2.03 + 11.7; a *= .5; } return v; }
float fbm(vec3 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p.xy = TURN * p.xy; p.yz = TURN * p.yz; p = p * 2.03 + 7.1; a *= .5; } return v; }
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
// La lumière du studio dans une direction ; rough de 0 (miroir) à 1 (mat).
vec3 studio(vec3 d, float rough) {
  vec2 u = vec2(atan(d.x, -d.z) / TAU + .5, asin(clamp(d.y, -1., 1.)) / 3.14159 + .5);
  vec3 v = textureLod(uStudio, u, rough * 7.).rgb; v *= v; return v * v * 16.;
}
// Une matière garde ses ombres et ses éclats, mais prend la couleur choisie.
vec3 tinted(vec3 c, float force) { float l = luma(c), t = max(luma(uTint.rgb), .03); return mix(c, mix(uTint.rgb / t * l, vec3(l), smoothstep(2., 9., l) * .7), force * uTint.a); }
`;
