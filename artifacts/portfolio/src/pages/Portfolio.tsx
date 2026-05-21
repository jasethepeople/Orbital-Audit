import { useEffect, useRef, useState } from "react";
import panel1 from "@assets/1779344883791_1779350525829.jpg";
import panel2 from "@assets/IMG_20260521_002156_1779350533473.jpg";
import panel3 from "@assets/1779344871380_1779350547732.jpg";

const VIDEO_SRC = "97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4";

// Top offset for each video panel slice
const PANEL_OFFSETS = ["0%", "-100%", "-200%", "-300%", "-400%"];

// Fallback images per panel index (0-based)
const FALLBACKS = [panel1, panel1, panel3, panel2, panel2];

const SKILLS = [
  { label: "RUST // HIGH PERFORMANCE", pct: 95 },
  { label: "ZIG // LOW LEVEL SYSTEMS", pct: 90 },
  { label: "GO // CONCURRENCY PIPELINES", pct: 88 },
  { label: "BUN ENGINE // SYSTEMS INTEGRATION", pct: 92 },
];

const PROJECTS = [
  {
    name: "The Archive Platform",
    desc: "Cloud-native engine built utilizing Rust and Astro pipelines to deliver high-performance layout rendering layers safely.",
    tag: "RUST + ASTRO",
  },
  {
    name: "The Pylon Protocol",
    desc: "Advanced cryptographic specifications managing cross-platform mesh communications and dynamic system configuration bridges.",
    tag: "ZIG + CRYPTO",
  },
  {
    name: "Axiom Runtime Engine",
    desc: "Experimental microservices configured to dynamically map parameters and rewrite operational configurations during live execution cycles.",
    tag: "GO + BUN",
  },
];

const TELEMETRY = [
  "UPLINK_OK: Orbital relay confirmed at 38,400 km altitude.",
  "CRITICAL: Ground telemetry signature match detected.",
  "INFR_WARN: PowerEdge bridge reporting packet congestion.",
  "SYS_LOG: Port 0 dynamic binding resolved successfully.",
  "SEC_SCAN: Foil shielding frequency modulation traced.",
  "CORE_LOG: Axiom runtime rewriting instruction array registers.",
  "AUDIT_OK: Cockpit portal sealing mechanism verified.",
  "NET_STAT: Secure mesh handshake complete — 3 nodes active.",
  "RADAR: Sasquatch vector re-acquired at bearing 047.",
  "SYS_OK: Bare-metal config hash integrity check passed.",
];

// Reusable video-slice panel component
function VideoPanel({
  panelIndex,
  fallbackSrc,
  className = "",
}: {
  panelIndex: number;
  fallbackSrc: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className={`video-panel-wrapper ${className}`}>
      {!videoFailed && (
        <video
          ref={videoRef}
          src={VIDEO_SRC}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setVideoFailed(true)}
          style={{ top: PANEL_OFFSETS[panelIndex] }}
          className="video-slice"
        />
      )}
      {/* Fallback image shown if video missing */}
      <div
        className="video-fallback"
        style={{
          backgroundImage: `url(${fallbackSrc})`,
          opacity: videoFailed ? 1 : 0,
        }}
      />
      <div className="panel-scanline" />
    </div>
  );
}

export default function Portfolio() {
  const [booting, setBooting] = useState(true);
  const [activeSector, setActiveSector] = useState(0);
  const [visiblePanels, setVisiblePanels] = useState<Set<number>>(new Set([0]));
  const [skillsAnimated, setSkillsAnimated] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    `[BOOT] SYS_MONITOR online — stream parsing active.`,
  ]);
  const rafRef = useRef<number>(0);

  // Boot dismiss
  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2400);
    return () => clearTimeout(t);
  }, []);

  // Telemetry log ticker
  useEffect(() => {
    const interval = setInterval(() => {
      const ts = new Date().toISOString().slice(11, 19);
      const line = TELEMETRY[Math.floor(Math.random() * TELEMETRY.length)];
      setLogs((prev) => [...prev, `[${ts}] ${line}`].slice(-7));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Scroll-spy
  useEffect(() => {
    const ids = ["sector-0", "sector-1", "sector-2", "sector-3", "sector-4"];
    const observers: IntersectionObserver[] = [];

    ids.forEach((id, index) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveSector(index);
            setVisiblePanels((prev) => new Set([...prev, index]));
            if (index === 2) setSkillsAnimated(true);
          }
        },
        { threshold: 0.35 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="portfolio-root">
      {/* ── Global CRT overlay ── */}
      <div className="crt-overlay" />

      {/* ── HUD Shield ── */}
      <div className="hud-shield">
        <div className="shield-dot" />
        <div className="shield-text">
          <span className="shield-title">CRUISER TRANSIT LINK</span>
          <span>SYS.LOC: UPSTREAM_SEC_4G</span>
          <span className="shield-ok">STATUS: COCKPIT SHIELD ACTIVE</span>
        </div>
      </div>

      {/* ── Radar mini-map ── */}
      <div className="minimap">
        <div className="minimap-label">RADAR</div>
        <div className="minimap-track">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`minimap-node${activeSector === i ? " lit" : ""}`}>
              <span className="minimap-node-tag">
                {["S1", "S2", "S3", "S4", "S5"][i]}
              </span>
              {activeSector === i && <div className="minimap-pulse" />}
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom nav HUD ── */}
      <nav className="nav-hud">
        {["S_01//HERO", "S_02//PROFILE", "S_03//STACK", "S_04//PROJECTS", "S_05//LINK"].map(
          (label, i) => (
            <a
              key={i}
              href={`#sector-${i}`}
              className={`nav-item${activeSector === i ? " active" : ""}`}
            >
              {label}
            </a>
          )
        )}
      </nav>

      {/* ═══════════════════════════════════════
          SECTOR 01 — HERO  (Panel 1: cockpit)
      ═══════════════════════════════════════ */}
      <section id="sector-0" className="sector">
        <VideoPanel panelIndex={0} fallbackSrc={FALLBACKS[0]} className="sector-bg-full" />
        <div className="sector-content">
          <div className={`hud-panel hero-panel${visiblePanels.has(0) ? " visible" : ""}`}>
            <div className="hero-eyebrow">[ SYSTEMS AUDIT INITIALIZED ]</div>
            <h1 className="hero-title">SUB-ORBITAL<br />AUDIT</h1>
            <div className="hero-divider" />
            <div className="tagline-pill">
              "Just because the world turned into a ghetto,<br />
              doesn't mean you have to settle for a bad-looking website."
            </div>
            <div className="hero-meta">
              <span>SECTOR 4-G // EARTH</span>
              <span className="dot-sep">·</span>
              <span>LOCKING PROTOCOLS: ACTIVE</span>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTOR 02 — PROFILE  (Panel 2: orbit)
      ═══════════════════════════════════════ */}
      <section id="sector-1" className="sector">
        <VideoPanel panelIndex={1} fallbackSrc={FALLBACKS[1]} className="sector-bg-full" />
        <div className="sector-content">
          <div className={`hud-panel${visiblePanels.has(1) ? " visible" : ""}`}>
            <div className="panel-header">
              <div className="panel-header-line" />
              <span className="panel-title">AUDITOR TELEMETRY PROFILE</span>
              <div className="panel-header-line" />
            </div>
            <p className="body-text">
              I operate high-performance, decoupled systems-level development nodes. While
              planetary frameworks fall out of alignment, my local architectures manage
              localized network pipelines without active web connection dependencies.
            </p>
            <p className="body-text" style={{ marginTop: "1rem" }}>
              Specialized in low-level engineering, runtime transformations, and secure
              bare-metal configurations designed to handle extreme data concurrency across
              distributed infrastructure grids.
            </p>
            <div className="stat-row">
              <div className="stat-chip">BARE-METAL<br /><strong>CONFIG</strong></div>
              <div className="stat-chip">DISTRIBUTED<br /><strong>SYSTEMS</strong></div>
              <div className="stat-chip">RUNTIME<br /><strong>TRANSFORM</strong></div>
              <div className="stat-chip">SECURE<br /><strong>NETWORKING</strong></div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTOR 03 — TECH STACK  (Panel 3: radar)
      ═══════════════════════════════════════ */}
      <section id="sector-2" className="sector">
        <VideoPanel panelIndex={2} fallbackSrc={FALLBACKS[2]} className="sector-bg-full" />
        <div className="sector-content">
          <div className={`hud-panel${visiblePanels.has(2) ? " visible" : ""}`}>
            <div className="panel-header">
              <div className="panel-header-line" />
              <span className="panel-title">SYSTEM COMPILATION STACK</span>
              <div className="panel-header-line" />
            </div>
            <div className="skill-grid">
              {SKILLS.map((s) => (
                <div key={s.label} className="skill-row">
                  <div className="skill-meta">
                    <span className="skill-name">{s.label}</span>
                    <span className="skill-pct">{s.pct}%</span>
                  </div>
                  <div className="skill-track">
                    <div
                      className="skill-fill"
                      style={{ width: skillsAnimated ? `${s.pct}%` : "0%" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTOR 04 — PROJECTS
      ═══════════════════════════════════════ */}
      <section id="sector-3" className="sector">
        <VideoPanel panelIndex={0} fallbackSrc={FALLBACKS[0]} className="sector-bg-full sector-bg-dim" />
        <div className="sector-content">
          <div className={`hud-panel hud-panel-wide${visiblePanels.has(3) ? " visible" : ""}`}>
            <div className="panel-header">
              <div className="panel-header-line" />
              <span className="panel-title">SALVAGED PRODUCTION MODULES</span>
              <div className="panel-header-line" />
            </div>
            <div className="project-grid">
              {PROJECTS.map((p, i) => (
                <div
                  key={p.name}
                  className="project-card"
                  style={{ transitionDelay: `${i * 0.12}s` }}
                >
                  <div className="project-tag">{p.tag}</div>
                  <div className="project-name">{p.name}</div>
                  <p className="project-desc">{p.desc}</p>
                  <div className="project-arrow">→ ACCESS MODULE</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTOR 05 — LINK HUB
          Twin monitors: Panel 4 (left) + Panel 5 (right)
      ═══════════════════════════════════════ */}
      <section id="sector-4" className="sector sector-twin">
        {/* Left monitor — Panel 4: diagnostics console */}
        <div className="twin-monitor left-monitor">
          <VideoPanel panelIndex={3} fallbackSrc={FALLBACKS[3]} />
          <div className="monitor-bezel-label">CONSOLE_α // DIAGNOSTICS</div>
        </div>
        {/* Right monitor — Panel 5: matrix data stream */}
        <div className="twin-monitor right-monitor">
          <VideoPanel panelIndex={4} fallbackSrc={FALLBACKS[4]} />
          <div className="monitor-bezel-label">CONSOLE_β // DATA STREAM</div>
        </div>

        {/* Center floating content */}
        <div className="sector-content sector-content-center">
          <div className={`hud-panel link-panel${visiblePanels.has(4) ? " visible" : ""}`}>
            <div className="panel-header">
              <div className="panel-header-line" />
              <span className="panel-title">ESTABLISH TRANSIT LINK</span>
              <div className="panel-header-line" />
            </div>
            <div className="link-grid">
              <div className="link-item">
                <span className="link-label">SECURE_COMMS_P2P</span>
                <span className="link-value">admin@sector4g.network</span>
              </div>
              <div className="link-item">
                <span className="link-label">GEOLOCATION_NODE</span>
                <span className="link-value">NORTHERN_UTAH_GRID</span>
              </div>
              <div className="link-item">
                <span className="link-label">MESH_ENDPOINT</span>
                <span className="link-value">sector4g.network/api</span>
              </div>
            </div>
            <div className="terminal-log-box">
              <div className="terminal-log-header">
                <div className="terminal-dot red" />
                <div className="terminal-dot yellow" />
                <div className="terminal-dot green" />
                <span className="terminal-log-title">SYS_TELEMETRY_STREAM</span>
              </div>
              <div className="terminal-log-body">
                {logs.map((line, i) => (
                  <div key={i} className="terminal-line">
                    <span className="terminal-prompt">›</span> {line}
                  </div>
                ))}
                <div className="terminal-cursor" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Boot screen ── */}
      {booting && (
        <div className="boot-screen">
          <div className="boot-logo">SUB-ORBITAL AUDIT</div>
          <div className="boot-sub">SYSTEMS ARCHITECT INTERFACE</div>
          <div className="boot-bar-wrap">
            <div className="boot-bar-fill" />
          </div>
          <div className="boot-status">INITIALIZING COCKPIT SYSTEMS...</div>
        </div>
      )}
    </div>
  );
}
