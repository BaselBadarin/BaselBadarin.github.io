import katex from 'katex';
import { ACADEMIC_CONTENT, PORTAL_CONFIGS } from '../data/academicContent.js';

function renderMath(tex) {
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: false });
  } catch {
    return tex;
  }
}

/**
 * Manages the holographic chamber overlays, poster modal, hover tooltips,
 * navigation pills, and the 14-model Math Lab control drawer.
 */
export function createOverlayManager(simLab, actions) {
  const navPills = Array.from(document.querySelectorAll('.nav-pill[data-chamber]'));
  const chamberOverlay = document.getElementById('chamber-overlay');
  const chamberKicker = document.getElementById('chamber-kicker');
  const chamberBody = document.getElementById('chamber-body');
  const chamberClose = document.getElementById('chamber-close');

  const mathlabOverlay = document.getElementById('mathlab-overlay');
  const mathlabClose = document.getElementById('mathlab-close');
  const simSelect = document.getElementById('sim-select');
  const simQuickPills = document.getElementById('sim-quick-pills');
  const simEquation = document.getElementById('sim-equation');
  const simParams = document.getElementById('sim-params');
  const simReadout = document.getElementById('sim-readout');
  const simDesc = document.getElementById('sim-desc');
  const simPlay = document.getElementById('sim-play');
  const simReset = document.getElementById('sim-reset');
  const simCamReset = document.getElementById('sim-cam-reset');

  const tooltip = document.getElementById('portal-tooltip');
  const posterModal = document.getElementById('poster-modal');
  const posterClose = document.getElementById('poster-close');

  const tools = document.createElement('section');
  tools.className = 'lab-tools-v24';
  tools.innerHTML = `<h3>Experiment recorder</h3><p>Live sampled readout; display time, not necessarily physical time.</p><div class="lab-actions"><button type="button" class="ctrl-btn" data-action="step">Step 1/30 s</button><button type="button" class="ctrl-btn" data-action="csv">Export CSV</button><button type="button" class="ctrl-btn" data-action="clear">Clear log</button></div><canvas width="600" height="180" aria-label="First selected numeric readout over display time"></canvas><small class="lab-metric"></small>`;
  simReadout.after(tools);
  const legend=document.createElement('div');legend.className='objective-legend';legend.hidden=true;simEquation.after(legend);
  function refreshLegend(){const r=simLab.getRange();legend.hidden=!r; if(r)legend.innerHTML=`<small>Objective value f (sampled domain)</small><div class="objective-ramp"></div><div class="objective-values"><span>${r[0].toFixed(3)}</span><span>${r[1].toFixed(3)}</span></div>`;}
  const focus=document.createElement('button');focus.className='ctrl-btn lab-focus-toggle';focus.textContent='Fullscreen simulation';focus.setAttribute('aria-label','Toggle fullscreen simulation');focus.onclick=()=>{actions.onFocus();};document.body.append(focus);
  const chart = tools.querySelector('canvas');
  const ctx = chart.getContext('2d');
  const metric = tools.querySelector('.lab-metric');
  let records = [], lastSample = -Infinity;
  const metrics = {brownian3d:/‖Xₜ‖ = ([\d.eE+-]+)/,swellingSoil:/Illustrative squared envelope = ([\d.eE+-]+)/,heatWave:/Peak Amplitude = ([\d.eE+-]+)/,seiqrd:/I: ([\d.eE+-]+)/,newton:/\|eₙ\| = ([\d.eE+-]+)/,gradientDescent:/f\(x,y\) = ([\d.eE+-]+)/,dcaBdca:/DCA f = ([\d.eE+-]+)/,galerkin:/Midpoint RMS interpolation error = ([\d.eE+-]+)/,eulerIto:/Itô I\(1\) = ([\d.eE+-]+)/,lorenz:/‖Δx‖ = ([\d.eE+-]+)/,fourier:/S_N\(t\) = ([\d.eE+-]+)/};
  function drawLog(){
    ctx.clearRect(0,0,600,180); ctx.fillStyle='#081426';ctx.fillRect(0,0,600,180);
    const pts=records.filter(r=>Number.isFinite(r.value));
    if(!pts.length){metric.textContent='No varying numeric metric for this model; text readouts can still be exported.';return;}
    const lo=Math.min(...pts.map(r=>r.value)), hi=Math.max(...pts.map(r=>r.value));
    const t0=pts[0].time, t1=pts.at(-1).time;
    ctx.strokeStyle='#58eaff';ctx.lineWidth=2;ctx.beginPath();pts.forEach((r,i)=>{const x=12+576*(r.time-t0)/Math.max(.001,t1-t0), y=168-150*(r.value-lo)/Math.max(1e-12,hi-lo);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
    metric.textContent=`Range ${lo.toPrecision(4)} to ${hi.toPrecision(4)} | ${records.length} samples`;
  }
  function clearLog(){records=[];lastSample=-Infinity;drawLog();}
  tools.querySelector('[data-action=step]').onclick=()=>actions.onStep();
  tools.querySelector('[data-action=clear]').onclick=clearLog;
  tools.querySelector('[data-action=csv]').onclick=()=>{
    const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    const csv=['model,display_time,metric,readout,parameters',...records.map(r=>[r.model,r.time,r.value,r.text,r.params].map(quote).join(','))].join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='openmathlab-experiment.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  // Populate Math Lab model dropdown & quick pills
  simLab.models.forEach((m, idx) => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = `${idx + 1}. ${m.name}`;
    simSelect.appendChild(opt);

    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'sim-pill';
    pill.dataset.modelId = m.id;
    pill.textContent = m.shortName;
    pill.onclick = () => activateSimModel(m.id);
    simQuickPills.appendChild(pill);
  });

  function activateSimModel(modelId) {
    const { model, params } = simLab.selectModel(modelId);
    clearLog();
    refreshLegend();
    simSelect.value = model.id;
    Array.from(simQuickPills.children).forEach((el) => {
      el.classList.toggle('active', el.dataset.modelId === model.id);
    });

    simEquation.innerHTML = renderMath(model.equation);
    simDesc.textContent = model.description;

    simParams.innerHTML = '';
    model.params.forEach((p) => {
      const row = document.createElement('label');
      row.className = 'param-row';
      const head = document.createElement('div');
      head.className = 'param-head';
      const span = document.createElement('span');
      span.textContent = p.label;
      const out = document.createElement('output');
      out.textContent = Number(params[p.key]).toFixed(p.step < 1 ? 2 : 0);
      head.append(span, out);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(p.min);
      input.max = String(p.max);
      input.step = String(p.step);
      input.value = String(params[p.key]);
      input.oninput = () => {
        out.textContent = Number(input.value).toFixed(p.step < 1 ? 2 : 0);
        simLab.setParam(p.key, input.value);
        refreshLegend();
        clearLog();
      };

      row.append(head, input);
      simParams.appendChild(row);
    });
  }

  simSelect.onchange = () => activateSimModel(simSelect.value);
  simReset.onclick = () => {simLab.resetSimulation();clearLog();};
  simCamReset.onclick = () => actions.onResetView();
  simPlay.onclick = () => actions.onTogglePlay();

  function buildChamberHTML(id) {
    const c = ACADEMIC_CONTENT;
    if (id === 'about') {
      return `
        <div class="profile-hero">
          <img class="chamber-portrait" src="${c.profile.portrait}" alt="${c.profile.portraitAlt}">
          <div>
            <div class="eyebrow">${c.profile.subtitle}</div>
            <h2>${c.profile.name}</h2>
            <p class="arabic-name" lang="ar" dir="rtl">${c.profile.arabicName}</p>
            <p class="lead">${c.profile.role}.</p>
          </div>
        </div>
        <div class="chamber-card">
          <h3>About</h3>
          <p>${c.profile.aboutText}</p>
        </div>
        <div class="chamber-card">
          <h3>Academic Collaboration</h3>
          ${c.profile.collaboration.map((line) => `<p>${line}</p>`).join('')}
        </div>
      `;
    }

    if (id === 'education') {
      return `
        <h2>Education</h2>
        <div class="stack">
          ${c.education
            .map(
              (ed) => `
            <article class="chamber-card">
              <h3>${ed.degree}</h3>
              <p class="accent-line">${ed.institution} · ${ed.period}</p>
              <p>${ed.detail}</p>
            </article>
          `
            )
            .join('')}
        </div>
        <div class="chamber-actions">
          <button type="button" class="ctrl-btn primary" data-open-sim="planarPolygon">Explore M.Sc. Planar Polygon Simulation →</button>
        </div>
      `;
    }

    if (id === 'research') {
      const r = c.research;
      return `
        <h2>Research Interests</h2>
        <div class="mini-grid">
          ${r.interests
            .map(
              (item) => `
            <article class="chamber-card">
              <h3>${item.title}</h3>
              <p>${item.text}</p>
            </article>
          `
            )
            .join('')}
        </div>
        <h2 style="margin-top:20px">Selected Computational Topics</h2>
        <div class="mini-grid">
          ${r.topics
            .map(
              (t) => `
            <article class="chamber-card">
              <h3>${t.title}</h3>
              <p>${t.text}</p>
            </article>
          `
            )
            .join('')}
        </div>
        <p class="muted-note">${r.topicsDisclaimer}</p>
        <h2 style="margin-top:20px">Research &amp; Academic Activities</h2>
        ${r.activities
          .map(
            (act) => `
          <article class="chamber-card">
            <h3>${act.title}</h3>
            <p>${act.text}</p>
            ${
              act.image
                ? `<button type="button" class="poster-thumb-btn" id="open-poster-btn" title="Click to enlarge research poster">
                    <img class="chamber-poster" src="${act.image}" alt="${act.imageAlt}">
                    <span class="poster-zoom-hint">Click to enlarge poster</span>
                  </button>`
                : ''
            }
          </article>
        `
          )
          .join('')}
        <div class="chamber-actions">
          <button type="button" class="ctrl-btn primary" data-open-sim="swellingSoil">Launch Swelling Soil Lab →</button>
          <button type="button" class="ctrl-btn" data-open-sim="seiqrd">Launch SEIQRD Lab →</button>
        </div>
        <p class="muted-note">${r.publicationsNote}</p>
      `;
    }

    if (id === 'openmathlab') {
      const o = c.openMathLab;
      return `
        <h2>${o.title}</h2>
        <article class="chamber-card">
          <p>${o.description}</p>
          <p class="accent-line">${o.releaseLabel} · ${o.license}</p>
          <div class="link-pills">
            <a href="${o.repoUrl}" target="_blank" rel="noopener noreferrer">Explore GitHub Repository →</a>
            <a href="${o.releaseUrl}" target="_blank" rel="noopener noreferrer">Release v0.1.0</a>
            <a href="${o.examplesUrl}" target="_blank" rel="noopener noreferrer">Python Examples</a>
            <a href="${o.notebooksUrl}" target="_blank" rel="noopener noreferrer">Jupyter Notebooks</a>
          </div>
        </article>
        <div class="chamber-actions">
          <button type="button" class="ctrl-btn primary" data-open-sim="dcaBdca">Launch DCA / BDCA Simulation →</button>
          <button type="button" class="ctrl-btn" data-open-sim="galerkin">Launch Galerkin FEM →</button>
        </div>
      `;
    }

    if (id === 'teaching') {
      const t = c.teaching;
      return `
        <h2>${t.title}</h2>
        <article class="chamber-card">
          <p>${t.description}</p>
          <div class="link-pills">
            <button type="button" class="ctrl-btn primary" id="teaching-open-lab">Interactive Demonstrations →</button>
            <a href="${t.examplesUrl}" target="_blank" rel="noopener noreferrer">Python Examples</a>
            <a href="${t.notebooksUrl}" target="_blank" rel="noopener noreferrer">Jupyter Notebooks</a>
          </div>
        </article>
      `;
    }

    if (id === 'contact') {
      return `
        <h2>Contact</h2>
        <article class="chamber-card">
          <p>Email: <a href="mailto:${c.contact.email}">${c.contact.email}</a></p>
          <p>Academic and open-source inquiries: <a href="${c.contact.githubUrl}" target="_blank" rel="noopener noreferrer">${c.contact.githubLabel}</a>.</p>
          <p class="muted-note" style="margin-top:14px">Husameddin Badarin / Academic portfolio · <a href="${c.contact.githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a></p>
        </article>
      `;
    }

    return '';
  }

  function showPortalTooltip(cfg, x, y) {
    if (!cfg) {
      tooltip.classList.add('hidden');
      return;
    }
    tooltip.innerHTML = `<strong>${cfg.label}</strong><span>${cfg.subtitle}</span>`;
    tooltip.style.left = `${Math.min(window.innerWidth - 250, x + 18)}px`;
    tooltip.style.top = `${Math.min(window.innerHeight - 90, y + 18)}px`;
    tooltip.classList.remove('hidden');
  }

  function setActiveDestination(destId) {
    navPills.forEach((pill) => {
      const current = pill.dataset.chamber === destId;
      pill.classList.toggle('active', current);
      if (current) {
        pill.setAttribute('aria-current', 'page');
        const nav = pill.parentElement;
        nav.scrollTo({ left: pill.offsetLeft - (nav.clientWidth - pill.offsetWidth) / 2 });
      } else pill.removeAttribute('aria-current');
    });

    if (destId === 'hub') {
      const focusWasInPanel = chamberOverlay.contains(document.activeElement) || mathlabOverlay.contains(document.activeElement);
      chamberOverlay.classList.add('hidden');
      mathlabOverlay.classList.add('hidden');
      if (focusWasInPanel) navPills.find((p) => p.dataset.chamber === 'hub')?.focus({ preventScroll: true });
      return;
    }

    if (destId === 'mathlab') {
      chamberOverlay.classList.add('hidden');
      mathlabOverlay.classList.remove('hidden');
      activateSimModel(simLab.getCurrentModel().id);
      mathlabOverlay.scrollTop = 0;
      mathlabOverlay.focus({ preventScroll: true });
      return;
    }

    mathlabOverlay.classList.add('hidden');
    const cfg = PORTAL_CONFIGS.find((p) => p.id === destId);
    chamberKicker.textContent = cfg ? cfg.kicker : 'CHAMBER';
    chamberBody.innerHTML = buildChamberHTML(destId);
    chamberOverlay.classList.remove('hidden');
    chamberOverlay.scrollTop = 0;
    chamberOverlay.focus({ preventScroll: true });

    // Bind interactive jump buttons inside chambers
    chamberBody.querySelectorAll('[data-open-sim]').forEach((btn) => {
      btn.onclick = () => actions.onOpenSimulation(btn.dataset.openSim);
    });
    const teachBtn = document.getElementById('teaching-open-lab');
    if (teachBtn) {
      teachBtn.onclick = () => actions.onOpenSimulation('newton');
    }
    const posterBtn = document.getElementById('open-poster-btn');
    if (posterBtn) {
      posterBtn.onclick = openPoster;
    }
  }

  chamberClose.onclick = () => actions.onReturnHome();
  mathlabClose.onclick = () => actions.onReturnHome();
  let posterOpener = null;
  function openPoster() {
    posterOpener = document.activeElement;
    posterModal.classList.remove('hidden');
    posterClose.focus();
  }
  function closePoster() {
    posterModal.classList.add('hidden');
    posterOpener?.focus({ preventScroll: true });
  }
  posterClose.onclick = closePoster;
  posterModal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePoster();
    if (e.key === 'Tab') e.preventDefault(); // Close is the only control in the dialog
  });
  posterModal.onclick = (e) => {
    if (e.target === posterModal) closePoster();
  };

  function updateSimReadout(text) {
    if (text && !mathlabOverlay.classList.contains('hidden')) {
      simReadout.textContent = text;
      const time=simLab.getTime();
      if(time<lastSample) clearLog();
      if(time-lastSample>=0.03){
        const model=simLab.getCurrentModel().id;
        const match=metrics[model]?.exec(text);
        records.push({model,time,value:match?Number(match[1]):null,text,params:JSON.stringify(simLab.getCurrentParams())});
        if(records.length>1200)records.shift();lastSample=time;drawLog();
      }
    }
  }

  function syncPlayState(isPlaying) {
    simPlay.textContent = isPlaying ? 'Pause' : 'Play';
  }

  return {
    setActiveDestination,
    activateSimModel,
    showPortalTooltip,
    updateSimReadout,
    syncPlayState
  };
}
