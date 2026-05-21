import * as THREE from "three";

export type RoomType = "welcome" | "services" | "work";

const W = 2048;
const H = 1024;

function glow(ctx: CanvasRenderingContext2D, color: string, blur: number) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function bracket(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  size: number,
  flipX = false, flipY = false
) {
  const sx = flipX ? -1 : 1;
  const sy = flipY ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(0,255,102,0.4)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx * size, 0); ctx.lineTo(0, 0); ctx.lineTo(0, sy * size);
  ctx.stroke();
  ctx.restore();
}

function hline(ctx: CanvasRenderingContext2D, y: number, opacity = 0.2) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "transparent");
  g.addColorStop(0.2, `rgba(0,255,102,${opacity})`);
  g.addColorStop(0.8, `rgba(0,255,102,${opacity})`);
  g.addColorStop(1, "transparent");
  ctx.strokeStyle = g;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y); ctx.lineTo(W, y);
  ctx.stroke();
  ctx.restore();
}

export function buildRoomCanvas(type: RoomType): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = "top";

  const pad = 52;
  bracket(ctx, pad, pad, 64);
  bracket(ctx, W - pad, pad, 64, true);
  bracket(ctx, pad, H - pad, 64, false, true);
  bracket(ctx, W - pad, H - pad, 64, true, true);

  if (type === "welcome") {
    // Eyebrow
    glow(ctx, "#00ff66", 8);
    ctx.font = `600 38px 'Montserrat', sans-serif`;
    ctx.fillStyle = "rgba(0,255,102,0.65)";
    ctx.fillText("ELITE WEB DESIGN STUDIOS", pad, pad + 10);

    hline(ctx, 130, 0.25);

    // Main headline
    glow(ctx, "#00ff66", 28);
    ctx.font = `700 96px 'Quicksand', sans-serif`;
    ctx.fillStyle = "#e8fff4";
    ctx.fillText("YOUR BUSINESS,", pad, 148);
    ctx.fillText("BEAUTIFULLY ONLINE.", pad, 258);

    hline(ctx, 382, 0.15);

    // Tagline — wire outline, no fill
    ctx.save();
    ctx.strokeStyle = "rgba(0,255,102,0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, 400, W - pad * 2, 180);
    ctx.restore();

    glow(ctx, "#00ff66", 6);
    ctx.font = `italic 500 44px 'Quicksand', sans-serif`;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(
      "\u201cJust because the world turned into a ghetto,",
      pad + 28, 420
    );
    ctx.fillText(
      "doesn\u2019t mean you have to settle for a bad-looking website.\u201d",
      pad + 28, 476
    );

    // Scroll cue
    glow(ctx, "#00ff66", 4);
    ctx.font = `600 32px 'Montserrat', sans-serif`;
    ctx.fillStyle = "rgba(0,255,102,0.45)";
    ctx.fillText("SCROLL OR TAP BELOW TO EXPLORE  \u2192", pad, 660);
  }

  if (type === "services") {
    glow(ctx, "#00ff66", 20);
    ctx.font = `700 84px 'Quicksand', sans-serif`;
    ctx.fillStyle = "#e8fff4";
    ctx.fillText("WHAT YOU GET", pad, 60);

    hline(ctx, 170, 0.2);

    const items = [
      {
        icon: "\u26a1",
        title: "Loads in a Blink",
        desc: "Your site opens instantly on any phone or computer — no waiting, no bouncing visitors.",
      },
      {
        icon: "\uD83D\uDD12",
        title: "Built-In Security",
        desc: "Modern, battle-hardened code keeps your site safe and your customer data protected.",
      },
      {
        icon: "\uD83D\uDCF1",
        title: "Looks Perfect Everywhere",
        desc: "iPhone, tablet, laptop — the layout adapts fluidly so it always looks stunning.",
      },
    ];

    items.forEach((item, i) => {
      const y = 200 + i * 240;

      glow(ctx, "#00ff66", 12);
      ctx.font = `700 52px 'Quicksand', sans-serif`;
      ctx.fillStyle = "#00ff66";
      ctx.fillText(`${item.icon}  ${item.title}`, pad, y);

      glow(ctx, "#00ff66", 4);
      ctx.font = `500 40px 'Montserrat', sans-serif`;
      ctx.fillStyle = "rgba(230,255,240,0.82)";
      ctx.fillText(item.desc, pad + 16, y + 68);

      if (i < 2) hline(ctx, y + 170, 0.1);
    });
  }

  if (type === "work") {
    glow(ctx, "#00ff66", 20);
    ctx.font = `700 84px 'Quicksand', sans-serif`;
    ctx.fillStyle = "#e8fff4";
    ctx.fillText("RECENT PROJECTS", pad, 60);

    hline(ctx, 170, 0.2);

    const projects = [
      {
        num: "01",
        name: "The Digital Art Vault",
        desc: "A stunning high-speed image gallery that organizes and showcases thousands of photos effortlessly.",
      },
      {
        num: "02",
        name: "The Pylon Network",
        desc: "A smart tool that connects local devices and business systems together without slow internet delays.",
      },
      {
        num: "03",
        name: "Axiom Auto-Updater",
        desc: "A self-managing platform that fine-tunes its own performance while it runs — zero manual upkeep.",
      },
    ];

    projects.forEach((p, i) => {
      const y = 200 + i * 240;

      glow(ctx, "#00ff66", 4);
      ctx.font = `500 36px 'Montserrat', monospace`;
      ctx.fillStyle = "rgba(0,255,102,0.4)";
      ctx.fillText(p.num, pad, y + 6);

      glow(ctx, "#00ff66", 12);
      ctx.font = `700 56px 'Quicksand', sans-serif`;
      ctx.fillStyle = "#e8fff4";
      ctx.fillText(p.name, pad + 90, y);

      glow(ctx, "#00ff66", 3);
      ctx.font = `500 38px 'Montserrat', sans-serif`;
      ctx.fillStyle = "rgba(210,255,230,0.75)";
      ctx.fillText(p.desc, pad + 90, y + 70);

      if (i < 2) hline(ctx, y + 148, 0.1);
    });
  }

  return canvas;
}

export function buildRoomTexture(type: RoomType): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(buildRoomCanvas(type));
  tex.needsUpdate = true;
  return tex;
}
