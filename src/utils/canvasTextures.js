import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a soft luminous radial glow sprite for crisp particle trails inside the Brownian sphere and vortices.
 */
export function createGlowSpriteTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(220, 248, 255, 0.85)');
  grad.addColorStop(0.55, 'rgba(130, 220, 255, 0.28)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas);
}

/**
 * Renders crisp glowing mathematical wall equations and diagrams onto transparent CanvasTextures.
 */
export function createEquationTexture(lines, options = {}) {
  const {
    width = 1024,
    height = 384,
    color = '#c0f5ff',
    glowColor = '#38d9ff',
    fontSize = 58,
    align = 'left'
  } = options;

  const { canvas, ctx } = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;

  const startX = align === 'center' ? width / 2 : 44;
  const stepY = height / (lines.length + 1);

  lines.forEach((line, idx) => {
    ctx.font = `italic 500 ${fontSize}px "Cambria Math", "STIX Two Math", "Times New Roman", serif`;
    ctx.fillText(line, startX, stepY * (idx + 1));
  });

  return toTexture(canvas);
}

/**
 * Rich left-wall scientific blackboard collage: PDEs, functional norms, iterative formulas, and graphs.
 */
export function createLeftWallMathBoard() {
  const { canvas, ctx } = makeCanvas(1600, 1024);
  ctx.clearRect(0, 0, 1600, 1024);
  ctx.shadowColor = '#38d9ff';
  ctx.shadowBlur = 10;

  // Grid sub-frames
  ctx.strokeStyle = 'rgba(85, 215, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, 1520, 944);
  ctx.beginPath();
  ctx.moveTo(780, 40);
  ctx.lineTo(780, 984);
  ctx.moveTo(40, 500);
  ctx.lineTo(1560, 500);
  ctx.stroke();

  ctx.fillStyle = '#cef6ff';
  const eqs = [
    { txt: '∂u / ∂t = Δu', x: 80, y: 120, size: 68 },
    { txt: '∫_Ω u(x) v(x) dx = ⟨u, v⟩_{L²}', x: 80, y: 235, size: 46 },
    { txt: '‖u‖_{L²(Ω)} = (∫_Ω |u|² dx)^{½}', x: 80, y: 345, size: 46 },
    { txt: 'a(u_h, v_h) = ∫_Ω ∇u_h · ∇v_h dx', x: 80, y: 440, size: 42 },
    { txt: 'x_{n+1} = x_n − f(x_n) / f′(x_n)', x: 830, y: 130, size: 46 },
    { txt: 'x_{k+1} = x_k − η ∇f(x_k)', x: 830, y: 230, size: 46 },
    { txt: 'f(x) = g(x) − h(x),   y_k ∈ ∂h(x_k)', x: 830, y: 330, size: 44 },
    { txt: 'dX_t = μ(X_t) dt + σ(X_t) dW_t', x: 830, y: 430, size: 44 },
    { txt: 'S_N(x) = ∑_{k=1}^N b_k sin(kπx)', x: 80, y: 585, size: 46 },
    { txt: '‖u − u_h‖_{H¹} ≤ C h ‖u‖_{H²}', x: 830, y: 585, size: 46 }
  ];

  eqs.forEach((e) => {
    ctx.font = `italic 500 ${e.size}px "Cambria Math", "STIX Two Math", "Times New Roman", serif`;
    ctx.fillText(e.txt, e.x, e.y);
  });

  // Draw crisp phase-space & convergence curve diagrams in bottom quadrants
  ctx.strokeStyle = '#75ebff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    const x = 110 + t * 560;
    const y = 790 - Math.exp(-3.2 * t) * 145 * Math.cos(t * 22);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Axes for convergence plot
  ctx.strokeStyle = 'rgba(180, 238, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 640);
  ctx.lineTo(110, 910);
  ctx.lineTo(690, 910);
  ctx.stroke();

  // Planar polygon midpoint sequence diagram in lower right
  ctx.save();
  ctx.translate(1180, 775);
  for (let layer = 0; layer < 5; layer++) {
    const rad = 145 - layer * 24;
    ctx.strokeStyle = layer % 2 === 0 ? '#7aefff' : '#d59aff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k <= 7; k++) {
      const a = (k / 7) * Math.PI * 2 + layer * 0.22;
      const r = rad * (1 + 0.14 * Math.cos(2 * a));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r * 0.76;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();

  return toTexture(canvas);
}

/**
 * Rich right-wall scientific blackboard collage: Fibonacci Golden Spiral, Energy Decay, Wave PDE, Itô Calculus, SEIQRD.
 */
export function createRightWallMathBoard() {
  const { canvas, ctx } = makeCanvas(1600, 1024);
  ctx.clearRect(0, 0, 1600, 1024);
  ctx.shadowColor = '#3be2ff';
  ctx.shadowBlur = 10;

  ctx.strokeStyle = 'rgba(85, 215, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, 1520, 944);
  ctx.beginPath();
  ctx.moveTo(860, 40);
  ctx.lineTo(860, 984);
  ctx.stroke();

  // Left half: Equations
  ctx.fillStyle = '#cef6ff';
  const eqs = [
    { txt: 'E(t) = ½ (‖u_t‖² + ‖∇u‖²)', x: 80, y: 125, size: 52 },
    { txt: "E'(t) ≤ −2 E(t)  ⇒  E(t) ≤ C(1+t)^{-α}", x: 80, y: 230, size: 42 },
    { txt: '∂²u / ∂t² − Δu + g * Δu = 0', x: 80, y: 345, size: 50 },
    { txt: '∫₀ᵗ g(s) dW_s ~ N(0, ∫₀ᵗ g²(s) ds)', x: 80, y: 455, size: 46 },
    { txt: 'X_{n+1} = X_n + a(X_n)Δt + b(X_n)ΔW_n', x: 80, y: 565, size: 44 },
    { txt: 'dS/dt = −β S I,   dI/dt = σ E − (γ+q)I', x: 80, y: 675, size: 42 },
    { txt: '∇ · (κ ∇u) = f  in Ω,   u|_{∂Ω} = 0', x: 80, y: 785, size: 46 },
    { txt: '‖u_t‖² + ‖u_x‖² + ∫₀ᵗ ‖∇z‖² ds', x: 80, y: 890, size: 44 }
  ];
  eqs.forEach((e) => {
    ctx.font = `italic 500 ${e.size}px "Cambria Math", "STIX Two Math", "Times New Roman", serif`;
    ctx.fillText(e.txt, e.x, e.y);
  });

  // Right-top: Fibonacci Golden Spiral tiling
  const ox = 920;
  const oy = 75;
  const w = 590;
  const h = Math.round(w / 1.6180339887);
  ctx.strokeStyle = '#92eaff';
  ctx.lineWidth = 3;
  ctx.strokeRect(ox, oy, w, h);

  const s1 = h;
  const s2 = w - s1;
  const s3 = h - s2;
  const s4 = s2 - s3;
  const s5 = s3 - s4;
  ctx.beginPath();
  ctx.moveTo(ox + s1, oy);
  ctx.lineTo(ox + s1, oy + h);
  ctx.moveTo(ox + s1, oy + s2);
  ctx.lineTo(ox + w, oy + s2);
  ctx.moveTo(ox + s1 + s4, oy + s2);
  ctx.lineTo(ox + s1 + s4, oy + h);
  ctx.moveTo(ox + s1, oy + s2 + s5);
  ctx.lineTo(ox + s1 + s4, oy + s2 + s5);
  ctx.stroke();

  ctx.strokeStyle = '#ffd590';
  ctx.shadowColor = '#ffaa44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(ox + s1, oy + h, s1, Math.PI, Math.PI * 1.5);
  ctx.arc(ox + s1, oy + s2, s2, Math.PI * 1.5, Math.PI * 2);
  ctx.arc(ox + s1 + s4, oy + s2, s3, 0, Math.PI * 0.5);
  ctx.arc(ox + s1 + s4, oy + s2 + s5, s4, Math.PI * 0.5, Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#c8f6ff';
  ctx.shadowColor = '#3be2ff';
  ctx.font = 'italic 36px "Cambria Math", "Times New Roman", serif';
  ctx.fillText('φ = (1 + √5) / 2 ≈ 1.61803', ox + 30, oy + h + 52);

  // Right-bottom: Energy decay log-log plot diagram
  ctx.strokeStyle = '#ff9be0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    const x = 940 + t * 550;
    const y = 630 + (1 - Math.pow(1 + t * 5, -0.85)) * 270;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(180, 238, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(940, 610);
  ctx.lineTo(940, 920);
  ctx.lineTo(1510, 920);
  ctx.stroke();

  return toTexture(canvas);
}

/**
 * Back wall mathematical formulas & system matrices texture.
 */
export function createBackWallMathBoard() {
  const { canvas, ctx } = makeCanvas(1800, 900);
  ctx.clearRect(0, 0, 1800, 900);
  ctx.shadowColor = '#4de6ff';
  ctx.shadowBlur = 10;
  ctx.fillStyle = 'rgba(195, 244, 255, 0.72)';

  const items = [
    { txt: 'lim_{n→∞} P_n^{(k)} ∈ E_n', x: 110, y: 150, s: 44 },
    { txt: '∇²φ + k²φ = 0', x: 1350, y: 150, s: 46 },
    { txt: 'dx/dt = σ(y − x)', x: 120, y: 310, s: 40 },
    { txt: 'dy/dt = x(ρ − z) − y', x: 120, y: 375, s: 40 },
    { txt: 'dz/dt = xy − βz', x: 120, y: 440, s: 40 },
    { txt: 'r(u,v) = ((R+r cos v)cos u, (R+r cos v)sin u, r sin v)', x: 480, y: 810, s: 36 },
    { txt: 'ΔW_t ~ N(0, Δt)', x: 1340, y: 340, s: 44 },
    { txt: 'min_{x ∈ C} {g(x) − h(x)}', x: 1310, y: 440, s: 42 }
  ];
  items.forEach((it) => {
    ctx.font = `italic 500 ${it.s}px "Cambria Math", "Times New Roman", serif`;
    ctx.fillText(it.txt, it.x, it.y);
  });

  return toTexture(canvas);
}

/**
 * Renders crisp floor mathematical ring annotations & polar dial marks (2048x2048).
 */
export function createFloorAnnotationsTexture() {
  const { canvas, ctx } = makeCanvas(2048, 2048);
  ctx.clearRect(0, 0, 2048, 2048);

  ctx.translate(1024, 1024);
  ctx.shadowColor = '#40d8ff';
  ctx.shadowBlur = 14;

  // Crisp polar degree tick ring
  ctx.strokeStyle = 'rgba(130, 232, 255, 0.48)';
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? 790 : deg % 15 === 0 ? 812 : 828;
    const outer = 848;
    ctx.lineWidth = deg % 30 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
    ctx.lineTo(Math.cos(rad) * outer, Math.sin(rad) * outer);
    ctx.stroke();
  }

  // Etched equations along two concentric floor rings
  ctx.fillStyle = 'rgba(175, 242, 255, 0.82)';
  ctx.font = 'italic 44px "Cambria Math", "Times New Roman", serif';
  ctx.textAlign = 'center';

  const outerRingEqs = [
    "E'(t) ≤ −2 E(t)",
    'dXₜ = μ dt + σ dWₜ',
    '∂u/∂t = Δu',
    '∫_Ω ∇u · ∇v dx = ∫_Ω f v dx',
    'xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ)',
    'E(t) = ½(‖uₜ‖² + ‖∇u‖²)',
    'f(x) = g(x) − h(x)',
    'S + E + I + Q + R + D = N'
  ];

  outerRingEqs.forEach((txt, i) => {
    const angle = (i / outerRingEqs.length) * Math.PI * 2 + 0.18;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillText(txt, 0, -720);
    ctx.restore();
  });

  ctx.fillStyle = 'rgba(255, 212, 145, 0.72)';
  ctx.font = 'italic 36px "Cambria Math", "Times New Roman", serif';
  const innerRingEqs = [
    'φ = (1+√5)/2',
    '‖u − u_h‖_{L²} ≤ Ch²',
    '∂²u/∂t² − Δu = 0',
    'Iₜ = ∫₀ᵗ g(s) dWₛ'
  ];
  innerRingEqs.forEach((txt, i) => {
    const angle = (i / innerRingEqs.length) * Math.PI * 2 + 0.55;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillText(txt, 0, -475);
    ctx.restore();
  });

  return toTexture(canvas);
}

/**
 * Creates a high-detail futuristic illuminated ceiling tile texture (2048x2048).
 */
export function createCeilingTileTexture() {
  const { canvas, ctx } = makeCanvas(2048, 2048);
  ctx.fillStyle = '#030917';
  ctx.fillRect(0, 0, 2048, 2048);

  const cols = 10;
  const cell = 2048 / cols;

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < cols; j++) {
      const x = i * cell;
      const y = j * cell;
      const bright = (i * 7 + j * 11) % 4 === 0;
      ctx.fillStyle = bright ? 'rgba(32, 108, 178, 0.34)' : 'rgba(10, 26, 56, 0.42)';
      ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);

      ctx.strokeStyle = bright ? 'rgba(105, 232, 255, 0.62)' : 'rgba(55, 145, 215, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 6, y + 6, cell - 12, cell - 12);

      const cx = x + cell / 2;
      const cy = y + cell / 2;
      if ((i + j) % 3 === 0) {
        ctx.strokeStyle = 'rgba(130, 230, 255, 0.45)';
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.14, 0, Math.PI * 2);
        ctx.stroke();
      } else if ((i + j) % 3 === 1) {
        ctx.fillStyle = 'rgba(175, 238, 255, 0.48)';
        ctx.font = 'italic 32px "Cambria Math", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(['∇²u', '∑ cₙφₙ', 'dWₜ', 'λᵢ', '∫_Ω', 'SEIQRD', 'E(t)', 'φⁿ'][(i + j) % 8], cx, cy);
      } else {
        ctx.strokeStyle = 'rgba(170, 120, 255, 0.36)';
        ctx.beginPath();
        ctx.moveTo(x + 28, cy + 28);
        ctx.quadraticCurveTo(cx, y + 24, x + cell - 28, cy - 20);
        ctx.stroke();
      }
    }
  }

  return toTexture(canvas);
}

/**
 * Creates a crisp futuristic holographic portal badge texture matching the reference UI cards.
 */
export function createPortalBadgeTexture(label, iconType, accentHex = '#4df0ff') {
  const { canvas, ctx } = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  // Top icon pedestal tab
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(192, 26);
  ctx.lineTo(320, 26);
  ctx.lineTo(340, 52);
  ctx.lineTo(340, 108);
  ctx.lineTo(172, 108);
  ctx.lineTo(172, 52);
  ctx.closePath();
  const iconGrad = ctx.createLinearGradient(172, 26, 340, 108);
  iconGrad.addColorStop(0, 'rgba(8, 28, 60, 0.86)');
  iconGrad.addColorStop(1, 'rgba(20, 62, 114, 0.84)');
  ctx.fillStyle = iconGrad;
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.restore();

  // Icon drawing
  ctx.save();
  ctx.strokeStyle = '#e8fbff';
  ctx.fillStyle = '#e8fbff';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 10;

  const cx = 256;
  const cy = 68;
  if (iconType === 'person') {
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 20, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (iconType === 'cap') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx + 28, cy - 4);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 28, cy - 4);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 3);
    ctx.lineTo(cx - 16, cy + 18);
    ctx.quadraticCurveTo(cx, cy + 25, cx + 16, cy + 18);
    ctx.lineTo(cx + 16, cy + 3);
    ctx.stroke();
  } else if (iconType === 'flask') {
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 20);
    ctx.lineTo(cx + 8, cy - 20);
    ctx.moveTo(cx - 6, cy - 20);
    ctx.lineTo(cx - 6, cy - 4);
    ctx.lineTo(cx - 22, cy + 20);
    ctx.lineTo(cx + 22, cy + 20);
    ctx.lineTo(cx + 6, cy - 4);
    ctx.lineTo(cx + 6, cy - 20);
    ctx.stroke();
  } else if (iconType === 'book') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.quadraticCurveTo(cx - 14, cy - 18, cx - 26, cy - 10);
    ctx.lineTo(cx - 26, cy + 18);
    ctx.quadraticCurveTo(cx - 14, cy + 11, cx, cy + 18);
    ctx.quadraticCurveTo(cx + 14, cy + 11, cx + 26, cy + 18);
    ctx.lineTo(cx + 26, cy - 10);
    ctx.quadraticCurveTo(cx + 14, cy - 18, cx, cy - 12);
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 18);
    ctx.stroke();
  } else if (iconType === 'chart') {
    ctx.strokeRect(cx - 22, cy - 18, 44, 36);
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy + 8);
    ctx.lineTo(cx - 4, cy - 2);
    ctx.lineTo(cx + 4, cy + 4);
    ctx.lineTo(cx + 15, cy - 10);
    ctx.stroke();
  } else if (iconType === 'code') {
    ctx.font = 'bold 34px "JetBrains Mono", "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('</>', cx, cy + 1);
  } else {
    ctx.strokeRect(cx - 24, cy - 15, 48, 30);
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 15);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx + 24, cy - 15);
    ctx.stroke();
  }
  ctx.restore();

  // Main chamfered plate
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(54, 108);
  ctx.lineTo(458, 108);
  ctx.lineTo(486, 134);
  ctx.lineTo(486, 178);
  ctx.lineTo(458, 202);
  ctx.lineTo(54, 202);
  ctx.lineTo(26, 178);
  ctx.lineTo(26, 134);
  ctx.closePath();

  const plateGrad = ctx.createLinearGradient(26, 108, 486, 202);
  plateGrad.addColorStop(0, 'rgba(6, 22, 50, 0.88)');
  plateGrad.addColorStop(0.5, 'rgba(16, 48, 94, 0.86)');
  plateGrad.addColorStop(1, 'rgba(10, 30, 68, 0.88)');
  ctx.fillStyle = plateGrad;
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3.5;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 10;
  ctx.font = '700 36px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 156);
  ctx.restore();

  return toTexture(canvas);
}

/**
 * Floating equation label texture for central Brownian sphere (`dX_t = μ dt + σ dW_t`).
 */
export function createSphereEquationTexture() {
  const { canvas, ctx } = makeCanvas(768, 160);
  ctx.clearRect(0, 0, 768, 160);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#40d4ff';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#e8faff';
  ctx.font = 'italic 600 58px "Cambria Math", "STIX Two Math", "Times New Roman", serif';
  ctx.fillText('dXₜ = μ dt + σ dWₜ', 384, 80);
  return toTexture(canvas);
}
