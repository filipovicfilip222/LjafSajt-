import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  BackSide,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from "three";

/* Jedinice: pik je visok 2 (od -1 do 1). Kamera je fiksna; pik se pomera i skalira
   tako da se poklopi sa pravougaonikom iz DOM-a, pa SVG iz loadinga i 3D model
   stoje tačno jedan preko drugog. */

const INK = "#0a0a0b";
const LIVE = "#53fc18";
const FOV = 24;
const DIST = 8;
const WORLD_H = 2 * DIST * Math.tan((FOV * Math.PI) / 360);
const REST_YAW = -0.44;
/** Tačka u crnom, iznad čela, u koju kamera "upada". */
const DIVE = { x: 0, y: 0.42 };
const TAU = Math.PI * 2;
const CHINA = 0.55;

export type Rect = { x: number; y: number; h: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, k: number, dt: number) => mix(a, b, 1 - Math.exp(-k * dt));

/* ---------- model ---------- */

async function fetchMesh(url: string, onBytes: (t: number) => void) {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Model nije učitan (${res.status})`);
  const total = Number(res.headers.get("content-length")) || 110_000;
  let seen = 0;
  const counted = res.body.pipeThrough(
    new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(chunk, c) {
        seen += chunk.byteLength;
        onBytes(clamp(seen / total));
        c.enqueue(chunk);
      },
    }),
  );
  return new Response(counted.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

type Part = { n: string; v: number; t: number; s: number };

/** Obrnuto od scripts/bake: razdvojene ravni bajtova, delta + zigzag. */
function decode(buf: ArrayBuffer) {
  const hl = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as { e: number; p: Part[] };
  const u8 = new Uint8Array(buf, 4 + hl);
  let o = 0;
  const unzig = (n: number) => (n >>> 1) ^ -(n & 1);
  const plane = (n: number, delta: boolean) => {
    const out = new Int32Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const d = unzig(u8[o + i] | (u8[o + n + i] << 8));
      out[i] = delta ? (acc += d) : d;
    }
    o += n * 2;
    return out;
  };
  const geos: Record<string, BufferGeometry> = {};
  for (const { n, v, t, s } of head.p) {
    const [x, y, z, nx, ny, ao] = [0, 0, 0, 0, 0, 0].map(() => plane(v, true));
    const pos = new Float32Array(v * 3);
    const nor = new Int16Array(v * 4);
    const col = new Uint8Array(v * 4);
    for (let i = 0; i < v; i++) {
      pos[i * 3] = (x[i] / 16383) * head.e;
      pos[i * 3 + 1] = (y[i] / 16383) * head.e;
      pos[i * 3 + 2] = (z[i] / 16383) * head.e;
      const a = nx[i] / 500;
      const b = ny[i] / 500;
      nor[i * 4] = a * 32767;
      nor[i * 4 + 1] = b * 32767;
      nor[i * 4 + 2] = s * Math.sqrt(Math.max(0, 1 - a * a - b * b)) * 32767;
      col.fill(ao[i], i * 4, i * 4 + 3);
      col[i * 4 + 3] = 255;
    }
    const t0 = plane(t, true);
    const t1 = plane(t, false);
    const t2 = plane(t, false);
    const idx = new Uint16Array(t * 3);
    for (let i = 0; i < t; i++) {
      idx[i * 3] = t0[i];
      idx[i * 3 + 1] = t0[i] + t1[i];
      idx[i * 3 + 2] = t0[i] + t2[i];
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("normal", new BufferAttribute(nor, 4, true));
    g.setAttribute("color", new BufferAttribute(col, 4, true));
    g.setIndex(new BufferAttribute(idx, 1));
    geos[n] = g;
  }
  return geos;
}

/* ---------- studio svetla (bez ijedne skinute slike) ---------- */

function studio(renderer: WebGLRenderer) {
  const s = new Scene();
  const add = (g: BufferGeometry, v: number, side?: typeof BackSide) => {
    const m = new MeshBasicMaterial({ color: new Color(v, v, v) });
    if (side) m.side = side;
    const mesh = new Mesh(g, m);
    s.add(mesh);
    return mesh;
  };
  add(new SphereGeometry(20, 24, 16), 0.055, BackSide);
  const box = (w: number, h: number, v: number, x: number, y: number, z: number) => {
    const m = add(new PlaneGeometry(w, h), v);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
  };
  box(2.4, 15, 27, -9, 2, 6); // dugačka traka levo
  box(0.9, 13, 15, 10, 1, 4.5); // tanja desno
  box(12, 2.6, 9, 0, 11, 4.5); // gornji softboks
  box(26, 20, 0.3, 0, 0, -12); // svetla pozadina: hvata se na ivicama
  box(2, 8, 5, 9, 3, -7); // ivično svetlo pozadi

  const pm = new PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.006, 0.1, 60);
  pm.dispose();
  s.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return rt;
}

/* ---------- scena ---------- */

export async function createStage(canvas: HTMLCanvasElement, onProgress: (p: number) => void) {
  const mesh = fetchMesh("/pik.bin", (t) => onProgress(t * 0.6));

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    stencil: false,
  });
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 20);
  camera.position.z = DIST;

  const lacquer = new MeshStandardMaterial({ color: "#020203", roughness: 0.14, metalness: 0, emissive: INK });
  const china = new MeshStandardMaterial({ color: "#f1efe9", roughness: 0.62, metalness: 0, vertexColors: true });
  const scarMat = new MeshBasicMaterial({ color: INK });
  const shadowMat = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false });

  const pik = new Group();
  scene.add(pik);
  const shadow = new Mesh(new PlaneGeometry(4, 4), shadowMat);
  shadow.renderOrder = -1;
  scene.add(shadow);

  const [geos, shadowTex] = await Promise.all([
    mesh.then(decode),
    new TextureLoader().loadAsync("/senka.png").catch(() => null),
  ]);
  shadowMat.alphaMap = shadowTex;
  shadow.visible = !!shadowTex;
  pik.add(
    new Mesh(geos.body, lacquer),
    new Mesh(geos.back, lacquer),
    new Mesh(geos.brows, lacquer),
    new Mesh(geos.face, china),
    new Mesh(geos.scar, scarMat),
    new Mesh(geos.word, china),
  );
  onProgress(0.75);

  const env = studio(renderer);
  lacquer.envMap = china.envMap = env.texture;
  china.envMapIntensity = CHINA;
  onProgress(0.85);

  /* --- veličina i kvalitet --- */
  let W = 1;
  let H = 1;
  let quality = 1;
  const px = () => WORLD_H / H;
  function size() {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    // Nikad više od ~3 miliona piksela, koliko god ekran bio velik.
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_000_000 / (W * H)));
    renderer.setPixelRatio(Math.max(0.75, dpr * quality));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  size();

  await renderer.compileAsync(scene, camera);
  onProgress(1);

  /* --- stanje --- */
  const st = {
    slot: { x: 0, y: 0, h: 1 } as Rect,
    boot: { x: 0, y: 0, h: 1 } as Rect,
    end: { x: 0, y: 0, h: 1 } as Rect,
    mode: "hero" as "hero" | "end",
    scroll: 0,
    p: 0,
    intro: 0,
    introOn: false,
    introMs: 2100,
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
    spin: 0,
    vel: 0,
    drag: false,
    live: 0,
    liveOn: false,
    t: 0,
    /** Bez ljuljanja i pulsiranja; pik se pomera samo kad ga neko zavrti. */
    mirno: false,
  };

  const toWorld = (r: Rect) => ({
    x: (r.x - W / 2) * px(),
    y: (H / 2 - r.y) * px(),
    k: (r.h * px()) / 2,
  });

  let slow = 0;
  let frames = 0;
  function watch(dt: number) {
    // Ako mašina ne stiže, spusti rezoluciju pre nego što se oseti seckanje.
    if (dt > 0.2) return;
    frames++;
    if (dt > 0.0235) slow++;
    if (frames >= 45) {
      if (slow > 22 && quality > 0.5) {
        quality *= 0.8;
        size();
      }
      frames = slow = 0;
    }
  }

  function light(v: number, turn: number) {
    lacquer.envMapIntensity = v;
    lacquer.envMapRotation.y = turn;
    china.envMapRotation.y = turn * 0.4;
  }

  /** crtaj = false: samo pomera stanje, kad je scena ionako pokrivena. */
  function frame(dt: number, crtaj = true) {
    if (!st.mirno) st.t += dt;
    if (st.introOn && st.intro < 1) st.intro = clamp(st.intro + (dt * 1000) / st.introMs);
    if (st.intro >= 1) watch(dt);
    st.p = Math.abs(st.scroll - st.p) < 0.0004 ? st.scroll : damp(st.p, st.scroll, 11, dt);
    st.px = damp(st.px, st.tx, 5, dt);
    st.py = damp(st.py, st.ty, 5, dt);

    if (!st.drag) {
      st.spin += st.vel * dt;
      st.vel *= Math.exp(-1.7 * dt);
      if (Math.abs(st.vel) < 1.6) st.spin = damp(st.spin, Math.round(st.spin / TAU) * TAU, 2.4, dt);
    }

    st.live = damp(st.live, st.liveOn ? 1 : 0, 3, dt);
    const pulse = st.mirno ? 1 : 0.82 + 0.18 * Math.sin(st.t * 3.2);
    scarMat.color.set(INK).lerp(tmp.set(LIVE), st.live * pulse);

    if (st.mode === "end") {
      const e = toWorld(st.end);
      const rise = st.mirno ? 1 : seg(e.y + e.k, -WORLD_H * 0.5, WORLD_H * 0.35);
      pik.position.set(e.x, e.y, 0);
      pik.scale.setScalar(e.k);
      pik.rotation.set(
        0.05 + st.py * 0.12,
        mix(-2.4, -0.32, inOut(rise)) + Math.sin(st.t * 0.45) * 0.16 + st.px * 0.35 + st.spin,
        0,
      );
      light(1, st.px * 0.5 + Math.sin(st.t * 0.3) * 0.35);
      shadow.visible = false;
      renderer.render(scene, camera);
      return;
    }

    if (!crtaj) return;

    const i = st.intro;
    const move = inOut(seg(i, 0.12, 0.8));
    const turn = inOut(seg(i, 0.06, 1));
    const p = st.p;
    const boot = toWorld(st.boot);
    const slot = toWorld(st.slot);
    const toMid = inOut(seg(p, 0.02, 0.34));
    const dive = seg(p, 0.6, 0.93);
    const calm = (1 - dive) * seg(i, 0.6, 1);

    const kMid = Math.min(WORLD_H * 0.4, (W * px() * 0.46) / 0.92);
    const kEnd = Math.max(WORLD_H / 2 / 0.15, (W * px()) / 2 / 0.27);
    let k = mix(mix(boot.k, slot.k, move), kMid, toMid);
    k *= Math.pow(kEnd / kMid, dive * dive * (1.6 - 0.6 * dive));
    const aim = inOut(clamp(dive * 1.5));
    const x = mix(mix(boot.x, slot.x, move), 0, toMid) - DIVE.x * k * aim;
    const y = mix(mix(boot.y, slot.y, move), 0, toMid) - DIVE.y * k * aim;

    const yaw =
      mix(0, TAU + REST_YAW, turn) -
      TAU * (i >= 1 ? 1 : 0) +
      (Math.PI - REST_YAW) * inOut(seg(p, 0.02, 0.32)) +
      Math.PI * inOut(seg(p, 0.37, 0.64));

    pik.position.set(x, y + Math.sin(st.t * 0.9) * 0.022 * calm, 0);
    pik.scale.setScalar(k);
    pik.rotation.set(
      (0.05 + st.py * 0.16) * calm,
      yaw + (st.px * 0.42 + Math.sin(st.t * 0.6) * 0.045) * calm + st.spin * (1 - dive),
      0.035 * calm,
    );

    // Na početku je ravno crn kao crtež iz loadinga, pa se svetla upale.
    light(inOut(seg(i, 0, 0.3)) * (1 - seg(p, 0.7, 0.89)), -0.5 + turn * 0.5 + st.px * 0.55 + p * 1.1);

    if (shadowTex) {
      const wide = Math.abs(Math.cos(pik.rotation.y)) * 0.86 + 0.14;
      shadow.visible = dive < 0.5;
      shadow.position.set(x + k * 0.13, y - k * 0.2, -0.6);
      shadow.scale.set(k * wide, k, 1);
      shadowMat.opacity = 0.34 * seg(i, 0.1, 0.7) * (1 - dive * 2);
    }
    renderer.render(scene, camera);
  }
  const tmp = new Color();

  return {
    st,
    size,
    frame,
    get introDone() {
      return st.intro >= 1;
    },
    dispose() {
      env.dispose();
      Object.values(geos).forEach((g) => g.dispose());
      shadowTex?.dispose();
      renderer.dispose();
    },
  };
}

export type Stage = Awaited<ReturnType<typeof createStage>>;
