import { useEffect, useRef, useState } from "react";
import { SceneEngine, ROOMS } from "@/three/SceneEngine";

import img1 from "@assets/1779344883791_1779350525829.jpg";
import img2 from "@assets/IMG_20260521_002156_1779350533473.jpg";
import img3 from "@assets/1779344871380_1779350547732.jpg";

const FALLBACKS = [img1, img2, img3, img1, img2];

const NAV = ["Welcome", "What You Get", "Our Work"];

export default function Portfolio() {
  const mountRef  = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const [active, setActive]   = useState(0);
  const [booting, setBooting] = useState(true);

  // Boot dismiss
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2000);
    return () => clearTimeout(t);
  }, []);

  // Mount Three.js after boot
  useEffect(() => {
    if (booting || !mountRef.current) return;
    const engine = new SceneEngine(mountRef.current, FALLBACKS);
    engine.onRoomChange = setActive;
    engineRef.current = engine;
    return () => { engine.destroy(); engineRef.current = null; };
  }, [booting]);

  // Wheel
  useEffect(() => {
    const fn = (e: WheelEvent) => {
      e.preventDefault();
      engineRef.current?.addScrollDelta(e.deltaY);
    };
    window.addEventListener("wheel", fn, { passive: false });
    return () => window.removeEventListener("wheel", fn);
  }, []);

  // Touch
  useEffect(() => {
    let last = 0;
    const ts = (e: TouchEvent) => { last = e.touches[0].clientX; };
    const tm = (e: TouchEvent) => {
      const dx = last - e.touches[0].clientX;
      last = e.touches[0].clientX;
      engineRef.current?.addScrollDelta(dx * 3);
    };
    window.addEventListener("touchstart", ts, { passive: true });
    window.addEventListener("touchmove",  tm, { passive: true });
    return () => {
      window.removeEventListener("touchstart", ts);
      window.removeEventListener("touchmove",  tm);
    };
  }, []);

  const go = (i: number) => { engineRef.current?.navigateTo(i); setActive(i); };

  return (
    <div className="p-root">
      {!booting && <div ref={mountRef} className="p-canvas" />}

      {/* Vignette */}
      <div className="p-vignette" />

      {/* CRT scanlines */}
      <div className="p-crt" />

      {/* Brand shield — top left */}
      {!booting && (
        <div className="p-brand">
          <div className="p-brand-dot" />
          <div className="p-brand-copy">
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
          <span className="p-room-total">0{NAV.length}</span>
          <span className="p-room-name">{NAV[active]}</span>
        </div>
      )}

      {/* Scroll hint arrows — left/right */}
      {!booting && active > 0 && (
        <button className="p-arrow p-arrow-left" onClick={() => go(active - 1)}>
          ‹
        </button>
      )}
      {!booting && active < NAV.length - 1 && (
        <button className="p-arrow p-arrow-right" onClick={() => go(active + 1)}>
          ›
        </button>
      )}

      {/* Dot progress — bottom centre */}
      {!booting && (
        <div className="p-dots">
          {NAV.map((_, i) => (
            <button
              key={i}
              className={`p-dot${active === i ? " active" : ""}`}
              onClick={() => go(i)}
              aria-label={NAV[i]}
            />
          ))}
        </div>
      )}

      {/* Bottom nav pills */}
      {!booting && (
        <nav className="p-nav">
          {NAV.map((label, i) => (
            <button
              key={label}
              className={`p-nav-btn${active === i ? " active" : ""}`}
              onClick={() => go(i)}
            >
              {label}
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
