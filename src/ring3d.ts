// 달성률 고리 셋을 진짜 3D 로. 둥근 튜브가 아니라 모서리만 살짝 깎은 계단형 블록.
// 거리 함수(SDF) 장면을 프래그먼트 셰이더에서 패스 트레이싱한다: 큰 소프트박스 하나, 약한 뒷빛, 서로 번지는 반사광.
export type Tone = [string, string, string];
export interface Look { tone: Tone; tilt: number; yaw: number; light: boolean }
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform vec3 F; uniform vec3 C0,C1,C2,D0,D1,D2; uniform float tilt,yaw,light,seed; uniform int N; uniform sampler2D prev; uniform float mixK; out vec4 o;
const float PI=3.14159265,TAU=6.2831853; uint st;
float rnd(){ st^=st<<13; st^=st>>17; st^=st<<5; return float(st>>8)/16777216.; }
const vec3 RAD=vec3(.885,.672,.459); const vec3 HI=vec3(.250,.172,.094); const float HW=.0935, RC=.024, TH=.026;
// 채움이 1 을 넘으면 한 바퀴를 채우고, 넘친 만큼을 그 위에 진한 블록으로 얹는다.
// 끝이 있는 호 블록. 밑면은 y0, 높이 h, 채움 f
float arc(vec3 q,float r,float y0,float h,float f){
  float hw=HW-RC,hh=h*.5-RC; vec3 p=vec3(q.x,q.y-y0-h*.5,q.z); float a=atan(p.x,-p.z); if(a<0.)a+=TAU; float ins=RC/r, lo=ins, hi=f*TAU-ins; float rad=length(p.xz)-r;
  vec2 e=vec2(abs(rad)-hw,abs(p.y)-hh); float body=length(max(e,0.))+min(max(e.x,e.y),0.);
  if(f>=.9995||(a>=lo&&a<=hi)) return body-RC;
  if(hi<lo) hi=lo; float dl=a<lo?lo-a:lo+TAU-a, dh=a>hi?a-hi:a+TAU-hi; float t=dl<dh?lo:hi; vec2 d=vec2(sin(t),-cos(t)),n=vec2(d.y,-d.x); vec3 l=vec3(abs(dot(p.xz,d)-r)-hw,abs(p.y)-hh,abs(dot(p.xz,n)));
  return length(max(l,0.))-RC; }
float slab(vec3 q,float r){ vec2 e=vec2(abs(length(q.xz)-r)-(HW-.012),abs(q.y-TH*.5)-(TH*.5-.012)); return length(max(e,0.))+min(max(e.x,e.y),0.)-.012; }
vec2 map(vec3 p){ vec2 m=vec2(1e3,0.); for(int i=0;i<3;i++){ float r=RAD[i],d; if(F[i]>.004){ float n=F[i]>1.004?min(floor(F[i]-.004),2.):0.; d=arc(p,r,TH,HI[i],n>0.?1.:F[i]); if(d<m.x)m=vec2(d,float(i+1)+(n-1.)*.2*step(.5,n)); if(n>0.){ d=arc(p,r,TH,HI[i]+.05,F[i]-n)-.004; if(d<m.x)m=vec2(d,float(i+1)+n*.2); } } d=slab(p,r); if(d<m.x)m=vec2(d,float(i+4)); } return m; }
vec3 nor(vec3 p){ const vec2 k=vec2(1,-1); const float h=.0012; return normalize(k.xyy*map(p+k.xyy*h).x+k.yyx*map(p+k.yyx*h).x+k.yxy*map(p+k.yxy*h).x+k.xxx*map(p+k.xxx*h).x); }
// 맞은 거리, 물체 번호(0 바닥, -1 하늘)
vec2 hit(vec3 ro,vec3 rd){ float top=.36,t=0.,far=40.,id=-1.; if(rd.y<0.){ far=-ro.y/rd.y; id=0.; if(ro.y>top)t=(top-ro.y)/rd.y; } else { if(ro.y>top)return vec2(40.,-1.); far=min(far,(top-ro.y)/rd.y); }
  for(int i=0;i<72;i++){ vec3 p=ro+rd*t; vec2 m=map(p); if(m.x<.0007)return vec2(t,m.y); t+=m.x*.93; if(t>far)break; } return vec2(id<0.?40.:far,id); }
bool shade(vec3 ro,vec3 rd){ float t=.004; for(int i=0;i<44;i++){ vec3 p=ro+rd*t; if(p.y>.36)return false; float d=map(p).x; if(d<.0009)return true; t+=d*.95; } return false; }
vec3 alb(float id){ if(id<.5)return light>.5?vec3(.90):vec3(.0022); if(id<3.5){ float k=fract(id+.05); vec3 c=id<1.5?C0:id<2.5?C1:C2,e=id<1.5?D0:id<2.5?D1:D2; return k<.15?c:k<.35?e:e*.4; } if(light>.5)return vec3(.74); return vec3(.0105,.0105,.0118); }
const vec3 KEY=normalize(vec3(-.62,.86,-.42)); const vec3 RIM=normalize(vec3(.92,.34,-.55));
vec3 sky(vec3 d){ float up=max(d.y,0.); return light>.5?vec3(.62)+.25*up:vec3(.085,.088,.10)*(.35+up)+vec3(.95,.97,1.)*1.1*smoothstep(.86,.97,dot(d,RIM)); }
vec3 cone(vec3 a,float c){ float z=mix(c,1.,rnd()),ph=TAU*rnd(),s=sqrt(1.-z*z); vec3 u=normalize(cross(abs(a.y)<.9?vec3(0,1,0):vec3(1,0,0),a)),v=cross(a,u); return a*z+(u*cos(ph)+v*sin(ph))*s; }
vec3 cosd(vec3 n){ float r=rnd(),ph=TAU*rnd(); vec3 u=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)),v=cross(n,u); return normalize(n*sqrt(1.-r)+(u*cos(ph)+v*sin(ph))*sqrt(r)); }
float own; // 첫 광선이 고리에 닿았나
vec3 trace(vec3 ro,vec3 rd){ vec3 L=vec3(0),T=vec3(1); const float CK=.90; vec3 key=light>.5?vec3(1.55):vec3(3.5,3.42,3.3);
  for(int b=0;b<4;b++){ vec2 h=hit(ro,rd); if(b==0&&h.y>.5)own+=1.; if(h.y<-.5){ if(b>0)L+=T*sky(rd); else L+=light>.5?vec3(10.):vec3(0); break; }
    vec3 p=ro+rd*h.x,n=h.y<.5?vec3(0,1,0):nor(p),a=alb(h.y); float ro2=h.y<.5?.9:h.y<3.5?.42:.55; float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),5.); fr*=h.y<.5?(light>.5?.1:.05):.62; p+=n*.0016;
    vec3 l=cone(KEY,CK); float nl=dot(n,l); if(nl>0.&&!shade(p,l)){ vec3 hv=normalize(l-rd); float nh=max(dot(n,hv),0.),al=ro2*ro2,dn=nh*nh*(al*al-1.)+1.,D=al*al/(PI*dn*dn); L+=T*key*nl*(a*(1.-fr)+vec3(h.y<.5?0.:min(D*fr*.55,4.))); }
    if(rnd()<fr){ vec3 r=reflect(rd,n); rd=normalize(mix(r,cosd(n),ro2*ro2)); if(dot(rd,n)<=0.)rd=cosd(n); } else { T*=a; rd=cosd(n); }
    ro=p; if(max(T.r,max(T.g,T.b))<.012)break; }
  return min(L,vec3(9.)); }
void main(){ st=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u+uint(seed*26699.)*4u|1u; for(int i=0;i<4;i++)rnd();
  float ct=cos(tilt),stt=sin(tilt),D=8.6; vec3 ro=vec3(0,0,0)+vec3(0,ct,stt)*D; float cy=cos(yaw),sy=sin(yaw); vec3 c=vec3(0); own=0.;
  for(int i=0;i<N;i++){ vec2 u=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5*R)/R.y; vec3 f=normalize(vec3(0,.05,0)-ro),r=vec3(1,0,0),up=cross(r,f); vec3 rd=normalize(f*3.72+r*u.x+up*u.y); vec3 a=ro,b=rd; a.xz=mat2(cy,-sy,sy,cy)*a.xz; b.xz=mat2(cy,-sy,sy,cy)*b.xz; c+=trace(a,b); }
  c/=float(N); vec4 q=texelFetch(prev,ivec2(gl_FragCoord.xy),0); o=mix(q,vec4(c,own/float(N)),mixK); }`;
// 누적한 빛을 화면 색으로. 채도를 지키는 부드러운 어깨, 가장자리는 바탕색으로 사라진다
const TM = `#version 300 es
precision highp float; uniform sampler2D t; uniform vec2 R; uniform float light; out vec4 o;
float sh(float x){ return x<.62?x:.62+.38*(1.-exp(-(x-.62)/.38)); }
void main(){ vec4 q=texelFetch(t,ivec2(gl_FragCoord.xy),0); vec3 c=q.rgb; vec2 u=(gl_FragCoord.xy-.5*R)/R.y; float e=max(q.a,smoothstep(.5,.36,length(u))); if(light>.5){ c/=1.62; c*=mix(1.34,1.,q.a); c=mix(vec3(1.5),c,e); } else c*=e;
  float m=max(c.r,max(c.g,c.b)); float s=sh(m)/max(m,1e-4); vec3 h=c*s; c=mix(h,vec3(sh(c.r),sh(c.g),sh(c.b)),.35); c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); 
  float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+d/255.*step(.004,max(c.r,max(c.g,c.b))),1.); }`;
const lin = (h: string) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

export class Ring3D {
  readonly canvas: HTMLCanvasElement; deep = 0; private g: WebGL2RenderingContext; private a: WebGLProgram; private b: WebGLProgram; private tex: WebGLTexture[] = []; private fb: WebGLFramebuffer[] = []; private n = 0; private i = 0; private u: Record<string, WebGLUniformLocation | null> = {};
  constructor(size: number, canvas = document.createElement("canvas")) {
    this.canvas = canvas; canvas.width = canvas.height = size; const g = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); if (!g || !(g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float"))) throw Error("webgl2"); this.g = g; const deep = g.getExtension("EXT_color_buffer_float") ? g.RGBA32F : g.RGBA16F;
    this.deep = deep === g.RGBA32F ? g.FLOAT : g.HALF_FLOAT;
    const prog = (f: string) => { const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, f]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x) ?? "shader"); g.attachShader(p, x); } g.bindAttribLocation(p, 0, "p"); g.linkProgram(p); return p; };
    this.a = prog(FS); this.b = prog(TM); for (const n of ["R", "F", "C0", "C1", "C2", "D0", "D1", "D2", "tilt", "yaw", "light", "seed", "N", "prev", "mixK"]) this.u[n] = g.getUniformLocation(this.a, n);
    const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    for (let k = 0; k < 2; k++) { const t = g.createTexture()!, f = g.createFramebuffer()!; g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, deep, size, size); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); this.tex.push(t); this.fb.push(f); }
    g.viewport(0, 0, size, size);
  }
  reset() { this.n = 0; }
  get samples() { return this.n; }
  /** 표본을 더한다. keep 은 움직이는 동안 앞 장면을 얼마나 섞을지 */
  add(v: number[], l: Look, spp: number, keep = 0) {
    const g = this.g, s = this.canvas.width, u = this.u; g.useProgram(this.a); g.bindFramebuffer(g.FRAMEBUFFER, this.fb[1 - this.i]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex[this.i]);
    g.uniform2f(u.R, s, s); g.uniform3f(u.F, v[0], v[1], v[2]); l.tone.forEach((c, i) => g.uniform3fv(u["C" + i], lin(c))); DEEP.forEach((c, i) => g.uniform3fv(u["D" + i], lin(c))); g.uniform1f(u.tilt, l.tilt); g.uniform1f(u.yaw, l.yaw); g.uniform1f(u.light, l.light ? 1 : 0); g.uniform1f(u.seed, Math.random() * 1000); g.uniform1i(u.N, spp); g.uniform1i(u.prev, 0);
    g.uniform1f(u.mixK, keep ? (this.n ? 1 - keep : 1) : spp / (this.n + spp)); this.n = keep ? 1 : this.n + spp; g.drawArrays(g.TRIANGLES, 0, 3); this.i = 1 - this.i;
  }
  show(light: boolean) { const g = this.g, s = this.canvas.width; g.useProgram(this.b); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_2D, this.tex[this.i]); g.uniform1i(g.getUniformLocation(this.b, "t"), 0); g.uniform2f(g.getUniformLocation(this.b, "R"), s, s); g.uniform1f(g.getUniformLocation(this.b, "light"), light ? 1 : 0); g.drawArrays(g.TRIANGLES, 0, 3); }
  drop() { this.g.getExtension("WEBGL_lose_context")?.loseContext(); }
}

/** 주홍, 라임, 라일락. 셋 다 같은 재질의 도료로 보이도록 원색 대신 밝기와 채도를 맞췄다 */
export const TONE: Tone = ["#ff4d2a", "#cff546", "#a8a4ff"];
/** 100% 를 넘긴 만큼 한 바퀴 더 도는 진한 색 */
export const DEEP: Tone = ["#8c1206", "#5f8a00", "#463bd0"];
export const REST: Omit<Look, "light"> = { tone: TONE, tilt: 0.62, yaw: 0 };
export const wait = () => new Promise((r) => setTimeout(r));
/** 정지 그림 한 장. 시간이 허락하는 만큼 표본을 모은다 */
export async function shot(v: number[], light: boolean, size: number, ms = 5000, most = 160, look: Partial<Look> = {}): Promise<HTMLCanvasElement | null> {
  let r: Ring3D; try { r = new Ring3D(size); } catch { return null; }
  const t = performance.now(), g = r.canvas.getContext("webgl2")!; const w = v;
  while (r.samples < most && (performance.now() - t < ms || r.samples < 16)) { r.add(w, { ...REST, light, ...look }, 2); g.readPixels(0, 0, 1, 1, g.RGBA, r.deep, r.deep === g.FLOAT ? new Float32Array(4) : new Uint16Array(4)); await wait(); }
  r.show(light); const c = document.createElement("canvas"); c.width = c.height = size; c.getContext("2d")!.drawImage(r.canvas, 0, 0); r.drop(); return c;
}
