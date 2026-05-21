import { useEffect, useRef, useState, useCallback } from "react";
import { SceneEngine, ROOMS, RoomId } from "@/three/SceneEngine";

import img1 from "@assets/1779344883791_1779350525829.jpg";
import img2 from "@assets/IMG_20260521_002156_1779350533473.jpg";
import img3 from "@assets/1779344871380_1779350547732.jpg";

const FALLBACKS = [img1, img2, img3, img1, img2];

// ── Content data ─────────────────────────────────────────────────────────────
// Text lives entirely in HTML — never in Three.js — so it never bleeds off-screen.
type RoomContent = {
  eyebrow: string;
  title:   string;
  body:    React.ReactNode;
};

const CONTENT: Record<RoomId, RoomContent> = {
  0: {
    eyebrow: "Elite Web Design Studios",
    title:   "Your Business, Beautifully Online.",
    body: (
      <>
        <p className="pc-lead">
          We build professional, lightning-fast websites that look outstanding
          and turn first-time visitors into paying customers.
        </p>
        <blockquote className="pc-quote">
          "Just because the world turned into a ghetto, doesn't mean you have
          to settle for a bad-looking website."
        </blockquote>
        <p className="pc-cue">Scroll or tap below to explore →</p>
      </>
    ),
  },
  1: {
    eyebrow: "Premium Features — Standard",
    title:   "What You Get",
    body: (
      <ul className="pc-list">
        <li>
          <span className="pc-icon">⚡</span>
          <div>
            <strong>Loads in a Blink</strong>
            <p>Opens instantly on any phone or computer — no waiting, no bounced visitors.</p>
          </div>
        </li>
        <li>
          <span className="pc-icon">🔒</span>
          <div>
            <strong>Built-In Security</strong>
            <p>Modern, battle-hardened code keeps your site locked down and customer data safe.</p>
          </div>
        </li>
        <li>
          <span className="pc-icon">📱</span>
          <div>
            <strong>Perfect on Every Screen</strong>
            <p>iPhone, tablet, laptop — the layout adapts fluidly so it always looks stunning.</p>
          </div>
        </li>
      </ul>
    ),
  },
  2: {
    eyebrow: "Recent Productions",
    title:   "Our Work",
    body: (
      <ol className="pc-projects">
        <li>
          <span className="pc-proj-num">01</span>
          <div>
            <strong>The Digital Art Vault</strong>
            <p>High-performance gallery built to catalog and showcase massive image collections flawlessly.</p>
          </div>
        </li>
        <li>
          <span className="pc-proj-num">02</span>
          <div>
            <strong>The Pylon Network</strong>
            <p>Smart sync tool that bridges local devices and server systems securely without internet delays.</p>
          </div>
        </li>
        <li>
          <span className="pc-proj-num">03</span>
          <div>
            <strong>Axiom Auto-Updater</strong>
            <p>Self-managing platform that fine-tunes its own performance around the clock — zero upkeep required.</p>
          </div>
        </li>
      </ol>
    ),
  },
  3: {
    eyebrow: "💥  Touchdown — Systems Still Online",
    title:   "Ready to Launch Your Project?",
    body: (
      <>
        <p className="pc-lead">
          Rough landing, clean systems. Even after all that turbulence our
          platform is still completely active, secure, and ready to go.
        </p>
        <p className="pc-lead" style={{ marginTop: "0.75rem" }}>
          Ready to upgrade your business with a premium website that commands
          respect and turns visitors into paying customers?
        </p>
        <div className="pc-contact">
          admin@sector4g.network
        </div>
      </>
    ),
  },
};

const NAV_LABELS: Record<RoomId, string> = {
  0: "Welcome", 1: "Features", 2: "Our Work", 3: "Contact",
};
const NAV_IDS = [0, 1, 2, 3] as RoomId[];

// Fade duration must match CSS transition
const FADE_MS = 380;

export default function Portfolio() {
  const mountRef  = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const lockRef   = useRef(false);   // prevents scroll spam

  const [booting,  setBooting]  = useState(true);
  const [active,   setActive]   = useState<RoomId>(0);
  const [visible,  setVisible]  = useState<RoomId>(0);  // what's actually rendered
  const [fading,   setFading]   = useState(false);
  const [impact,   setImpact]   = useState(false);  // white-flash on crash

  // Boot dismiss
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2000);
    return () => clearTimeout(t);
  }, []);

  // Mount scene after boot
  useEffect(() => {
    if (booting || !mountRef.current) return;
    const engine = new SceneEngine(mountRef.current, FALLBACKS);
    engine.onRoomChange = (id) => setActive(id);
    engine.onImpact = () => {
      setImpact(true);
      setTimeout(() => setImpact(false), 600);
    };
    engineRef.current = engine;
    return () => { engine.destroy(); engineRef.current = null; };
  }, [booting]);

  // Navigate with smooth fade
  const goTo = useCallback((id: RoomId) => {
    if (lockRef.current || id === active) return;
    lockRef.current = true;

    // Step 1 — fade out current text
    setFading(true);

    // Step 2 — after fade-out: navigate 3D scene AND swap text
    setTimeout(() => {
      engineRef.current?.navigateTo(id);
      setActive(id);
      setVisible(id);
      setFading(false);
      // Unlock after fade-in completes
      setTimeout(() => { lockRef.current = false; }, FADE_MS + 40);
    }, FADE_MS);
  }, [active]);

  // Wheel
  useEffect(() => {
    const fn = (e: WheelEvent) => {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 30) return;
      const cur  = engineRef.current?.activeId ?? 0;
      const next = e.deltaY > 0
        ? Math.min(cur + 1, NAV_IDS.length - 1) as RoomId
        : Math.max(cur - 1, 0) as RoomId;
      goTo(next);
    };
    window.addEventListener("wheel", fn, { passive: false });
    return () => window.removeEventListener("wheel", fn);
  }, [goTo]);

  // Touch swipe
  useEffect(() => {
    let startX = 0, startY = 0;
    const ts = (e: TouchEvent) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; };
    const te = (e: TouchEvent) => {
      const dx = startX - e.changedTouches[0].clientX;
      const dy = startY - e.changedTouches[0].clientY;
      const cur = engineRef.current?.activeId ?? 0;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
        // horizontal swipe — for now map to next/prev
        goTo((dx > 0
          ? Math.min(cur + 1, NAV_IDS.length - 1)
          : Math.max(cur - 1, 0)) as RoomId);
      } else if (Math.abs(dy) > 40) {
        goTo((dy > 0
          ? Math.min(cur + 1, NAV_IDS.length - 1)
          : Math.max(cur - 1, 0)) as RoomId);
      }
    };
    window.addEventListener("touchstart", ts, { passive: true });
    window.addEventListener("touchend",   te, { passive: true });
    return () => {
      window.removeEventListener("touchstart", ts);
      window.removeEventListener("touchend",   te);
    };
  }, [goTo]);

  const content = CONTENT[visible];

  return (
    <div className="p-root">
      {/* Three.js layer */}
      {!booting && <div ref={mountRef} className="p-canvas" />}

      {/* Vignette */}
      <div className="p-vignette" />
      {/* CRT scanlines */}
      <div className="p-crt" />
      {/* Impact flash */}
      {impact && <div className="p-impact-flash" />}

      {/* ── Fixed text overlay — never moves, never clips ───────────────── */}
      {!booting && (
        <div className="p-safe-zone">
          <div className={`p-panel${fading ? " p-panel--fade" : ""}`}>
            <div className="p-panel-eyebrow">{content.eyebrow}</div>
            <h1 className="p-panel-title">{content.title}</h1>
            <div className="p-panel-body">{content.body}</div>
          </div>
        </div>
      )}

      {/* Brand badge — top left */}
      {!booting && (
        <div className="p-brand">
          <span className="p-brand-dot" />
          <div>
            <strong>Elite Web Design Studios</strong>
            <span>Stunning Results · Built to Grow Your Business</span>
          </div>
        </div>
      )}

      {/* Room indicator — top right */}
      {!booting && (
        <div className="p-room-tag">
          <span className="p-room-num">0{active + 1}</span>
          <span className="p-room-sep">/</span>
          <span className="p-room-total">0{NAV_IDS.length}</span>
          <span className="p-room-name">{NAV_LABELS[active]}</span>
        </div>
      )}

      {/* ‹ › arrows */}
      {!booting && active > 0 && (
        <button className="p-arrow p-arrow-left" onClick={() => goTo((active - 1) as RoomId)}>‹</button>
      )}
      {!booting && active < NAV_IDS.length - 1 && (
        <button className="p-arrow p-arrow-right" onClick={() => goTo((active + 1) as RoomId)}>›</button>
      )}

      {/* Dot strip */}
      {!booting && (
        <div className="p-dots">
          {NAV_IDS.map((id) => (
            <button
              key={id}
              className={`p-dot${active === id ? " active" : ""}`}
              onClick={() => goTo(id)}
              aria-label={NAV_LABELS[id]}
            />
          ))}
        </div>
      )}

      {/* Bottom nav */}
      {!booting && (
        <nav className="p-nav">
          {NAV_IDS.map((id) => (
            <button
              key={id}
              className={`p-nav-btn${active === id ? " active" : ""}`}
              onClick={() => goTo(id)}
            >
              {NAV_LABELS[id]}
            </button>
          ))}
        </nav>
      )}

      {/* Boot screen */}
      {booting && (
        <div className="p-boot">
          <div className="p-boot-wordmark">
            <span className="p-boot-word1">ELITE</span>
            <span className="p-boot-word2">WEB DESIGN</span>
          </div>
          <div className="p-boot-tagline">Loading your experience…</div>
          <div className="p-boot-bar"><div className="p-boot-fill" /></div>
        </div>
      )}
    </div>
  );
}
