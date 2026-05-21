import * as THREE from "three";
import { buildRoomTexture, RoomType } from "./buildTextPlane";

const VIDEO_SRC = "97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4";
const PANELS = 5;

// Horizontal room layout — Roku-style carousel on X axis
export const ROOMS: Array<{
  type: RoomType;
  panelIndex: number;
  x: number;
}> = [
  { type: "welcome",  panelIndex: 0, x: 0  },
  { type: "services", panelIndex: 1, x: 11 },
  { type: "work",     panelIndex: 2, x: 22 },
];

export class SceneEngine {
  renderer:  THREE.WebGLRenderer;
  scene:     THREE.Scene;
  camera:    THREE.PerspectiveCamera;

  // Camera targets
  targetX  = 0;
  currentX = 0;

  // Mouse parallax
  private _mouseX = 0;
  private _mouseY = 0;

  // Background group moves at 0.2× (far layer)
  private _bgGroup: THREE.Group;
  // Mid group moves at 1× (glass text panels)
  private _midGroup: THREE.Group;
  // Foreground group stays near camera, tilts with mouse
  private _fgGroup: THREE.Group;

  private _video: HTMLVideoElement;
  private _videoTex: THREE.VideoTexture;

  private _rafId = 0;
  private _clock = new THREE.Clock();
  private _destroyed = false;

  onRoomChange?: (index: number) => void;
  private _activeRoom = 0;

  constructor(container: HTMLElement, fallbackImages: string[]) {
    // ── Renderer ──────────────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x010402, 1);
    container.appendChild(this.renderer.domElement);

    // ── Scene & camera ────────────────────────────────────────────────────
    this.scene  = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x010402, 0.038);

    this.camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1, 300
    );
    this.camera.position.set(0, 0, 8);

    // ── Groups for depth layers ───────────────────────────────────────────
    this._bgGroup  = new THREE.Group();   // Far   — parallax 0.2×
    this._midGroup = new THREE.Group();   // Mid   — parallax 1.0×
    this._fgGroup  = new THREE.Group();   // Close — tilts with mouse
    this.scene.add(this._bgGroup, this._midGroup, this._fgGroup);

    // ── Video texture ─────────────────────────────────────────────────────
    this._video = document.createElement("video");
    this._video.src = VIDEO_SRC;
    Object.assign(this._video, { loop: true, muted: true, playsInline: true, autoplay: true });
    this._video.load();
    this._video.play().catch(() => {});

    this._videoTex = new THREE.VideoTexture(this._video);
    this._videoTex.minFilter = THREE.LinearFilter;
    this._videoTex.magFilter = THREE.LinearFilter;
    this._videoTex.colorSpace = THREE.SRGBColorSpace;

    // Fallback loader
    const loader = new THREE.TextureLoader();
    const fallbacks = fallbackImages.map((s) => {
      const t = loader.load(s);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });

    // ── Build rooms ───────────────────────────────────────────────────────
    ROOMS.forEach((room, i) => this._buildRoom(room, i, fallbacks));

    // ── Cockpit foreground frame ──────────────────────────────────────────
    this._buildCockpitFrame();

    // ── Particles ─────────────────────────────────────────────────────────
    this._addParticles();

    // ── Events ────────────────────────────────────────────────────────────
    this._onResize   = this._onResize.bind(this);
    this._onMouse    = this._onMouse.bind(this);
    window.addEventListener("resize",    this._onResize);
    window.addEventListener("mousemove", this._onMouse);

    this._tick();
  }

  // ── Build one room (bg video slice + glass text) ──────────────────────────
  private _buildRoom(
    room: typeof ROOMS[number],
    i: number,
    fallbacks: THREE.Texture[]
  ) {
    const vH   = 1 / PANELS;
    const vMin = 1 - (room.panelIndex + 1) * vH;
    const vMax = vMin + vH;

    // — Far background plane —
    // Positioned far back (z = -14) and wider for the cinematic feel
    const bgGeo = new THREE.PlaneGeometry(20, 11.25);
    const uvBg  = bgGeo.attributes.uv as THREE.BufferAttribute;
    for (let j = 0; j < uvBg.count; j++) {
      uvBg.setY(j, uvBg.getY(j) * (vMax - vMin) + vMin);
    }
    uvBg.needsUpdate = true;

    const bgMat = new THREE.MeshBasicMaterial({
      map: this._videoTex,
      color: new THREE.Color(0.82, 1, 0.88),
    });

    // Fallback after 3 s if video didn't start
    setTimeout(() => {
      if (this._video.readyState < 2) {
        bgMat.map = fallbacks[room.panelIndex] ?? fallbacks[0];
        bgMat.needsUpdate = true;
      }
    }, 3000);

    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    // bg X position is scaled to 0.2 of the room X so it lags behind = parallax
    bgMesh.position.set(room.x * 0.2, 0, -14);
    this._bgGroup.add(bgMesh);

    // — Glass text plane —
    const textTex = buildRoomTexture(room.type);
    const textGeo = new THREE.PlaneGeometry(11, 6.18);
    const textMat = new THREE.MeshBasicMaterial({
      map:        textTex,
      transparent: true,
      blending:   THREE.AdditiveBlending,
      depthWrite: false,
    });
    const textMesh = new THREE.Mesh(textGeo, textMat);
    textMesh.position.set(room.x, 0, -1.5);
    textMesh.userData.roomIndex = i;
    this._midGroup.add(textMesh);
  }

  // ── Cockpit frame (foreground, tilts with mouse) ──────────────────────────
  private _buildCockpitFrame() {
    // Thin neon border lines that frame the viewport like a cockpit windshield
    const mat = new THREE.LineBasicMaterial({
      color: 0x00ff66,
      transparent: true,
      opacity: 0.22,
    });

    const corners = [
      // Top-left bracket
      [-7.8,  4.1, 0], [-8.6,  4.1, 0], [-8.6,  3.1, 0],
      // Top-right bracket
      [ 7.8,  4.1, 0], [ 8.6,  4.1, 0], [ 8.6,  3.1, 0],
      // Bottom-left bracket
      [-7.8, -4.1, 0], [-8.6, -4.1, 0], [-8.6, -3.1, 0],
      // Bottom-right bracket
      [ 7.8, -4.1, 0], [ 8.6, -4.1, 0], [ 8.6, -3.1, 0],
    ];

    const segments: Array<[number[], number[]]> = [
      [[-8.6, 4.1, 0], [-7.8, 4.1, 0]],   // top-left H
      [[-8.6, 4.1, 0], [-8.6, 3.1, 0]],   // top-left V
      [[ 7.8, 4.1, 0], [ 8.6, 4.1, 0]],   // top-right H
      [[ 8.6, 4.1, 0], [ 8.6, 3.1, 0]],   // top-right V
      [[-8.6,-4.1, 0], [-7.8,-4.1, 0]],   // bot-left H
      [[-8.6,-3.1, 0], [-8.6,-4.1, 0]],   // bot-left V
      [[ 7.8,-4.1, 0], [ 8.6,-4.1, 0]],   // bot-right H
      [[ 8.6,-3.1, 0], [ 8.6,-4.1, 0]],   // bot-right V
    ];

    segments.forEach(([a, b]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(...a as [number,number,number]),
        new THREE.Vector3(...b as [number,number,number]),
      ]);
      this._fgGroup.add(new THREE.Line(geo, mat));
    });

    // Subtle horizontal dashboard ledge at bottom
    const dashGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-9, -4.8, 0),
      new THREE.Vector3( 9, -4.8, 0),
    ]);
    const dashMat = new THREE.LineBasicMaterial({
      color: 0x00ff66, transparent: true, opacity: 0.12,
    });
    this._fgGroup.add(new THREE.Line(dashGeo, dashMat));

    // Keep foreground close to camera
    this._fgGroup.position.z = 6;
  }

  // ── Particles ─────────────────────────────────────────────────────────────
  private _addParticles() {
    const count = 600;
    const geo   = new THREE.BufferGeometry();
    const pos   = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i*3]   = (Math.random() - 0.5) * 60;
      pos[i*3+1] = (Math.random() - 0.5) * 30;
      pos[i*3+2] = (Math.random() - 0.5) * 20;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x00ff66, size: 0.04, transparent: true,
      opacity: 0.25, sizeAttenuation: true,
    });
    // Particles go in mid group so they travel with camera
    this._midGroup.add(new THREE.Points(geo, mat));
  }

  // ── Navigate to room ───────────────────────────────────────────────────────
  navigateTo(index: number) {
    const room = ROOMS[index];
    if (!room) return;
    this.targetX = room.x;
    this._activeRoom = index;
    this.onRoomChange?.(index);
  }

  // ── Scroll delta ──────────────────────────────────────────────────────────
  addScrollDelta(delta: number) {
    this.targetX = THREE.MathUtils.clamp(
      this.targetX + delta * 0.018,
      0,
      ROOMS[ROOMS.length - 1].x
    );
    // Snap active room based on proximity
    let closest = 0;
    let minDist  = Infinity;
    ROOMS.forEach((r, i) => {
      const d = Math.abs(r.x - this.targetX);
      if (d < minDist) { minDist = d; closest = i; }
    });
    if (closest !== this._activeRoom) {
      this._activeRoom = closest;
      this.onRoomChange?.(closest);
    }
  }

  // ── Render loop ────────────────────────────────────────────────────────────
  private _tick() {
    if (this._destroyed) return;
    this._rafId = requestAnimationFrame(() => this._tick());

    const t = this._clock.getElapsedTime();
    const ease = 0.07;

    this.currentX += (this.targetX - this.currentX) * ease;

    // Camera follows mid group (1×)
    this.camera.position.x = this.currentX;

    // Background group: 0.2× parallax (far, slow)
    this._bgGroup.position.x = this.currentX * 0.2;

    // Foreground cockpit tilts gently with mouse
    this._fgGroup.rotation.y = this._mouseX * 0.04;
    this._fgGroup.rotation.x = this._mouseY * 0.025;

    // Global scene breathes slightly with mouse for depth feel
    this.scene.rotation.y = this._mouseX * 0.012;
    this.scene.rotation.x = this._mouseY * 0.008;

    // Text planes breathe individually
    this._midGroup.children.forEach((child) => {
      if (child instanceof THREE.Mesh && child.userData.roomIndex !== undefined) {
        child.position.z = -1.5 + Math.sin(t * 0.4 + child.userData.roomIndex * 1.8) * 0.06;
      }
    });

    this.renderer.render(this.scene, this.camera);
  }

  private _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private _onMouse(e: MouseEvent) {
    this._mouseX = (e.clientX / window.innerWidth)  * 2 - 1;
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
