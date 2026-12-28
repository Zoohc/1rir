// 화면 뒤에 하나만 떠 있는 3D 인체. 화면마다 자리·운동·근육만 바꿔 쓴다.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import metaJson from "./meta.json";
import motionsJson from "./motions.json";
import gripJson from "../../motion/grip.json";
import { Rig, type Angles } from "./rig";
import type { Meta } from "./meta";

const meta = metaJson as unknown as Meta;
interface Baked {
  cam: [number, number, number, number]; grip: number; still: Record<string, number>; names: string[];
  a: number[][]; p: number[][]; tempo?: [number, number];
  props: { k: "rod" | "box" | "disc" | "cable"; o: number[]; v: number[][] }[];
}
const motions = motionsJson as unknown as Record<string, Baked>;
export const hasMotion = (id: string) => id in motions;
export type Glow = Record<string, number>; // 근육 묶음 또는 구조 id → 0..1
export interface Box { x: number; y: number; w: number; h: number }

const FLOOR = 0.075;
const REST: Angles = { upper_arm_r: { flexion: 2, abduction: -4 }, upper_arm_l: { flexion: 2, abduction: -4 }, forearm_r: { flexion: 10 }, forearm_l: { flexion: 10 }, radius_r: { supination: -60 }, radius_l: { supination: -60 } };
const glassVert = `varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`;
const glassFrag = `uniform vec3 tint; uniform float power; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.-abs(dot(normalize(vN), normalize(vV))); float a = .07 + pow(f, 2.2)*.62; float hi = pow(max(0., dot(normalize(vN), normalize(vec3(.3,.9,.5)))), 24.)*.55; gl_FragColor = vec4(tint, (a+hi)*power); }`;

/** 유리 조각의 자리(캔버스 기준 px)와 모서리 */
export interface Pane { x: number; y: number; w: number; h: number; r: number; frost: number }
const PANES = 12;
const quadVert = `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`;
// 유리: 가장자리에서 뒤 장면을 꺾고, 안쪽은 살짝 흐리고, 테두리에 빛을 올린다
const quadFrag = `
uniform sampler2D scene; uniform vec2 size; uniform float px; uniform float light; uniform float dim;
uniform vec4 pane[${PANES}]; uniform vec2 trait[${PANES}]; uniform int count; uniform vec2 focus;
vec3 back(vec2 p){ vec2 q = (p - focus) / vec2(size.x * 1.05, size.y * .62); float d = length(q);
  vec3 a = mix(vec3(.075), vec3(5.), light), b = mix(vec3(0.), vec3(1.9), light); return mix(a, b, smoothstep(0., 1., d)); }
vec3 world(vec2 p, float lod){ vec2 uv = vec2(p.x / size.x, 1. - p.y / size.y); vec4 c = textureLod(scene, uv, lod);
  if (lod > .5) { float o = exp2(lod) * .55 / px; vec2 e = vec2(o) / size; c = (c + textureLod(scene, uv + e * vec2(1., .4), lod) + textureLod(scene, uv + e * vec2(-.4, 1.), lod) + textureLod(scene, uv - e * vec2(1., .4), lod) + textureLod(scene, uv - e * vec2(-.4, 1.), lod)) / 5.; }
  return back(p) * (1. - c.a) + c.rgb * dim; }
float sd(vec2 p, vec4 b, float r){ vec2 q = abs(p - b.xy - b.zw * .5) - b.zw * .5 + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, size.y * px - gl_FragCoord.y) / px;
  vec3 col; bool hit = false;
  for (int i = 0; i < count; i++) {
    vec4 b = pane[i]; float r = trait[i].x; float d = sd(p, b, r);
    if (d < 0.) {
      vec2 e = vec2(.75, 0.); vec2 n = normalize(vec2(sd(p + e.xy, b, r) - sd(p - e.xy, b, r), sd(p + e.yx, b, r) - sd(p - e.yx, b, r)) + 1e-5);
      float w = min(26., min(b.z, b.w) * .42), t = clamp(1. + d / w, 0., 1.);
      float bend = (1. - sqrt(max(0., 1. - t * t))) * w * 1.5;
      vec2 q = p - n * bend; float lod = mix(trait[i].y, trait[i].y * .35, t);
      col = vec3(world(q - n * t * 1.6, lod).r, world(q, lod).g, world(q + n * t * 1.6, lod).b);
      col = light > .5 ? mix(col, vec3(6.), .3) : mix(col, vec3(1.), .055); 
      float lit = pow(abs(dot(n, normalize(vec2(-.55, -.83)))), 2.);
      float rim = smoothstep(1.25, .1, abs(d + .75));
      col += (light > .5 ? 3. : .5) * rim * (.05 + .95 * lit * lit) + t * t * t * .05 * lit;
      if (light > .5) col *= 1. - .5 * smoothstep(2.6, 0., -d) * (1.1 - lit);
      hit = true; break;
    }
  }
  if (!hit) { col = world(p, 0.); for (int i = 0; i < count; i++) { float d = sd(p - vec2(0., 5.), pane[i], trait[i].x); col *= 1. - (light > .5 ? .42 : .34) * exp(-max(d, 0.) * .11) * step(-40., d); } }
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  #scene = new THREE.Scene();
  #cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  #rig = new Rig(meta);
  #bones: THREE.Bone[] = [];
  #rootRest = new THREE.Vector3();
  #body = new THREE.Group();
  #props = new THREE.Group();
  #palette = this.#texture();
  #glow = this.#texture();
  #glass: THREE.ShaderMaterial;
  #metal: THREE.MeshStandardMaterial;
  #mats: THREE.MeshStandardMaterial[] = [];
  #lights: THREE.Light[] = [];
  #motion: Baked | null = null;
  #motionId: string | null = null;
  #lit: Glow = {};
  #t = 0;
  #last = 0;
  #box: Box = { x: 0, y: 0, w: 1, h: 1 };
  #view = { yaw: 0, pitch: 4, y: 0.88, h: 2 };
  #goal = { yaw: 0, pitch: 4, y: 0.88, h: 2 };
  #orbit = { yaw: 0, pitch: 0, v: 0 };
  #spin = 0;
  #raf = 0;
  #size = { w: 1, h: 1 };
  #dirty = true;
  #rt: THREE.WebGLRenderTarget;
  #quad: THREE.Mesh;
  #post: THREE.ShaderMaterial;
  #ortho = new THREE.Camera();
  #light = false;
  /** 화면 위 유리들의 지금 자리 */
  panes: () => Pane[] = () => [];
  dim = 1;
  playing = true;
  speed = 1;
  visible = true;
  ready: Promise<void>;

  constructor(readonly canvas: HTMLCanvasElement, base: string, progress?: (x: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.#scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    this.#scene.environmentIntensity = 0.42;
    const light = (i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(0xffffff, i); l.position.set(x, y, z); this.#cam.add(l, l.target); l.target.position.set(0, 0, -6); this.#lights.push(l); return l; };
    light(2.1, -3, 4, 0); light(2.6, 4, 3, -10); light(1.8, -5, 1, -10);
    this.#scene.add(this.#cam, this.#body, this.#props);
    this.#glass = new THREE.ShaderMaterial({ vertexShader: glassVert, fragmentShader: glassFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tint: { value: new THREE.Color(1, 1, 1) }, power: { value: 0.8 } } });
    this.#metal = new THREE.MeshStandardMaterial({ color: 0x8b8d92, metalness: 1, roughness: 0.28 });
    this.#rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.#post = new THREE.ShaderMaterial({ vertexShader: quadVert, fragmentShader: quadFrag, depthTest: false, depthWrite: false, uniforms: { scene: { value: this.#rt.texture }, size: { value: new THREE.Vector2() }, px: { value: 1 }, light: { value: 0 }, dim: { value: 1 }, focus: { value: new THREE.Vector2() }, pane: { value: Array.from({ length: PANES }, () => new THREE.Vector4()) }, trait: { value: Array.from({ length: PANES }, () => new THREE.Vector2()) }, count: { value: 0 } } });
    this.#quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.#post); this.#quad.frustumCulled = false;
    this.ready = this.#load(base, progress);
    document.addEventListener("visibilitychange", () => this.wake());
  }

  /** 밝은 테마 */
  theme(light: boolean) { this.#light = light; this.#tint(light); if (this.#bones.length) this.#paint(1, light); this.#dirty = true; this.wake(); }
  #tint(light: boolean) { this.#glass.uniforms.tint.value.setScalar(light ? 0.2 : 1); this.#scene.environmentIntensity = light ? 0.75 : 0.42; }

  #draw() {
    const u = this.#post.uniforms, { w, h } = this.#size, pr = this.renderer.getPixelRatio();
    u.size.value.set(w, h); u.px.value = pr; u.light.value = +this.#light; u.dim.value = this.dim;
    u.focus.value.set(this.#box.x + this.#box.w / 2, this.#box.y + this.#box.h / 2);
    const list = this.panes().slice(0, PANES); u.count.value = list.length;
    list.forEach((p, i) => { u.pane.value[i].set(p.x, p.y, p.w, p.h); u.trait.value[i].set(Math.min(p.r, p.w / 2, p.h / 2), p.frost); });
    this.renderer.setRenderTarget(this.#rt); this.renderer.setClearColor(0, 0); this.renderer.clear(); this.renderer.render(this.#scene, this.#cam);
    this.renderer.setRenderTarget(null); this.renderer.render(this.#quad, this.#ortho);
  }

  #texture() {
    const { width, height } = meta.palette;
    const t = new THREE.DataTexture(new Uint8Array(width * height * 4), width, height, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    return t;
  }

  async #load(base: string, progress?: (x: number) => void) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(`${base}model/body.glb`, (e) => progress?.(Math.min(1, e.loaded / 1955768)));
    const byName = new Map<string, THREE.Bone>();
    gltf.scene.traverse((o) => {
      if (o instanceof THREE.Bone) byName.set(o.name, o);
      if (o instanceof THREE.SkinnedMesh) {
        const m = new THREE.MeshStandardMaterial({ map: this.#palette, emissiveMap: this.#glow, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.52, metalness: 0.12 });
        o.material = m; o.frustumCulled = false; this.#mats.push(m);
      }
    });
    this.#bones = this.#rig.joints.map((j) => byName.get(j.name)!);
    this.#rootRest.copy(this.#bones[0].position);
    this.#body.position.y = FLOOR; this.#body.add(gltf.scene);
    this.#paint(1, this.#light);
    if (this.#motion) this.#at(0); else this.pose(REST);
    this.#dirty = true;
    this.wake();
  }

  /** 몸은 회색, 일하는 근육만 빛난다. 밝은 배경에서는 뒤집는다. */
  #paint(level: number, light = false) {
    const { cells, cellPixels, rows, width, shadeMin } = meta.palette;
    const glow = new Float32Array(cells), seen = new Uint8Array(cells);
    const cell = new Map(meta.structures.map((s) => [s.id, s]));
    const lit: Record<string, number> = {};
    for (const [id, k] of Object.entries(this.#lit)) for (const s of meta.groups[id] ?? [id, `${id}_r`, `${id}_l`]) if (cell.has(s)) lit[s] = Math.max(lit[s] ?? 0, k);
    for (const [id, k] of Object.entries(lit)) { const s = cell.get(id)!; glow[s.cell] = k; for (const u of s.surface ?? []) { const c = cell.get(u); if (c) glow[c.cell] = Math.max(glow[c.cell], k * 0.8); } }
    for (const p of meta.patches) glow[p.cell] = Math.max(lit[p.covering] ?? 0, ...(p.deep ?? []).map((d) => (lit[d] ?? 0) * 0.7));
    const base = this.#palette.image.data as Uint8Array, em = this.#glow.image.data as Uint8Array;
    const tone: Record<string, number> = light ? { muscles: 196, bones: 226, connective: 214, shell: 196 } : { muscles: 96, bones: 140, connective: 118, shell: 88 };
    const layer = new Float32Array(cells).fill(tone.muscles);
    for (const s of meta.structures) { layer[s.cell] = tone[s.layer] ?? tone.muscles; seen[s.cell] = 1; }
    for (let r = 0; r < rows; r++) {
      const f = shadeMin + (1 - shadeMin) * (r / (rows - 1));
      for (let c = 0; c < cells; c++) {
        const g = glow[c];
        const b = light ? layer[c] + (22 - layer[c]) * Math.min(1, g * 1.15) : layer[c] + (236 - layer[c]) * g;
        const e = light ? 0 : 120 * g * g * level * f * f;
        for (let p = 0; p < cellPixels; p++) {
          const i = (r * width + c * cellPixels + p) * 4;
          base[i] = base[i + 1] = base[i + 2] = b * f; base[i + 3] = 255;
          em[i] = em[i + 1] = em[i + 2] = e; em[i + 3] = 255;
        }
      }
    }
    this.#palette.needsUpdate = this.#glow.needsUpdate = true;
  }

  pose(a: Angles, pelvis?: number[]) {
    if (!this.#bones.length) return;
    const q = this.#rig.solve(a);
    this.#bones.forEach((b, i) => b.quaternion.copy(q[i]));
    const w = this.#rig.world(q);
    const root = this.#bones[0];
    const p = w.position[this.#rig.index.get("pelvis")!];
    // 구운 골반 자리로 옮긴다
    if (pelvis) root.position.copy(this.#rootRest).add(new THREE.Vector3(pelvis[0] - p.x, pelvis[1] - p.y, pelvis[2] - p.z));
    else root.position.copy(this.#rootRest);
  }

  #at(s: number) {
    const m = this.#motion;
    if (!m) return;
    const x = s * (m.a.length - 1), i = Math.min(m.a.length - 2, Math.floor(x)), u = x - i;
    const angles: Angles = m.grip ? { ...(gripJson as Angles) } : {};
    const set = (n: string, val: number) => { const [j, d] = n.split("."); (angles[j] ??= {})[d] = val; };
    for (const [n, val] of Object.entries(m.still)) set(n, val);
    m.names.forEach((n, k) => set(n, m.a[i][k] + (m.a[i + 1][k] - m.a[i][k]) * u));
    this.pose(angles, m.p[i].map((a, k) => a + (m.p[i + 1][k] - a) * u));
    m.props.forEach((p, k) => {
      const val = p.v.length === 1 ? p.v[0] : p.v[i].map((a, n) => a + (p.v[i + 1][n] - a) * u);
      this.#place(this.#props.children[k] as THREE.Mesh, p, val);
    });
  }

  #place(o: THREE.Mesh, p: Baked["props"][0], a: number[]) {
    const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(a[3], a[4], a[5]);
    if (p.k === "rod" || p.k === "cable") {
      const d = B.clone().sub(A), l = d.length();
      o.position.copy(A).addScaledVector(d, 0.5); o.scale.set(p.o[0], l, p.o[0]);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l || 1));
    } else if (p.k === "disc") {
      o.position.copy(A); o.scale.set(p.o[0], p.o[1], p.o[0]); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.normalize());
    } else { o.position.copy(A); o.rotation.set(THREE.MathUtils.degToRad(a[3]), 0, 0); }
  }

  #build(m: Baked | null) {
    for (const c of [...this.#props.children] as THREE.Mesh[]) { c.geometry.dispose(); this.#props.remove(c); }
    for (const p of m?.props ?? []) {
      let g: THREE.BufferGeometry;
      if (p.k === "box") g = rounded(p.o[0], p.o[1], p.o[2]);
      else if (p.k === "disc") g = chamfered();
      else g = new THREE.CylinderGeometry(1, 1, 1, p.k === "cable" ? 6 : 20);
      const o = new THREE.Mesh(g, p.k === "box" || p.k === "disc" ? this.#glass : this.#metal);
      o.renderOrder = p.k === "box" || p.k === "disc" ? 2 : 0;
      this.#props.add(o);
    }
  }

  /** 보여줄 운동. null 이면 서 있는 자세로 천천히 돈다. */
  show(id: string | null, lit: Glow, box: Box, opt: { yaw?: number; spin?: number; view?: Partial<{ yaw: number; pitch: number; y: number; h: number }>; keep?: boolean } = {}) {
    const next = id && motions[id] ? id : null;
    if (next !== this.#motionId) { this.#motionId = next; this.#motion = next ? motions[next] : null; this.#build(this.#motion); this.#t = 0; if (!next) this.pose(REST); if (!opt.keep) this.#orbit = { yaw: 0, pitch: 0, v: 0 }; }
    this.#lit = lit; this.#box = box; this.#spin = opt.spin ?? 0;
    const c = this.#motion?.cam ?? [0, 3, 0.88, 1.95];
    this.#goal = { yaw: c[0], pitch: c[1], y: c[2], h: c[3], ...opt.view };
    if (this.#bones.length) this.#paint(1, this.#light);
    this.#dirty = true;
    this.wake();
  }

  drag(dx: number, dy: number) { this.#orbit.yaw -= dx * 0.45; this.#orbit.v = -dx * 0.45; this.#orbit.pitch = THREE.MathUtils.clamp(this.#orbit.pitch + dy * 0.25, -14, 50); this.#dirty = true; this.wake(); }

  #aim(view = this.#view, box = this.#box, w = this.#size.w, h = this.#size.h) {
    const cam = this.#cam;
    cam.aspect = w / h;
    // 상자의 짧은 변에 view.h 가 들어오도록
    const fit = Math.min(box.h, box.w * 1.18) || 1;
    const full = (view.h * h) / fit;
    const dist = full / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
    const yaw = THREE.MathUtils.degToRad(view.yaw + this.#orbit.yaw), pit = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(view.pitch + this.#orbit.pitch, -10, 60));
    const at = new THREE.Vector3(0, view.y, 0);
    cam.position.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(dist).add(at);
    cam.lookAt(at);
    cam.setViewOffset(w, h, w / 2 - (box.x + box.w / 2), h / 2 - (box.y + box.h / 2), w, h);
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w === this.#size.w && h === this.#size.h) return;
    this.#size = { w, h }; this.renderer.setSize(w, h, false); const pr = this.renderer.getPixelRatio(); this.#rt.setSize(Math.round(w * pr), Math.round(h * pr)); this.#dirty = true; this.wake();
  }

  touch() { this.#dirty = true; this.wake(); }

  /** 정해진 시점 한 장: 0..1 */
  still(s: number) { this.#at(s); }

  wake() { if (!this.#raf && !document.hidden) { this.#last = performance.now(); this.#raf = requestAnimationFrame(this.#tick); } }

  #tick = (now: number) => {
    this.#raf = 0;
    this.#pace(now - this.#last);
    const dt = Math.min(0.05, (now - this.#last) / 1000); this.#last = now;
    if (!this.visible) return;
    const v = this.#view, g = this.#goal, k = 1 - Math.exp(-dt * 7);
    let move = 0;
    for (const n of ["yaw", "pitch", "y", "h"] as const) { const d = g[n] - v[n]; move += Math.abs(d); v[n] += d * k; }
    if (this.#spin) { this.#orbit.yaw += this.#spin * dt; move = 1; }
    if (Math.abs(this.#orbit.v) > 0.02) { this.#orbit.v *= Math.exp(-dt * 5); this.#orbit.yaw += this.#orbit.v; move = 1; }
    const live = this.#motion && this.playing && this.#bones.length > 0;
    if (live) { this.#t += dt * this.speed; this.#at(this.phase()); }
    if (live || move > 0.002 || this.#dirty) { this.#dirty = false; this.#aim(); this.#draw(); }
    if (live || move > 0.002) this.#raf = requestAnimationFrame(this.#tick);
  };

  #slow = 0;
  /** 기기가 버거우면 해상도를 낮춘다 */
  #pace(ms: number) {
    this.#slow = ms > 26 && ms < 400 ? this.#slow + 1 : Math.max(0, this.#slow - 0.5);
    const pr = this.renderer.getPixelRatio();
    if (this.#slow < 45 || pr <= 1.25) return;
    this.#slow = 0; this.renderer.setPixelRatio(Math.max(1.25, pr - 0.35)); this.#size = { w: 0, h: 0 }; this.resize();
  }

  /** 수축 1.1초, 잠깐 멈춤, 이완 2.2초 */
  phase() {
    const [up, down] = this.#motion?.tempo ?? [1.1, 2.1], h1 = 0.3, h0 = 0.25, T = up + h1 + down + h0;
    let t = this.#t % T; const e = (x: number) => x * x * (3 - 2 * x);
    if (t < up) return e(t / up); t -= up; if (t < h1) return 1; t -= h1; if (t < down) return 1 - e(t / down); return 0;
  }

  /** 한 장 찍어 2D 캔버스로. 화면 렌더와 같은 작업 안에서 끝내므로 깜빡이지 않는다. */
  async shot(o: { id?: string | null; lit: Glow; w: number; h: number; yaw?: number; pitch?: number; y?: number; vh?: number; s?: number; light?: boolean }): Promise<HTMLCanvasElement> {
    await this.ready;
    const keep = { m: this.#motion, id: this.#motionId, lit: this.#lit, orbit: { ...this.#orbit }, pr: this.renderer.getPixelRatio() };
    this.#motion = o.id && motions[o.id] ? motions[o.id] : null; this.#lit = o.lit; this.#orbit = { yaw: 0, pitch: 0, v: 0 };
    this.#build(this.#motion); if (this.#motion) this.#at(o.s ?? 0.5); else this.pose(REST);
    this.#paint(1, o.light); this.#tint(!!o.light);
    this.renderer.setPixelRatio(1); this.renderer.setSize(o.w, o.h, false);
    const c = this.#motion?.cam ?? [0, 3, 0.88, 1.95];
    this.#aim({ yaw: o.yaw ?? c[0], pitch: o.pitch ?? c[1], y: o.y ?? c[2], h: o.vh ?? c[3] }, { x: 0, y: 0, w: o.w, h: o.h }, o.w, o.h);
    this.renderer.setClearColor(0, 0); this.renderer.render(this.#scene, this.#cam);
    const out = document.createElement("canvas"); out.width = o.w; out.height = o.h;
    out.getContext("2d")!.drawImage(this.canvas, 0, 0);
    this.#tint(this.#light);
    this.#motion = keep.m; this.#motionId = keep.id; this.#lit = keep.lit; this.#orbit = keep.orbit;
    this.#build(this.#motion); if (this.#motion) this.#at(this.phase()); else this.pose(REST);
    this.#paint(1, this.#light);
    this.renderer.setPixelRatio(keep.pr); this.renderer.setSize(this.#size.w, this.#size.h, false);
    this.#aim(); this.#draw(); this.#dirty = true; this.wake();
    return out;
  }
}

function rounded(w: number, h: number, d: number) {
  const r = Math.min(w, h, d) * 0.45, s = new THREE.Shape(), x = w / 2 - r, y = Math.max(0.001, d / 2 - r);
  // 얇은 축을 y 로 두고 모서리를 둥글린다
  s.moveTo(-x, -y - r); s.lineTo(x, -y - r); s.absarc(x, -y, r, -Math.PI / 2, 0, false); s.lineTo(x + r, y); s.absarc(x, y, r, 0, Math.PI / 2, false); s.lineTo(-x, y + r); s.absarc(-x, y, r, Math.PI / 2, Math.PI, false); s.lineTo(-x - r, -y); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  const b = Math.min(h * 0.3, 0.012);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
  return g;
}
function chamfered() {
  const p = [[0, -0.5], [0.9, -0.5], [0.97, -0.42], [1, -0.25], [1, 0.25], [0.97, 0.42], [0.9, 0.5], [0, 0.5]].map(([a, b]) => new THREE.Vector2(a, b));
  return new THREE.LatheGeometry(p, 40);
}
