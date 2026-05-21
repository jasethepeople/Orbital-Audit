import * as THREE from "three";

const VIDEO_SRC = "97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4";
const PANELS = 5;

// 2-D room grid — camera travels both X and Y
export const ROOMS = [
  { id: 0, panelIndex: 0, x:  0,  y:  0 },   // Welcome
  { id: 1, panelIndex: 1, x: -5,  y: -3.5 }, // Features
  { id: 2, panelIndex: 2, x:  5,  y: -3.5 }, // Our Work
  { id: 3, panelIndex: 3, x:  0,  y: -7 },   // Contact
] as const;

export type RoomId = typeof ROOMS[number]["id"];

export class SceneEngine {
  renderer: THREE.WebGLRenderer;
  scene:    THREE.Scene;
  camera:   THREE.PerspectiveCamera;

  private _targetX  = 0;
  private _targetY  = 0;
  private _currentX = 0;
  private _currentY = 0;

  private _mouseX = 0;
  private _mouseY = 0;

  /** Far layer — moves at 0.2× (cinematic parallax) */
  private _bgGroup  = new THREE.Group();
  /** Cockpit frame — near camera, tilts with mouse */
  private _fgGroup  = new THREE.Group();

  private _video:    HTMLVideoElement;
  private _videoTex: THREE.VideoTexture;

  private _rafId    = 0;
  private _clock    = new THREE.Clock();
  private _destroyed = false;

  onRoomChange?: (id: RoomId) => void;
  private _activeId: RoomId = 0;

  constructor(container: HTMLElement, fallbackImages: string[]) {
    // ── Renderer ──────────────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x010402, 1);
    container.appendChild(this.renderer.domElement);

    // ── Scene & camera ────────────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x010402, 0.04);
    this.camera = new THREE.PerspectiveCamera(
      50, container.clientWidth / container.clientHeight, 0.1, 300
    );
    this.camera.position.set(0, 0, 8);

    this.scene.add(this._bgGroup, this._fgGroup);

    // ── Video ─────────────────────────────────────────────────────────────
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
      const t = loader.load(s);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });

    // ── Background planes ─────────────────────────────────────────────────
    ROOMS.forEach((room) => this._buildBgPlane(room, fallbacks));

    // ── Cockpit frame ─────────────────────────────────────────────────────
    this._buildCockpit();

    // ── Particles ─────────────────────────────────────────────────────────
    this._addParticles();

    // ── Events ────────────────────────────────────────────────────────────
    this._onResize = this._onResize.bind(this);
    this._onMouse  = this._onMouse.bind(this);
    window.addEventListener("resize",    this._onResize);
    window.addEventListener("mousemove", this._onMouse);

    this._tick();
  }

  // ── Build one background plane ────────────────────────────────────────────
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

    // Switch to fallback after 3 s if video didn't load
    const fi = room.panelIndex;
    setTimeout(() => {
      if (this._video.readyState < 2) {
        mat.map = fallbacks[fi] ?? fallbacks[0];
        mat.needsUpdate = true;
      }
    }, 3000);

    const mesh = new THREE.Mesh(geo, mat);
    // BG position is scaled by 0.2 so it lags (parallax effect)
    mesh.position.set(room.x * 0.2, room.y * 0.2, -14);
    this._bgGroup.add(mesh);
  }

  // ── Cockpit frame ─────────────────────────────────────────────────────────
  private _buildCockpit() {
    const mat = new THREE.LineBasicMaterial({
      color: 0x00ff66, transparent: true, opacity: 0.18,
    });

    const segs: Array<[[number,number,number],[number,number,number]]> = [
      [[-8.8, 4.2, 0], [-7.6, 4.2, 0]], [[-8.8, 4.2, 0], [-8.8, 3.0, 0]],
      [[ 7.6, 4.2, 0], [ 8.8, 4.2, 0]], [[ 8.8, 4.2, 0], [ 8.8, 3.0, 0]],
      [[-8.8,-4.2, 0], [-7.6,-4.2, 0]], [[-8.8,-3.0, 0], [-8.8,-4.2, 0]],
      [[ 7.6,-4.2, 0], [ 8.8,-4.2, 0]], [[ 8.8,-3.0, 0], [ 8.8,-4.2, 0]],
    ];

    segs.forEach(([a, b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...a), new THREE.Vector3(...b),
      ]);
      this._fgGroup.add(new THREE.Line(geo, mat.clone()));
    });

    // Dashboard ledge
    const dashGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-9, -4.9, 0), new THREE.Vector3(9, -4.9, 0),
    ]);
    this._fgGroup.add(new THREE.Line(dashGeo,
      new THREE.LineBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.10 })
    ));

    // Horizon cross-hair centre dot
    const crossMat = new THREE.LineBasicMaterial({ color: 0x00ff66, transparent: true, opacity: 0.15 });
    [[[-0.4,0,0],[0.4,0,0]], [[0,-0.2,0],[0,0.2,0]]].forEach(([a,b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...(a as [number,number,number])),
        new THREE.Vector3(...(b as [number,number,number])),
      ]);
      this._fgGroup.add(new THREE.Line(geo, crossMat.clone()));
    });

    this._fgGroup.position.z = 6;
  }

  // ── Particles ─────────────────────────────────────────────────────────────
  private _addParticles() {
    const count = 700;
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

  // ── Navigate to room ──────────────────────────────────────────────────────
  navigateTo(id: RoomId) {
    const room = ROOMS.find((r) => r.id === id);
    if (!room) return;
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
    this._currentX += (this._targetX - this._currentX) * ease;
    this._currentY += (this._targetY - this._currentY) * ease;

    // Camera moves at full speed through the grid
    this.camera.position.x = this._currentX;
    this.camera.position.y = this._currentY;

    // BG group — 0.2× parallax (far, slow drift)
    this._bgGroup.position.x = this._currentX * 0.2;
    this._bgGroup.position.y = this._currentY * 0.2;

    // Cockpit tilts with mouse
    this._fgGroup.rotation.y = this._mouseX * 0.045;
    this._fgGroup.rotation.x = this._mouseY * 0.028;

    // Scene breathes with mouse for subtle depth
    this.scene.rotation.y = this._mouseX * 0.013;
    this.scene.rotation.x = this._mouseY * 0.009;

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
    this.renderer.dispose();
  }
}
