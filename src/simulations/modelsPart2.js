import * as THREE from 'three';

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const MODELS_PART_2 = [
  // 8. GALERKIN AND FINITE ELEMENT APPROXIMATIONS
  {
    id: 'galerkin',
    name: 'Galerkin & Finite Element Approximations',
    shortName: 'Galerkin FEM',
    equation: 'a(u_h, v_h) = \\int_\\Omega \\nabla u_h \\cdot \\nabla v_h\\,dx = \\int_\\Omega f v_h\\,dx',
    description: 'Piecewise linear nodal interpolation (not a solved Galerkin system) on a triangular mesh vs smooth exact solution u(x,y) = sin(kπx)sin(πy).',
    params: [
      { key: 'meshN', label: 'Mesh Resolution (N)', min: 3, max: 18, step: 1, value: 7 },
      { key: 'freq', label: 'Source Frequency (k)', min: 1, max: 3, step: 1, value: 2 }
    ],
    create(group, params) {
      const N = Math.round(params.meshN);
      const k = params.freq;
      const exactFn = (x, y) => 1.35 * Math.sin(k * Math.PI * x) * Math.sin(Math.PI * y);

      // Exact smooth wireframe (cyan)
      const exSeg = 32;
      const exPts = [];
      for (let i = 0; i <= exSeg; i++) {
        for (let j = 0; j < exSeg; j++) {
          const x = i / exSeg;
          const y1 = j / exSeg;
          const y2 = (j + 1) / exSeg;
          exPts.push(
            new THREE.Vector3((x - 0.5) * 4.2, exactFn(x, y1) - 0.3, (y1 - 0.5) * 4.2),
            new THREE.Vector3((x - 0.5) * 4.2, exactFn(x, y2) - 0.3, (y2 - 0.5) * 4.2)
          );
        }
      }
      const exactLine = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(exPts),
        new THREE.LineBasicMaterial({ color: '#4df0ff', transparent: true, opacity: 0.35 })
      );
      group.add(exactLine);

      // P1 FEM Triangular mesh (gold/magenta)
      const femPts = [];
      let sqErr = 0;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x0 = i / N;
          const x1 = (i + 1) / N;
          const y0 = j / N;
          const y1 = (j + 1) / N;
          const p00 = new THREE.Vector3((x0 - 0.5) * 4.2, exactFn(x0, y0) - 0.28, (y0 - 0.5) * 4.2);
          const p10 = new THREE.Vector3((x1 - 0.5) * 4.2, exactFn(x1, y0) - 0.28, (y0 - 0.5) * 4.2);
          const p01 = new THREE.Vector3((x0 - 0.5) * 4.2, exactFn(x0, y1) - 0.28, (y1 - 0.5) * 4.2);
          const p11 = new THREE.Vector3((x1 - 0.5) * 4.2, exactFn(x1, y1) - 0.28, (y1 - 0.5) * 4.2);
          femPts.push(p00, p10, p10, p11, p11, p00, p00, p01, p01, p11);

          const xm = (x0 + x1) * 0.5;
          const ym = (y0 + y1) * 0.5;
          const femMid = 0.5 * (exactFn(x0, y0) + exactFn(x1, y1));
          sqErr += (exactFn(xm, ym) - femMid) ** 2;
        }
      }
      const femMesh = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(femPts),
        new THREE.LineBasicMaterial({ color: '#ffd37a', transparent: true, opacity: 0.92 })
      );
      group.add(femMesh);

      const l2Err = Math.sqrt(sqErr / (N * N));
      return {
        update(t) {
          group.rotation.y = t * 0.14;
          return `P₁ Mesh: ${N}×${N} (${2 * N * N} triangles) | h = ${(1 / N).toFixed(3)} | Midpoint RMS interpolation error = ${l2Err.toFixed(4)}`;
        }
      };
    }
  },

  // 9. EULER-MARUYAMA AND ITO INTEGRAL APPROXIMATIONS
  {
    id: 'eulerIto',
    name: 'Euler–Maruyama & Itô Integral',
    shortName: 'Euler–Maruyama / Itô',
    equation: 'X_{n+1} = X_n + a(X_n)\\Delta t + b(X_n)\\Delta W_n,\\quad I_t = \\int_0^t g(s)\\,dW_s',
    description: 'Fine reference SDE path (cyan) vs coarser Euler–Maruyama discretization (amber) and cumulative Itô stochastic integral (magenta).',
    params: [
      { key: 'steps', label: 'Coarse Steps (N)', min: 12, max: 120, step: 6, value: 36 },
      { key: 'sigma', label: 'Diffusion (σ)', min: 0.15, max: 1.0, step: 0.05, value: 0.45 }
    ],
    create(group, params) {
      const fineN = Math.round(params.steps) * 8;
      const T = 1.0;
      const dtFine = T / fineN;
      const dW = Array.from({ length: fineN }, () => Math.sqrt(dtFine) * gaussian());

      let xFine = 1.0;
      let ito = 0;
      const finePts = [];
      const itoPts = [];
      const theta = 1.8;
      const mu = 0.2;

      for (let i = 0; i <= fineN; i++) {
        const s = i / fineN;
        const xCoord = (s - 0.5) * 4.8;
        finePts.push(new THREE.Vector3(xCoord, (xFine - 0.6) * 1.4, -0.5));
        itoPts.push(new THREE.Vector3(xCoord, ito * 1.6, 0.75));
        if (i < fineN) {
          const dw = dW[i];
          xFine += theta * (mu - xFine) * dtFine + params.sigma * dw;
          ito += Math.cos(Math.PI * s) * dw;
        }
      }

      const ratio = Math.max(1, Math.floor(fineN / params.steps));
      const coarseN = Math.floor(fineN / ratio);
      const dtCoarse = T / coarseN;
      let xCoarse = 1.0;
      const coarsePts = [];
      for (let k = 0; k <= coarseN; k++) {
        const s = k / coarseN;
        coarsePts.push(new THREE.Vector3((s - 0.5) * 4.8, (xCoarse - 0.6) * 1.4, -0.5));
        if (k < coarseN) {
          let dwSum = 0;
          for (let j = 0; j < ratio; j++) dwSum += dW[k * ratio + j] || 0;
          xCoarse += theta * (mu - xCoarse) * dtCoarse + params.sigma * dwSum;
        }
      }

      const fineGeo = new THREE.BufferGeometry().setFromPoints(finePts);
      const coarseGeo = new THREE.BufferGeometry().setFromPoints(coarsePts);
      const itoGeo = new THREE.BufferGeometry().setFromPoints(itoPts);
      group.add(
        new THREE.Line(fineGeo, new THREE.LineBasicMaterial({ color: '#4df0ff' })),
        new THREE.Line(coarseGeo, new THREE.LineBasicMaterial({ color: '#ffd37a' })),
        new THREE.Line(itoGeo, new THREE.LineBasicMaterial({ color: '#ff80d5' }))
      );

      const err = Math.abs(xFine - xCoarse);
      return {
        update(t) {
          const fCount = Math.min(finePts.length, Math.max(2, Math.floor((t * 60) % finePts.length) + 2));
          const cCount = Math.min(coarsePts.length, Math.max(2, Math.floor((fCount / finePts.length) * coarsePts.length)));
          fineGeo.setDrawRange(0, fCount);
          itoGeo.setDrawRange(0, fCount);
          coarseGeo.setDrawRange(0, cCount);
          return `Δt = ${dtCoarse.toFixed(4)} | Terminal |X_fine − X_EM| = ${err.toFixed(4)} | Itô I(1) = ${ito.toFixed(4)}`;
        }
      };
    }
  },

  // 10. LORENZ ATTRACTOR
  {
    id: 'lorenz',
    name: 'Lorenz Attractor',
    shortName: 'Lorenz Attractor',
    equation: '\\dot{x}=\\sigma(y-x),\\quad \\dot{y}=x(\\rho-z)-y,\\quad \\dot{z}=xy-\\beta z',
    description: 'Chaotic strange attractor integrated via RK2 with dual nearby initial conditions demonstrating sensitive dependence.',
    params: [
      { key: 'rho', label: 'Rayleigh (ρ)', min: 14, max: 36, step: 0.5, value: 28 },
      { key: 'sigma', label: 'Prandtl (σ)', min: 6, max: 16, step: 0.5, value: 10 }
    ],
    create(group, params) {
      const N = 3200;
      const dt = 0.007;
      const beta = 8 / 3;
      const integrate = (x0) => {
        let x = x0;
        let y = 0.1;
        let z = 0.1;
        const pts = [];
        for (let i = 0; i < N; i++) {
          pts.push(new THREE.Vector3(x * 0.095, (z - 25) * 0.095, y * 0.095));
          const dx = params.sigma * (y - x);
          const dy = x * (params.rho - z) - y;
          const dz = x * y - beta * z;
          x += dx * dt;
          y += dy * dt;
          z += dz * dt;
        }
        return pts;
      };

      const ptsA = integrate(0.1);
      const ptsB = integrate(0.105);

      const posA = new Float32Array(N * 3);
      const colA = new Float32Array(N * 3);
      const c1 = new THREE.Color('#42e8ff');
      const c2 = new THREE.Color('#ff79d2');
      ptsA.forEach((p, i) => {
        posA[i * 3] = p.x;
        posA[i * 3 + 1] = p.y;
        posA[i * 3 + 2] = p.z;
        const c = c1.clone().lerp(c2, i / (N - 1));
        colA[i * 3] = c.r;
        colA[i * 3 + 1] = c.g;
        colA[i * 3 + 2] = c.b;
      });
      const geoA = new THREE.BufferGeometry();
      geoA.setAttribute('position', new THREE.BufferAttribute(posA, 3));
      geoA.setAttribute('color', new THREE.BufferAttribute(colA, 3));

      const geoB = new THREE.BufferGeometry().setFromPoints(ptsB);
      group.add(
        new THREE.Line(geoA, new THREE.LineBasicMaterial({ vertexColors: true })),
        new THREE.Line(geoB, new THREE.LineBasicMaterial({ color: '#ffd37a', transparent: true, opacity: 0.45 }))
      );

      const dotA = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: '#4df0ff' }));
      const dotB = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffd37a' }));
      group.add(dotA, dotB);

      return {
        update(t) {
          const count = Math.min(N, Math.max(2, Math.floor((t * 240) % N) + 2));
          geoA.setDrawRange(0, count);
          geoB.setDrawRange(0, count);
          dotA.position.copy(ptsA[count - 1]);
          dotB.position.copy(ptsB[count - 1]);
          const sep = dotA.position.distanceTo(dotB.position) / 0.095;
          return `ρ = ${params.rho}, σ = ${params.sigma} | Step ${count}/${N} | Trajectory Divergence ‖Δx‖ = ${sep.toFixed(2)}`;
        }
      };
    }
  },

  // 11. FOURIER SERIES
  {
    id: 'fourier',
    name: 'Fourier Series',
    shortName: 'Fourier Series',
    equation: 'S_N(t) = \\sum_{k=1}^{N} b_k \\sin(k\\omega t),\\quad b_k^{\\text{sq}} = \\frac{4}{\\pi(2k-1)}',
    description: '3D rotating harmonic epicycles in the yz-plane projecting the truncated Fourier partial sum along the horizontal axis.',
    params: [
      { key: 'terms', label: 'Harmonics (N)', min: 1, max: 16, step: 1, value: 6 },
      { key: 'saw', label: 'Wave (0=Square, 1=Sawtooth)', min: 0, max: 1, step: 1, value: 0 }
    ],
    create(group, params) {
      const N = Math.round(params.terms);
      const isSaw = params.saw >= 0.5;
      const circleMeshes = [];
      const armPts = Array.from({ length: N + 1 }, () => new THREE.Vector3());
      const armGeo = new THREE.BufferGeometry().setFromPoints(armPts);
      const armLine = new THREE.Line(armGeo, new THREE.LineBasicMaterial({ color: '#ffd37a' }));
      group.add(armLine);

      for (let k = 0; k < N; k++) {
        const n = isSaw ? k + 1 : 2 * k + 1;
        const rad = isSaw ? 0.9 / n : 1.15 / n;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.012, 8, 40),
          new THREE.MeshBasicMaterial({ color: '#4df0ff', transparent: true, opacity: 0.45 })
        );
        ring.rotation.y = Math.PI / 2;
        group.add(ring);
        circleMeshes.push({ ring, n, rad });
      }

      const waveCount = 220;
      const wavePts = [];
      for (let i = 0; i < waveCount; i++) {
        wavePts.push(new THREE.Vector3(-0.3 + (i / waveCount) * 3.8, 0, 0));
      }
      const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePts);
      const waveLine = new THREE.Line(waveGeo, new THREE.LineBasicMaterial({ color: '#ff8be0' }));
      group.add(waveLine);

      const bridgeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      group.add(new THREE.Line(bridgeGeo, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })));

      return {
        update(t) {
          let y = 0;
          let z = 0;
          armPts[0].set(-1.65, 0, 0);
          circleMeshes.forEach((c, idx) => {
            c.ring.position.set(-1.65, y, z);
            const sign = isSaw && idx % 2 === 1 ? -1 : 1;
            const ang = c.n * t * 1.4;
            y += sign * c.rad * Math.sin(ang);
            z += sign * c.rad * Math.cos(ang);
            armPts[idx + 1].set(-1.65, y, z);
          });
          armGeo.setFromPoints(armPts);

          for (let i = 0; i < waveCount; i++) {
            const xOff = (i / waveCount) * 5.2;
            let wy = 0;
            circleMeshes.forEach((c, idx) => {
              const sign = isSaw && idx % 2 === 1 ? -1 : 1;
              wy += sign * c.rad * Math.sin(c.n * (t * 1.4 - xOff));
            });
            wavePts[i].set(-0.3 + (i / waveCount) * 3.8, wy, 0);
          }
          waveGeo.setFromPoints(wavePts);
          bridgeGeo.setFromPoints([armPts[N], wavePts[0]]);
          return `Harmonics N = ${N} | Waveform: ${isSaw ? 'Sawtooth' : 'Square'} | Instantaneous S_N(t) = ${y.toFixed(3)}`;
        }
      };
    }
  },

  // 12. TORUS AND MOBIUS STRIP
  {
    id: 'torusMobius',
    name: 'Torus & Möbius Strip',
    shortName: 'Torus / Möbius',
    equation: '\\text{Möbius: } \\mathbf{r}(u,v)=\\left(R+v\\cos\\tfrac{u}{2}\\right)(\\cos u,\\sin u,0)+\\left(0,0,v\\sin\\tfrac{u}{2}\\right)',
    description: 'Parametric orientable Torus and non-orientable single-sided Möbius strip rendered as glowing topological meshes.',
    params: [
      { key: 'isMobius', label: 'Surface (0=Torus, 1=Möbius)', min: 0, max: 1, step: 1, value: 1 },
      { key: 'minor', label: 'Minor Radius / Strip Width', min: 0.25, max: 0.95, step: 0.05, value: 0.6 }
    ],
    create(group, params) {
      const uSeg = 84;
      const vSeg = 22;
      const positions = [];
      const colors = [];
      const indices = [];
      const cA = new THREE.Color('#42f5ff');
      const cB = new THREE.Color('#c26bff');
      const R = 1.65;
      const r = params.minor;

      for (let i = 0; i <= uSeg; i++) {
        const u = (i / uSeg) * Math.PI * 2;
        const col = cA.clone().lerp(cB, 0.5 + 0.5 * Math.sin(u * 2));
        for (let j = 0; j <= vSeg; j++) {
          if (params.isMobius >= 0.5) {
            const v = (j / vSeg - 0.5) * r * 2.1;
            const x = (R + v * Math.cos(u * 0.5)) * Math.cos(u);
            const z = (R + v * Math.cos(u * 0.5)) * Math.sin(u);
            const y = v * Math.sin(u * 0.5);
            positions.push(x, y, z);
          } else {
            const v = (j / vSeg) * Math.PI * 2;
            const x = (R + r * Math.cos(v)) * Math.cos(u);
            const z = (R + r * Math.cos(v)) * Math.sin(u);
            const y = r * Math.sin(v);
            positions.push(x, y, z);
          }
          colors.push(col.r, col.g, col.b);
        }
      }
      for (let i = 0; i < uSeg; i++) {
        for (let j = 0; j < vSeg; j++) {
          const a = i * (vSeg + 1) + j;
          const b = (i + 1) * (vSeg + 1) + j;
          const d = i * (vSeg + 1) + j + 1;
          indices.push(a, b, a, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);

      const wire = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })
      );
      group.add(wire);

      return {
        update(t) {
          wire.rotation.y = t * 0.35;
          wire.rotation.x = 0.38 + Math.sin(t * 0.4) * 0.15;
          const kind = params.isMobius >= 0.5 ? 'Möbius Strip (χ = 0, non-orientable)' : 'Torus T² (χ = 0, orientable)';
          return `${kind} | R = ${R.toFixed(2)}, r = ${r.toFixed(2)}`;
        }
      };
    }
  },

  // 13. PLANAR POLYGON GEOMETRY
  {
    id: 'planarPolygon',
    name: 'Planar Polygon Geometry',
    shortName: 'Planar Polygons',
    equation: 'P^{(k+1)}_i = \\frac{1}{2}\\left(P^{(k)}_i + P^{(k)}_{i+1}\\right),\\quad \\lim_{k\\to\\infty} \\tilde{P}^{(k)} \\in \\mathcal{E}_n',
    description: 'M.Sc. thesis study: iterative midpoint polygon smoothing in Euclidean space converging toward affine-regular elliptic orbits.',
    params: [
      { key: 'sides', label: 'Vertices (n)', min: 4, max: 12, step: 1, value: 7 },
      { key: 'asym', label: 'Initial Asymmetry', min: 0.1, max: 0.85, step: 0.05, value: 0.5 }
    ],
    create(group, params) {
      const n = Math.round(params.sides);
      let verts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 1.9 * (1 + params.asym * Math.cos(2 * a + 0.5) + 0.4 * params.asym * Math.sin(3 * a));
        verts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }

      // Normalize centroid to origin and show 10 nested iteration layers in 3D
      const centroid = verts.reduce((acc, v) => acc.add(v), new THREE.Vector3()).divideScalar(n);
      verts = verts.map((v) => v.sub(centroid));

      const layers = [];
      let current = verts.map((v) => v.clone());
      const steps = 10;
      for (let k = 0; k < steps; k++) {
        const loop = [...current, current[0]];
        const col = new THREE.Color('#4df0ff').lerp(new THREE.Color('#ffd37a'), k / (steps - 1));
        const poly = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(loop),
          new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.9 })
        );
        poly.position.z = (k - (steps - 1) * 0.5) * 0.34;
        group.add(poly);
        layers.push(poly);

        // Next midpoint polygon rescaled so geometry remains crisp
        const next = current.map((v, idx) => v.clone().add(current[(idx + 1) % n]).multiplyScalar(0.5));
        const scaleBack = 1 / Math.cos(Math.PI / n);
        current = next.map((v) => v.multiplyScalar(Math.min(1.22, scaleBack)));
      }

      return {
        update(t) {
          group.rotation.y = Math.sin(t * 0.45) * 0.72;
          group.rotation.x = Math.cos(t * 0.3) * 0.18;
          return `n-gon (n = ${n}) | 10 normalized midpoint iterations | Illustrative normalized smoothing`;
        }
      };
    }
  },

  // 14. FIBONACCI SPIRAL
  {
    id: 'fibonacci',
    name: 'Fibonacci Spiral',
    shortName: 'Fibonacci Spiral',
    equation: '\\varphi = \\frac{1+\\sqrt{5}}{2},\\quad \\theta_n = n \\cdot \\frac{2\\pi}{\\varphi^2},\\quad r_n = c\\sqrt{n}',
    description: 'Golden-angle Vogel phyllotaxis floret distribution paired with a 3D golden logarithmic spiral.',
    params: [
      { key: 'count', label: 'Floret Points (N)', min: 80, max: 600, step: 20, value: 360 },
      { key: 'angleOffset', label: 'Angle Perturbation (°)', min: -3.0, max: 3.0, step: 0.1, value: 0.0 }
    ],
    create(group, params) {
      const N = Math.round(params.count);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5)) + (params.angleOffset * Math.PI) / 180;
      const pts = new Float32Array(N * 3);
      const cols = new Float32Array(N * 3);
      const cA = new THREE.Color('#ffd37a');
      const cB = new THREE.Color('#4df0ff');

      for (let i = 0; i < N; i++) {
        const r = 0.13 * Math.sqrt(i);
        const th = i * goldenAngle;
        pts[i * 3] = r * Math.cos(th);
        pts[i * 3 + 1] = Math.sin(i * 0.05) * 0.18 + (i / N - 0.5) * 0.65;
        pts[i * 3 + 2] = r * Math.sin(th);
        const c = cA.clone().lerp(cB, i / N);
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const cloud = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.085, vertexColors: true }));
      group.add(cloud);

      // Smooth logarithmic golden spiral curve
      const curvePts = [];
      const phi = (1 + Math.sqrt(5)) / 2;
      const b = Math.log(phi) / (Math.PI * 0.5);
      for (let i = 0; i <= 260; i++) {
        const th = (i / 260) * Math.PI * 5.2;
        const r = 0.075 * Math.exp(b * th * 0.65);
        curvePts.push(new THREE.Vector3(r * Math.cos(th), (i / 260 - 0.5) * 0.7, r * Math.sin(th)));
      }
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curvePts),
          new THREE.LineBasicMaterial({ color: '#ffd37a', transparent: true, opacity: 0.85 })
        )
      );

      return {
        update(t) {
          group.rotation.y = t * 0.25;
          const deg = (goldenAngle * 180) / Math.PI;
          return `Divergence θ = ${deg.toFixed(3)}° | φ = 1.618034 | Florets N = ${N}`;
        }
      };
    }
  }
];
