import * as THREE from 'three';

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function buildGridSurface(nx, ny, sizeX, sizeY, colorA, colorB) {
  const positions = new Float32Array((nx + 1) * (ny + 1) * 3);
  const colors = new Float32Array((nx + 1) * (ny + 1) * 3);
  const indices = [];
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);

  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      const idx = i * (ny + 1) + j;
      positions[idx * 3] = (i / nx - 0.5) * sizeX;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = (j / ny - 0.5) * sizeY;
      const c = cA.clone().lerp(cB, i / nx);
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
    }
  }
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const a = i * (ny + 1) + j;
      const b = (i + 1) * (ny + 1) + j;
      const d = i * (ny + 1) + j + 1;
      indices.push(a, b, a, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const mesh = new THREE.LineSegments(
    geo,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    })
  );
  return { geo, mesh };
}

// Filled objective surface with a height-independent, normalized value palette.
function objectiveSurface(group, geo, nx, ny, objective) {
  const pos = geo.attributes.position;
  const values = Array.from({length:pos.count}, (_,i)=>objective(pos.getX(i),pos.getZ(i)));
  const lo=Math.min(...values), hi=Math.max(...values);
  const palette=['#263b91','#167cb8','#23c8bc','#e6dc63','#f38b43'].map(c=>new THREE.Color(c));
  const colors=new Float32Array(pos.count*3), indices=[];
  values.forEach((v,i)=>{const t=4*(v-lo)/Math.max(1e-12,hi-lo), k=Math.min(3,Math.floor(t));palette[k].clone().lerp(palette[k+1],t-k).toArray(colors,i*3);});
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const a=i*(ny+1)+j,b=a+ny+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',pos.clone());g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  group.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false})));
  return [lo,hi];
}

export const MODELS_PART_1 = [
  // 1. 3D BROWNIAN MOTION
  {
    id: 'brownian3d',
    name: '3D Brownian Motion',
    shortName: 'Brownian 3D',
    equation: 'dX_t = \\mu\\,dt + \\sigma\\,dW_t,\\quad \\Delta W_t \\sim \\mathcal{N}(0, \\Delta t\\, I_3)',
    description: 'Three-dimensional Itô diffusion with constant drift μ and isotropic volatility σ with a decorative reference sphere; paths are not confined.',
    params: [
      { key: 'sigma', label: 'Volatility (σ)', min: 0.2, max: 2.0, step: 0.05, value: 0.9 },
      { key: 'mu', label: 'Drift (μ)', min: -0.6, max: 0.6, step: 0.05, value: 0.1 }
    ],
    create(group, params) {
      const N = 500;
      const dtStep = 1 / 140;
      const pts = [];
      let cur = new THREE.Vector3(0, 0, 0);
      for (let i = 0; i < N; i++) {
        pts.push(cur.clone());
        cur = cur.clone().add(
          new THREE.Vector3(
            params.mu * dtStep + params.sigma * Math.sqrt(dtStep) * gaussian(),
            params.sigma * Math.sqrt(dtStep) * gaussian(),
            params.sigma * Math.sqrt(dtStep) * gaussian()
          )
        );
      }

      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(2.3, 32, 24),
        new THREE.MeshBasicMaterial({ color: '#3bc8ff', wireframe: true, transparent: true, opacity: 0.12 })
      );
      group.add(sphere);

      const pos = new Float32Array(N * 3);
      const col = new Float32Array(N * 3);
      const c1 = new THREE.Color('#4df0ff');
      const c2 = new THREE.Color('#ff7de0');
      for (let i = 0; i < N; i++) {
        const c = c1.clone().lerp(c2, i / (N - 1));
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 })
      );
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 16),
        new THREE.MeshBasicMaterial({ color: '#ffd37a' })
      );
      group.add(line, head);

      return {
        update(t) {
          const count = Math.min(N, Math.max(2, Math.floor((t * 85) % N) + 2));
          for (let i = 0; i < count; i++) {
            pos[i * 3] = pts[i].x;
            pos[i * 3 + 1] = pts[i].y;
            pos[i * 3 + 2] = pts[i].z;
          }
          geo.setDrawRange(0, count);
          geo.attributes.position.needsUpdate = true;
          const p = pts[count - 1];
          head.position.copy(p);
          return `Step ${count}/${N} | ‖Xₜ‖ = ${p.length().toFixed(3)} | σ = ${params.sigma.toFixed(2)}`;
        }
      };
    }
  },

  // 2. SWELLING SOIL DYNAMICS & ENERGY DECAY
  {
    id: 'swellingSoil',
    name: 'Swelling Soil Dynamics & Energy Decay',
    shortName: 'Swelling Soil',
    equation: '\\mathcal{E}(t) = \\frac{1}{2}\\left(\\|u_t\\|^2 + \\|\\nabla u\\|^2 + \\|z_t\\|^2\\right),\\quad \\mathcal{E}(t) \\le C(1+t)^{-\\alpha}',
    description: 'Illustrative prescribed displacement modes with a polynomial envelope; not a numerical solution of the coupled swelling-soil PDE.',
    params: [
      { key: 'damping', label: 'Nonlocal Damping (α)', min: 0.2, max: 2.0, step: 0.05, value: 0.85 },
      { key: 'mode', label: 'Spatial Mode (m)', min: 1, max: 4, step: 1, value: 2 }
    ],
    create(group, params) {
      const nx = 36;
      const ny = 24;
      const { geo: uGeo, mesh: uMesh } = buildGridSurface(nx, ny, 4.8, 3.2, '#4df0ff', '#ff79d2');
      const { geo: zGeo, mesh: zMesh } = buildGridSurface(nx, ny, 4.8, 3.2, '#ffd37a', '#9a6cff');
      zMesh.position.y = -0.8;
      group.add(uMesh, zMesh);

      return {
        update(t) {
          const tau = t % 12;
          const decay = Math.pow(1 + tau * params.damping, -1.05);
          const uAttr = uGeo.attributes.position;
          const zAttr = zGeo.attributes.position;
          const m = params.mode;
          for (let i = 0; i <= nx; i++) {
            for (let j = 0; j <= ny; j++) {
              const idx = i * (ny + 1) + j;
              const x = i / nx;
              const y = j / ny;
              const uVal = 1.25 * decay * Math.sin(m * Math.PI * x) * Math.sin(Math.PI * y) * Math.cos(3.6 * tau);
              const zVal = 0.65 * decay * Math.sin(m * Math.PI * x) * Math.sin(2 * Math.PI * y) * Math.sin(2.5 * tau);
              uAttr.setY(idx, uVal + 0.45);
              zAttr.setY(idx, zVal);
            }
          }
          uAttr.needsUpdate = true;
          zAttr.needsUpdate = true;
          const energy = (decay * decay).toFixed(4);
          return `Time t = ${tau.toFixed(2)}s | Illustrative squared envelope = ${energy}`;
        }
      };
    }
  },

  // 3. HEAT AND WAVE EQUATIONS
  {
    id: 'heatWave',
    name: 'Heat & Wave Equations',
    shortName: 'Heat / Wave',
    equation: '\\text{Heat: } \\partial_t u = \\kappa \\Delta u \\qquad \\text{Wave: } \\partial_{tt} u = c^2 \\Delta u',
    description: '2D Dirichlet PDE evolution on the unit square comparing diffusive exponential decay against dispersive wave propagation.',
    params: [
      { key: 'isWave', label: 'Mode (0=Heat, 1=Wave)', min: 0, max: 1, step: 1, value: 1 },
      { key: 'coeff', label: 'Diffusivity κ / Speed c', min: 0.1, max: 1.5, step: 0.05, value: 0.55 },
      { key: 'freq', label: 'Harmonic Mode (n)', min: 1, max: 4, step: 1, value: 2 }
    ],
    create(group, params) {
      const nx = 34;
      const ny = 34;
      const { geo, mesh } = buildGridSurface(nx, ny, 4.4, 4.4, '#48e8ff', '#a86cff');
      group.add(mesh);

      return {
        update(t) {
          const tau = t % 10;
          const n = params.freq;
          const k = params.coeff;
          const amp =
            params.isWave >= 0.5
              ? 1.35 * Math.cos(Math.PI * Math.sqrt(n * n + 1) * k * tau)
              : 1.55 * Math.exp(-Math.PI * Math.PI * (n * n + 1) * k * tau);

          const attr = geo.attributes.position;
          for (let i = 0; i <= nx; i++) {
            for (let j = 0; j <= ny; j++) {
              const idx = i * (ny + 1) + j;
              const x = i / nx;
              const y = j / ny;
              attr.setY(idx, amp * Math.sin(n * Math.PI * x) * Math.sin(Math.PI * y));
            }
          }
          attr.needsUpdate = true;
          const label = params.isWave >= 0.5 ? 'Wave PDE' : 'Heat PDE';
          return `${label} | Mode (${n},1) | t = ${tau.toFixed(2)} | Peak Amplitude = ${Math.abs(amp).toFixed(3)}`;
        }
      };
    }
  },

  // 4. SEIQRD EPIDEMIC DYNAMICS
  {
    id: 'seiqrd',
    name: 'SEIQRD Epidemic Dynamics',
    shortName: 'SEIQRD',
    equation: '\\dot{S}=-\\beta SI,\\; \\dot{E}=\\beta SI-\\sigma E,\\; \\dot{I}=\\sigma E-(\\gamma+q+\\delta)I,\\; \\dot{Q}=qI-\\gamma_q Q',
    description: 'Nonlinear compartmental epidemic system solved numerically, plotting both normalized population curves and 3D phase trajectory (S, I, Q+R).',
    params: [
      { key: 'beta', label: 'Transmission (β)', min: 0.2, max: 1.4, step: 0.05, value: 0.72 },
      { key: 'qRate', label: 'Quarantine Rate (q)', min: 0.02, max: 0.45, step: 0.02, value: 0.14 }
    ],
    create(group, params) {
      const steps = 280;
      const dt = 0.25;
      let S = 0.96;
      let E = 0.03;
      let I = 0.01;
      let Q = 0;
      let R = 0;
      let D = 0;
      const sigma = 0.24;
      const gamma = 0.12;
      const delta = 0.015;

      const sPts = [];
      const iPts = [];
      const qPts = [];
      const rPts = [];
      const dPts = [];
      const phasePts = [];

      for (let k = 0; k < steps; k++) {
        const x = (k / (steps - 1) - 0.5) * 5.2;
        sPts.push(new THREE.Vector3(x, S * 2.6 - 1.1, -0.9));
        iPts.push(new THREE.Vector3(x, I * 2.6 - 1.1, -0.45));
        qPts.push(new THREE.Vector3(x, Q * 2.6 - 1.1, 0.0));
        rPts.push(new THREE.Vector3(x, R * 2.6 - 1.1, 0.45));
        dPts.push(new THREE.Vector3(x, D * 2.6 - 1.1, 0.9));
        phasePts.push(new THREE.Vector3((S - 0.5) * 3.6, I * 4.5 - 1.1, (Q + D) * 4.5 - 0.5));

        const dS = -params.beta * S * I;
        const dE = params.beta * S * I - sigma * E;
        const dI = sigma * E - (gamma + params.qRate + delta) * I;
        const dQ = params.qRate * I - gamma * 1.1 * Q - delta * 0.5 * Q;
        const dR = gamma * I + gamma * 1.1 * Q;
        const dD = delta * I + delta * 0.5 * Q;
        S = Math.max(0, S + dS * dt);
        E = Math.max(0, E + dE * dt);
        I = Math.max(0, I + dI * dt);
        Q = Math.max(0, Q + dQ * dt);
        R = Math.max(0, R + dR * dt);
        D = Math.max(0, D + dD * dt);
      }

      const lines = [
        { pts: sPts, color: '#4df0ff' },
        { pts: iPts, color: '#ff5d9e' },
        { pts: qPts, color: '#ffd37a' },
        { pts: rPts, color: '#70ffaa' },
        { pts: dPts, color: '#a57cff' },
        { pts: phasePts, color: '#ffffff' }
      ].map(({ pts, color }) => {
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 }));
        group.add(line);
        return { geo, pts };
      });

      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#ff5d9e' })
      );
      group.add(marker);

      return {
        update(t) {
          const count = Math.min(steps, Math.max(2, Math.floor((t * 50) % steps) + 2));
          lines.forEach((l) => l.geo.setDrawRange(0, count));
          const pI = iPts[count - 1];
          marker.position.copy(pI);
          const curI = ((pI.y + 1.1) / 2.6) * 100;
          const curS = ((sPts[count - 1].y + 1.1) / 2.6) * 100;
          return `Day ${(count * dt).toFixed(1)} | S: ${curS.toFixed(1)}% | I: ${curI.toFixed(1)}% | R₀ ≈ ${(params.beta / (gamma + params.qRate + delta)).toFixed(2)}`;
        }
      };
    }
  },

  // 5. NEWTON'S METHOD
  {
    id: 'newton',
    name: "Newton's Method",
    shortName: "Newton's Method",
    equation: 'x_{n+1} = x_n - \\frac{f(x_n)}{f\'(x_n)},\\quad f(x) = x^2 - a',
    description: 'Quadratic root-finding convergence trajectory with tangent-line steps plotted over the 3D surface |f(x)| + y².',
    params: [
      { key: 'target', label: 'Target (a)', min: 1.5, max: 9.0, step: 0.5, value: 2.0 },
      { key: 'x0', label: 'Initial Guess (x₀)', min: 0.3, max: 4.5, step: 0.1, value: 4.0 }
    ],
    create(group, params) {
      const nx = 34;
      const ny = 20;
      const { geo, mesh } = buildGridSurface(nx, ny, 5.2, 2.8, '#3de8ff', '#8f6cff');
      const attr = geo.attributes.position;
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= ny; j++) {
          const idx = i * (ny + 1) + j;
          const x = (i / nx) * 4.8 + 0.2;
          const y = (j / ny - 0.5) * 2.2;
          const f = 0.08 * (x * x - params.target) ** 2 + 0.35 * y * y;
          attr.setXYZ(idx, x - 2.6, Math.min(2.2, f) - 0.8, y);
        }
      }
      attr.needsUpdate = true;
      group.add(mesh);

      let x = params.x0;
      const seq = [x];
      for (let k = 0; k < 10; k++) {
        x = 0.5 * (x + params.target / x);
        seq.push(x);
      }

      const stepPts = [];
      seq.forEach((xv) => {
        const yVal = Math.min(2.2, 0.08 * (xv * xv - params.target) ** 2) - 0.8;
        stepPts.push(new THREE.Vector3(xv - 2.6, yVal + 0.04, 0));
      });
      const stepGeo = new THREE.BufferGeometry().setFromPoints(stepPts);
      const stepLine = new THREE.Line(
        stepGeo,
        new THREE.LineBasicMaterial({ color: '#ffd37a' })
      );
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 14, 14),
        new THREE.MeshBasicMaterial({ color: '#ff9fe5' })
      );
      group.add(stepLine, dot);

      const rootX = Math.sqrt(params.target);
      const rootMarker = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 12),
        new THREE.MeshBasicMaterial({ color: '#4df0ff' })
      );
      rootMarker.position.set(rootX - 2.6, -0.78, 0);
      group.add(rootMarker);

      return {
        update(t) {
          const idx = Math.min(seq.length - 1, Math.floor((t * 1.6) % seq.length));
          stepGeo.setDrawRange(0, idx + 1);
          dot.position.copy(stepPts[idx]);
          const err = Math.abs(seq[idx] - rootX);
          return `Iter ${idx}: xₙ = ${seq[idx].toFixed(10)} | √a = ${rootX.toFixed(6)} | |eₙ| = ${err.toExponential(2)}`;
        }
      };
    }
  },

  // 6. GRADIENT DESCENT
  {
    id: 'gradientDescent',
    name: 'Gradient Descent',
    shortName: 'Gradient Descent',
    equation: 'x_{k+1} = x_k - \\eta \\nabla f(x_k),\\quad f(x,y)=0.35(x^2 + \\gamma y^2)',
    description: 'Steepest descent trajectory across an anisotropic quadratic valley showing monotonic vs zigzagging step behavior.',
    params: [
      { key: 'eta', label: 'Step Size (η)', min: 0.05, max: 0.65, step: 0.02, value: 0.25 },
      { key: 'gamma', label: 'Anisotropy (γ)', min: 1.0, max: 4.5, step: 0.25, value: 2.25 }
    ],
    create(group, params) {
      const nx = 32;
      const ny = 32;
      const { geo, mesh } = buildGridSurface(nx, ny, 4.4, 4.4, '#3de8ff', '#b47cff');
      const f = (x, y) => 0.35 * (x * x + params.gamma * y * y);
      const attr = geo.attributes.position;
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= ny; j++) {
          const idx = i * (ny + 1) + j;
          const x = (i / nx - 0.5) * 4.0;
          const y = (j / ny - 0.5) * 4.0;
          attr.setXYZ(idx, x, Math.min(2.4, f(x, y)) - 1.0, y);
        }
      }
      attr.needsUpdate = true;
      const range = objectiveSurface(group, geo, nx, ny, f);
      mesh.material.opacity = 0.22; mesh.material.depthWrite = false;
      group.add(mesh);

      let px = 1.85;
      let py = 1.55;
      const traj = [];
      for (let k = 0; k < 45; k++) {
        traj.push(new THREE.Vector3(px, Math.min(2.4, f(px, py)) - 0.96, py));
        px -= params.eta * 0.7 * px;
        py -= params.eta * 0.7 * params.gamma * py;
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(traj);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#ffd37a' }));
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 14, 14),
        new THREE.MeshBasicMaterial({ color: '#ff8de0' })
      );
      group.add(line, ball);

      return {
        range,
        update(t) {
          const idx = Math.min(traj.length - 1, Math.floor((t * 6) % traj.length));
          lineGeo.setDrawRange(0, idx + 1);
          const p = traj[idx];
          ball.position.copy(p);
          return `Iteration ${idx} | f(x,y) = ${f(p.x, p.z).toExponential(3)} | η = ${params.eta.toFixed(2)}`;
        }
      };
    }
  },

  // 7. DCA AND BDCA OPTIMIZATION
  {
    id: 'dcaBdca',
    name: 'DCA & BDCA Optimization',
    shortName: 'DCA vs BDCA',
    equation: 'f(x) = g(x) - h(x),\\quad y_k \\in \\partial h(x_k),\\quad x_{k+1}^{\\text{BDCA}} = \\bar{x}_k + \\lambda_k(\\bar{x}_k - x_k)',
    description: 'Side-by-side 3D comparison of classical Difference-of-Convex Algorithm (amber) vs Boosted DCA with line-search acceleration (cyan).',
    params: [
      { key: 'alpha', label: 'Non-convexity (α)', min: 0.2, max: 1.4, step: 0.05, value: 0.85 },
      { key: 'boost', label: 'BDCA Boost (λ)', min: 0.1, max: 1.5, step: 0.05, value: 0.8 }
    ],
    create(group, params) {
      const nx = 34;
      const ny = 34;
      const { geo, mesh } = buildGridSurface(nx, ny, 4.4, 4.4, '#2dc4ff', '#d46bff');
      const f = (x, y) => 0.42 * (x * x + y * y) - params.alpha * Math.cos(1.7 * x) * Math.cos(1.4 * y) + params.alpha;
      const attr = geo.attributes.position;
      for (let i = 0; i <= nx; i++) {
        for (let j = 0; j <= ny; j++) {
          const idx = i * (ny + 1) + j;
          const x = (i / nx - 0.5) * 4.2;
          const y = (j / ny - 0.5) * 4.2;
          attr.setXYZ(idx, x, f(x, y) * 0.65 - 1.1, y);
        }
      }
      attr.needsUpdate = true;
      const range = objectiveSurface(group, geo, nx, ny, f);
      mesh.material.opacity = 0.22; mesh.material.depthWrite = false;
      group.add(mesh);

      // Simulate DCA vs BDCA steps on f(x,y) = (rho/2)(x^2+y^2) - h(x,y)
      const rho = 0.84 + params.alpha * (1.7 ** 2 + 1.4 ** 2) + 0.1;
      const gradH = (x, y) => [
        (rho - 0.84) * x - params.alpha * 1.7 * Math.sin(1.7 * x) * Math.cos(1.4 * y),
        (rho - 0.84) * y - params.alpha * 1.4 * Math.cos(1.7 * x) * Math.sin(1.4 * y)
      ];

      let dx = 1.9;
      let dy = -1.6;
      let bx = 1.9;
      let by = -1.6;
      const dcaPts = [];
      const bdcaPts = [];

      for (let k = 0; k < 28; k++) {
        dcaPts.push(new THREE.Vector3(dx, f(dx, dy) * 0.65 - 1.06, dy));
        bdcaPts.push(new THREE.Vector3(bx, f(bx, by) * 0.65 - 1.04, by));

        const [gx, gy] = gradH(dx, dy);
        dx = gx / rho;
        dy = gy / rho;

        const [bgx, bgy] = gradH(bx, by);
        const xBar = bgx / rho;
        const yBar = bgy / rho;
        const dirX = xBar - bx;
        const dirY = yBar - by;
        let lam = params.boost;
        while (lam > 0.05 && f(xBar + lam * dirX, yBar + lam * dirY) > f(xBar, yBar)) {
          lam *= 0.5;
        }
        if (f(xBar + lam * dirX, yBar + lam * dirY) > f(xBar, yBar)) lam = 0;
        bx = xBar + lam * dirX;
        by = yBar + lam * dirY;
      }

      const dcaGeo = new THREE.BufferGeometry().setFromPoints(dcaPts);
      const bdcaGeo = new THREE.BufferGeometry().setFromPoints(bdcaPts);
      const dcaLine = new THREE.Line(dcaGeo, new THREE.LineBasicMaterial({ color: '#ffd37a' }));
      const bdcaLine = new THREE.Line(bdcaGeo, new THREE.LineBasicMaterial({ color: '#4df0ff' }));

      const dcaDot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffd37a' }));
      const bdcaDot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), new THREE.MeshBasicMaterial({ color: '#4df0ff' }));
      group.add(dcaLine, bdcaLine, dcaDot, bdcaDot);

      return {
        range,
        update(t) {
          const idx = Math.min(dcaPts.length - 1, Math.floor((t * 4) % dcaPts.length));
          dcaGeo.setDrawRange(0, idx + 1);
          bdcaGeo.setDrawRange(0, idx + 1);
          dcaDot.position.copy(dcaPts[idx]);
          bdcaDot.position.copy(bdcaPts[idx]);
          const fDca = f(dcaPts[idx].x, dcaPts[idx].z);
          const fBdca = f(bdcaPts[idx].x, bdcaPts[idx].z);
          return `Iter ${idx} | DCA f = ${fDca.toFixed(4)} | BDCA f = ${fBdca.toFixed(4)}`;
        }
      };
    }
  }
];
