// ============================================================================
// APEX TRAINING ENGINE - BLOOD PRESSURE, VITALS & APPOINTMENT VIEW MODULE
// Load in index.html right after plan-generator.js: <script src="bp-vitals.js"></script>
// Features:
//   - Timestamped BP & Pulse logging (Position, Side, Location, Context, Note)
//   - Sticky last-used defaults for <5s repeat entry
//   - Collapsible Check-in quick logger + Analytics "Vitals" Appointment View
//   - 7d / 30d / 90d averages, AM vs PM split, Seated+Arm filter, Sitting Auto-Avg
//   - Side-by-side Bodyweight snapshot from dayLogs + Dual-Line SVG Trend Chart
//   - 1-tap Copy Checkup Report & CSV Export
// ============================================================================

(function() {
  if (window._apexBpVitalsLoaded) return;
  window._apexBpVitalsLoaded = true;

  const PREFS_KEY = 'apex_bp_prefs';
  const POSITIONS = ['Seated', 'Standing', 'Upright', 'Reclined'];
  const SIDES = ['Left', 'Right'];
  const LOCATIONS = ['Upper Arm', 'Wrist'];
  const CONTEXTS = ['Morning', 'Evening', 'Rested', 'Post-Workout'];

  const ic = (name, cls = 'w-3.5 h-3.5') => (typeof window.apexIcon === 'function' ? window.apexIcon(name, cls) : '');
  const showToast = (msg) => (typeof window.apexCore?.showToast === 'function' ? window.apexCore.showToast(msg) : console.log(msg));
  const persist = () => (typeof window.persist === 'function' ? window.persist() : null);

  function triggerSync() {
    const h = window.apexActionHelpers || {};
    if (typeof h.triggerCloudSync === 'function') h.triggerCloudSync(1500);
    else if (typeof window.pushToCloud === 'function') window.pushToCloud(false);
  }

  function loadPrefs() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PREFS_KEY) : null;
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === 'object') return p;
      }
    } catch (_) {}
    return {};
  }

  const savedPrefs = loadPrefs();
  const uiState = {
    checkinOpen: false,
    analyticsFormOpen: false,
    standardizedOnly: Boolean(savedPrefs.standardizedOnly),
    sys: '',
    dia: '',
    hr: '',
    date: '',
    time: '',
    position: POSITIONS.includes(savedPrefs.position) ? savedPrefs.position : 'Seated',
    side: SIDES.includes(savedPrefs.side) ? savedPrefs.side : 'Left',
    location: LOCATIONS.includes(savedPrefs.location) ? savedPrefs.location : 'Upper Arm',
    context: CONTEXTS.includes(savedPrefs.context) ? savedPrefs.context : 'Morning',
    note: '',
    editingId: null
  };

  function savePrefs() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PREFS_KEY, JSON.stringify({
          position: uiState.position,
          side: uiState.side,
          location: uiState.location,
          context: uiState.context,
          standardizedOnly: uiState.standardizedOnly
        }));
      }
    } catch (_) {}
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getTodayIso() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function getDefaultBpDate(prefix = 'bp') {
    if (prefix === 'checkin-bp') {
      const st = window.state || {};
      const y = Number(st.year);
      const m = Number(st.month);
      const d = Number(st.selectedDay);
      if (Number.isFinite(y) && y > 2000 && Number.isFinite(m) && m >= 0 && m <= 11 && Number.isFinite(d) && d >= 1 && d <= 31) {
        return `${y}-${pad2(m + 1)}-${pad2(d)}`;
      }
    }
    return getTodayIso();
  }

  function getDefaultBpTime() {
    const now = new Date();
    return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  }

  function dateAndTimeToTs(dateStr, timeStr) {
    const d = String(dateStr || '').trim() || getTodayIso();
    const t = String(timeStr || '').trim() || '12:00';
    const dt = new Date(`${d}T${t}:00`);
    return Number.isNaN(dt.getTime()) ? Date.now() : dt.getTime();
  }

  function getLogs() {
    const state = window.state || {};
    if (!Array.isArray(state.bpLogs)) state.bpLogs = [];
    return state.bpLogs;
  }

  function classifyAha(sys, dia) {
    const s = Number(sys) || 0;
    const d = Number(dia) || 0;
    if (s >= 180 || d >= 120) return { label: 'Crisis', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/60' };
    if (s >= 140 || d >= 90) return { label: 'Stage 2', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/50' };
    if ((s >= 130 && s <= 139) || (d >= 80 && d <= 89)) return { label: 'Stage 1', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/50' };
    if (s >= 120 && s <= 129 && d < 80) return { label: 'Elevated', cls: 'bg-amber-500/15 text-amber-200 border-amber-500/40' };
    return { label: 'Normal', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' };
  }

  function isStandardized(entry) {
    return entry && entry.position === 'Seated' && entry.location === 'Upper Arm';
  }

  function computeAverage(entries) {
    if (!entries.length) return null;
    let sSum = 0;
    let dSum = 0;
    let hrSum = 0;
    let hrCount = 0;
    entries.forEach(e => {
      sSum += Number(e.sys) || 0;
      dSum += Number(e.dia) || 0;
      const h = Number(e.hr) || 0;
      if (h > 0) { hrSum += h; hrCount++; }
    });
    const sys = Math.round(sSum / entries.length);
    const dia = Math.round(dSum / entries.length);
    const hr = hrCount > 0 ? Math.round(hrSum / hrCount) : null;
    return { sys, dia, hr, count: entries.length, aha: classifyAha(sys, dia) };
  }

  function getBodyweightSnapshot() {
    const state = window.state || {};
    const logs = state.dayLogs || {};
    const now = Date.now();
    const entries = Object.keys(logs)
      .filter(k => logs[k] && Number(logs[k].weight) > 0)
      .map(k => {
        const ts = new Date(`${k}T12:00:00`).getTime();
        return { date: k, ts: Number.isNaN(ts) ? 0 : ts, weight: Number(logs[k].weight) };
      })
      .filter(e => e.ts > 0)
      .sort((a, b) => b.ts - a.ts);

    if (!entries.length) return null;
    const latest = entries[0];
    const last30 = entries.filter(e => e.ts >= now - (30 * 86400000));
    const avg30 = last30.length
      ? Math.round((last30.reduce((sum, e) => sum + e.weight, 0) / last30.length) * 10) / 10
      : latest.weight;

    const findNearestBefore = (daysAgo) => {
      const target = now - (daysAgo * 86400000);
      let best = null;
      let bestDiff = Infinity;
      entries.forEach(e => {
        const diff = Math.abs(e.ts - target);
        if (diff <= 10 * 86400000 && diff < bestDiff) {
          best = e;
          bestDiff = diff;
        }
      });
      return best;
    };

    const ref30 = findNearestBefore(30) || (last30.length >= 2 ? last30[last30.length - 1] : null);
    const ref90 = findNearestBefore(90);
    const delta30 = ref30 ? Math.round((latest.weight - ref30.weight) * 10) / 10 : null;
    const delta90 = ref90 ? Math.round((latest.weight - ref90.weight) * 10) / 10 : null;

    return { latest, avg30, delta30, delta90, count30: last30.length };
  }

  function getNearestBwForDate(dateKey) {
    const state = window.state || {};
    const logs = state.dayLogs || {};
    if (logs[dateKey] && Number(logs[dateKey].weight) > 0) return Number(logs[dateKey].weight);
    const targetTs = new Date(`${dateKey}T12:00:00`).getTime();
    if (Number.isNaN(targetTs)) return null;
    let best = null;
    let bestDiff = Infinity;
    Object.keys(logs).forEach(k => {
      const w = Number(logs[k]?.weight) || 0;
      if (w <= 0) return;
      const ts = new Date(`${k}T12:00:00`).getTime();
      if (Number.isNaN(ts)) return;
      const diff = Math.abs(ts - targetTs);
      if (diff <= 7 * 86400000 && diff < bestDiff) {
        best = w;
        bestDiff = diff;
      }
    });
    return best;
  }

  function groupSittingAverages(sortedDesc) {
    // Annotates clusters of 2+ readings logged within 10 minutes of each other
    const sittingMap = {};
    let i = 0;
    while (i < sortedDesc.length) {
      const cluster = [sortedDesc[i]];
      let j = i + 1;
      while (j < sortedDesc.length) {
        const gap = Math.abs((cluster[cluster.length - 1].ts || 0) - (sortedDesc[j].ts || 0));
        if (gap <= 10 * 60 * 1000) {
          cluster.push(sortedDesc[j]);
          j++;
        } else {
          break;
        }
      }
      if (cluster.length >= 2) {
        const avg = computeAverage(cluster);
        sittingMap[cluster[0].id] = { count: cluster.length, sys: avg.sys, dia: avg.dia, hr: avg.hr };
      }
      i = j;
    }
    return sittingMap;
  }

  function renderDualLineChartSvg(entriesAsc) {
    if (!entriesAsc || entriesAsc.length < 2) {
      return `<div class="text-center text-[10px] text-slate-500 py-6 bg-input/40 rounded-2xl border border-sub/50">Log at least 2 readings in this window to render the SYS / DIA trend chart</div>`;
    }
    const W = 320;
    const H = 136;
    const padL = 28;
    const padR = 10;
    const padT = 12;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allVals = [];
    entriesAsc.forEach(e => { allVals.push(Number(e.sys) || 120, Number(e.dia) || 80); });
    allVals.push(120, 80);
    const minY = Math.max(40, Math.floor((Math.min(...allVals) - 8) / 10) * 10);
    const maxY = Math.min(220, Math.ceil((Math.max(...allVals) + 8) / 10) * 10);
    const spanY = Math.max(20, maxY - minY);

    const xOf = (idx) => padL + (entriesAsc.length === 1 ? plotW / 2 : (idx / (entriesAsc.length - 1)) * plotW);
    const yOf = (val) => padT + ((maxY - val) / spanY) * plotH;

    const sysPts = entriesAsc.map((e, i) => `${xOf(i).toFixed(1)},${yOf(e.sys).toFixed(1)}`).join(' ');
    const diaPts = entriesAsc.map((e, i) => `${xOf(i).toFixed(1)},${yOf(e.dia).toFixed(1)}`).join(' ');

    const y120 = yOf(120).toFixed(1);
    const y80 = yOf(80).toFixed(1);
    const firstLbl = (entriesAsc[0].date || '').slice(5);
    const lastLbl = (entriesAsc[entriesAsc.length - 1].date || '').slice(5);

    return `
      <div class="bg-input/50 p-2 rounded-2xl border border-sub">
        <div class="flex items-center justify-between text-[9.5px] text-slate-400 px-1 mb-1">
          <span class="font-bold uppercase">SYS / DIA Trajectory (${entriesAsc.length} readings)</span>
          <span class="flex items-center gap-2">
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-accent"></span>SYS</span>
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-slate-300"></span>DIA</span>
          </span>
        </div>
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-36 overflow-visible">
          <line x1="${padL}" y1="${y120}" x2="${W - padR}" y2="${y120}" stroke="rgba(148,163,184,0.35)" stroke-dasharray="3 3" stroke-width="1"/>
          <text x="2" y="${Number(y120) + 3}" fill="#94a3b8" font-size="8" font-family="monospace">120</text>
          <line x1="${padL}" y1="${y80}" x2="${W - padR}" y2="${y80}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="3 3" stroke-width="1"/>
          <text x="5" y="${Number(y80) + 3}" fill="#94a3b8" font-size="8" font-family="monospace">80</text>
          <polyline fill="none" stroke="var(--accent-primary, #38bdf8)" stroke-width="2" points="${sysPts}" stroke-linecap="round" stroke-linejoin="round"/>
          <polyline fill="none" stroke="#cbd5e1" stroke-width="1.75" points="${diaPts}" stroke-linecap="round" stroke-linejoin="round"/>
          ${entriesAsc.map((e, i) => `
            <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(e.sys).toFixed(1)}" r="2.6" fill="var(--accent-primary, #38bdf8)"/>
            <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(e.dia).toFixed(1)}" r="2.2" fill="#cbd5e1"/>
          `).join('')}
          <text x="${padL}" y="${H - 4}" fill="#64748b" font-size="8" font-family="monospace">${firstLbl}</text>
          <text x="${W - padR}" y="${H - 4}" text-anchor="end" fill="#64748b" font-size="8" font-family="monospace">${lastLbl}</text>
        </svg>
      </div>
    `;
  }

  function renderBpFormHtml(prefix = 'bp') {
    const dateVal = uiState.date || getDefaultBpDate(prefix);
    const timeVal = uiState.time || getDefaultBpTime();
    return `
      <div class="space-y-2.5 font-mono text-xs">
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="text-[9.5px] text-slate-400 uppercase font-bold block mb-0.5">Date</label>
            <input type="date" id="${prefix}-date" value="${escHtml(dateVal)}"
              onchange="appActions.setBpField('date', this.value)"
              class="w-full bg-card-sub border border-sub rounded-xl px-2 py-1.5 text-slate-200 font-bold text-[11px] focus:outline-none">
          </div>
          <div>
            <label class="text-[9.5px] text-slate-400 uppercase font-bold block mb-0.5">Time</label>
            <input type="time" id="${prefix}-time" value="${escHtml(timeVal)}"
              onchange="appActions.setBpField('time', this.value)"
              class="w-full bg-card-sub border border-sub rounded-xl px-2 py-1.5 text-slate-200 font-bold text-[11px] focus:outline-none">
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div>
            <label class="text-[9.5px] text-slate-400 uppercase font-bold block mb-0.5">Systolic</label>
            <input type="number" inputmode="numeric" id="${prefix}-sys" value="${escHtml(uiState.sys)}" placeholder="120" min="60" max="260"
              oninput="appActions.setBpField('sys', this.value)"
              class="w-full bg-card-sub border border-sub rounded-xl px-2.5 py-2 text-center text-white font-bold text-sm focus:outline-none">
          </div>
          <div>
            <label class="text-[9.5px] text-slate-400 uppercase font-bold block mb-0.5">Diastolic</label>
            <input type="number" inputmode="numeric" id="${prefix}-dia" value="${escHtml(uiState.dia)}" placeholder="78" min="30" max="160"
              oninput="appActions.setBpField('dia', this.value)"
              class="w-full bg-card-sub border border-sub rounded-xl px-2.5 py-2 text-center text-white font-bold text-sm focus:outline-none">
          </div>
          <div>
            <label class="text-[9.5px] text-slate-400 uppercase font-bold block mb-0.5">Pulse (Opt)</label>
            <input type="number" inputmode="numeric" id="${prefix}-hr" value="${escHtml(uiState.hr)}" placeholder="62" min="30" max="220"
              oninput="appActions.setBpField('hr', this.value)"
              class="w-full bg-card-sub border border-sub rounded-xl px-2.5 py-2 text-center text-slate-200 font-bold text-sm focus:outline-none">
          </div>
        </div>

        <div class="space-y-1.5">
          <div>
            <div class="text-[9px] text-slate-400 uppercase font-bold mb-1">Position</div>
            <div class="grid grid-cols-4 gap-1">
              ${POSITIONS.map(p => `
                <button type="button" onclick="appActions.setBpChip('position', '${p}')"
                  class="py-1.5 rounded-lg border text-[10px] font-bold tactile ${uiState.position === p ? 'bg-accent text-black border-accent shadow-sm' : 'bg-card-sub text-slate-300 border-sub'}">${p}</button>
              `).join('')}
            </div>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div>
              <div class="text-[9px] text-slate-400 uppercase font-bold mb-1">Side</div>
              <div class="grid grid-cols-2 gap-1">
                ${SIDES.map(s => `
                  <button type="button" onclick="appActions.setBpChip('side', '${s}')"
                    class="py-1.5 rounded-lg border text-[10px] font-bold tactile ${uiState.side === s ? 'bg-accent text-black border-accent shadow-sm' : 'bg-card-sub text-slate-300 border-sub'}">${s}</button>
                `).join('')}
              </div>
            </div>
            <div>
              <div class="text-[9px] text-slate-400 uppercase font-bold mb-1">Cuff Location</div>
              <div class="grid grid-cols-2 gap-1">
                ${LOCATIONS.map(l => `
                  <button type="button" onclick="appActions.setBpChip('location', '${l}')"
                    class="py-1.5 rounded-lg border text-[10px] font-bold tactile ${uiState.location === l ? 'bg-accent text-black border-accent shadow-sm' : 'bg-card-sub text-slate-300 border-sub'}">${l === 'Upper Arm' ? 'Arm' : l}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div>
            <div class="text-[9px] text-slate-400 uppercase font-bold mb-1">Context</div>
            <div class="grid grid-cols-4 gap-1">
              ${CONTEXTS.map(c => `
                <button type="button" onclick="appActions.setBpChip('context', '${c}')"
                  class="py-1.5 rounded-lg border text-[10px] font-bold tactile ${uiState.context === c ? 'bg-accent text-black border-accent shadow-sm' : 'bg-card-sub text-slate-300 border-sub'}">${c === 'Post-Workout' ? 'Post-WO' : c}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <input type="text" id="${prefix}-note" value="${escHtml(uiState.note)}" placeholder="Optional note (e.g. after 5m rest, caffeine)"
            oninput="appActions.setBpField('note', this.value)"
            class="flex-1 min-w-0 bg-card-sub border border-sub rounded-xl px-2.5 py-2 text-slate-200 text-[11px] focus:outline-none">
          <button type="button" onclick="appActions.saveBpReading('${prefix}')"
            class="px-3.5 py-2 bg-accent text-black font-black rounded-xl text-[11px] shrink-0 tactile shadow">
            + Save BP
          </button>
        </div>
      </div>
    `;
  }

  function renderCheckinBpCard() {
    try {
      const logs = getLogs().slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const latest = logs[0] || null;
      const latestAha = latest ? classifyAha(latest.sys, latest.dia) : null;
      return `
        <div class="bg-card-sub p-3.5 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-lg">
          <div class="flex items-center justify-between gap-2">
            <button type="button" onclick="appActions.toggleBpCheckinCard()" class="flex items-center gap-2 text-left flex-1 min-w-0 tactile">
              ${ic('activity', 'w-4 h-4 text-accent')}
              <div class="min-w-0">
                <div class="text-[11px] font-bold text-white uppercase">Blood Pressure &amp; Pulse</div>
                <div class="text-[9.5px] text-slate-400 truncate">
                  ${latest ? `Last: ${latest.sys}/${latest.dia}${latest.hr ? ` • ${latest.hr} bpm` : ''} (${latest.date})` : 'Optional vitals log • Syncs for doctor checkups'}
                </div>
              </div>
            </button>
            <div class="flex items-center gap-1.5 shrink-0">
              ${latestAha ? `<span class="px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${latestAha.cls}">${latestAha.label}</span>` : ''}
              <button type="button" onclick="appActions.toggleBpCheckinCard()" class="px-2.5 py-1 rounded-xl bg-input border border-sub text-[10px] font-bold text-slate-200 tactile">
                ${uiState.checkinOpen ? 'Hide' : '+ Log'}
              </button>
            </div>
          </div>
          ${uiState.checkinOpen ? `
            <div class="pt-2 border-t border-sub/60">
              ${renderBpFormHtml('checkin-bp')}
            </div>
          ` : ''}
        </div>
      `;
    } catch (err) {
      console.error('renderCheckinBpCard error:', err);
      return '';
    }
  }

  function renderVitalsTab(activeTf = '3M', cutoffEpoch = 0) {
    try {
      const allLogs = getLogs().slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
      const filteredAll = uiState.standardizedOnly ? allLogs.filter(isStandardized) : allLogs;
      const now = Date.now();
      const logs7 = filteredAll.filter(e => (e.ts || 0) >= now - (7 * 86400000));
      const logs30 = filteredAll.filter(e => (e.ts || 0) >= now - (30 * 86400000));
      const logs90 = filteredAll.filter(e => (e.ts || 0) >= now - (90 * 86400000));
      const windowLogs = filteredAll.filter(e => (e.ts || 0) >= (cutoffEpoch || 0));

      const avg7 = computeAverage(logs7);
      const avg30 = computeAverage(logs30);
      const avg90 = computeAverage(logs90);

      const amLogs = logs30.filter(e => e.context === 'Morning' || (e.time && Number(e.time.split(':')[0]) < 12));
      const pmLogs = logs30.filter(e => e.context === 'Evening' || (e.time && Number(e.time.split(':')[0]) >= 12));
      const avgAm = computeAverage(amLogs);
      const avgPm = computeAverage(pmLogs);

      const bwSnap = getBodyweightSnapshot();
      const sittingMap = groupSittingAverages(windowLogs);
      const formVisible = uiState.analyticsFormOpen || allLogs.length === 0;

      const avgTile = (label, avgObj) => `
        <div class="bg-input p-2.5 rounded-xl border border-sub text-center">
          <div class="text-[9.5px] text-slate-400 uppercase font-bold">${label}</div>
          ${avgObj ? `
            <div class="text-sm font-black text-accent mt-0.5">${avgObj.sys}/${avgObj.dia}</div>
            <div class="text-[9.5px] text-slate-400">${avgObj.hr ? `${avgObj.hr} bpm • ` : ''}n=${avgObj.count}</div>
            <span class="inline-block mt-1 px-1.5 py-0.5 rounded border text-[9px] font-bold ${avgObj.aha.cls}">${avgObj.aha.label}</span>
          ` : `<div class="text-xs text-slate-500 mt-1.5">—</div>`}
        </div>
      `;

      return `
        <div class="space-y-3 font-mono text-xs">
          <!-- Appointment / Checkup Summary Card -->
          <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 shadow-xl">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sub pb-2">
              <div>
                <div class="flex items-center gap-1.5 text-[11px] text-accent font-bold uppercase">
                  ${ic('activity', 'w-3.5 h-3.5')} Appointment Vitals Summary
                </div>
                <div class="text-[9.5px] text-slate-400">Blood pressure averages paired with bodyweight trend</div>
              </div>
              <div class="flex items-center gap-1.5">
                <button type="button" onclick="appActions.toggleBpAnalyticsForm()" class="px-2.5 py-1.5 rounded-xl bg-accent text-black font-bold text-[10px] tactile">
                  ${formVisible ? 'Hide Form' : '+ Log BP'}
                </button>
                <button type="button" onclick="appActions.copyBpCheckupSummary()" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-input border border-sub text-slate-200 font-bold text-[10px] tactile">
                  ${ic('copy', 'w-3 h-3')} Copy Report
                </button>
                <button type="button" onclick="appActions.exportBpCsv()" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-input border border-sub text-slate-200 font-bold text-[10px] tactile">
                  ${ic('download', 'w-3 h-3')} CSV
                </button>
              </div>
            </div>

            ${formVisible ? `
              <div class="p-3 bg-input/60 rounded-2xl border border-sub">
                ${renderBpFormHtml('vitals-bp')}
              </div>
            ` : ''}

            <!-- Standardized Filter Bar -->
            <div class="flex flex-wrap items-center justify-between gap-2 bg-input/50 px-2.5 py-1.5 rounded-xl border border-sub/70">
              <span class="text-[9.5px] text-slate-400 uppercase font-bold">Filter Averages</span>
              <div class="flex gap-1">
                <button type="button" onclick="appActions.setBpStandardizedFilter(false)"
                  class="px-2.5 py-1 rounded-lg text-[10px] font-bold border tactile ${!uiState.standardizedOnly ? 'bg-accent text-black border-accent' : 'bg-card-sub text-slate-400 border-sub'}">
                  All (${allLogs.length})
                </button>
                <button type="button" onclick="appActions.setBpStandardizedFilter(true)"
                  class="px-2.5 py-1 rounded-lg text-[10px] font-bold border tactile ${uiState.standardizedOnly ? 'bg-accent text-black border-accent' : 'bg-card-sub text-slate-400 border-sub'}">
                  Seated • Arm Only (${allLogs.filter(isStandardized).length})
                </button>
              </div>
            </div>

            <!-- 7d / 30d / 90d Averages -->
            <div class="grid grid-cols-3 gap-2">
              ${avgTile('7-Day Avg', avg7)}
              ${avgTile('30-Day Avg', avg30)}
              ${avgTile('90-Day Avg', avg90)}
            </div>

            <!-- AM vs PM + Bodyweight Snapshot -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                <div class="text-[9.5px] text-slate-400 uppercase font-bold">Bodyweight Context</div>
                ${bwSnap ? `
                  <div class="flex items-baseline justify-between">
                    <span class="text-sm font-black text-white">${bwSnap.latest.weight} lbs</span>
                    <span class="text-[9.5px] text-slate-400">${bwSnap.latest.date}</span>
                  </div>
                  <div class="text-[10px] text-slate-300">
                    30d Avg: <b class="text-accent">${bwSnap.avg30} lbs</b>
                    ${bwSnap.delta30 !== null ? ` • 30d: <b>${bwSnap.delta30 > 0 ? '+' : ''}${bwSnap.delta30} lbs</b>` : ''}
                    ${bwSnap.delta90 !== null ? ` • 90d: <b>${bwSnap.delta90 > 0 ? '+' : ''}${bwSnap.delta90} lbs</b>` : ''}
                  </div>
                ` : `<div class="text-[10px] text-slate-500">No bodyweight entries logged yet</div>`}
              </div>

              <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                <div class="text-[9.5px] text-slate-400 uppercase font-bold">30-Day AM vs PM Split</div>
                <div class="grid grid-cols-2 gap-2 text-[10.5px]">
                  <div>
                    <span class="text-slate-400">AM:</span>
                    <b class="text-white ml-1">${avgAm ? `${avgAm.sys}/${avgAm.dia}` : '—'}</b>
                    ${avgAm ? `<span class="text-[9px] text-slate-500"> (${avgAm.count})</span>` : ''}
                  </div>
                  <div>
                    <span class="text-slate-400">PM:</span>
                    <b class="text-white ml-1">${avgPm ? `${avgPm.sys}/${avgPm.dia}` : '—'}</b>
                    ${avgPm ? `<span class="text-[9px] text-slate-500"> (${avgPm.count})</span>` : ''}
                  </div>
                </div>
                ${avg30 ? `<div class="text-[9.5px] text-slate-400">30d Pulse Pressure: <b class="text-slate-200">${avg30.sys - avg30.dia} mmHg</b></div>` : ''}
              </div>
            </div>

            <!-- Dual-Line Trend Chart -->
            ${renderDualLineChartSvg(windowLogs.slice().reverse())}
          </div>

          <!-- Reading History Table -->
          <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 shadow-xl">
            <div class="flex items-center justify-between border-b border-sub pb-2">
              <span class="text-[10px] text-accent font-bold uppercase">Reading Log (${windowLogs.length} in ${activeTf})</span>
              <span class="text-[9.5px] text-slate-400">Grouped sitting avgs within 10m</span>
            </div>
            ${windowLogs.length ? `
              <div class="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
                ${windowLogs.map(entry => {
                  const aha = classifyAha(entry.sys, entry.dia);
                  const sit = sittingMap[entry.id];
                  const nearBw = getNearestBwForDate(entry.date);
                  return `
                    <div class="p-2.5 bg-input/70 rounded-xl border border-sub/80 space-y-1">
                      ${sit ? `
                        <div class="text-[9.5px] text-accent font-bold pb-1 border-b border-sub/50">
                          Sitting Average (${sit.count} readings): ${sit.sys}/${sit.dia}${sit.hr ? ` • ${sit.hr} bpm` : ''}
                        </div>
                      ` : ''}
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2 min-w-0">
                          <span class="text-sm font-black text-white">${entry.sys}/${entry.dia}</span>
                          ${entry.hr ? `<span class="text-[10.5px] text-slate-300 font-bold">${entry.hr} bpm</span>` : ''}
                          <span class="px-1.5 py-0.5 rounded border text-[9px] font-bold ${aha.cls}">${aha.label}</span>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <span class="text-[10px] text-slate-400">${entry.date}${entry.time ? ` ${entry.time}` : ''}</span>
                          <button type="button" onclick="appActions.editBpReadingDate('${entry.id}')" title="Edit date/time" class="text-slate-400 hover:text-accent p-0.5 tactile">${ic('edit', 'w-3 h-3')}</button>
                          <button type="button" onclick="appActions.deleteBpReading('${entry.id}')" title="Delete reading" class="text-slate-500 hover:text-rose-400 text-xs px-1 tactile">✕</button>
                        </div>
                      </div>
                      ${uiState.editingId === entry.id ? `
                        <div class="flex flex-wrap items-center gap-1.5 pt-1.5 mt-1 border-t border-sub/60">
                          <input type="date" id="bp-edit-date-${entry.id}" value="${escHtml(entry.date || getTodayIso())}"
                            class="flex-1 min-w-[115px] bg-card-sub border border-sub rounded-lg px-2 py-1 text-[10.5px] text-white font-bold focus:outline-none">
                          <input type="time" id="bp-edit-time-${entry.id}" value="${escHtml(entry.time || '12:00')}"
                            class="w-24 bg-card-sub border border-sub rounded-lg px-2 py-1 text-[10.5px] text-white font-bold focus:outline-none">
                          <button type="button" onclick="appActions.saveBpReadingDate('${entry.id}')" class="px-2.5 py-1 rounded-lg bg-accent text-black font-bold text-[10px] tactile">Save</button>
                          <button type="button" onclick="appActions.cancelBpEditDate()" class="px-2 py-1 rounded-lg bg-card-sub border border-sub text-slate-300 font-bold text-[10px] tactile">Cancel</button>
                        </div>
                      ` : ''}
                      <div class="flex flex-wrap items-center gap-1 text-[9.5px] text-slate-300">
                        <span class="px-1.5 py-0.5 rounded bg-card-sub border border-sub">${escHtml(entry.position || 'Seated')}</span>
                        <span class="px-1.5 py-0.5 rounded bg-card-sub border border-sub">${escHtml(entry.side || 'Left')} ${escHtml(entry.location || 'Upper Arm')}</span>
                        <span class="px-1.5 py-0.5 rounded bg-card-sub border border-sub">${escHtml(entry.context || 'Morning')}</span>
                        ${nearBw ? `<span class="px-1.5 py-0.5 rounded bg-card-sub border border-sub text-slate-400">BW: ${nearBw} lbs</span>` : ''}
                      </div>
                      ${entry.note ? `<div class="text-[10px] text-slate-400 italic">${escHtml(entry.note)}</div>` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="text-center text-[11px] text-slate-400 py-4">No blood pressure readings logged in this window yet.</div>
            `}
          </div>
        </div>
      `;
    } catch (err) {
      console.error('renderVitalsTab error:', err);
      return `<div class="p-4 bg-card-sub rounded-2xl border border-sub text-xs font-mono text-slate-300">Unable to render Vitals view.</div>`;
    }
  }

  // Register public renderers
  window.renderCheckinBpCard = renderCheckinBpCard;
  window.renderVitalsTab = renderVitalsTab;

  // Register public actions
  if (!window.appActions) window.appActions = {};
  Object.assign(window.appActions, {
    toggleBpCheckinCard() {
      uiState.checkinOpen = !uiState.checkinOpen;
      if (typeof window.render === 'function') window.render();
    },

    toggleBpAnalyticsForm() {
      uiState.analyticsFormOpen = !uiState.analyticsFormOpen;
      if (typeof window.render === 'function') window.render();
    },

    setBpField(field, val) {
      uiState[field] = val;
    },

    setBpChip(field, val) {
      uiState[field] = val;
      savePrefs();
      if (typeof window.render === 'function') window.render();
    },

    setBpStandardizedFilter(flag) {
      uiState.standardizedOnly = Boolean(flag);
      savePrefs();
      if (typeof window.render === 'function') window.render();
    },

    saveBpReading(prefix = 'bp') {
      try {
        const sysEl = document.getElementById(`${prefix}-sys`);
        const diaEl = document.getElementById(`${prefix}-dia`);
        const hrEl = document.getElementById(`${prefix}-hr`);
        const noteEl = document.getElementById(`${prefix}-note`);
        const dateEl = document.getElementById(`${prefix}-date`);
        const timeEl = document.getElementById(`${prefix}-time`);

        const sys = Math.round(Number(sysEl ? sysEl.value : uiState.sys));
        const dia = Math.round(Number(diaEl ? diaEl.value : uiState.dia));
        const hrRaw = hrEl ? hrEl.value : uiState.hr;
        const hr = hrRaw !== '' && Number(hrRaw) > 0 ? Math.round(Number(hrRaw)) : null;
        const note = String(noteEl ? noteEl.value : uiState.note || '').trim();
        const dateStr = String(dateEl ? dateEl.value : (uiState.date || getDefaultBpDate(prefix))).trim() || getDefaultBpDate(prefix);
        const timeStr = String(timeEl ? timeEl.value : (uiState.time || getDefaultBpTime())).trim() || getDefaultBpTime();

        if (!Number.isFinite(sys) || sys < 60 || sys > 260 || !Number.isFinite(dia) || dia < 30 || dia > 160) {
          showToast('Enter valid Systolic (60–260) and Diastolic (30–160)');
          return;
        }
        if (dia >= sys) {
          showToast('Diastolic must be lower than Systolic');
          return;
        }

        const ts = dateAndTimeToTs(dateStr, timeStr);
        const entry = {
          id: `bp_${ts}_${Math.random().toString(36).slice(2, 6)}`,
          ts,
          date: dateStr,
          time: timeStr,
          sys,
          dia,
          hr,
          position: uiState.position,
          side: uiState.side,
          location: uiState.location,
          context: uiState.context,
          note
        };

        const logs = getLogs();
        logs.unshift(entry);
        logs.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        uiState.sys = '';
        uiState.dia = '';
        uiState.hr = '';
        uiState.date = '';
        uiState.time = '';
        uiState.note = '';
        uiState.analyticsFormOpen = false;
        savePrefs();
        persist();
        triggerSync();
        const aha = classifyAha(sys, dia);
        showToast(`Logged BP ${sys}/${dia} (${dateStr}) — ${aha.label}`);
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('saveBpReading error:', err);
        showToast('Could not save BP reading');
      }
    },

    editBpReadingDate(id) {
      uiState.editingId = (uiState.editingId === id) ? null : id;
      if (typeof window.render === 'function') window.render();
    },

    cancelBpEditDate() {
      uiState.editingId = null;
      if (typeof window.render === 'function') window.render();
    },

    saveBpReadingDate(id) {
      try {
        const logs = getLogs();
        const entry = logs.find(e => e && e.id === id);
        if (!entry) return;
        const dEl = document.getElementById(`bp-edit-date-${id}`);
        const tEl = document.getElementById(`bp-edit-time-${id}`);
        const newDate = String(dEl ? dEl.value : entry.date || '').trim();
        const newTime = String(tEl ? tEl.value : entry.time || '12:00').trim() || '12:00';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
          showToast('Select a valid date');
          return;
        }
        entry.date = newDate;
        entry.time = newTime;
        entry.ts = dateAndTimeToTs(newDate, newTime);
        logs.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        uiState.editingId = null;
        persist();
        triggerSync();
        showToast(`Updated reading date to ${newDate} ${newTime}`);
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('saveBpReadingDate error:', err);
        showToast('Could not update reading date');
      }
    },

    deleteBpReading(id) {
      try {
        const logs = getLogs();
        const idx = logs.findIndex(e => e && e.id === id);
        if (idx < 0) return;
        logs.splice(idx, 1);
        persist();
        triggerSync();
        showToast('Removed BP reading');
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('deleteBpReading error:', err);
      }
    },

    copyBpCheckupSummary() {
      try {
        const allLogs = getLogs().slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const active = uiState.standardizedOnly ? allLogs.filter(isStandardized) : allLogs;
        const now = Date.now();
        const a7 = computeAverage(active.filter(e => (e.ts || 0) >= now - 7 * 86400000));
        const a30 = computeAverage(active.filter(e => (e.ts || 0) >= now - 30 * 86400000));
        const a90 = computeAverage(active.filter(e => (e.ts || 0) >= now - 90 * 86400000));
        const bw = getBodyweightSnapshot();

        const fmtAvg = (lbl, o) => o
          ? `${lbl}: ${o.sys}/${o.dia} mmHg${o.hr ? ` | HR ${o.hr} bpm` : ''} (${o.aha.label}, n=${o.count})`
          : `${lbl}: No readings`;

        const lines = [
          `APEX VITALS CHECKUP SUMMARY (${uiState.standardizedOnly ? 'Seated Upper-Arm Only' : 'All Readings'})`,
          `Generated: ${new Date().toISOString().slice(0, 10)}`,
          '',
          fmtAvg('7-Day Avg', a7),
          fmtAvg('30-Day Avg', a30),
          fmtAvg('90-Day Avg', a90),
          bw ? `Bodyweight: ${bw.latest.weight} lbs (${bw.latest.date}) | 30d Avg: ${bw.avg30} lbs${bw.delta30 !== null ? ` (${bw.delta30 > 0 ? '+' : ''}${bw.delta30} lbs / 30d)` : ''}` : 'Bodyweight: No recent logs',
          '',
          'Recent Readings (up to 15):',
          ...active.slice(0, 15).map(e =>
            `- ${e.date} ${e.time || ''} | ${e.sys}/${e.dia}${e.hr ? ` HR:${e.hr}` : ''} | ${e.position}/${e.side} ${e.location} (${e.context})${e.note ? ` — ${e.note}` : ''}`
          )
        ];
        const text = lines.join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('Checkup report copied to clipboard')).catch(() => showToast('Copy failed — use CSV export'));
        } else {
          showToast('Clipboard unavailable — use CSV export');
        }
      } catch (err) {
        console.error('copyBpCheckupSummary error:', err);
        showToast('Could not copy summary');
      }
    },

    exportBpCsv() {
      try {
        const allLogs = getLogs().slice().sort((a, b) => (b.ts || 0) - (a.ts || 0));
        const rows = [
          ['Date', 'Time', 'Systolic', 'Diastolic', 'Pulse_BPM', 'AHA_Category', 'Position', 'Side', 'Location', 'Context', 'Nearest_BW_lbs', 'Note']
        ];
        allLogs.forEach(e => {
          const aha = classifyAha(e.sys, e.dia);
          const nearBw = getNearestBwForDate(e.date);
          rows.push([
            e.date || '',
            e.time || '',
            e.sys || '',
            e.dia || '',
            e.hr || '',
            aha.label,
            e.position || '',
            e.side || '',
            e.location || '',
            e.context || '',
            nearBw !== null ? nearBw : '',
            String(e.note || '').replace(/"/g, '""')
          ]);
        });
        const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `apex-vitals-checkup-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Exported ${allLogs.length} BP readings to CSV`);
      } catch (err) {
        console.error('exportBpCsv error:', err);
        showToast('Could not export CSV');
      }
    }
  });
})();
