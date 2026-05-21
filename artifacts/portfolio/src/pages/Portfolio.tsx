import { useEffect, useRef, useState } from "react";
import { SceneEngine } from "@/three/SceneEngine";

import img1 from "@assets/1779344883791_1779350525829.jpg";
import img2 from "@assets/IMG_20260521_002156_1779350533473.jpg";
import img3 from "@assets/1779344871380_1779350547732.jpg";

// Fallback image per panel index
const FALLBACKS = [img1, img1, img3, img2, img2];

const NAV_LABELS = ["Welcome", "About Me", "What I Do", "My Projects"];

export default function Portfolio() {
  const mountRef   = useRef<HTMLDivElement>(null);
  const engineRef  = useRef<SceneEngine | null>(null);
  const [active, setActive]     = useState(0);
  const [booting, setBooting]   = useState(true);

  // Boot dismiss
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2200);
    return () => clearTimeout(t);
  }, []);

  // Init Three.js scene after boot
  useEffect(() => {
    if (booting || !mountRef.current) return;

    const engine = new SceneEngine(mountRef.current, FALLBACKS);
    engine.onSectionChange = setActive;
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [booting]);

  // Wheel scroll → scene
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      engineRef.current?.addScrollDelta(e.deltaY);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);

  // Touch scroll → scene
  useEffect(() => {
    let lastY = 0;
    const onTouchStart = (e: TouchEvent) => { lastY = e.touches[0].clientY; };
    const onTouchMove  = (e: TouchEvent) => {
      const dy = lastY - e.touches[0].clientY;
      lastY = e.touches[0].clientY;
      engineRef.current?.addScrollDelta(dy * 2);
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove",  onTouchMove,  { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove",  onTouchMove);
    };
  }, []);

  const navigate = (i: number) => {
    engineRef.current?.navigateTo(i);
    setActive(i);
  };

  return (
    <div className="p-root">
      {/* Three.js mount */}
      {!booting && <div ref={mountRef} className="p-canvas" />}

      {/* Subtle edge vignette */}
      <div className="p-vignette" />

      {/* CRT scanlines */}
      <div className="p-crt" />

      {/* Top-left shield */}
      {!booting && (
        <div className="p-shield">
          <div className="p-shield-dot" />
          <div className="p-shield-info">
            <strong>PORTFOLIO MAIN CONTROL</strong>
            <span>EXPLORE RECENT SITES & SYSTEMS</span>
          </div>
        </div>
      )}

      {/* Section label (top-right) */}
      {!booting && (
        <div className="p-section-label">
          {NAV_LABELS[active]}
        </div>
      )}

      {/* Bottom nav */}
      {!booting && (
        <nav className="p-nav">
          {NAV_LABELS.map((label, i) => (
            <button
              key={label}
              className={`p-nav-btn${active === i ? " active" : ""}`}
              onClick={() => navigate(i)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}

      {/* Boot screen */}
      {booting && (
        <div className="p-boot">
          <div className="p-boot-title">SUB-ORBITAL AUDIT</div>
          <div className="p-boot-sub">LOADING VISUAL SYSTEMS</div>
          <div className="p-boot-bar"><div className="p-boot-fill" /></div>
        </div>
      )}
    </div>
  );
}
