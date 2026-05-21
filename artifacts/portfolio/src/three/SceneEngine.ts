import * as THREE from "three";
import { buildTextTexture, SectionType } from "./buildTextPlane";

const VIDEO_SRC = "97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4";
const PANELS = 5;

export interface Section {
  index: number;
  type: SectionType;
  panelIndex: number; // which video panel (0-4)
  position: THREE.Vector3;
  bgPlane?: THREE.Mesh;
  textPlane?: THREE.Mesh;
}

const SECTIONS: Omit<Section, "bgPlane" | "textPlane">[] = [
  { index: 0, type: "hero",     panelIndex: 0, position: new THREE.Vector3(0,    0,    0)    },
  { index: 1, type: "about",    panelIndex: 1, position: new THREE.Vector3(-2.8, -5.5, -0.4) },
  { index: 2, type: "skills",   panelIndex: 2, position: new THREE.Vector3( 2.8, -11,  -0.4) },
  { index: 3, type: "projects", panelIndex: 0, position: new THREE.Vector3(0,   -16.5, -0.2) },
];

// Scroll target per section (camera Y = -position.y, camera X = position.x)
export const SECTION_CAMERA: Array<{ x: number; y: number }> = [
  { x: 0,    y: 0    },
  { x: -2.8, y: 5.5  },
  { x:  2.8, y: 11   },
  { x:  0,   y: 16.5 },
];

export const MAX_SCROLL_Y = 16.5;

export class SceneEngine {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  sections: Section[];

  targetCamX = 0;
  targetCamY = 0;
  currentCamX = 0;
  currentCamY = 0;

  private _video: HTMLVideoElement;
  private _videoTexture: THREE.VideoTexture;
  private _fallbackTextures: THREE.Texture[] = [];
  private _rafId = 0;
  private _clock = new THREE.Clock();
  private _destroyed = false;

  onSectionChange?: (index: number) => void;

  constructor(container: HTMLElement, fallbackImages: string[]) {
    // ── Scene ──
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x010402, 0.055);

    // ── Camera ──
    this.camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );
    this.camera.position.set(0, 0, 7.5);

    // ── Renderer ──
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x010402, 1);
    container.appendChild(this.renderer.domElement);

    // ── Video texture ──
    this._video = document.createElement("video");
    this._video.src = VIDEO_SRC;
    this._video.loop = true;
    this._video.muted = true;
    this._video.playsInline = true;
    this._video.autoplay = true;
    this._video.load();
    this._video.play().catch(() => {});

    this._videoTexture = new THREE.VideoTexture(this._video);
    this._videoTexture.minFilter = THREE.LinearFilter;
    this._videoTexture.magFilter = THREE.LinearFilter;
    this._videoTexture.colorSpace = THREE.SRGBColorSpace;

    // ── Fallback textures ──
    const loader = new THREE.TextureLoader();
    this._fallbackTextures = fallbackImages.map((src) => {
      const t = loader.load(src);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });

    // ── Build sections ──
    this.sections = SECTIONS.map((s) => ({ ...s }));
    this.sections.forEach((s) => this._buildSection(s));

    // ── Ambient particles ──
    this._addParticles();

    // ── Resize ──
    this._onResize = this._onResize.bind(this);
    window.addEventListener("resize", this._onResize);

    // ── Render loop ──
    this._tick();
  }

  // ── Build one video + text mesh pair ─────────────────────────────────────
  private _buildSection(s: Section) {
    const vHeight = 1 / PANELS;
    // UV: panel 0 = top of video = UV Y [0.8, 1.0], panel 4 = bottom = [0.0, 0.2]
    const vMin = 1 - (s.panelIndex + 1) * vHeight;
    const vMax = vMin + vHeight;

    // Background video plane (4:2.25 aspect, wider than a 16:9 slide for immersion)
    const bgGeo = new THREE.PlaneGeometry(9.6, 5.4);
    const uvAttr = bgGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      const v = uvAttr.getY(i);
      // remap [0,1] → [vMin, vMax]
      uvAttr.setY(i, v * (vMax - vMin) + vMin);
    }
    uvAttr.needsUpdate = true;

    // Use video; fall back to image if video errors
    const fallbackTex = this._fallbackTextures[s.panelIndex] ?? this._fallbackTextures[0];
    let usingVideo = true;
    this._video.addEventListener("error", () => { usingVideo = false; }, { once: true });

    const bgMat = new THREE.MeshBasicMaterial({
      map: this._videoTexture,
      transparent: false,
      color: new THREE.Color(0.88, 1, 0.92), // slight green tint
    });

    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.copy(s.position);
    this.scene.add(bgMesh);
    s.bgPlane = bgMesh;

    // Swap to fallback image after a moment if video hasn't started
    setTimeout(() => {
      if (this._video.readyState < 2) {
        bgMat.map = fallbackTex;
        bgMat.needsUpdate = true;
      }
    }, 3000);

    // Text overlay plane (transparent, additive — floats over video)
    const textTex = buildTextTexture(s.type);
    const textGeo = new THREE.PlaneGeometry(9.6, 5.4);
    const textMat = new THREE.MeshBasicMaterial({
      map: textTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const textMesh = new THREE.Mesh(textGeo, textMat);
    textMesh.position.set(
      s.position.x,
      s.position.y,
      s.position.z + 0.35
    );
    this.scene.add(textMesh);
    s.textPlane = textMesh;
  }

  // ── Floating dust particles ───────────────────────────────────────────────
  private _addParticles() {
    const count = 420;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 28;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x00ff66,
      size: 0.045,
      transparent: true,
      opacity: 0.35,
      sizeAttenuation: true,
    });
    this.scene.add(new THREE.Points(geo, mat));
  }

  // ── Navigate to a section ─────────────────────────────────────────────────
  navigateTo(index: number) {
    const target = SECTION_CAMERA[index];
    if (!target) return;
    this.targetCamX = target.x;
    this.targetCamY = target.y;
    this.onSectionChange?.(index);
  }

  // ── Scroll delta handler ──────────────────────────────────────────────────
  addScrollDelta(delta: number) {
    this.targetCamY = THREE.MathUtils.clamp(
      this.targetCamY + delta * 0.006,
      0,
      MAX_SCROLL_Y
    );
    // Derive X sway from Y travel
    const t = this.targetCamY / MAX_SCROLL_Y;
    if (t < 0.18)       this.targetCamX = 0;
    else if (t < 0.45)  this.targetCamX = -2.8;
    else if (t < 0.72)  this.targetCamX = 2.8;
    else                this.targetCamX = 0;

    // Fire section change
    const idx =
      t < 0.18 ? 0 :
      t < 0.45 ? 1 :
      t < 0.72 ? 2 : 3;
    this.onSectionChange?.(idx);
  }

  // ── Render loop ───────────────────────────────────────────────────────────
  private _tick() {
    if (this._destroyed) return;
    this._rafId = requestAnimationFrame(() => this._tick());

    const elapsed = this._clock.getElapsedTime();
    const alpha = 0.075;

    this.currentCamX += (this.targetCamX - this.currentCamX) * alpha;
    this.currentCamY += (this.targetCamY - this.currentCamY) * alpha;

    this.camera.position.x = this.currentCamX;
    this.camera.position.y = -this.currentCamY;

    // Subtle tilt toward direction of travel
    this.camera.rotation.y = THREE.MathUtils.degToRad(
      (this.targetCamX - this.currentCamX) * -1.2
    );

    // Per-section breathing + tilt
    this.sections.forEach((s) => {
      if (!s.bgPlane || !s.textPlane) return;
      const breathe = Math.sin(elapsed * 0.55 + s.index * 1.3) * 0.018;
      const tilt = (this.currentCamX - s.position.x) * 0.06;

      s.bgPlane.rotation.y  = tilt;
      s.textPlane.rotation.y = tilt;
      s.textPlane.position.z = s.position.z + 0.35 + breathe;
    });

    this.renderer.render(this.scene, this.camera);
  }

  private _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  destroy() {
    this._destroyed = true;
    cancelAnimationFrame(this._rafId);
    window.removeEventListener("resize", this._onResize);
    this._video.pause();
    this._video.src = "";
    this.renderer.dispose();
  }
}
