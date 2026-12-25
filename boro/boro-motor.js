// La luz sobre Boro: toma su imagen recortada y su relieve, y mueve la luz sobre el metal y el pelo. La imagen nunca se deforma.
const VS = `#version 300 es
in vec2 a; out vec2 v; uniform vec2 uL; void main(){ v=(a*.5+.5)*uL; v.y=uL.y-v.y; gl_Position=vec4(a,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec3 uM, uLuz, uBorde; uniform vec2 uT; uniform sampler2D uTex, uRel;
uniform vec4 uOnda; uniform float uPulso, uHalo, uNit; uniform bool uHayRel, uEspejo;
float brilla(vec3 c){ return smoothstep(.12,.42,c.b-max(c.r,c.g*.62))*smoothstep(.38,.75,c.b); }
void main(){
  vec2 m=(v-uM.yz)/uM.x, uv=m/uT;
  if(!uEspejo && (m.x<0.||m.y<0.||m.x>uT.x||m.y>uT.y)){ o=vec4(0.); return; }
  vec4 c=texture(uTex,uv); c.rgb=clamp(c.rgb+(c.rgb-textureLod(uTex,uv,1.7).rgb)*uNit,0.,1.); float b=brilla(c.rgb);
  if(uHayRel){
    vec2 px=vec2(5.)/uT; float dx=texture(uRel,uv+vec2(px.x,0.)).r-texture(uRel,uv-vec2(px.x,0.)).r, dy=texture(uRel,uv+vec2(0.,px.y)).r-texture(uRel,uv-vec2(0.,px.y)).r;
    vec3 n=normalize(vec3(-dx*7.,-dy*7.,1.)); float l=dot(n,normalize(vec3(uLuz.xy,.55))); c.rgb*=mix(1.,clamp(.42+.95*l,.3,1.75),uLuz.z*(1.-b));
    float orilla=pow(1.-n.z,1.35)*smoothstep(-.1,.7,dot(n.xy,normalize(uLuz.xy+vec2(.001)))); c.rgb+=uBorde*orilla*1.6*(1.-b);
  }
  float ola=uOnda.w>0.?exp(-pow((dot(m,uOnda.xy)-uOnda.z)/uOnda.w,2.)):0.;
  vec3 azul=vec3(.16,.72,1.); c.rgb+=azul*b*(uPulso+ola*1.5)+vec3(.7,.9,1.)*b*ola*.8;
  float h=0.; if(uHalo>0.){ vec4 k4=textureLod(uTex,uv,4.2), k6=textureLod(uTex,uv,5.6); h=(brilla(k4.rgb*1.25)*k4.a*.55+brilla(k6.rgb*1.5)*k6.a*.5)*uHalo*(1.+ola*2.2); }
  o=vec4(clamp(c.rgb,0.,1.)*c.a+azul*h*.5,c.a);
}`;
export class Motor {
  constructor() {
    this.W = this.H = 0; const c = this.c = document.createElement('canvas');
    // sin tarjeta gráfica no se intenta: la imagen fija se ve mejor que una luz a saltos
    const g = this.g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true }); if (!g) throw new Error('sin gráfica');
    const s = (t, x) => { const o = g.createShader(t); g.shaderSource(o, x); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const p = g.createProgram(); g.attachShader(p, s(g.VERTEX_SHADER, VS)); g.attachShader(p, s(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    this.u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const x = g.getActiveUniform(p, i).name; this.u[x] = g.getUniformLocation(p, x); }
    g.uniform1i(this.u.uTex, 0); g.uniform1i(this.u.uRel, 1); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.t = {};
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
  // k: t imagen · rel su relieve · m [aumento, x, y] · luz, borde, pulso, halo y onda
  pieza(k) {
    const g = this.g, u = this.u, T = this.t[k.t], R = k.rel && this.t[k.rel]; if (!T) throw new Error('sin imagen ' + k.t);
    g.uniform2f(u.uL, this.W, this.H); g.uniform2f(u.uT, T.w, T.h); g.uniform3f(u.uM, ...k.m); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, T.t); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, (R || T).t);
    g.uniform1i(u.uHayRel, R ? 1 : 0); g.uniform1i(u.uEspejo, k.espejo ? 1 : 0); g.uniform3f(u.uLuz, ...(k.luz || [0, 0, 0])); g.uniform3f(u.uBorde, ...(k.borde || [0, 0, 0])); g.uniform4f(u.uOnda, ...(k.onda || [0, 0, 0, 0]));
    g.uniform1f(u.uPulso, k.pulso || 0); g.uniform1f(u.uHalo, k.halo || 0); g.uniform1f(u.uNit, k.nitidez || 0); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  copia(x) { const { W, H } = this; x.clearRect(0, 0, W, H); x.drawImage(this.c, 0, 0, W, H, 0, 0, W, H); }
}
