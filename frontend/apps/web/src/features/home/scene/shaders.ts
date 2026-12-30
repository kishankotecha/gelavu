export const VERTEX_SHADER = `
uniform float uTime, uMix, uFromIdx, uToIdx, uSize, uDpr, uTurb, uFlap, uHawk;
uniform vec3 uOffA, uOffB; uniform float uScaleA, uScaleB;
uniform vec3 uP0, uP1, uP2, uP3, uR0, uR1, uR2, uR3; uniform vec4 uS;
attribute vec3 aFrom; attribute vec3 aTo; attribute float aRand; attribute float aLum; attribute float aSize; attribute vec2 aHawk;
varying float vB; varying float vAccent;
vec3 rotY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }
vec3 rotX(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); }
vec3 rotZ(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z); }
vec3 bz3(vec3 a, vec3 b, vec3 c, vec3 d, float t){ float u=1.-t; return u*u*u*a + 3.*u*u*t*b + 3.*u*t*t*c + t*t*t*d; }
float bz1(vec4 k, float t){ float u=1.-t; return u*u*u*k.x + 3.*u*u*t*k.y + 3.*u*t*t*k.z + t*t*t*k.w; }
vec3 flap(vec3 p){
  float ph = uTime*4.6;
  float A = uFlap*(0.4 + 0.6*smoothstep(-0.35, 0.35, sin(uTime*0.5)));
  float u = abs(p.x), sg = sign(p.x);
  float ang = aHawk.y*((0.08 + A*0.62*sin(ph))*smoothstep(0.14, 0.42, u) + A*0.42*sin(ph - 1.0)*smoothstep(1.4, 2.9, u));
  vec2 q = vec2(u - 0.22, p.y); float c = cos(ang), s = sin(ang);
  q = vec2(c*q.x - s*q.y, s*q.x + c*q.y);
  p.x = sg*(0.22 + q.x); p.y = q.y;
  p.y += 0.018*sin(uTime*13. + u*7.)*smoothstep(2.6, 3.8, u);
  p.y -= 0.07*A*sin(ph + 0.4)*(1. - smoothstep(0.65, 0.95, p.z));
  p.y += 0.05*A*sin(ph + 1.3)*(1. - smoothstep(-1.9, -0.9, p.z));
  return p;
}
vec3 hawkAt(vec3 p, float f){
  p = flap(p);
  vec3 R = bz3(uR0, uR1, uR2, uR3, f);
  p = rotZ(p, R.z); p = rotX(p, R.x); p = rotY(p, R.y);
  return p*bz1(uS, f) + bz3(uP0, uP1, uP2, uP3, f);
}
vec3 anim(vec3 p, float idx, float r){
  if (idx < 0.5 || (idx > 8.5 && idx < 9.5)) { p = rotY(p, uTime*0.22); p.y += 0.04*sin(uTime*1.3 + r*6.28); }
  else if (idx < 1.5) { p = rotY(p, 0.25*sin(uTime*0.35)); p = rotX(p, -0.22); p.y += 0.04*sin(uTime*2.0); }
  else if (idx < 2.5) { p.y += 0.02*sin(uTime*3.0 + r*20.); }
  else if (idx < 3.5) { p = rotY(p, 0.28*sin(uTime*0.35)); p.y += 0.05*sin(uTime*2.4); }
  else if (idx < 4.5) { p = rotY(p, 0.35*sin(uTime*0.3)); p = rotX(p, -0.42); }
  else if (idx < 5.5) { p = rotY(p, 0.8*sin(uTime*0.45)); }
  else if (idx < 6.5) { p.y = mod(p.y + uTime*0.13*(0.35+r) + 4.5, 9.) - 4.5; p.x += 0.15*sin(uTime*0.4 + r*30.); }
  else if (idx < 7.5) { p = rotY(p, uTime*0.09); p = rotX(p, 1.22); p = rotY(p, 0.12); }
  else { p.z = mod(p.z + uTime*0.55 + 24., 28.) - 24.; p.y = -1.75 + 0.45*sin(p.x*0.33 + 1.0)*cos(p.z*0.22 + 0.5) + 0.12*sin(p.x*1.1+p.z*0.7); }
  return p;
}
float bf(vec3 p, float idx){
  if (abs(idx - uHawk) < 0.5) return 0.58 + 1.1*aHawk.x;
  if (idx < 0.5 || idx > 8.5) return 0.55 + 1.0*aLum;
  if (idx < 1.5) return 0.78 + 0.25*sin(uTime*1.4 + p.x*1.1);
  if (idx < 2.5) { float sx = mod(uTime*2.3, 18.) - 9.; float d = p.x - sx; return 0.28 + 1.6*exp(-d*d*0.9)*step(d, 0.4) + 0.5*exp(-d*d*0.08)*step(d,0.); }
  if (idx < 3.5) return 0.75 + 0.3*sin(uTime*1.5 + p.x*1.2);
  if (idx < 4.5) { float w = mod(uTime*1.6, 4.5); float d = length(p.xy) - w; return 0.5 + 1.3*exp(-d*d*6.0); }
  if (idx < 5.5) { float sw = mod(uTime*1.2, 9.0) - 4.5; float d = p.x*0.8 + p.y*0.6 - sw; return 0.6 + 1.2*exp(-d*d*1.5); }
  if (idx < 6.5 && idx > 5.5) return 1.0 - smoothstep(3.4, 4.5, abs(p.y));
  if (idx > 7.5) return smoothstep(-24., -9., p.z) * (1.0 - smoothstep(1.5, 4.0, p.z));
  return 1.0;
}
void main(){
  float r = aRand;
  bool fH = abs(uFromIdx - uHawk) < 0.5, tH = abs(uToIdx - uHawk) < 0.5;
  float shed = 0.24 + 0.5*clamp((aFrom.z + 1.95)/3.4 + (fract(r*3.71) - 0.5)*0.16, 0., 1.);
  float m;
  if (tH) m = (uMix - clamp(abs(aTo.x)/3.8, 0., 1.)*0.42 - fract(r*7.13)*0.08) / 0.5;
  else if (fH) m = (uMix - shed) / 0.26;
  else m = (uMix - fract(r*7.13)*0.35) / 0.65;
  m = clamp(m, 0., 1.); m = m*m*(3.-2.*m);
  vec3 a = fH ? hawkAt(aFrom, min(uMix, shed)) : anim(aFrom, uFromIdx, r) * uScaleA + uOffA;
  vec3 b = tH ? hawkAt(aTo, 0.) : anim(aTo, uToIdx, r) * uScaleB + uOffB;
  vec3 p = mix(a, b, m);
  float bump = sin(3.14159 * m) * (tH ? 0.5 : 1.0);
  p += bump * uTurb * vec3(sin(r*41. + uTime*0.8 + p.y*1.2), cos(r*23. + uTime*0.7 + p.x*0.9), sin(r*13. + p.z + uTime*0.5)) * (0.6 + r);
  vB = mix(bf(a - uOffA, uFromIdx), bf(b - uOffB, uToIdx), m) * (0.55 + 0.45*sin(uTime*(0.6+r*1.6) + r*50.)*0.5 + 0.45);
  vAccent = step(0.9, fract(r*13.7));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = min(uSize * (0.55 + aSize) * uDpr * (9.0 / -mv.z), 14.0 * uDpr);
  gl_Position = projectionMatrix * mv;
}
`;

export const FRAGMENT_SHADER = `
uniform float uOpacity; uniform vec3 uBase; uniform vec3 uAccent;
varying float vB; varying float vAccent;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d); a *= a;
  vec3 col = mix(uBase, uAccent, vAccent);
  gl_FragColor = vec4(col * vB, a * vB * uOpacity);
}
`;
