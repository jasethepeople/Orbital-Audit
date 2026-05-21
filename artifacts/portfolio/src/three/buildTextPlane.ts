// Draws a section's content onto a transparent 2D canvas, returned as a Three.js CanvasTexture.
// No solid background fills — text glows directly over the video.

import * as THREE from "three";

export type SectionType = "hero" | "about" | "skills" | "projects" | "contact";

const W = 2048;
const H = 1024;

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = "rgba(0,255,102,0.35)"
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function cornerBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  flipX = false,
  flipY = false
) {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(0,255,102,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx * size, 0);
  ctx.lineTo(0, 0);
  ctx.lineTo(0, sy * size);
  ctx.stroke();
  ctx.restore();
}

export function buildTextCanvas(type: SectionType): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, W, H);

  // Corner brackets
  const pad = 48;
  const bSize = 60;
  cornerBracket(ctx, pad, pad, bSize);
  cornerBracket(ctx, W - pad, pad, bSize, true);
  cornerBracket(ctx, pad, H - pad, bSize, false, true);
  cornerBracket(ctx, W - pad, H - pad, bSize, true, true);

  ctx.textBaseline = "top";

  if (type === "hero") {
    glow(ctx, "#00ff66", 32);
    ctx.font = `900 118px 'Orbitron', monospace`;
    ctx.fillStyle = "#e8fff2";
    ctx.fillText("SUB-ORBITAL AUDIT", 90, 90);

    line(ctx, 90, 235, W - 90, 235);

    glow(ctx, "#00ff66", 14);
    ctx.font = `600 46px 'Rajdhani', sans-serif`;
    ctx.fillStyle = "#a3ffa3";
    ctx.fillText("SYSTEMS ARCHITECT  ·  INFRASTRUCTURE ENGINEER", 90, 260);

    // Tagline — wire outline box, no fill
    ctx.save();
    ctx.strokeStyle = "rgba(0,255,102,0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(90, 360, W - 180, 190);
    ctx.restore();

    glow(ctx, "#00ff66", 8);
    ctx.font = `italic 600 42px 'Rajdhani', sans-serif`;
    ctx.fillStyle = "#ffffff";
    const tagline =
      "\u201cJust because the world turned into a ghetto, doesn\u2019t mean";
    const tagline2 = "you have to settle for a bad-looking website.\u201d";
    ctx.fillText(tagline, 120, 395);
    ctx.fillText(tagline2, 120, 450);

    glow(ctx, "#00ff66", 6);
    ctx.font = `500 34px 'Share Tech Mono', monospace`;
    ctx.fillStyle = "rgba(0,255,102,0.55)";
    ctx.fillText("SCROLL TO EXPLORE  ↓", 90, 610);
  }

  if (type === "about") {
    glow(ctx, "#00ff66", 24);
    ctx.font = `900 96px 'Orbitron', monospace`;
    ctx.fillStyle = "#e8fff2";
    ctx.fillText("ABOUT ME", 90, 70);

    line(ctx, 90, 190, 700, 190);

    glow(ctx, "#00ff66", 10);
    ctx.font = `600 44px 'Rajdhani', sans-serif`;
    ctx.fillStyle = "#ffffff";
    const lines = [
      "I build ultra-fast, high-reliability websites and computer systems.",
      "Think of it like heavy-duty engineering for the internet — I make",
      "sure your applications load instantly, run securely, and never crash",
      "even when millions of people visit at the exact same time.",
    ];
    lines.forEach((l, i) => ctx.fillText(l, 90, 220 + i * 62));

    glow(ctx, "#00ff66", 8);
    ctx.font = `500 36px 'Share Tech Mono', monospace`;
    ctx.fillStyle = "rgba(0,255,102,0.5)";
    ctx.fillText("NORTHERN UTAH GRID  ·  AVAILABLE WORLDWIDE", 90, 620);
  }

  if (type === "skills") {
    glow(ctx, "#00ff66", 24);
    ctx.font = `900 88px 'Orbitron', monospace`;
    ctx.fillStyle = "#e8fff2";
    ctx.fillText("WHAT I DO", 90, 70);

    line(ctx, 90, 180, 680, 180);

    const skills = [
      { label: "Speed Engineering  (Rust)", pct: 0.95 },
      { label: "Server Infrastructure  (Zig)", pct: 0.90 },
      { label: "Fast Data Pipelines  (Go)", pct: 0.88 },
      { label: "Modern Tooling  (Bun)", pct: 0.92 },
    ];

    const barX = 90;
    const barW = W - 200;
    const barH = 14;

    skills.forEach((sk, i) => {
      const y = 220 + i * 170;

      glow(ctx, "#00ff66", 10);
      ctx.font = `600 40px 'Rajdhani', sans-serif`;
      ctx.fillStyle = "#a3ffa3";
      ctx.fillText(sk.label, barX, y);

      // Track
      ctx.save();
      ctx.strokeStyle = "rgba(0,255,102,0.18)";
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, y + 52, barW, barH);
      ctx.restore();

      // Fill
      const grad = ctx.createLinearGradient(barX, 0, barX + barW * sk.pct, 0);
      grad.addColorStop(0, "rgba(0,136,51,0.7)");
      grad.addColorStop(1, "rgba(0,255,102,0.9)");
      ctx.fillStyle = grad;
      glow(ctx, "#00ff66", 12);
      ctx.fillRect(barX, y + 52, barW * sk.pct, barH);

      ctx.font = `500 32px 'Share Tech Mono', monospace`;
      ctx.fillStyle = "rgba(0,255,102,0.6)";
      ctx.fillText(`${Math.round(sk.pct * 100)}%`, barX + barW * sk.pct + 14, y + 50);
    });
  }

  if (type === "projects") {
    glow(ctx, "#00ff66", 24);
    ctx.font = `900 84px 'Orbitron', monospace`;
    ctx.fillStyle = "#e8fff2";
    ctx.fillText("MY PROJECTS", 90, 60);

    line(ctx, 90, 170, 780, 170);

    const projects = [
      {
        num: "01",
        name: "The Archive Platform",
        desc: "A cloud-based digital vault for storing and displaying massive image collections beautifully.",
      },
      {
        num: "02",
        name: "The Pylon Protocol",
        desc: "A networking tool that helps smart devices and local systems connect and communicate smoothly.",
      },
      {
        num: "03",
        name: "Axiom Runtime Engine",
        desc: "A smart system that adjusts and upgrades its own settings automatically while it\u2019s running.",
      },
    ];

    projects.forEach((p, i) => {
      const y = 210 + i * 250;

      glow(ctx, "#00ff66", 6);
      ctx.font = `500 32px 'Share Tech Mono', monospace`;
      ctx.fillStyle = "rgba(0,255,102,0.45)";
      ctx.fillText(p.num, 90, y);

      glow(ctx, "#00ff66", 14);
      ctx.font = `700 50px 'Rajdhani', sans-serif`;
      ctx.fillStyle = "#e8fff2";
      ctx.fillText(p.name, 160, y - 4);

      glow(ctx, "#00ff66", 4);
      ctx.font = `500 36px 'Rajdhani', sans-serif`;
      ctx.fillStyle = "rgba(200,255,220,0.75)";
      ctx.fillText(p.desc, 160, y + 58);

      // Thin separator
      if (i < 2) line(ctx, 160, y + 110, W - 90, y + 110, "rgba(0,255,102,0.12)");
    });
  }

  return canvas;
}

export function buildTextTexture(type: SectionType): THREE.CanvasTexture {
  const canvas = buildTextCanvas(type);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
