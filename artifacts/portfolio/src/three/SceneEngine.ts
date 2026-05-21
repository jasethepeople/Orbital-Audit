import * as THREE from "three";

const VIDEO_SRC = "97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4";
const PANELS = 5;

export const ROOMS = [
  { id: 0, panelIndex: 0, x:  0,   y:  0   }, // Welcome
  { id: 1, panelIndex: 1, x: -5,   y: -3.5 }, // Features
  { id: 2, panelIndex: 2, x:  5,   y: -3.5 }, // Our Work
  { id: 3, panelIndex: 3, x:  0,   y: -7   }, // Contact — impact floor
] as const;

export type RoomId = typeof ROOMS[number]["id"];

// ── Crack branch geometry ─────────────────────────────────────────────────────
// All coordinates are in cockpit-layer space (distance 2 from camera, FOV 50°).
// Visible range ≈ ±1.65 (x) × ±0.93 (y).  Impact centre at (0, 0.15).
const CRACK_BRANCHES: THREE.Vector3[][] = [
  // Main diagonal spine
  [
    new THREE.Vector3( 0.00,  0.15, 0),
    new THREE.Vector3(-0.32, -0.09, 0),
    new THREE.Vector3(-0.16, -0.50, 0),
    new THREE.Vector3(-0.52, -0.88, 0),
  ],
  // Upper-right branch
  [
    new THREE.Vector3( 0.00,  0.15, 0),
    new THREE.Vector3( 0.26,  0.52, 0),
    new THREE.Vector3( 0.10,  0.88, 0),
  ],
  // Lower-right shard
  [
    new THREE.Vector3(-0.32, -0.09, 0),
    new THREE.Vector3( 0.14, -0.34, 0),
    new THREE.Vector3( 0.46, -0.70, 0),
  ],
  // Upper-left spike
  [
    new THREE.Vector3( 0.00,  0.15, 0),
    new THREE.Vector3(-0.44,  0.44, 0),
  ],
  // Right tip
  [
    new THREE.Vector3( 0.26,  0.52, 0),
    new THREE.Vector3( 0.62,  0.36, 0),
  ],
  // Micro lower-centre shard
  [
    new THREE.Vector3(-0.16, -0.50, 0),
    new THREE.Vector3( 0.06, -0.40, 0),
  ],
];

// Cockpit frame vertices — sized for visible range at distance 2 from camera
// Top-left corner
const COCKPIT_SEGS: Array<[[number,number,number],[number,number,number]]> = [
  [[-1.657, 0.88, 0], [-1.30, 0.88, 0]],   // TL horizontal
  [[-1.657, 0.88, 0], [-1.657, 0.65, 0]],   // TL vertical
  [[ 1.30,  0.88, 0], [ 1.657, 0.88, 0]],   // TR horizontal
  [[ 1.657, 0.88, 0], [ 1.657, 0.65, 0]],   // TR vertical
  [[-1.657,-0.88, 0], [-1.30,-0.88, 0]],    // BL horizontal
  [[-1.657,-0.65, 0], [-1.657,-0.88, 0]],   // BL vertical
  [[ 1.30, -0.88, 0], [ 1.657,-0.88, 0]],   // BR horizontal
  [[ 1.657,-0.65, 0], [ 1.657,-0.88, 0]],   // BR vertical
];

export class SceneEngine {
  renderer: THREE.WebGLRenderer;
  scene:    THREE.Scene;
  camera:   THREE.PerspectiveCamera;

  private _targetX  = 0;
  private _targetY  = 0;
  private _currentX = 0;
  private _currentY = 0;
  private _prevY    = 0;  // used to detect Y velocity for descent effect

  private _mouseX = 0;
  private _mouseY = 0;

  private _bgGroup  = new THREE.Group();  // far layer (0.2× parallax)
  private _fgGroup  = new THREE.Group();  // cockpit layer (near camera)

  private _video:    HTMLVideoElement;
  private _videoTex: THREE.VideoTexture;

  // ── Crash system ──────────────────────────────────────────────────────────
  private _shake         = 0;    // current intensity (decays each frame)
  private _crackLines:   THREE.Line[] = [];
  private _crackOpacity  = 0;    // target opacity for crack
  private _audioCtx:     AudioContext | null = null;

  private _rafId     = 0;
  private _destroyed = false;

  onRoomChange?: (id: RoomId) => void;
  onImpact?:    () => void;
  private _activeId: RoomId = 0;

  constructor(container: HTMLElement, fallbackImages: string[]) {
    // ── Renderer ─────────────────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x010402, 1);
    container.appendChild(this.renderer.domElement);

    // ── Scene & camera ────────────────────────────────────────────────────────
    this.scene  = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x010402, 0.04);
    this.camera = new THREE.PerspectiveCamera(
      50, container.clientWidth / container.clientHeight, 0.1, 300
    );
    this.camera.position.set(0, 0, 8);
    this.scene.add(this._bgGroup, this._fgGroup);

    // ── Video texture ─────────────────────────────────────────────────────────
    this._video = document.createElement("video");
    this._video.src = VIDEO_SRC;
    Object.assign(this._video, { loop: true, muted: true, playsInline: true, autoplay: true });
    this._video.load();
    this._video.play().catch(() => {});

    this._videoTex = new THREE.VideoTexture(this._video);
    this._videoTex.minFilter = THREE.LinearFilter;
    this._videoTex.magFilter = THREE.LinearFilter;
    this._videoTex.colorSpace = THREE.SRGBColorSpace;

    const loader = new THREE.TextureLoader();
    const fallbacks = fallbackImages.map((s) => {
      const t = loader.load(s); t.colorSpace = THREE.SRGBColorSpace; return t;
    });

    ROOMS.forEach((room) => this._buildBgPlane(room, fallbacks));
    this._buildCockpit();
    this._buildCrackMesh();
    this._addParticles();

    this._onResize = this._onResize.bind(this);
    this._onMouse  = this._onMouse.bind(this);
    window.addEventListener("resize",    this._onResize);
    window.addEventListener("mousemove", this._onMouse);

    this._tick();
  }

  // ── Background plane ──────────────────────────────────────────────────────
  private _buildBgPlane(
    room: typeof ROOMS[number],
    fallbacks: THREE.Texture[]
  ) {
    const vH   = 1 / PANELS;
    const vMin = 1 - (room.panelIndex + 1) * vH;
    const vMax = vMin + vH;

    const geo = new THREE.PlaneGeometry(20, 11.25);
    const uv  = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, uv.getY(i) * (vMax - vMin) + vMin);
    }
    uv.needsUpdate = true;

    const mat = new THREE.MeshBasicMaterial({
      map: this._videoTex,
      color: new THREE.Color(0.85, 1, 0.9),
    });

    const fi = room.panelIndex;
    setTimeout(() => {
      if (this._video.readyState < 2) {
        mat.map = fallbacks[fi] ?? fallbacks[0];
        mat.needsUpdate = true;
      }
    }, 3000);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(room.x * 0.2, room.y * 0.2, -14);
    this._bgGroup.add(mesh);
  }

  // ── Cockpit frame (correctly scaled to visible viewport) ──────────────────
  private _buildCockpit() {
    const mat = new THREE.LineBasicMaterial({
      color: 0x00ff66, transparent: true, opacity: 0.22,
    });

    COCKPIT_SEGS.forEach(([a, b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...a), new THREE.Vector3(...b),
      ]);
      this._fgGroup.add(new THREE.Line(geo, mat.clone()));
    });

    // Dashboard ledge just below viewport
    const dashGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.8, -0.96, 0), new THREE.Vector3(1.8, -0.96, 0),
    ]);
    this._fgGroup.add(new THREE.Line(dashGeo,
      new THREE.LineBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.10 })
    ));

    // Centre crosshair
    const cm = new THREE.LineBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.14 });
    [[[-0.05,0,0],[0.05,0,0]], [[0,-0.03,0],[0,0.03,0]]].forEach(([a,b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...(a as [number,number,number])),
        new THREE.Vector3(...(b as [number,number,number])),
      ]);
      this._fgGroup.add(new THREE.Line(geo, cm.clone()));
    });

    this._fgGroup.position.z = 6;
  }

  // ── Crack mesh — starts fully invisible ───────────────────────────────────
  private _buildCrackMesh() {
    CRACK_BRANCHES.forEach((pts) => {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0x00ff66, transparent: true, opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      this._crackLines.push(line);
      this._fgGroup.add(line);
    });
  }

  // ── Particles ─────────────────────────────────────────────────────────────
  private _addParticles() {
    const count = 800;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 70;
      pos[i*3+1] = (Math.random() - 0.5) * 40;
      pos[i*3+2] = (Math.random() - 0.5) * 22;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0x00ff66, size: 0.045, transparent: true, opacity: 0.22, sizeAttenuation: true,
    })));
  }

  // ── Web-Audio impact crack ─────────────────────────────────────────────────
  private _playCrack() {
    try {
      const ctx = this._audioCtx ?? new AudioContext();
      this._audioCtx = ctx;

      const sr = ctx.sampleRate;

      // Sharp high transient (glass crack)
      const crackBuf = ctx.createBuffer(1, Math.floor(sr * 0.25), sr);
      const cd       = crackBuf.getChannelData(0);
      for (let i = 0; i < cd.length; i++) {
        cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.012));
      }
      const crackSrc = ctx.createBufferSource();
      crackSrc.buffer = crackBuf;
      const cg = ctx.createGain(); cg.gain.value = 0.5;
      crackSrc.connect(cg); cg.connect(ctx.destination);
      crackSrc.start();

      // Low thud (hull impact)
      const thudBuf = ctx.createBuffer(1, Math.floor(sr * 0.6), sr);
      const td      = thudBuf.getChannelData(0);
      for (let i = 0; i < td.length; i++) {
        const t = i / sr;
        td[i] = Math.sin(2 * Math.PI * 55 * t * Math.exp(-t * 7)) * Math.exp(-t * 3.5);
      }
      const thudSrc = ctx.createBufferSource();
      thudSrc.buffer = thudBuf;
      const tg = ctx.createGain(); tg.gain.value = 0.9;
      thudSrc.connect(tg); tg.connect(ctx.destination);
      thudSrc.start();

      // Rumble tail
      const rumbleBuf = ctx.createBuffer(1, Math.floor(sr * 1.2), sr);
      const rd        = rumbleBuf.getChannelData(0);
      for (let i = 0; i < rd.length; i++) {
        const t = i / sr;
        rd[i] = (Math.random() * 2 - 1) * 0.25 * Math.exp(-t * 2.8);
      }
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = rumbleBuf;
      const rg = ctx.createGain(); rg.gain.value = 0.35;
      rumbleSrc.connect(rg); rg.connect(ctx.destination);
      rumbleSrc.start(ctx.currentTime + 0.05);
    } catch (_) {
      // AudioContext may be blocked until a user gesture — silently skip
    }
  }

  // ── Trigger crash sequence ────────────────────────────────────────────────
  private _triggerImpact() {
    this._shake = 0.85;
    this._crackOpacity = 0.92;
    this._playCrack();
    this.onImpact?.();
    // Decay heavy shake to residual rumble after 420 ms
    setTimeout(() => { if (!this._destroyed) this._shake = 0.04; }, 420);
  }

  private _clearCrash() {
    this._shake = 0;
    this._crackOpacity = 0;
  }

  // ── Navigate ──────────────────────────────────────────────────────────────
  navigateTo(id: RoomId) {
    const room = ROOMS.find((r) => r.id === id);
    if (!room) return;

    const wasContact = this._activeId === 3;
    const isContact  = id === 3;

    if (isContact) {
      // Pre-descent turbulence
      this._shake = 0.12;
      // Fire main impact after camera has mostly arrived (~750 ms at ease 0.065)
      setTimeout(() => { if (!this._destroyed) this._triggerImpact(); }, 820);
    } else if (wasContact) {
      // Navigating away: wipe the crash
      this._clearCrash();
    } else {
      this._shake = 0;
    }

    this._targetX  = room.x;
    this._targetY  = room.y;
    this._activeId = id;
    this.onRoomChange?.(id);
  }

  get activeId(): RoomId { return this._activeId; }

  // ── Render loop ───────────────────────────────────────────────────────────
  private _tick() {
    if (this._destroyed) return;
    this._rafId = requestAnimationFrame(() => this._tick());

    const ease = 0.065;
    this._prevY    = this._currentY;
    this._currentX += (this._targetX - this._currentX) * ease;
    this._currentY += (this._targetY - this._currentY) * ease;

    // Shake offset — random noise scaled by _shake
    const sx = (Math.random() - 0.5) * this._shake;
    const sy = (Math.random() - 0.5) * this._shake;

    // Smooth shake decay
    this._shake *= 0.88;
    if (this._shake < 0.001) this._shake = 0;

    // Camera
    this.camera.position.x = this._currentX + sx;
    this.camera.position.y = this._currentY + sy;

    // Descent: tilt camera nose-down as it approaches room 3
    const descentProgress = THREE.MathUtils.clamp(
      (-this._currentY - 3) / 4, 0, 1
    );
    this.camera.rotation.x = -descentProgress * 0.14;

    // BG parallax (0.2×)
    this._bgGroup.position.x = this._currentX * 0.2;
    this._bgGroup.position.y = this._currentY * 0.2;

    // Cockpit tilts with mouse
    this._fgGroup.rotation.y = this._mouseX * 0.042;
    this._fgGroup.rotation.x = this._mouseY * 0.026 - descentProgress * 0.08;

    // Scene breathes
    this.scene.rotation.y = this._mouseX * 0.013;
    this.scene.rotation.x = this._mouseY * 0.009;

    // Crack opacity lerp
    const cr = this._crackOpacity;
    this._crackLines.forEach((line) => {
      const mat = line.material as THREE.LineBasicMaterial;
      mat.opacity += (cr - mat.opacity) * 0.12;
      mat.needsUpdate = true;
    });

    this.renderer.render(this.scene, this.camera);
  }

  private _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private _onMouse(e: MouseEvent) {
    this._mouseX =  (e.clientX / window.innerWidth)  * 2 - 1;
    this._mouseY = -((e.clientY / window.innerHeight) * 2 - 1);
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._rafId);
    window.removeEventListener("resize",    this._onResize);
    window.removeEventListener("mousemove", this._onMouse);
    this._video.pause();
    this._video.src = "";
    this._audioCtx?.close().catch(() => {});
    this.renderer.dispose();
  }
}
