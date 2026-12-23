// Motor de Boro: toma una imagen recortada y su relieve, y la mueve como un personaje. Es el mismo del video.
const VS = `#version 300 es
in vec2 a; out vec2 v; uniform vec2 uL; void main(){ v=(a*.5+.5)*uL; v.y=uL.y-v.y; gl_Position=vec4(a,0.,1.); }`;
const N = 7;
const FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform mat3 uInv, uPieza; uniform vec2 uT;
uniform sampler2D uTex, uTex2, uRel;
uniform int uN; uniform vec4 uA[${N}], uB[${N}]; uniform vec2 uC[${N}];
uniform vec2 uGiro, uGiroC; uniform vec4 uCab;
uniform vec4 uOjo[2]; uniform vec2 uPar; uniform vec3 uBoca; uniform vec4 uBocaZ, uB2;
uniform vec3 uLuz, uTinte, uBorde; uniform vec4 uOnda; uniform float uPulso, uHalo, uAlfa, uNit, uBrillo, uGris; uniform bool uHayRel, uEspejo;
vec2 deforma(vec2 p){
  vec2 q=p;
  for(int i=0;i<uN;i++){
    vec2 d=(p-uA[i].xy)/uA[i].zw; float w=1.-smoothstep(.38,1.,length(d));
    if(w>0.){ vec2 r=p-uC[i]-uB[i].xy; float c=cos(uB[i].z), s=sin(uB[i].z); vec2 b=vec2(c*r.x+s*r.y,-s*r.x+c*r.y)/uB[i].w+uC[i]; q+=(b-p)*w; }
  }
  return q;
}
vec4 toma2(vec2 s){ vec2 uv=(s-uB2.xy)/uB2.zw; vec4 c=texture(uTex2,uv); vec3 b=textureLod(uTex2,uv,1.7).rgb; c.rgb=clamp(c.rgb+(c.rgb-b)*uNit,0.,1.); return c; }
vec4 toma(sampler2D t, vec2 s){ vec2 uv=s/uT; vec4 c=texture(t,uv); vec3 b=textureLod(t,uv,1.7).rgb; c.rgb=clamp(c.rgb+(c.rgb-b)*uNit,0.,1.); return c; }
float brilla(vec3 c){ return smoothstep(.12,.42,c.b-max(c.r,c.g*.62))*smoothstep(.38,.75,c.b); }
float azar(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p=(uInv*vec3(v,1.)).xy, q=deforma(p);
  vec2 g=uGiro+uGiroC*(1.-smoothstep(.5,1.2,length((q-uCab.xy)/max(uCab.zw,vec2(1.)))));
  vec2 s=q; float z=0.;
  if(uHayRel){ for(int k=0;k<6;k++){ z=texture(uRel,s/uT).r; s=mix(s,q-g*z,.8); } }
  vec2 m=(uPieza*vec3(s,1.)).xy;
  if(!uEspejo && (m.x<0.||m.y<0.||m.x>uT.x||m.y>uT.y)){ o=vec4(0.); return; }
  vec4 c=toma(uTex,m);
  if(uBoca.x>0.){
    vec2 bz=(m-uBocaZ.xy)/uBocaZ.zw; float mb=1.-smoothstep(.72,1.,length(bz));
    vec2 baja=vec2(0.,(1.-uBoca.x)*uBoca.y*smoothstep(-.25,.7,bz.y)); vec4 ab=toma2(m+baja); float di=1.-texture(uTex2,(m-uB2.xy)/uB2.zw).a; c.rgb=mix(c.rgb,ab.rgb,mb*smoothstep(0.,.22,uBoca.x)*(1.-di));
  }
  for(int i=0;i<2;i++){ float cie=i==0?uPar.x:uPar.y; if(cie>.01 && uOjo[i].z>0.){
    vec2 e=(m-uOjo[i].xy)/uOjo[i].zw; float r=length(e);
    if(r<1.3){ float alto=mix(-1.25,.62,cie)+.42*e.x*e.x*mix(1.,-.75,cie); float tapa=smoothstep(.06,-.06,e.y-alto)*(1.-smoothstep(1.02,1.24,r));
      vec2 k=uOjo[i].zw*1.62; vec3 piel=(textureLod(uTex,(uOjo[i].xy+vec2(k.x,-k.y*.25))/uT,3.).rgb+textureLod(uTex,(uOjo[i].xy+vec2(-k.x,-k.y*.25))/uT,3.).rgb+textureLod(uTex,(uOjo[i].xy+vec2(0.,k.y))/uT,3.).rgb)/3.;
      piel*=.5+.34*(1.-clamp(r*r,0.,1.))+.10*azar(floor(m*.6)); float filo=smoothstep(.24,.02,abs(e.y-alto))*(1.-smoothstep(.8,1.1,abs(e.x))); piel=mix(piel,vec3(.035,.03,.03),filo*.9); c.rgb=mix(c.rgb,piel,tapa); } } }
  float b=brilla(c.rgb);
  if(uHayRel){
    vec2 px=vec2(5.)/uT, uv=m/uT; float dx=texture(uRel,uv+vec2(px.x,0.)).r-texture(uRel,uv-vec2(px.x,0.)).r, dy=texture(uRel,uv+vec2(0.,px.y)).r-texture(uRel,uv-vec2(0.,px.y)).r;
    vec3 n=normalize(vec3(-dx*7.,-dy*7.,1.)); float l=dot(n,normalize(vec3(uLuz.xy,.55))); c.rgb*=mix(1.,clamp(.42+.95*l,.3,1.75),uLuz.z*(1.-b));
    float orilla=pow(1.-n.z,1.35)*smoothstep(-.1,.7,dot(n.xy,normalize(uLuz.xy+vec2(.001)))); c.rgb+=uBorde*orilla*1.6*(1.-b);
  }
  float ola=uOnda.w>0.?exp(-pow((dot(m,uOnda.xy)-uOnda.z)/uOnda.w,2.)):0.;
  vec3 azul=vec3(.16,.72,1.);
  c.rgb=mix(vec3(dot(c.rgb,vec3(.3,.59,.11))),c.rgb,uGris)*uBrillo*uTinte;
  c.rgb+=azul*b*(uPulso+ola*1.5); c.rgb+=vec3(.7,.9,1.)*b*ola*.8;
  float h=0.; if(uHalo>0.){ vec4 k4=textureLod(uTex,m/uT,4.2), k6=textureLod(uTex,m/uT,5.6); h=(brilla(k4.rgb*1.25)*k4.a*.55+brilla(k6.rgb*1.5)*k6.a*.5)*uHalo*(1.+ola*2.2); }
  c.rgb=clamp(c.rgb,0.,1.);
  o=vec4(c.rgb*c.a+azul*h*.5,c.a)*uAlfa;
}`;
export const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const inv = (m) => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
export const mueve = (x, y) => [1, 0, 0, 1, x, y], gira = (a) => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], crece = (x, y = x) => [x, 0, 0, y, 0, 0];
export const junta = (...l) => l.reduce(mul);
const m3 = (m) => [m[0], m[1], 0, m[2], m[3], 0, m[4], m[5], 1], IDEN = [1, 0, 0, 1, 0, 0];
export class Motor {
  constructor() {
    this.W = this.H = 0; const c = this.c = document.createElement('canvas');
    // sin tarjeta gráfica no se intenta: la imagen fija se ve mejor que un Boro a saltos
    const g = this.g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true }); if (!g) throw new Error('sin gráfica');
    const s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const p = this.p = g.createProgram(); g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    g.useProgram(p); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    this.u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const x = g.getActiveUniform(p, i).name; this.u[x.replace('[0]', '')] = g.getUniformLocation(p, x); }
    g.uniform1i(this.u.uTex, 0); g.uniform1i(this.u.uTex2, 1); g.uniform1i(this.u.uRel, 2); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.t = {};
  }
  // la imagen puede venir más chica que la original: w y h son las medidas con las que se dibujó
  async carga(n, url, w, h) {
    const i = new Image(); i.src = url; await i.decode(); const g = this.g, t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.MIRRORED_REPEAT);
    this.t[n] = { t, w, h };
  }
  // un solo lienzo sirve a todas las escenas: cada una usa la esquina de arriba
  prepara(w, h) { const g = this.g, c = this.c; if (c.width < w) c.width = w; if (c.height < h) c.height = h; this.W = w; this.H = h; g.viewport(0, c.height - h, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
  // k: t textura · m imagen→lienzo · asas [{z:[cx,cy,rx,ry], p:[px,py], d:[dx,dy], a:ángulo, e:escala}] · giro · luz…
  pieza(k) {
    const g = this.g, u = this.u, T = this.t[k.t], R = k.rel && this.t[k.rel], A = k.asas || []; if (!T) throw new Error('sin textura ' + k.t);
    g.uniform2f(u.uL, this.W, this.H); g.uniform2f(u.uT, T.w, T.h); g.uniformMatrix3fv(u.uInv, false, m3(inv(k.m))); g.uniformMatrix3fv(u.uPieza, false, m3(k.pieza ? inv(k.pieza) : IDEN));
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.t); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, (this.t[k.t2] || T).t); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, (R || T).t);
    g.uniform1i(u.uHayRel, R ? 1 : 0); g.uniform1i(u.uEspejo, k.espejo ? 1 : 0); g.uniform1i(u.uN, A.length); if (A.length > N) throw new Error('muchas asas');
    if (A.length) { g.uniform4fv(u.uA, A.flatMap((a) => a.z)); g.uniform4fv(u.uB, A.flatMap((a) => [...(a.d || [0, 0]), a.a || 0, a.e || 1])); g.uniform2fv(u.uC, A.flatMap((a) => a.p || a.z.slice(0, 2))); }
    g.uniform2f(u.uGiro, ...(k.giro || [0, 0])); g.uniform2f(u.uGiroC, ...(k.giroC || [0, 0])); g.uniform4f(u.uCab, ...(k.cab || [0, 0, 1, 1]));
    const O = k.ojos || []; g.uniform4fv(u.uOjo, [...(O[0] || [0, 0, 0, 0]), ...(O[1] || [0, 0, 0, 0])]); g.uniform2f(u.uPar, ...(k.parpado || [0, 0]));
    g.uniform3f(u.uBoca, k.boca || 0, k.caida || 0, 0); g.uniform4f(u.uBocaZ, ...(k.bocaZ || [0, 0, 1, 1])); g.uniform4f(u.uB2, ...(k.b2 || [0, 0, T.w, T.h]));
    g.uniform3f(u.uLuz, ...(k.luz || [0, 0, 0])); g.uniform3f(u.uTinte, ...(k.tinte || [1, 1, 1])); g.uniform3f(u.uBorde, ...(k.borde || [0, 0, 0])); g.uniform4f(u.uOnda, ...(k.onda || [0, 0, 0, 0]));
    for (const [n, v] of [['uPulso', k.pulso ?? 0], ['uHalo', k.halo ?? 0], ['uAlfa', k.alfa ?? 1], ['uNit', k.nitidez ?? .35], ['uBrillo', k.brillo ?? 1], ['uGris', k.color ?? 1]]) g.uniform1f(u[n], v);
    // caja: el pedazo del lienzo que toca esta pieza, para no gastar en lo vacío
    if (k.caja) { const [x, y, r] = k.caja; g.enable(g.SCISSOR_TEST); g.scissor(Math.floor(x - r), Math.floor(this.c.height - y - r), Math.ceil(r * 2), Math.ceil(r * 2)); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST); } else g.drawArrays(g.TRIANGLES, 0, 3);
  }
  copia(x) { const { W, H } = this; x.clearRect(0, 0, W, H); x.drawImage(this.c, 0, 0, W, H, 0, 0, W, H); }
}
