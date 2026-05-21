import { useEffect, useRef, useState } from "react";

import panel1 from "@assets/1779344883791_1779350525829.jpg";
import panel2 from "@assets/IMG_20260521_002156_1779350533473.jpg";
import panel3 from "@assets/1779344871380_1779350547732.jpg";

const SECTORS = [
  { id: "sector-0", label: "S_01//HERO", panel: 0 },
  { id: "sector-1", label: "S_02//PROFILE", panel: 1 },
  { id: "sector-2", label: "S_03//STACK", panel: 2 },
  { id: "sector-3", label: "S_04//PROJECTS", panel: 3 },
  { id: "sector-4", label: "S_05//LINK", panel: 4 },
];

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
  },
  {
    name: "The Pylon Protocol",
    desc: "Advanced cryptographic specifications managing cross-platform mesh communications and dynamic system configuration bridges.",
  },
  {
    name: "Axiom Self-Evolution Runtime",
    desc: "Experimental microservices configured to dynamically map parameters and rewrite operational configurations during live execution cycles.",
  },
];

const SYSTEM_LOGS = [
  "CRITICAL: Ground telemetry tracking signature match detected.",
  "INFR_WARN: Local PowerEdge bridge reporting packet congestion.",
  "SYS_LOG: Dynamic reconfiguration bound successfully to Port 0.",
  "SEC_SCAN: Foil shielding frequency modulation traced at surface.",
  "CORE_LOG: Axiom runtime rewriting instruction array registers.",
  "AUDIT_OK: Cockpit portal sealing mechanism verification positive.",
];

// Which background image is active per sector index
const BG_MAP = [0, 0, 1, 1, 2];

export default function Portfolio() {
  const [booting, setBooting] = useState(true);
  const [activeSector, setActiveSector] = useState(0);
  const [visiblePanels, setVisiblePanels] = useState<Set<number>>(new Set([0]));
  const [skillsAnimated, setSkillsAnimated] = useState(false);
  const [logs, setLogs] = useState<string[]>(["[SYS_MONITOR]: Awaiting stream parsing pipelines..."]);
  const [parallaxY, setParallaxY] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 2100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const ts = new Date().toISOString().slice(11, 19);
      const line = SYSTEM_LOGS[Math.floor(Math.random() * SYSTEM_LOGS.length)];
      setLogs((prev) => [...prev, `[${ts}] ${line}`].slice(-5));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const windowH = window.innerHeight;

        // Gentle parallax — background moves at 30% of scroll speed
        setParallaxY(scrollY * 0.3);

        SECTORS.forEach((sector, index) => {
          const el = document.getElementById(sector.id);
          if (!el) return;
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollY >= top - windowH / 3 && scrollY < top + height - windowH / 3) {
            setActiveSector(index);
            setVisiblePanels((prev) => new Set([...prev, index]));
            if (index === 2) setSkillsAnimated(true);
          }
        });
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const bgImages = [panel1, panel2, panel3];
  const activeBg = BG_MAP[activeSector];

  return (
    <div className="portfolio-root">
      <div className="crt-overlay" />

      {/* Crossfading parallax background layers */}
      <div className="bg-layer-stack">
        {bgImages.map((img, i) => (
          <div
            key={i}
            className={`bg-layer bg-layer-${i}${activeBg === i ? " active" : ""}`}
            style={{
              backgroundImage: `url(${img})`,
              transform: `translateY(${parallaxY * (i === 2 ? 0.15 : 0.25)}px) scale(1.12)`,
            }}
          />
        ))}
        <div className="bg-layer-tint" />
      </div>

      {/* HUD top-left shield */}
      <div className="hud-watermark-shield">
        <div className="shield-signal-dot" />
        <div className="shield-metadata">
          <strong>CRUISER TRANSIT LINK</strong>
          <br />
          <span>SYS.LOC: UPSTREAM_SEC_4G</span>
          <br />
          <span style={{ color: "#a3ffa3" }}>STATUS: COCKPIT SHIELD ACTIVE</span>
        </div>
      </div>

      {/* Mini-map */}
      <div className="minimap-widget">
        <div className="minimap-title">RADAR SECTOR TRACK</div>
        <div className="minimap-grid">
          {SECTORS.map((_, i) => (
            <div key={i} className={`minimap-cell${activeSector === i ? " active" : ""}`} />
          ))}
        </div>
      </div>

      {/* Bottom nav */}
      <nav className="nav-hud">
        {SECTORS.map((s, i) => (
          <a key={s.id} href={`#${s.id}`} className={`nav-hud-item${activeSector === i ? " active" : ""}`}>
            {s.label}
          </a>
        ))}
      </nav>

      <div className="scroll-wrapper">

        {/* ── SECTOR 0: HERO ── */}
        <section id="sector-0" className="sector-view">
          <div className={`hud-panel${visiblePanels.has(0) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">SYSTEMS AUDIT INITIALIZED</span>
            </div>
            <div className="term-text">
              [SYS_LOG]: CRITICAL INFRASTRUCTURE ALERT REGISTERED.<br />
              CURRENT AREA DESIGNATION: SECTOR 4-G (EARTH).<br />
              AUTOMATED LOCKING PROTOCOLS: ACTIVE.
            </div>
            <div className="tagline-pill">
              "Just because the world turned into a ghetto, doesn't mean you have to settle for a bad-looking website."
            </div>
          </div>
        </section>

        {/* ── SECTOR 1: PROFILE ── */}
        <section id="sector-1" className="sector-view">
          <div className={`hud-panel${visiblePanels.has(1) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">AUDITOR TELEMETRY PROFILE</span>
            </div>
            <div className="body-text">
              <p>
                I operate high-performance, decoupled systems-level development nodes. While planetary
                frameworks fall out of alignment, my local architectures manage localized network pipelines
                without active web connection dependencies.
              </p>
              <p style={{ marginTop: "1rem" }}>
                Specialized in low-level engineering, runtime transformations, and secure bare-metal
                configurations designed to handle extreme data concurrency.
              </p>
            </div>
          </div>
        </section>

        {/* ── SECTOR 2: STACK — cockpit viewport inset ── */}
        <section id="sector-2" className="sector-view sector-split">
          <div className={`hud-panel${visiblePanels.has(2) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">SYSTEM COMPILATION STACK</span>
            </div>
            <div className="sector2-layout">
              <div className="cockpit-viewport-wrap">
                <div className={`cockpit-viewport${visiblePanels.has(2) ? " viewport-enter" : ""}`}>
                  <img src={panel2} alt="cockpit view" className="cockpit-img" />
                  <div className="viewport-scanline" />
                  <div className="viewport-corner tl" />
                  <div className="viewport-corner tr" />
                  <div className="viewport-corner bl" />
                  <div className="viewport-corner br" />
                  <div className="viewport-label">FORWARD CAM // SEC-4G</div>
                </div>
              </div>
              <div className="skill-grid">
                {SKILLS.map((skill) => (
                  <div key={skill.label}>
                    <div className="skill-label-row">
                      <span>{skill.label}</span>
                      <span>{skill.pct}%</span>
                    </div>
                    <div className="skill-bar">
                      <div
                        className="skill-bar-fill"
                        style={{ width: skillsAnimated ? `${skill.pct}%` : "0%" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── SECTOR 3: PROJECTS — surveillance feed strip ── */}
        <section id="sector-3" className="sector-view">
          <div className={`hud-panel wide${visiblePanels.has(3) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">SALVAGED PRODUCTION MODULES</span>
            </div>

            {/* Orbital surveillance strip — echoes the multi-monitor image */}
            <div className={`surv-strip${visiblePanels.has(3) ? " surv-enter" : ""}`}>
              {[panel1, panel2, panel3].map((img, i) => (
                <div key={i} className="surv-feed">
                  <img src={img} alt={`feed-${i}`} className="surv-img" />
                  <div className="surv-scanline" />
                  <div className="surv-label">
                    {["CAM_α // SECTOR-4G", "CAM_β // FWD-VIEW", "CAM_γ // ORBIT"][i]}
                  </div>
                </div>
              ))}
            </div>

            <div className="project-grid">
              {PROJECTS.map((p) => (
                <div key={p.name} className="project-card">
                  <div className="project-name">{p.name}</div>
                  <p className="project-desc">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECTOR 4: CONTACT ── */}
        <section id="sector-4" className="sector-view">
          <div className={`hud-panel${visiblePanels.has(4) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">ESTABLISH EXTERNAL TRANSIT LINK</span>
            </div>
            <div className="body-text" style={{ marginBottom: "1.25rem" }}>
              Secure dynamic channels initialized. Broadcast connection query details to hook into
              systems architecture platforms.
            </div>
            <div className="contact-fields">
              <div>SECURE_COMMS_P2P: <span style={{ color: "#fff" }}>admin@sector4g.network</span></div>
              <div>GEOLOCATION_NODE: <span style={{ color: "#fff" }}>NORTHERN_UTAH_GRID</span></div>
            </div>
            <div className="data-stream">
              {logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </section>

      </div>

      {booting && (
        <div className="loading-screen">
          <div className="loading-title">INITIALIZING SUB-ORBITAL INTERFACE</div>
          <div className="loading-bar">
            <div className="loading-bar-fill" />
          </div>
        </div>
      )}
    </div>
  );
}
