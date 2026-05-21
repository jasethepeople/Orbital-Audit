import { useEffect, useRef, useState } from "react";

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

export default function Portfolio() {
  const [booting, setBooting] = useState(true);
  const [activeSector, setActiveSector] = useState(0);
  const [visiblePanels, setVisiblePanels] = useState<Set<number>>(new Set([0]));
  const [skillsAnimated, setSkillsAnimated] = useState(false);
  const [logs, setLogs] = useState<string[]>(["[SYS_MONITOR]: Awaiting stream parsing pipelines..."]);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setBooting(false), 2100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const ts = new Date().toISOString().slice(11, 19);
      const line = SYSTEM_LOGS[Math.floor(Math.random() * SYSTEM_LOGS.length)];
      setLogs((prev) => {
        const next = [...prev, `[${ts}] ${line}`];
        return next.slice(-5);
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowH = window.innerHeight;
      SECTORS.forEach((sector, index) => {
        const el = document.getElementById(sector.id);
        if (!el) return;
        const top = el.offsetTop;
        const height = el.offsetHeight;
        if (scrollY >= top - windowH / 3 && scrollY < top + height - windowH / 3) {
          setActiveSector(index);
          setVisiblePanels((prev) => new Set([...prev, index]));
          if (index === 2) setSkillsAnimated(true);
          if (videoRef.current) {
            videoRef.current.style.transform = `translateY(-${index * 20}%)`;
          }
        }
      });
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="portfolio-root">
      <div className="crt-overlay" />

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

      <div className="video-container-layer">
        <video ref={videoRef} autoPlay loop muted playsInline id="hud-video-engine">
          <source src="97ddbb3a-2a48-4d22-89c9-d22d32d647c0.mp4" type="video/mp4" />
        </video>
      </div>

      <div className="minimap-widget">
        <div className="minimap-title">RADAR SECTOR TRACK</div>
        <div className="minimap-grid">
          {SECTORS.map((_, i) => (
            <div
              key={i}
              className={`minimap-cell${activeSector === i ? " active" : ""}`}
              data-sector={i}
            />
          ))}
        </div>
      </div>

      <nav className="nav-hud">
        {SECTORS.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`nav-hud-item${activeSector === i ? " active" : ""}`}
          >
            {s.label}
          </a>
        ))}
      </nav>

      <div className="scroll-wrapper">
        <section id="sector-0" className="sector-view" data-panel="0">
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

        <section id="sector-1" className="sector-view" data-panel="1">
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

        <section id="sector-2" className="sector-view" data-panel="2">
          <div className={`hud-panel${visiblePanels.has(2) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">SYSTEM COMPILATION STACK</span>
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
        </section>

        <section id="sector-3" className="sector-view" data-panel="3">
          <div className={`hud-panel wide${visiblePanels.has(3) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">SALVAGED PRODUCTION MODULES</span>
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

        <section id="sector-4" className="sector-view" data-panel="4">
          <div className={`hud-panel${visiblePanels.has(4) ? " visible" : ""}`}>
            <div className="hud-panel-header">
              <span className="hud-panel-title">ESTABLISH EXTERNAL TRANSIT LINK</span>
            </div>
            <div className="body-text" style={{ marginBottom: "1.25rem" }}>
              Secure dynamic channels initialized. Broadcast connection query details to hook into
              systems architecture platforms.
            </div>
            <div className="contact-fields">
              <div>
                SECURE_COMMS_P2P:{" "}
                <span style={{ color: "#fff" }}>admin@sector4g.network</span>
              </div>
              <div>
                GEOLOCATION_NODE:{" "}
                <span style={{ color: "#fff" }}>NORTHERN_UTAH_GRID</span>
              </div>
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
