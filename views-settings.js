// ============================================================================
// APEX TRAINING ENGINE - VIEW MODULE: PROFILE, PREFERENCES, TEMPLATES & GUIDE
// Load order in index.html: views-manage.js -> views-settings.js
// ============================================================================

(function() {
  window.renderSettingsScreen = function(screen, ctx = {}) {
    const state = window.state || {};
    const core = window.apexCore || {};
    const vh = window.apexViewHelpers || {};
    const ic = vh.ic || window.apexIcon || (() => '');
    const {
   dateKeyToEpoch = (k) => 0,
   defaultPhaseRepMatrix = core.defaultPhaseRepMatrix || {},
   exerciseMuscleMap = core.exerciseMuscleMap || {}
    } = vh;
    const {
   fmtTime = (sec) => {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
   },
   getCurKey = () => '',
   getCurLog = () => ({}),
   getDayFocus = () => 'Rest & Recovery',
   monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
   availableThemes = ['Midnight', 'Onyx', 'Slate', 'Forest', 'Crimson', 'Nordic', 'Amber', 'Cyberpunk'],
   availableFonts = ['JetBrains Mono', 'Inter', 'Roboto', 'Geist', 'Cinzel'],
   availablePhases = ['Accumulation','Hypertrophy','Intensification','Powerbuilding','Strength','Realization / Peaking','Resensitization','DUP','Deload','GPP'],
   hypertrophySchemes = [],
   strengthSchemes = [],
   phaseDescriptions = {},
   schemeDescriptions = {},
   landmarkThresholds = {},
   muscleGroupTaxonomy = [],
   getReadinessScore = () => 80,
   getReadinessBand = () => ({ name: 'Optimal', badge: '', desc: '', factor: 1.0, rpeCap: 10, setReduction: 0 }),
   getLatestBodyweight = () => 196.2,
   getMesocyclePosition = () => ({ blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } }),
   programPresets = [],
   getLiftHistory = () => [],
   getPct = (r, rpe) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
   roundLoad = (v) => Math.round(v / 5) * 5,
   roundRpe = (v) => {
    const num = Number(v);
    if (isNaN(num) || num < 5.0) return 5.5;
    return Math.round(Math.min(10.0, Math.max(5.5, num)) * 2) / 2;
   },
   sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
   formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
   normalizeDateKey = (k) => k,
   normalizeSchemeName = (s) => s,
   normalizeRepBookends = (val, fbMin = 6, fbMax = 8) => ({ min: fbMin, max: fbMax })
    } = core;

    const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};
    const currentRealTimePos = ctx.currentRealTimePos || getMesocyclePosition(new Date());
    const alphaSort = (arr) => [...(arr || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }));
    let html = '';

   // 9. PROFILE SCREEN (Live-Synced Athlete Dossier)
   if (state.screen === 'profile') {
    const skills = ['Beginner', 'Intermediate', 'Advanced', 'Elite'];
    const skillDesc = {
     'Beginner': 'Linear progression (+2.5-5 lbs/wk), lower volume (2-3 sets), 2-3 RIR buffer.',
     'Intermediate': 'Wave periodization, progressive overload, 3-4 working sets, 1.5-2 RIR buffer.',
     'Advanced': 'High density & volume modulation, tight autoregulation, small progression steps.',
     'Elite': 'Undulating (DUP) intensity waves, cluster/myo autoregulation, reactive deloads.'
    };
    const biases = ['Strength', 'Powerbuilding', 'Hypertrophy', 'Recomp / Cut'];

    const curLifter = state.profile?.lifterType || 'Natural';
    const curSex = state.profile?.sex || 'Male';
    const curBias = state.profile?.trainingBias || 'Powerbuilding';
    const curBirthYear = Number(state.profile?.birthYear) || (new Date().getFullYear() - (Number(state.profile?.age) || 40));
    const liveAge = core.getAthleteAge ? core.getAthleteAge() : Math.max(10, new Date().getFullYear() - curBirthYear);
    const curHeightIn = Number(state.profile?.heightIn) || 71;
    const heightFt = Math.floor(curHeightIn / 12);
    const heightRemIn = curHeightIn % 12;

    // Live Bodyweight Telemetry from dayLogs
    const todayKey = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
    const bwKeys = Object.keys(state.dayLogs || {})
     .filter(k => state.dayLogs[k] && Number(state.dayLogs[k].weight) > 0)
     .sort();
    const latestBwKey = bwKeys.length ? bwKeys[bwKeys.length - 1] : null;
    const latestBw = latestBwKey ? Number(state.dayLogs[latestBwKey].weight) : Number(getLatestBodyweight() || 196.2);

    let bw7dAvg = latestBw;
    if (latestBwKey) {
     const latestEpoch = dateKeyToEpoch(latestBwKey);
     const recent7 = bwKeys
      .filter(k => {
       const ep = dateKeyToEpoch(k);
       return ep <= latestEpoch && ep >= (latestEpoch - (6 * 86400000));
      })
      .map(k => Number(state.dayLogs[k].weight));
     if (recent7.length) {
      bw7dAvg = Math.round((recent7.reduce((a, b) => a + b, 0) / recent7.length) * 10) / 10;
     }
    }

    // Energy State from 21-day TDEE / BW velocity
    const energyMod = core.getCalorieAwareVolumeMultiplier
     ? core.getCalorieAwareVolumeMultiplier()
     : { state: 'Maintenance', label: 'Maintenance Baseline', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50' };

    // Live Big 3 e1RM (reads latest non-deload logged session across all variants; falls back to anchors only if unlogged)
    const getCurrentLiftE1 = (matchRegex) => {
     const allDatesDesc = Object.keys(state.dayLogs || {}).sort().reverse();
     for (const dKey of allDatesDesc) {
      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !Array.isArray(wk.exercises)) continue;
      if (wk.phase === 'Deload' || wk.isDeload || wk.isRecovery) continue;

      let sessionBest = 0;
      let bestVariant = '';
      wk.exercises.forEach(exObj => {
       const exName = exObj?.exercise || exObj?.name || '';
       if (!exName || !matchRegex.test(exName)) return;
       const cleanM = sanitizeModifiers(exObj.modifiers || []);
       const vKey = core.getVariantKey ? core.getVariantKey(exName, cleanM) : exName;
       (exObj.sets || []).forEach(s => {
        if (!s || !s.done) return;
        const w = Number(s.actualWeight) || 0;
        const r = Number(s.actualReps) || 0;
        const rpe = roundRpe(s.actualRpe || s.rpe || 8.0);
        if (w <= 0 || r <= 0) return;
        const est = typeof core.getUnifiedE1RM === 'function'
         ? core.getUnifiedE1RM(w, r, rpe, exName, dKey)
         : Math.round(w / (Math.max(30, getPct(r, rpe)) / 100));
        if (est > sessionBest) {
         sessionBest = est;
         bestVariant = vKey;
        }
       });
      });
      if (sessionBest > 0) {
       return { e1: Math.round(sessionBest), date: dKey, variant: bestVariant, source: 'logged' };
      }
     }

     // Fallback: highest matching anchor/e1RM across all variants (initial setup or unlogged lift)
     let best = 0;
     let bestKey = '';
     const allMap = { ...(state.anchorE1rms || {}), ...(state.e1rms || {}) };
     Object.entries(allMap).forEach(([k, v]) => {
      if (matchRegex.test(k) && Number(v) > best) {
       best = Number(v);
       bestKey = k;
      }
     });
     return { e1: Math.round(best), date: '', variant: bestKey, source: 'anchor' };
    };

    const sqInfo = getCurrentLiftE1(/^Squat(\s|$|\[)/i);
    const bpInfo = getCurrentLiftE1(/^Bench Press(\s|$|\[)/i);
    const dlInfo = getCurrentLiftE1(/^Deadlift/i);
    const sqE1 = sqInfo.e1;
    const bpE1 = bpInfo.e1;
    const dlE1 = dlInfo.e1;
    const big3Total = sqE1 + bpE1 + dlE1;
    const dotsScore = core.computeDotsScore ? core.computeDotsScore(big3Total, latestBw, curSex) : 0;
    const fmtMult = (e1) => (e1 > 0 && latestBw > 0) ? `${(e1 / latestBw).toFixed(2)}× BW` : '—';
    const fmtLiftMeta = (info) => info.source === 'logged' ? `${info.date.slice(5).replace('-', '/')}` : 'Starter Anchor';

    // Auto-Surfaced 30-Day Orthopedic / Joint Watchlist
    const cutoff30 = Date.now() - (30 * 86400000);
    const jointFlagsMap = {};
    Object.keys(state.dayLogs || {}).sort().forEach(dKey => {
     if (dateKeyToEpoch(dKey) < cutoff30) return;
     const exs = state.dayLogs[dKey]?.workout?.exercises;
     if (!Array.isArray(exs)) return;
     exs.forEach(exObj => {
      const jd = Number(exObj?.jointDiscomfort) || 0;
      if (jd >= 2 && exObj.exercise) {
       const cleanM = sanitizeModifiers(exObj.modifiers || []);
       const vKey = core.getVariantKey ? core.getVariantKey(exObj.exercise, cleanM) : exObj.exercise;
       if (!jointFlagsMap[vKey]) jointFlagsMap[vKey] = { variant: vKey, count: 0, maxScore: 0, lastDate: dKey };
       jointFlagsMap[vKey].count += 1;
       if (jd > jointFlagsMap[vKey].maxScore) jointFlagsMap[vKey].maxScore = jd;
       jointFlagsMap[vKey].lastDate = dKey;
      }
     });
    });
    const jointFlags = Object.values(jointFlagsMap).sort((a, b) => b.maxScore - a.maxScore || b.count - a.count);

    html += `
     <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
      ${typeof window.renderProfileHubBar === 'function' ? window.renderProfileHubBar('profile') : ''}
      <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
       <span class="flex items-center gap-1.5">
        <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
        Athlete Profile
       </span>
       <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
      </div>

      <!-- 1. Live Telemetry Snapshot (Auto-Synced) -->
      <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
       <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub/60 pb-2">
        <div>
         <span class="text-[10px] text-accent font-bold uppercase">Live Telemetry Snapshot</span>
         <div class="text-[9px] text-slate-400">Auto-synced from weigh-in logs &amp; active e1RM anchors</div>
        </div>
        <span class="text-[9px] px-2 py-0.5 rounded-lg border font-bold ${energyMod.badge}">${energyMod.label}</span>
       </div>

       <!-- Bodyweight + Quick Log Row -->
       <div class="bg-input p-2.5 rounded-2xl border border-sub flex flex-wrap items-center justify-between gap-2">
        <div>
         <div class="text-[9px] text-slate-400 uppercase font-bold">Latest Bodyweight ${latestBwKey ? `(${latestBwKey})` : '(Fallback)'}</div>
         <div class="flex items-baseline space-x-2 mt-0.5">
          <span class="text-base font-black text-teal-300">${latestBw.toFixed(1)} lbs</span>
          <span class="text-[10px] text-slate-400">• 7D Avg: <b class="text-slate-200">${bw7dAvg.toFixed(1)} lbs</b></span>
         </div>
        </div>
        <div class="flex items-center space-x-1.5">
         <input type="number" step="0.1" inputmode="decimal" id="profile-quick-bw" placeholder="${latestBw.toFixed(1)}" value="${state.dayLogs?.[todayKey]?.weight || ''}" class="w-20 bg-card-sub border border-sub rounded-xl px-2 py-1 text-center text-white font-bold text-xs focus:outline-none focus:border-accent">
         <button type="button" onclick="appActions.quickSaveBw('${todayKey}', document.getElementById('profile-quick-bw').value)" class="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-[10px] tactile shadow">
          Log Today
         </button>
         <input type="number" step="0.1" inputmode="decimal" id="profile-quick-waist" title="Optional waist circumference (inches)" placeholder="Waist&quot;" value="${state.dayLogs?.[todayKey]?.waist || ''}" onchange="appActions.quickSaveWaist('${todayKey}', this.value)" class="w-16 bg-card-sub border border-sub rounded-xl px-1.5 py-1 text-center text-slate-200 font-bold text-[11px] focus:outline-none focus:border-accent">
        </div>
       </div>

       <!-- Big 3 + DOTS Relative Strength Strip -->
       <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div class="bg-input p-2 rounded-xl border border-sub" title="${String(sqInfo.variant || 'Squat').replace(/"/g, '&quot;')}">
         <div class="text-[8.5px] text-slate-400 uppercase font-bold">Squat e1RM</div>
         <div class="text-xs font-black text-white mt-0.5">${sqE1 > 0 ? sqE1 + ' lbs' : '—'}</div>
         <div class="text-[8.5px] text-accent">${fmtMult(sqE1)}</div>
         <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(sqInfo)}</div>
        </div>
        <div class="bg-input p-2 rounded-xl border border-sub" title="${String(bpInfo.variant || 'Bench Press').replace(/"/g, '&quot;')}">
         <div class="text-[8.5px] text-slate-400 uppercase font-bold">Bench e1RM</div>
         <div class="text-xs font-black text-white mt-0.5">${bpE1 > 0 ? bpE1 + ' lbs' : '—'}</div>
         <div class="text-[8.5px] text-accent">${fmtMult(bpE1)}</div>
         <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(bpInfo)}</div>
        </div>
        <div class="bg-input p-2 rounded-xl border border-sub" title="${String(dlInfo.variant || 'Deadlift').replace(/"/g, '&quot;')}">
         <div class="text-[8.5px] text-slate-400 uppercase font-bold">Deadlift e1RM</div>
         <div class="text-xs font-black text-white mt-0.5">${dlE1 > 0 ? dlE1 + ' lbs' : '—'}</div>
         <div class="text-[8.5px] text-accent">${fmtMult(dlE1)}</div>
         <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(dlInfo)}</div>
        </div>
        <div class="bg-input p-2 rounded-xl border border-accent/40">
         <div class="text-[8.5px] text-slate-400 uppercase font-bold">Total / DOTS</div>
         <div class="text-xs font-black text-accent mt-0.5">${big3Total > 0 ? big3Total + ' lbs' : '—'}</div>
         <div class="text-[8.5px] text-emerald-400 font-bold">${dotsScore > 0 ? dotsScore.toFixed(1) + ' DOTS' : '—'}</div>
        </div>
       </div>
       ${(sqE1 > 0 && dlE1 > 0) ? (() => {
         const sqDl = sqE1 / dlE1;
         const dlOverPct = Math.round(((dlE1 - sqE1) / sqE1) * 100);
         const isGap = dlOverPct >= 18;
         return `
           <div class="bg-input/70 px-2.5 py-1.5 rounded-xl border border-sub flex flex-wrap items-center justify-between gap-1.5 text-[9.5px]">
             <span class="text-slate-400">SQ/DL Ratio: <b class="text-white">${sqDl.toFixed(2)}</b>${bpE1 > 0 ? ` <span class="text-slate-500">•</span> BP/SQ: <b class="text-slate-200">${(bpE1 / sqE1).toFixed(2)}</b>` : ''}</span>
             <span class="px-2 py-0.5 rounded-lg border text-[8.5px] font-bold ${isGap ? 'sem-warn' : 'sem-ok'}">
               ${isGap ? `DL +${dlOverPct}% &gt; SQ • Check Core/Quad Limit` : '✓ Balanced SQ/DL Ratio'}
             </span>
           </div>
         `;
       })() : ''}
      </div>

      <!-- 2. Core Biometrics & Primary Training Bias -->
      <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
       <div class="text-[10px] text-accent font-bold uppercase">Core Biometrics &amp; Focus</div>
       <div class="grid grid-cols-3 gap-2">
        <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
         <div class="flex justify-between items-center">
          <label class="text-[8.5px] text-slate-400 uppercase font-bold">Birth Yr</label>
          <span class="text-[8.5px] text-accent font-bold">${liveAge}y</span>
         </div>
         <input type="number" min="1930" max="${new Date().getFullYear() - 10}" value="${curBirthYear}" onchange="appActions.updateProfile('birthYear', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
        </div>

        <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
         <div class="flex justify-between items-center">
          <label class="text-[8.5px] text-slate-400 uppercase font-bold">Height</label>
          <span class="text-[8.5px] text-accent font-bold">${heightFt}'${heightRemIn}"</span>
         </div>
         <input type="number" min="48" max="90" value="${curHeightIn}" onchange="appActions.updateProfile('heightIn', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none" title="Total height in inches">
        </div>

        <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
         <label class="text-[8.5px] text-slate-400 uppercase font-bold block">Sex (DOTS)</label>
         <select onchange="appActions.updateProfile('sex', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 px-1.5 text-center text-white font-bold text-xs focus:outline-none">
          <option value="Male" ${curSex === 'Male' ? 'selected' : ''}>Male</option>
          <option value="Female" ${curSex === 'Female' ? 'selected' : ''}>Female</option>
         </select>
        </div>
       </div>

       <div class="space-y-1.5 pt-1 border-t border-sub/50">
        <div class="text-[9px] text-slate-400 uppercase font-bold">Primary Training Bias (Fed to AI Coach)</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
         ${biases.map(b => `
          <button type="button" onclick="appActions.updateProfile('trainingBias', '${b}')" class="py-1.5 px-2 rounded-xl text-center font-bold text-[10.5px] transition tactile ${curBias === b ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
           ${b}
          </button>
         `).join('')}
        </div>
       </div>
      </div>

      <!-- 3. Engine Calibration (Physiology & Experience Tier) -->
      <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
       <div class="text-[10px] text-accent font-bold uppercase">Engine Calibration</div>

       <div class="space-y-1.5">
        <div class="flex justify-between items-center">
         <span class="text-[9px] text-slate-400 uppercase font-bold">Volume Landmarks</span>
         <span class="text-[9px] text-slate-400">${curLifter === 'Natural' ? 'Standard MEV/MAV/MRV' : 'Elevated MAV/MRV'}</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
         <button type="button" onclick="appActions.updateProfile('lifterType', 'Natural')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${curLifter === 'Natural' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
          Natural Lifter
         </button>
         <button type="button" onclick="appActions.updateProfile('lifterType', 'Enhanced')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${curLifter === 'Enhanced' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
          Enhanced Lifter
         </button>
        </div>
       </div>

       <div class="space-y-1.5 pt-2 border-t border-sub/50">
        <div class="text-[9px] text-slate-400 uppercase font-bold">Experience Tier</div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
         ${skills.map(sk => `
          <button type="button" onclick="appActions.updateProfile('skillLevel', '${sk}')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${state.profile?.skillLevel === sk ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
           ${sk}
          </button>
         `).join('')}
        </div>
        <div class="p-2.5 bg-input rounded-xl border border-sub text-[10.5px] text-slate-300 leading-relaxed">
         <span class="font-bold text-accent">Target Rule:</span> ${skillDesc[state.profile?.skillLevel || 'Advanced']}
        </div>
       </div>
      </div>

      <!-- 4. Orthopedic / Joint Watchlist & Persistent Coach Notes -->
      <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-2.5 text-xs font-mono shadow-md w-full">
       <div class="flex justify-between items-center">
        <span class="text-[10px] text-accent font-bold uppercase">Orthopedic &amp; Joint Watchlist (30D)</span>
        <span class="text-[9px] ${jointFlags.length ? 'text-rose-300 font-bold' : 'text-emerald-400 font-bold'}">${jointFlags.length ? `${jointFlags.length} Active Flag${jointFlags.length === 1 ? '' : 's'}` : '✓ All Clear'}</span>
       </div>

       ${jointFlags.length ? `
        <div class="space-y-1">
         ${jointFlags.map(jf => `
          <div class="bg-rose-950/30 border border-rose-500/40 px-2.5 py-1.5 rounded-xl flex justify-between items-center text-[10px]">
           <span class="font-bold text-white truncate pr-2">${jf.variant}</span>
           <span class="text-rose-300 shrink-0">${jf.count}× logged • peak ${jf.maxScore}/3 (${jf.lastDate.slice(5)})</span>
          </div>
         `).join('')}
        </div>
       ` : `
        <div class="text-[10px] text-slate-400 bg-input/70 px-3 py-2 rounded-xl border border-sub/60">
         No movements logged with Joint Discomfort ≥ 2/3 in the past 30 days.
        </div>
       `}

       <div class="pt-1 space-y-1">
        <label class="text-[9px] text-slate-400 uppercase font-bold block">Persistent Constraints &amp; Preferences (Auto-Sent to AI Coach)</label>
        <textarea rows="2" placeholder="e.g. Protect lumbar on high-rep hinges, prefer neutral-grip pressing, home gym ceiling clearance..."
         onchange="appActions.updateProfile('constraintsNote', this.value)"
         class="w-full bg-input border border-sub rounded-xl px-2.5 py-1.5 text-[10.5px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-accent">${String(state.profile?.constraintsNote || '').replace(/</g, '&lt;')}</textarea>
       </div>
      </div>

      <!-- Personal Records Card -->
      <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 font-mono text-xs shadow-sm">
       <div class="text-[10px] text-accent font-bold uppercase tracking-wider">Personal Records</div>
       <button type="button" onclick="appActions.navigate('prs', event)" class="w-full py-2.5 px-3 bg-input hover:bg-slate-800 border border-sub rounded-xl text-slate-200 font-bold flex items-center justify-between tactile">
        <span class="flex items-center gap-2">${ic('trophy','w-4 h-4 text-accent')} <span>Personal Records Ledger</span></span>
        <span class="text-[10px] text-slate-400">${(state.prLedger || []).length} PRs &rarr;</span>
       </button>
      </div>

      <!-- Standalone App Installation Card -->
      <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 font-mono text-xs shadow-sm">
       <div class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Standalone App</div>
       <button type="button" onclick="appActions.promptInstallApp()" class="w-full py-2.5 px-3 bg-accent/15 hover:bg-accent/25 border border-accent/50 rounded-xl text-accent font-bold flex items-center justify-center gap-2 tactile">
        ${ic('download','w-3.5 h-3.5')} <span>Install Standalone App</span>
       </button>
      </div>

      <!-- Unboxed System & Account Footer -->
      <div class="px-2 pt-2 pb-1 flex flex-col items-center gap-0.5 text-[10px] font-mono text-slate-500 text-center">
       <div>APEX Engine ${window.apexCore?.APP_VERSION || ''}</div>
       <div class="text-slate-400 truncate max-w-full">${state.user ? 'Synced: ' + state.user.email : 'Offline Local Mode'}</div>
      </div>
     </main>
    `;
   }

   // 10. SETTINGS SCREEN
   else if (state.screen === 'settings') {
    const curTheme = state.settings?.theme || 'Midnight';
    const curFont = state.settings?.fontFamily || 'JetBrains Mono';
    const curScale = state.settings?.uiScale || 'm';
    const curBlending = state.settings?.e1rmBlending || 'moderate';

    const matrix = state.phaseRepMatrix || defaultPhaseRepMatrix;

    const phaseMatrixRows = alphaSort(availablePhases).map(ph => {
     const mNorm = normalizeRepBookends(matrix[ph]?.Main, defaultPhaseRepMatrix[ph]?.Main?.min || 4, defaultPhaseRepMatrix[ph]?.Main?.max || 6);
     const sNorm = normalizeRepBookends(matrix[ph]?.Secondary, defaultPhaseRepMatrix[ph]?.Secondary?.min || 6, defaultPhaseRepMatrix[ph]?.Secondary?.max || 8);
     const aNorm = normalizeRepBookends(matrix[ph]?.Assistance, defaultPhaseRepMatrix[ph]?.Assistance?.min || 10, defaultPhaseRepMatrix[ph]?.Assistance?.max || 15);

     return `
      <tr class="border-b border-sub/40 hover:bg-card-sub/50">
       <td class="py-2 px-1 text-slate-200 font-bold truncate max-w-[120px]">${ph}</td>
       <td class="py-1 px-1 text-center">
        <div class="flex items-center justify-center space-x-1">
         <input type="number" min="1" max="30" value="${mNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Main', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
         <span class="text-slate-500">-</span>
         <input type="number" min="1" max="30" value="${mNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Main', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
        </div>
       </td>
       <td class="py-1 px-1 text-center">
        <div class="flex items-center justify-center space-x-1">
         <input type="number" min="1" max="30" value="${sNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Secondary', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
         <span class="text-slate-500">-</span>
         <input type="number" min="1" max="30" value="${sNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Secondary', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
        </div>
       </td>
       <td class="py-1 px-1 text-center">
        <div class="flex items-center justify-center space-x-1">
         <input type="number" min="1" max="30" value="${aNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Assistance', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
         <span class="text-slate-500">-</span>
         <input type="number" min="1" max="30" value="${aNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Assistance', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
        </div>
       </td>
      </tr>
     `;
    }).join('');

    const e1rmInputs = alphaSort(Object.keys(state.e1rms || {})).map(k => `
     <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-xs">
      <div>
       <div class="text-slate-300 truncate max-w-[170px] font-mono text-[11px] font-bold">${k}</div>
       <div class="text-[9px] text-slate-500">Anchor: ${state.anchorE1rms?.[k] || state.e1rms[k]}lbs • Best: ${state.e1rms[k]}lbs</div>
      </div>
      <input type="number" value="${state.anchorE1rms?.[k] || state.e1rms[k]}" onchange="appActions.updateE1rm('${k}', this.value)" class="w-16 bg-card-sub border border-sub rounded-lg text-right px-2 py-0.5 text-accent font-bold focus:outline-none font-mono text-xs">
     </div>
    `).join('');

    html += `
     <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
      ${typeof window.renderProfileHubBar === 'function' ? window.renderProfileHubBar('settings') : ''}
      <div class="flex justify-between items-center text-xs font-bold border-b border-sub pb-2 text-slate-200 font-mono w-full">
       <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
  Settings</span>
       <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white">✕</button>
      </div>

      ${typeof window.renderApexCoachSettingsCard === 'function' ? window.renderApexCoachSettingsCard() : ''}

      <!-- Global Phase Rep Matrix Table -->
      <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-3 shadow-md font-mono text-xs w-full">
       <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
        <div class="min-w-0 flex-1">
         <span class="text-[10px] text-accent font-bold uppercase">Phase Target Rep Ranges</span>
         <div class="text-[9px] text-slate-400">Default rep targets assigned automatically by training phase and movement tier</div>
        </div>
        <button type="button" onclick="appActions.resetPhaseRepMatrix()" class="px-2.5 py-1 bg-input border border-sub rounded-xl text-[10px] text-slate-300 hover:text-white font-bold tactile shrink-0">
         ↺ Reset Defaults
        </button>
       </div>

       <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
         <thead>
          <tr class="text-[9px] text-slate-400 uppercase border-b border-sub">
           <th class="py-1 px-1">Phase</th>
           <th class="py-1 px-1 text-center">Main (T1)</th>
           <th class="py-1 px-1 text-center">Secondary (T2)</th>
           <th class="py-1 px-1 text-center">Assistance (T3)</th>
          </tr>
         </thead>
         <tbody>
          ${phaseMatrixRows}
         </tbody>
        </table>
       </div>
      </div>

      <!-- e1RM Blending Sensitivity Model -->
      <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-2.5 shadow-md font-mono text-xs w-full">
       <div class="flex flex-wrap justify-between items-center gap-2">
        <div class="min-w-0 flex-1">
         <span class="text-[10px] text-accent font-bold uppercase">Strength Anchor Calibration</span>
         <div class="text-[9px] text-slate-400">Adjusts how strongly recent top sets update your working 1RM baseline</div>
        </div>
        <button type="button" onclick="appActions.reconcileGroundingE1rms()" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold tactile shadow shrink-0">
         ${ic('bolt','w-3 h-3 mr-1')}Re-blend Anchors Now
        </button>
       </div>
       <div class="grid grid-cols-3 gap-2 pt-1">
        <button type="button" onclick="appActions.setE1rmBlending('conservative')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'conservative' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
         <div>Conservative</div>
         <div class="text-[8px] opacity-80 mt-0.5">20% New / 80% Prior</div>
        </button>
        <button type="button" onclick="appActions.setE1rmBlending('moderate')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'moderate' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
         <div>Moderate</div>
         <div class="text-[8px] opacity-80 mt-0.5">40% New / 60% Prior</div>
        </button>
        <button type="button" onclick="appActions.setE1rmBlending('aggressive')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'aggressive' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
         <div>Aggressive</div>
         <div class="text-[8px] opacity-80 mt-0.5">60% New / 40% Prior</div>
        </button>
       </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start font-mono text-xs w-full">
       <div class="space-y-3">
        <!-- 1-Tap Full Vibe Presets -->
        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="flex items-center justify-between">
          <span class="text-[10px] text-accent font-bold uppercase">1-Tap Full Vibe Presets</span>
          <span class="text-[8.5px] text-slate-400">Theme • Style • Font • Accent</span>
         </div>
         <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          ${[
           { k: 'stealth', name: 'Stealth OLED', p: '#e2e8f0', s: '#64748b' },
           { k: 'iron', name: 'Tactical Iron', p: '#ef4444', s: '#f97316' },
           { k: 'neon', name: 'Neon HUD', p: '#00f0ff', s: '#f43f5e' },
           { k: 'nordic', name: 'Nordic Clean', p: '#7dd3fc', s: '#cbd5e1' },
           { k: 'champagne', name: 'Champagne', p: '#d6b25e', s: '#a8a29e' }
          ].map(v => `
           <button type="button" onclick="appActions.applyVibePreset('${v.k}')" class="px-2 py-1.5 rounded-xl border border-sub bg-input/80 hover:border-accent/60 text-[9.5px] font-bold text-slate-200 flex items-center gap-1.5 transition tactile">
            <span class="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20" style="background: linear-gradient(135deg, ${v.p} 50%, ${v.s} 50%);"></span>
            <span class="truncate">${v.name}</span>
           </button>
          `).join('')}
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Base Surface Canvas Theme</div>
         <div class="grid grid-cols-4 gap-1.5">
          ${alphaSort(availableThemes).map(th => `
           <button type="button" onclick="appActions.setTheme('${th}')" class="py-2 rounded-xl text-center font-bold text-[10px] transition tactile ${curTheme === th ? 'bg-blue-600 text-white shadow-lg' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
            ${th}
           </button>
          `).join('')}
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Typography Pairing</div>
         <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div class="space-y-1">
           <label class="text-[8.5px] text-slate-400 uppercase font-bold">UI &amp; Headings Font</label>
           <select onchange="appActions.setFontFamily(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-white font-bold focus:outline-none">
            ${alphaSort(['Inter', 'Plus Jakarta Sans', 'Outfit', 'Sora', 'Space Grotesk', 'Barlow Condensed', 'Chakra Petch', 'Oxanium', 'Rajdhani', 'Geist', 'Roboto', 'Cinzel', 'JetBrains Mono']).map(fn => `
             <option value="${fn}" ${curFont === fn ? 'selected' : ''}>${fn}</option>
            `).join('')}
           </select>
          </div>
          <div class="space-y-1">
           <label class="text-[8.5px] text-slate-400 uppercase font-bold">Numbers &amp; Telemetry Font</label>
           ${(() => {
            const curMono = state.settings?.monoFontFamily || (state.settings?.splitTypography ? 'JetBrains Mono' : 'Match UI');
            return `
             <select onchange="appActions.setMonoFontFamily(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-accent font-bold focus:outline-none">
              ${['Match UI', ...alphaSort(['JetBrains Mono', 'Geist Mono', 'Fira Code', 'Azeret Mono', 'Space Mono', 'IBM Plex Mono', 'Roboto Mono', 'Share Tech Mono'])].map(mf => `
               <option value="${mf}" ${curMono === mf ? 'selected' : ''}>${mf}</option>
              `).join('')}
             </select>
            `;
           })()}
          </div>
         </div>
         <div class="p-2.5 bg-input/80 rounded-xl border border-sub/70 flex items-center justify-between">
          <span class="text-xs font-bold text-white tracking-wide">Squat • Top Set</span>
          <span class="apex-num text-xs font-black"><span class="text-accent">315x5r</span> <span class="text-accent-secondary">@8.0</span></span>
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Global UI & Font Scaling</div>
         <div class="grid grid-cols-4 gap-1.5">
          ${['xs', 's', 'm', 'l'].map(sc => `
           <button type="button" onclick="appActions.setUiScale('${sc}')" class="py-2 rounded-xl text-center font-bold text-[10px] uppercase transition tactile ${curScale === sc ? 'bg-blue-600 text-white shadow-lg' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
            ${sc}
           </button>
          `).join('')}
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Visual Style &amp; Background</div>
         <select onchange="appActions.setUiStyle(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs font-mono text-white focus:outline-none">
          <option value="glass" ${state.settings?.uiStyle === 'glass' ? 'selected' : ''}>Acrylic Glass (Depth &amp; Blur)</option>
          <option value="tactical" ${state.settings?.uiStyle === 'tactical' ? 'selected' : ''}>Tactical Matte (Crisp / Contrast)</option>
          <option value="minimal" ${state.settings?.uiStyle === 'minimal' ? 'selected' : ''}>Neo-Onyx (Flush / Minimal)</option>
          <option value="neon" ${state.settings?.uiStyle === 'neon' ? 'selected' : ''}>Neon HUD (Accent Edge Glow)</option>
          <option value="brutalist" ${state.settings?.uiStyle === 'brutalist' ? 'selected' : ''}>Brutalist Iron (Sharp / Industrial)</option>
          <option value="elevated" ${state.settings?.uiStyle === 'elevated' ? 'selected' : ''}>Soft Elevated (Layered Depth)</option>
         </select>
         <div class="grid grid-cols-3 gap-1.5 pt-0.5">
          ${[
           { k: 'solid', lbl: 'Solid' },
           { k: 'radial', lbl: 'Ambient Glow' },
           { k: 'horizon', lbl: 'Horizon Glow' },
           { k: 'dots', lbl: 'Dot Grid' },
           { k: 'grid', lbl: 'Blueprint Grid' },
           { k: 'weave', lbl: 'Carbon Weave' }
          ].map(bg => {
           const active = (state.settings?.bgStyle || 'solid') === bg.k;
           return `<button type="button" onclick="appActions.setBgStyle('${bg.k}')" class="py-1.5 rounded-xl font-bold text-[10px] transition tactile ${active ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">${bg.lbl}</button>`;
          }).join('')}
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
         <div class="flex justify-between items-center text-[10px] text-accent font-bold uppercase">
          <span>Primary &amp; Secondary Accents</span>
          <button type="button" onclick="appActions.swapAccentColors()" class="px-2 py-0.5 bg-input hover:bg-slate-800 border border-sub rounded-lg text-[9.5px] text-slate-300 hover:text-white font-bold tactile" title="Swap Primary & Secondary">⇄ Swap</button>
         </div>

         <!-- Curated Neon & Athletic Duo Presets -->
         <div class="grid grid-cols-3 gap-1.5">
          ${[
           { name: 'Cyberpunk', p: '#00f0ff', s: '#f43f5e' },
           { name: 'Synthwave', p: '#a855f7', s: '#00f0ff' },
           { name: 'Biohazard', p: '#a3e635', s: '#00f0ff' },
           { name: 'Solar Flare', p: '#ff5e00', s: '#f43f5e' },
           { name: 'Apex Ice', p: '#38bdf8', s: '#818cf8' },
           { name: 'Plasma Gold', p: '#facc15', s: '#ff5e00' },
           { name: 'Titanium', p: '#e2e8f0', s: '#64748b' },
           { name: 'Emerald Forge', p: '#10b981', s: '#06b6d4' },
           { name: 'Crimson Steel', p: '#ef4444', s: '#f97316' },
           { name: 'Nordic Frost', p: '#7dd3fc', s: '#cbd5e1' },
           { name: 'Champagne', p: '#d6b25e', s: '#a8a29e' },
           { name: 'Ultraviolet', p: '#8b5cf6', s: '#ec4899' }
          ].map(duo => {
           const curP = (state.settings?.customAccent || '#38bdf8').toLowerCase();
           const curS = (state.settings?.secondaryAccent || '#a855f7').toLowerCase();
           const active = curP === duo.p && curS === duo.s;
           return `
            <button type="button" onclick="appActions.setAccentDuo('${duo.p}', '${duo.s}')" class="px-2 py-1.5 rounded-xl border text-[9.5px] font-bold flex items-center space-x-1.5 transition tactile ${active ? 'bg-input border-white text-white shadow' : 'bg-input/70 border-sub text-slate-300 hover:border-slate-500'}">
             <span class="w-4 h-4 rounded-full shrink-0 border border-white/20" style="background: linear-gradient(135deg, ${duo.p} 50%, ${duo.s} 50%);"></span>
             <span class="truncate">${duo.name}</span>
            </button>
           `;
          }).join('')}
         </div>

         <!-- Independent Custom Pickers -->
         <div class="grid grid-cols-2 gap-2 pt-1 border-t border-sub/50">
          <div class="flex items-center space-x-2 bg-input p-1.5 rounded-xl border border-sub">
           <input type="color" value="${state.settings?.customAccent || '#38bdf8'}" onchange="appActions.setCustomAccent(this.value)" class="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer shrink-0">
           <div class="min-w-0">
            <div class="text-[8.5px] text-slate-400 uppercase font-bold">Primary</div>
            <div class="apex-num text-[10px] text-accent font-bold truncate">${state.settings?.customAccent || '#38bdf8'}</div>
           </div>
          </div>
          <div class="flex items-center space-x-2 bg-input p-1.5 rounded-xl border border-sub">
           <input type="color" value="${state.settings?.secondaryAccent || '#a855f7'}" onchange="appActions.setSecondaryAccent(this.value)" class="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer shrink-0">
           <div class="min-w-0">
            <div class="text-[8.5px] text-slate-400 uppercase font-bold">Secondary</div>
            <div class="apex-num text-[10px] text-accent-secondary font-bold truncate">${state.settings?.secondaryAccent || '#a855f7'}</div>
           </div>
          </div>
         </div>
         <div class="h-1.5 w-full rounded-full bg-accent-gradient"></div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Rest &amp; Alert Audio Cue</div>
         <div class="grid grid-cols-3 gap-1.5">
          ${[
           { k: 'chime', lbl: 'Chime' },
           { k: 'beep', lbl: 'Beep' },
           { k: 'off', lbl: 'Muted' }
          ].map(au => {
           const active = (state.settings?.audioCue || 'chime') === au.k;
           return `<button type="button" onclick="appActions.setAudioCue('${au.k}')" class="py-1.5 rounded-xl font-bold text-[10px] transition tactile ${active ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">${au.lbl}</button>`;
          }).join('')}
         </div>
        </div>

        <!-- Complete Data Management Engine -->
        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Data & Protocol Backup</div>
         <div class="grid grid-cols-2 gap-1.5 pt-0.5">
          <button type="button" onclick="appActions.exportBackup()" class="py-2 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-200 font-bold text-[10px] tactile">
           ⬇ Export JSON
          </button>
          <label class="py-2 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-200 font-bold text-[10px] text-center cursor-pointer tactile">
           ⬆ Restore JSON
           <input type="file" accept=".json" onchange="appActions.importBackup(event)" class="hidden">
          </label>
         </div>
         <button type="button" onclick="appActions.exportCsvSummary()" class="w-full py-2 bg-input border border-sub text-slate-300 hover:text-white rounded-xl font-bold text-[10px] tactile">
          ${ic('chart','w-3.5 h-3.5 mr-1')}Export Summary CSV
         </button>
         <div class="grid grid-cols-2 gap-1.5 pt-1 border-t border-sub/40">
          <button type="button" onclick="appActions.exportProgrammingBuilderJson()" class="py-1.5 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-300 font-bold text-[9.5px] tactile">
           ⬇ Export Protocols
          </button>
          <label class="py-1.5 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-300 font-bold text-[9.5px] text-center cursor-pointer tactile">
           ⬆ Import Protocols
           <input type="file" accept=".json" onchange="appActions.importProgrammingBuilderJson(event)" class="hidden">
          </label>
         </div>
        </div>

        <!-- 1-Click Data Health Check -->
        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="flex justify-between items-center">
          <div class="text-[10px] text-accent font-bold uppercase">Data Health Check</div>
          ${state.dataHealthReport ? `
           <span class="text-[9px] font-bold ${state.dataHealthReport.totalIssues === 0 ? 'text-emerald-400' : 'text-rose-300'}">
            ${state.dataHealthReport.totalIssues === 0 ? '✓ Clean' : `${state.dataHealthReport.totalIssues} Issue${state.dataHealthReport.totalIssues === 1 ? '' : 's'}`} (${state.dataHealthReport.scannedAt})
           </span>
          ` : ''}
         </div>
         <p class="text-[10px] text-slate-400">Scans for non-ISO/duplicate date keys, malformed sets, stuck timers, invalid anchors, and duplicate PR rows.</p>
         ${state.dataHealthReport && state.dataHealthReport.totalIssues > 0 ? `
          <div class="p-2 bg-rose-950/40 border border-rose-500/50 rounded-xl space-y-0.5 text-[9.5px] text-rose-200">
           ${(state.dataHealthReport.details || []).map(line => `<div>• ${line}</div>`).join('')}
          </div>
         ` : ''}
         <div class="grid grid-cols-2 gap-1.5">
          <button type="button" onclick="appActions.runDataHealthCheck()" class="py-2 bg-input hover:bg-slate-800 border border-sub rounded-xl text-slate-200 font-bold text-[10px] tactile">
           Run Scan
          </button>
          <button type="button" onclick="appActions.repairDataHealth()" class="py-2 ${state.dataHealthReport?.totalIssues > 0 ? 'bg-blue-600 hover:bg-blue-500 text-white shadow' : 'bg-input hover:bg-slate-800 border border-sub text-slate-300'} rounded-xl font-bold text-[10px] tactile">
           Auto-Repair &amp; Sync
          </button>
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-red-400 font-bold uppercase">Session Reset</div>
         <p class="text-[10px] text-slate-400">Clear background workouts or stuck resume banners freezing the interface.</p>
         <button type="button" onclick="appActions.forceClearActiveWorkout(event)" class="w-full py-2.5 bg-input hover:bg-red-950/60 text-red-400 border border-sub rounded-xl font-bold tactile">
          Reset Active Workout
         </button>
        </div>
       </div>

       <div class="space-y-3">
        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Load Rounding Precision</div>
         <div class="grid grid-cols-2 gap-1.5">
          <button type="button" onclick="appActions.setSetting('rounding', 2.5)" class="py-2 rounded-xl font-bold tactile ${Number(state.settings.rounding) === 2.5 ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">2.5 lbs (Precision)</button>
          <button type="button" onclick="appActions.setSetting('rounding', 5.0)" class="py-2 rounded-xl font-bold tactile ${Number(state.settings.rounding) === 5.0 ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">5.0 lbs (Standard)</button>
         </div>
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="text-[10px] text-accent font-bold uppercase">Weekly Overload Progression Model</div>
         <div class="grid grid-cols-3 gap-1.5">
          <button type="button" onclick="appActions.setSetting('progressionType', 'percent')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'percent' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">% (+1.5%/wk)</button>
          <button type="button" onclick="appActions.setSetting('progressionType', 'absolute')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'absolute' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">Load (+5/wk)</button>
          <button type="button" onclick="appActions.setSetting('progressionType', 'reactive')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'reactive' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">Reactive (0%)</button>
         </div>
        </div>

        <!-- Merge Lift Variants History Cleanup Tool -->
        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div>
          <div class="text-[10px] text-accent font-bold uppercase">Merge Lift Variants (History Cleanup)</div>
          <div class="text-[9px] text-slate-400">Combine split modifier tags (e.g. Barbell + Touch &amp; Go → Touch &amp; Go) across all logs, PRs &amp; anchors.</div>
         </div>
         ${(() => {
          const counts = {};
          const addKey = (k, inc = 0) => {
           if (!k) return;
           counts[k] = (counts[k] || 0) + inc;
          };
          const toRawKey = (name, mods) => {
           const cleanName = String(name || '').trim();
           if (!cleanName) return '';
           const arr = Array.isArray(mods) ? mods : (typeof mods === 'string' ? mods.split(',') : []);
           const cleanMods = arr.map(s => String(s || '').trim()).filter(Boolean).sort();
           return cleanMods.length ? `${cleanName} [${cleanMods.join(', ')}]` : cleanName;
          };
          const scanExList = (list) => {
           if (!Array.isArray(list)) return;
           list.forEach(ex => {
            if (!ex) return;
            const k = toRawKey(ex.exercise || ex.name, ex.modifiers);
            if (k) addKey(k, 1);
           });
          };

          Object.keys(state.dayLogs || {}).forEach(dKey => {
           const log = state.dayLogs[dKey];
           if (!log) return;
           scanExList(log.workout?.exercises);
           scanExList(log.exercises);
          });
          Object.keys(state.savedStaged || {}).forEach(dKey => scanExList(state.savedStaged[dKey]));
          if (Array.isArray(state.history)) {
           state.history.forEach(h => {
            if (!h) return;
            scanExList(h.workout?.exercises);
            scanExList(h.exercises);
           });
          }
          const prKeys = new Set();
          if (Array.isArray(state.prLedger)) {
           state.prLedger.forEach(pr => {
            if (pr && pr.lift) {
             const pk = String(pr.lift).trim();
             if (pk) {
              prKeys.add(pk);
              addKey(pk, 0);
             }
            }
           });
          }
          [state.e1rms, state.anchorE1rms].forEach(m => {
           if (m) Object.keys(m).forEach(k => addKey(String(k).trim(), 0));
          });
          Object.values(state.exercises || {}).forEach(list => {
           if (Array.isArray(list)) list.forEach(n => addKey(String(n || '').trim(), 0));
          });

          const allVariants = Object.keys(counts).sort();
          const fromVariants = allVariants.filter(v => (counts[v] || 0) > 0 || prKeys.has(v));
          const fmtOpt = (v, isFrom = false) => {
           const c = counts[v] || 0;
           const label = c > 0
            ? `${v} (${c} log${c === 1 ? '' : 's'})`
            : (isFrom && prKeys.has(v) ? `${v} (PR only)` : v);
           return `<option value="${String(v).replace(/"/g, '&quot;')}">${label}</option>`;
          };
          const fromOpts = fromVariants.length
           ? fromVariants.map(v => fmtOpt(v, true)).join('')
           : '<option value="">No logged variants found</option>';
          const toOpts = allVariants.map(v => fmtOpt(v, false)).join('');
          return `
           <div class="space-y-1.5 pt-0.5">
            <div>
             <label class="text-[8.5px] text-slate-400 uppercase font-bold">From (Merge &amp; Remove)</label>
             <select id="merge-variant-from" class="w-full bg-input border border-sub rounded-xl p-1.5 text-white text-[11px] font-bold mt-0.5 focus:outline-none">
              ${fromOpts}
             </select>
            </div>
            <div>
             <label class="text-[8.5px] text-slate-400 uppercase font-bold">Into (Keep Target)</label>
             <select id="merge-variant-to" class="w-full bg-input border border-sub rounded-xl p-1.5 text-accent text-[11px] font-bold mt-0.5 focus:outline-none">
              ${toOpts}
             </select>
            </div>
            <button type="button" onclick="appActions.mergeLiftVariants(document.getElementById('merge-variant-from').value, document.getElementById('merge-variant-to').value)" class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[10px] tactile shadow">
             Merge Variant History &amp; Sync
            </button>
           </div>
          `;
         })()}
        </div>

        <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
         <div class="flex flex-wrap justify-between items-center gap-1.5">
          <div class="text-[10px] text-accent font-bold uppercase">Movement Anchors &amp; Best (${Object.keys(state.e1rms || {}).length} Variants)</div>
          <button type="button" onclick="appActions.recalculateAllE1rmsFromHistory()" class="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[9.5px] font-bold tactile shadow shrink-0" title="Rebuild e1RMs, anchors & PRs from logged history using active formula (1-10r @ >=7.0 RPE)">
           ${ic('refresh','w-3 h-3 mr-1')}Recalc All from History
          </button>
         </div>
         <div class="text-[9px] text-slate-400">Rebuilds all anchors &amp; PRs from reliable diagnostic sets (1–10r @ ≥7.0 RPE) using your active 1RM formula.</div>
         <div class="max-h-56 overflow-y-auto space-y-1.5 pr-1">${e1rmInputs}</div>
        </div>
       </div>
      </div>

      <button type="button" onclick="appActions.saveSettings()" class="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl text-xs font-bold text-white transition tactile shadow-lg font-mono">
       Save System Settings & Sync &rarr;
      </button>
     </main>
    `;
   }

   // 12. PROGRAM LIBRARY SCREEN (Public Built-In + Private Synced Pack)
   else if (state.screen === 'library') {
    const privateList = Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets : [];
    const showPrivate = state.libraryShowPrivate !== false;
    const activeCat = state.libraryCategory || 'All';
    const searchQ = String(state.librarySearch || '').trim().toLowerCase();

    const inferCategory = (p) => {
      if (p.category) return p.category;
      const hay = `${p.name || ''} ${p.author || ''}`.toLowerCase();
      if (hay.includes('rts') || hay.includes('tuchscherer') || hay.includes('emerging strategies')) return 'RTS';
      if (hay.includes('bbm') || hay.includes('barbell medicine')) return 'BBM';
      if (hay.includes('5/3/1') || hay.includes('531') || hay.includes('wendler')) return '5/3/1';
      return 'Others';
    };

    const pool = [
      ...programPresets.map(p => ({ ...p, isPrivate: false, _cat: inferCategory(p) })),
      ...(showPrivate ? privateList.map(p => ({ ...p, isPrivate: true, _cat: inferCategory(p) })) : [])
    ];

    const filteredPool = pool
      .filter(p => activeCat === 'All' || p._cat === activeCat)
      .filter(p => !searchQ || `${p.name} ${p.author || ''} ${p.desc || ''}`.toLowerCase().includes(searchQ))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' }));

    const selectedProg = filteredPool.find(p => p.id === state.selectedProgramId) || pool.find(p => p.id === state.selectedProgramId) || filteredPool[0] || pool[0] || { splits: { 4: {} }, macro: [] };
    const variantKeys = selectedProg.variants ? Object.keys(selectedProg.variants) : [];
    const selectedVariantKey = variantKeys.length
      ? (variantKeys.includes(state.selectedProgramVariant) ? state.selectedProgramVariant : (variantKeys.includes('MC') ? 'MC' : variantKeys[0]))
      : null;
    const activeVariant = selectedVariantKey ? selectedProg.variants[selectedVariantKey] : null;
    const activeMacro = activeVariant?.macro || selectedProg.macro || [];
    const activeSplits = activeVariant?.splits || selectedProg.splits || {};
    const activeBlueprints = activeVariant?.splitBlueprints || selectedProg.splitBlueprints || null;

    const availableDays = Object.keys(activeSplits).map(Number).sort((a, b) => a - b);
    const selectedDays = availableDays.includes(state.selectedProgramDays) ? state.selectedProgramDays : (availableDays.includes(4) ? 4 : (availableDays[0] || 4));
    const assignedSplit = activeSplits[selectedDays] || activeSplits[availableDays[0]] || {};
    const includeSingles = Boolean(state.selectedProgramIncludeSingles);
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const scheduleCards = [1, 2, 3, 4, 5, 6, 0].map(dIdx => {
      const dayName = assignedSplit[dIdx] || 'Rest & Recovery';
      const bpSlots = activeBlueprints && activeBlueprints[dayName] ? activeBlueprints[dayName] : null;
      return `
       <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1 text-xs font-mono">
        <div class="flex justify-between items-center gap-2">
         <span class="font-bold text-slate-400 w-10 shrink-0">${dayLabels[dIdx]}</span>
         <span class="text-slate-200 font-bold text-right truncate">${dayName}</span>
        </div>
        ${bpSlots && bpSlots.length ? `
         <div class="pt-1 border-t border-sub/40 space-y-0.5 text-[9.5px] text-slate-400">
          ${bpSlots.map(s => {
            let sch = s.scheme || 'Straight Sets';
            if (!includeSingles && /primer single|1@8|top single/i.test(sch)) sch = 'Top Set + Back-off';
            return `<div class="flex justify-between gap-2"><span class="text-slate-300 truncate">${s.exercise}${s.modifiers?.length ? ' (' + s.modifiers.join(', ') + ')' : ''}</span><span class="text-accent shrink-0">${sch}</span></div>`;
          }).join('')}
         </div>
        ` : ''}
       </div>
      `;
    }).join('');

    const catCounts = { All: pool.length, RTS: 0, BBM: 0, '5/3/1': 0, Others: 0 };
    pool.forEach(p => { if (catCounts[p._cat] !== undefined) catCounts[p._cat]++; else catCounts.Others++; });

    html += `
     <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
      ${typeof window.renderPlanHubBar === 'function' ? window.renderPlanHubBar('library') : ''}
      <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2 text-xs font-bold text-white font-mono">
       <span class="flex items-center gap-1.5">
        <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        Program Templates
       </span>
       <div class="flex flex-wrap items-center gap-1.5">
        <button type="button" onclick="appActions.toggleLibraryPrivate()" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${showPrivate ? 'bg-accent/15 border-accent/50 text-accent' : 'bg-input border-sub text-slate-400 hover:text-white'}" title="Show or hide your private imported templates">
         ${showPrivate ? `Private (${privateList.length}): ON` : `Public Only`}
        </button>
        <label class="px-2 py-1 rounded-lg bg-input border border-sub hover:border-accent/60 text-slate-200 text-[9.5px] font-bold cursor-pointer tactile">
         + Import Pack
         <input type="file" accept=".json,application/json" onchange="appActions.importPrivateProgramPack(this)" class="hidden">
        </label>
        ${privateList.length ? `<button type="button" onclick="appActions.clearPrivateProgramPack()" class="px-2 py-1 rounded-lg bg-input border border-sub hover:text-rose-400 text-slate-400 text-[9.5px] font-bold tactile" title="Clear imported private pack">Clear</button>` : ''}
       </div>
      </div>

      <!-- Category Filter & Search -->
      <div class="space-y-2 font-mono">
       <div class="grid grid-cols-5 gap-1 p-0.5 bg-input rounded-xl border border-sub/70 text-[10px]">
        ${['All', 'RTS', 'BBM', '5/3/1', 'Others'].map(cat => `
         <button type="button" onclick="appActions.setLibraryCategory('${cat}')" class="py-1.5 rounded-lg font-bold transition tactile ${activeCat === cat ? 'bg-accent text-black shadow-sm' : 'text-slate-400 hover:text-white'}">
          ${cat} <span class="opacity-70 text-[8.5px]">${catCounts[cat]}</span>
         </button>
        `).join('')}
       </div>
       <input type="text" value="${String(state.librarySearch || '').replace(/"/g, '&quot;')}" oninput="appActions.setLibrarySearch(this.value)" placeholder="Search programs (e.g. Bishop, Bodybuilding, Bridge, 5/3/1)..." class="w-full bg-input border border-sub rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-accent">
      </div>

      ${filteredPool.length ? `
       <div class="grid grid-cols-2 md:grid-cols-4 gap-1.5 font-mono text-xs max-h-56 overflow-y-auto pr-0.5">
        ${filteredPool.map(p => `
         <button type="button" onclick="appActions.selectProgramPreset('${p.id}')" class="p-2 rounded-xl border transition text-left tactile ${selectedProg.id === p.id ? 'bg-blue-600 text-white font-bold border-blue-500 shadow-lg' : 'bg-card-sub text-slate-300 border-sub hover:bg-slate-800'}">
          <div class="flex items-center justify-between gap-1">
           <span class="truncate text-[11px] font-bold">${p.name}</span>
           ${p.isPrivate ? `<span class="text-[8px] px-1 py-0.5 rounded bg-black/30 border border-white/15 shrink-0">PRIV</span>` : ''}
          </div>
          <div class="text-[9px] opacity-75 truncate">${p.author || p._cat}${p.variants ? ` • ${Object.keys(p.variants).join('/')}` : ''}</div>
         </button>
        `).join('')}
       </div>
      ` : `<div class="p-4 text-center text-xs font-mono text-slate-400 bg-card-sub rounded-2xl border border-sub">No matching programs found.</div>`}

      <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 text-xs font-mono shadow-xl w-full">
       <div class="flex flex-wrap justify-between items-start gap-2 border-b border-sub pb-2">
        <div class="min-w-0 flex-1">
         <div class="flex flex-wrap items-center gap-1.5">
          <h2 class="text-sm md:text-base font-bold text-white">${selectedProg.name || 'Program'}</h2>
          ${selectedProg.isPrivate ? `<span class="text-[8.5px] px-1.5 py-0.5 rounded-md bg-accent/15 border border-accent/40 text-accent font-bold">Private Pack</span>` : ''}
         </div>
         <p class="text-[10px] text-slate-400 mt-0.5">${selectedProg.author || ''} • ${selectedProg.desc || ''}</p>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 shrink-0">
         ${variantKeys.length ? `
          <div class="flex items-center space-x-0.5 bg-input p-1 rounded-xl border border-sub" title="Cycle Variant (Early / Mid / Late Cycle)">
           ${variantKeys.map(vk => `
            <button type="button" onclick="appActions.setProgramPresetVariant('${vk}')" class="px-2 py-1 rounded-lg text-[10px] font-bold transition tactile ${selectedVariantKey === vk ? 'bg-accent text-black shadow-sm' : 'text-slate-400 hover:text-white'}">
             ${vk}
            </button>
           `).join('')}
          </div>
         ` : ''}
         <div class="flex items-center space-x-0.5 bg-input p-1 rounded-xl border border-sub">
          ${availableDays.map(d => `
           <button type="button" onclick="appActions.setProgramPresetDays(${d})" class="px-2.5 py-1 rounded-lg text-xs font-bold transition tactile ${selectedDays === d ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}">
            ${d}D
           </button>
          `).join('')}
         </div>
        </div>
       </div>

       <!-- Optional 1@8 Top Singles Toggle -->
       <div class="flex items-center justify-between gap-2 bg-input/80 px-3 py-2 rounded-xl border border-sub/70">
        <div class="min-w-0">
         <div class="text-[10px] font-bold text-slate-200">Include 1@8 Top Singles</div>
         <div class="text-[9px] text-slate-400">${includeSingles ? 'ON — Keeps 1@8 primer singles where programmed' : 'OFF — Converts 1@8 primers to clean working sets'}</div>
        </div>
        <button type="button" onclick="appActions.toggleProgramIncludeSingles()" class="px-2.5 py-1 rounded-lg border text-[10px] font-bold tactile shrink-0 ${includeSingles ? 'bg-accent text-black border-accent' : 'bg-card-sub text-slate-400 border-sub hover:text-white'}">
         ${includeSingles ? 'ON' : 'OFF'}
        </button>
       </div>

       <div class="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
        <div class="space-y-2">
         <div class="text-[10px] text-accent font-bold uppercase">Mesocycle Periodization Sequence</div>
         <div class="space-y-1.5">
          ${activeMacro.map((m, idx) => `
           <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-xs">
            <span class="text-slate-300 font-bold">${idx + 1}. ${m.phase}</span>
            <span class="text-slate-400">${m.openEnded ? '∞ ES (Open-Ended)' : `${m.weeks} Weeks`}</span>
           </div>
          `).join('')}
         </div>
        </div>

        <div class="space-y-2">
         <div class="text-[10px] text-accent font-bold uppercase">${selectedDays}-Day Weekly Split${selectedVariantKey ? ` (${selectedVariantKey})` : ''}</div>
         <div class="space-y-1.5">${scheduleCards}</div>
        </div>
       </div>

       <button type="button" onclick="appActions.launchProgramPreset('${selectedProg.id}', ${selectedDays})" class="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-2xl text-xs font-bold text-white shadow-xl tactile">
        ${ic('bolt','w-3.5 h-3.5 mr-1')}Apply ${selectedDays}-Day${selectedVariantKey ? ' ' + selectedVariantKey : ''} Blueprint to Calendar &rarr;
       </button>
      </div>
     </main>
    `;
   }

   // 13. SPLIT BLUEPRINT BUILDER SCREEN
   else if (state.screen === 'splits') {
    const blueprintNames = alphaSort(Object.keys(state.customSplitBlueprints || {}));
    const activeBlueprintName = state.editingBlueprintName || blueprintNames[0];
    const activeSlots = state.customSplitBlueprints?.[activeBlueprintName] || [];

    const slotsHtml = activeSlots.map((slot, idx) => {
     const cleanMods = sanitizeModifiers(slot.modifiers);
     return `
      <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5 shadow-sm">
       <div class="flex justify-between items-start">
        <div>
         <div class="flex items-center space-x-1.5 font-mono mb-0.5">
  <span class="text-[9px] text-accent uppercase font-bold mr-1">${slot.category}</span>${['Main', 'Secondary', 'Assistance'].map(t => `
    <button type="button"
   onclick="appActions.updateSplitSlotTier('${activeBlueprintName}', ${idx}, '${t}')"
   class="px-1.5 py-0.5 rounded text-[8.5px] border font-bold transition tactile ${slot.tier === t ? 'bg-accent/20 text-accent border-accent' : 'bg-input text-slate-400 border-sub hover:text-white'}">
   ${t}
    </button>
  `).join('')}
</div>
         <h4 class="text-xs font-bold text-white mt-0.5">${slot.exercise}</h4>
        </div>
        <button type="button" onclick="appActions.deleteBlueprintSlot('${activeBlueprintName}', ${idx})" class="text-slate-400 hover:text-red-400 text-xs font-bold px-2 py-1 bg-card-sub rounded-lg border border-sub tactile">✕</button>
       </div>
       ${cleanMods.length ? `
        <div class="flex flex-wrap gap-1">
         ${cleanMods.map(m => `<span class="text-[10px] bg-card-sub text-accent px-1.5 py-0.5 rounded-md border border-sub">${m}</span>`).join('')}
        </div>
       ` : ''}
       <div class="text-[10px] text-slate-400 pt-1 border-t border-sub/50 flex justify-between">
        <span>Prescription: <b class="text-slate-200">${slot.scheme}</b></span>
       </div>
      </div>
     `;
    }).join('');

    html += `
     <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
      ${typeof window.renderPlanHubBar === 'function' ? window.renderPlanHubBar('splits') : ''}
      <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono">
       <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
  Weekly Splits</span>
       <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start w-full">
       <div class="md:col-span-4 bg-card-sub p-3 rounded-2xl border border-sub space-y-2 font-mono text-xs">
        <div class="text-[10px] text-accent font-bold uppercase">Workout Split Templates</div>
        <div class="space-y-1 max-h-56 overflow-y-auto pr-1">
         ${blueprintNames.map(bName => `
          <button type="button" onclick="appActions.selectEditingBlueprint('${bName}')" class="w-full text-left p-2 rounded-xl border transition truncate tactile ${activeBlueprintName === bName ? 'bg-blue-600 text-white font-bold border-blue-500 shadow' : 'bg-input text-slate-300 border-sub hover:bg-slate-800'}">
           ${bName}
          </button>
         `).join('')}
        </div>

        <div class="pt-2 border-t border-sub/50 space-y-1.5">
         <input type="text" placeholder="New template name..." value="${state.newBlueprintName || ''}" oninput="state.newBlueprintName = this.value" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-white focus:outline-none">
         <button type="button" onclick="appActions.createNewBlueprint()" class="w-full py-2 bg-blue-600 text-white rounded-xl font-bold tactile">+ Create Template</button>
        </div>
       </div>

       <div class="md:col-span-8 bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
        <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
         <div class="min-w-0">
          <span class="text-[9px] text-accent font-bold uppercase">Active Split</span>
          <h3 class="text-sm font-bold text-white truncate">${activeBlueprintName}</h3>
         </div>
         <div class="flex flex-wrap items-center gap-1.5 shrink-0">
         <button type="button"
  onclick="appActions.toggleSplitGppMode('${activeBlueprintName}')"
  class="px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition tactile ${activeSlots.every(s => s.tier === 'Assistance') && activeSlots.length > 0 ? 'bg-accent/20 text-accent border-accent' : 'bg-input text-slate-400 border-sub hover:text-white'}">
  ${ic('activity','w-3.5 h-3.5 mr-1')}GPP Mode
</button>
<button type="button" onclick="appActions.addSlotToBlueprint('${state.editingBlueprintName}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-bold text-xs tactile">
  + Add Slot
</button>
         <button type="button" onclick="appActions.deleteBlueprint('${activeBlueprintName}')" class="px-2.5 py-1.5 bg-input text-slate-400 hover:text-red-400 border border-sub rounded-xl tactile">Delete</button>
         </div>
        </div>

        <div class="space-y-2">
         ${slotsHtml.length ? slotsHtml : `<div class="text-center py-8 text-slate-500">No movement slots in this blueprint. Tap "+ Slot" to add.</div>`}
        </div>
       </div>
      </div>
     </main>
    `;
   }

   // 15. UNIFIED SYSTEM & GUIDE HUB (How to Use | FAQ | System & Math)
   else if (state.screen === 'guide' || state.screen === 'about') {
    const activeGuideTab = state.systemGuideTab || (state.screen === 'about' ? 'system' : 'howto');

    const phasesList = alphaSort(availablePhases).map(ph => `
     <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
      <div class="text-xs font-bold text-white flex justify-between items-center">
       <span>${ph === 'DUP' ? 'Adaptive DUP' : ph}</span>
       ${currentRealTimePos.phase === ph ? `<span class="text-[8px] bg-blue-600 text-white px-2 py-0.5 rounded-md font-black">CURRENT</span>` : ''}
      </div>
      <p class="text-[10px] text-slate-400 leading-relaxed">${phaseDescriptions[ph] || 'Mesocycle training block'}</p>
     </div>
    `).join('');

    const hSchemesList = alphaSort(hypertrophySchemes).map(s => `
     <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
      <span class="text-xs font-bold text-accent">${s}</span>
      <p class="text-[10px] text-slate-400 leading-tight">${schemeDescriptions[s] || 'Autoregulated training prescription'}</p>
     </div>
    `).join('');

    const sSchemesList = alphaSort(strengthSchemes).map(s => `
     <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
      <span class="text-xs font-bold text-indigo-400">${s}</span>
      <p class="text-[10px] text-slate-400 leading-tight">${schemeDescriptions[s] || 'Autoregulated training prescription'}</p>
     </div>
    `).join('');

    html += `
     <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
      ${typeof window.renderProfileHubBar === 'function' ? window.renderProfileHubBar('guide') : ''}
      <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
       <span class="flex items-center gap-1.5">
        <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="16" y2="12"/><line x1="12" x2="12.01" y1="8" y2="8"/></svg>
        System &amp; Guide
       </span>
       <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
      </div>

      <!-- 3-Tab Segmented Switcher -->
      <div class="grid grid-cols-3 gap-1.5 p-1 bg-input rounded-2xl border border-sub font-mono text-xs w-full">
       <button type="button" onclick="appActions.setSystemGuideTab('howto')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'howto' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
        How to Use
       </button>
       <button type="button" onclick="appActions.setSystemGuideTab('faq')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'faq' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
        FAQ
       </button>
       <button type="button" onclick="appActions.setSystemGuideTab('system')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'system' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
        System &amp; Math
       </button>
      </div>

      ${activeGuideTab === 'howto' ? `
       <!-- TAB 1: HOW TO USE -->
       <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
        <div class="flex justify-between items-center">
         <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Daily &amp; Weekly Workflow</span>
         <span class="text-[9px] text-slate-400">${window.apexCore?.APP_VERSION || ''}</span>
        </div>
        <div class="space-y-2 text-[10.5px] text-slate-300 leading-relaxed">
         <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
          <div><b class="text-white">Morning Weigh-In &amp; Readiness:</b> Tap today on the Calendar (or the top quick-launch bar) to log morning bodyweight and complete the 7-point Readiness intake. Optional muscle-specific soreness pinpoints refine Adaptive DUP and Block Review.</div>
         </div>
         <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
          <div><b class="text-white">Stage Your Session:</b> Review your split, check Planned Workout Fatigue vs. your recovery ceiling, and adjust schemes or 1@8 primers. In <b>Adaptive DUP</b>, tap any card's <span class="text-accent font-bold">✦</span> pill to cycle <code class="text-white">Auto → Force → Hyp → Speed</code> for that lift alone.</div>
         </div>
         <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
          <div><b class="text-white">Execute on the Floor:</b> Log weight, reps, and discrete 0.5 RPE, then tap <b>Log</b>. Rest countdowns auto-fire (30s for BFR, 15s for Superset transitions). Use <b>Ghost Pacer</b> to track 90-day and All-Time rep-zone benchmarks live.</div>
         </div>
         <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">4</span>
          <div><b class="text-white">Finish &amp; Sync:</b> Tap <b>Finish Session</b>, confirm duration and session RPE (sRPE) to feed ACWR &amp; Foster Load, and save. Edits batch-sync automatically to Supabase across devices.</div>
         </div>
         <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
          <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">5</span>
          <div><b class="text-white">Review Blocks &amp; Emerging Strategies:</b> Track per-lift Peak Week vs. Current e1RM in <b>Training Blocks</b>. When 2+ lifts stall past peak (or a fixed block ends), run the <b>Block Review &amp; Transition Wizard</b> to blend anchors, apply volume deltas, and archive what worked.</div>
         </div>
        </div>
       </div>

       <!-- Floor Controls Legend -->
       <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
        <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Active Logger Controls Legend</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">⚡ Bolt Icon (Inline Load Calc)</div>
          <div class="text-slate-400">Reverse-calculate e1RM, switch RPE vs. direct %, inspect last 10 sessions, and apply targets directly to open sets.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">Tap Target Prescription</div>
          <div class="text-slate-400">Tap any set's <code class="text-accent">Load×Reps @RPE</code> target to tweak that set or scale all remaining open sets inline.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">🔥 Calibration Set (@9.0) &amp; ⚡ Skip Back-offs</div>
          <div class="text-slate-400">Main-lift toggles to push a top grounding set to @9.0 or trim remaining down-sets when short on time or recovery.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">Joint Discomfort (0–3) &amp; 1-Tap BFR</div>
          <div class="text-slate-400">Flagging <code class="text-rose-300">2 Nag</code> or <code class="text-rose-300">3 Sharp</code> unlocks <b>⚡ Switch to BFR (30-15-15-15)</b> or same-muscle <b>Quick Swap</b>.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">Superset Link ↑ &amp; Awake Toggle</div>
          <div class="text-slate-400">Link adjacent movements via the ⋮ menu (15s transition timer) and tap <b>Awake</b> in the sticky header to keep your screen on.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-white">Desktop Shortcuts</div>
          <div class="text-slate-400">Press <code class="text-accent">Ctrl/Cmd + K</code> anywhere for Quick Jump, or <code class="text-accent">Enter</code> on the Logger to log the next open set.</div>
         </div>
        </div>
       </div>

       <!-- Key Modules Quick Overview -->
       <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
        <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Integrated Engine Modules</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-accent">Emerging Strategies (∞ ES) &amp; Adaptive DUP</div>
          <div class="text-slate-400">Run blocks open-ended until diagnostic e1RMs peak, while Adaptive DUP rotates Force, Hypertrophy, and Speed schemes using readiness, ACWR, and prior-session memory.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-emerald-300">Nutrition &amp; Adaptive TDEE</div>
          <div class="text-slate-400">Log meals and weigh-ins to estimate real-world TDEE; calorie surplus/deficit velocity automatically scales your MAV/MRV volume landmarks.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-indigo-300">✦ AI Performance Coach</div>
          <div class="text-slate-400">Reads your active block, ACWR, joint watchlist, recent logs, and profile constraints to give grounded training and programming feedback.</div>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
          <div class="font-bold text-slate-200">Exercise Catalog &amp; Gym Inventory</div>
          <div class="text-slate-400">Customize movements, per-exercise muscle weights, rep overrides, DB caps, 2:1 cable pulley ratios, and specialty bar tare weights.</div>
         </div>
        </div>
       </div>
      ` : activeGuideTab === 'faq' ? `
       <!-- TAB 2: FAQ -->
       <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-1 font-mono text-xs shadow-sm">
        <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Frequently Asked Questions</span>
        <p class="text-[10px] text-slate-400">Plain-English answers to how APEX handles telemetry, autoregulation, sync, and data cleanup.</p>
       </div>

       <div class="space-y-2 font-mono text-xs">
        <details open class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>Why are Dynamic Effort, BFR, Density, or Deload sets excluded from e1RM charts?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Low-RPE speed work (e.g. 60–70% Dynamic Effort), BFR occlusion, Density Blocks, and Deloads do not reflect true maximal strength. APEX applies a <b>Diagnostic e1RM Gate (RPE ≥ 7.0)</b> so those sessions still count toward tonnage, volume landmarks, and ACWR without causing fake drops on your e1RM chart or Emerging Strategies stall detector.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>When should I end an open-ended Emerging Strategies (ES) block?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Toggle <b>∞ ES</b> on your active block in <b>Training Blocks</b>. APEX tracks each lift's diagnostic e1RM week over week alongside your historical <b>Time-to-Peak (TTP)</b>. Keep rolling while lifts are <b>Climbing</b> or <b>At Peak</b>; once 2+ lifts (or half your Main lifts) log 2 consecutive flat/down diagnostic weeks (<b>Past Peak</b>), use the <b>Block Wizard</b> or insert a 1-week Deload/Pivot.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>How does Adaptive DUP pick schemes—and can I override a single lift?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          In <b>Adaptive DUP</b> phase, APEX inspects your 3-day rolling readiness, ACWR workload ratio, localized soreness, and joint flags to route each movement into <b>Force</b>, <b>Hypertrophy</b>, or <b>Speed/High-SFR</b>—and uses <b>Sticky Rotation Memory</b> to avoid repeating the exact same bucket back-to-back unless fatigue forces a pullback. To override one lift on Staging, tap its <b class="text-accent">✦</b> pill to cycle <code class="text-white">Auto → Force → Hyp → Speed</code>.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>What should I do if a joint starts nagging mid-workout?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Tap <b>2 Nag</b> or <b>3 Sharp</b> on the card's Joint Discomfort bar. APEX immediately surfaces <b>⚡ Switch to BFR (30-15-15-15)</b> (drops open sets to 27.5% e1RM with a 30s countdown timer) plus same-muscle <b>Quick Swap</b> alternatives scaled to their own anchors. Any lift flagged ≥ 2/3 also appears on your 30-day <b>Athlete Profile</b> watchlist and triggers a BFR shortcut the next time you stage it.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>How do I merge split lift variants or clean up 0-log entries?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Go to <b>Preferences → Merge Lift Variants</b>, pick the old variant in <b>From</b> and your canonical lift in <b>Into</b>, and tap <b>Merge Variant History &amp; Sync</b>. It rewrites all logs, templates, PRs, and anchors and overwrites Supabase cleanly. Then run <b>Data Health Check → Auto-Repair &amp; Sync</b> to prune any leftover 0-log orphan anchors without touching your Exercise Catalog.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>What if I mis-log a set or trigger an accidental PR?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Just edit the weight, reps, or RPE right on the logged row—APEX automatically recalculates your session peak e1RM and rolls back the PR badge and PR Ledger if the corrected value falls below your previous record. Deleting a set also pops a 5-second <b>Undo</b> toast.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>How do Offline Mode and Supabase Cloud Sync work?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          APEX saves every tap locally first so it works with zero reception in a basement gym. When signed into Supabase, edits batch-sync after a short debounce and push immediately when you background the app or finish a session. Tap the top-right <b>Synced</b> pill anytime to inspect pending edits or force a manual push/pull.
         </div>
        </details>

        <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
         <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
          <span>How can I customize my RPE chart or progression protocols?</span>
          <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
         </summary>
         <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
          Open <b>Analytics → Tools</b> to edit or auto-fit a personal RPE curve from your logged 6–20 rep sets. Open <b>Progression Protocols</b> to tune set counts, load drops, rest timers, or create custom protocols—either globally or scoped to a single training phase.
         </div>
        </details>
       </div>
      ` : `
       <!-- TAB 3: SYSTEM & MATH -->
       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Technical Integrity Heuristic (80% Execution Rule)</span>
        <p class="text-[10px] text-slate-300 leading-relaxed">
         Rate perceived exertion based on the hardest positional deviation rather than mere bar completion. If lumbar flexion occurs, bar velocity abruptly stalls, or knees collapse inward, the repetition has reached technical failure. Grade sets based on technical integrity to safeguard connective tissue and preserve accurate e1RM metrics.
        </p>
       </div>

       <!-- 1RM Mathematical Prediction Models -->
       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">1RM Prediction Mathematical Models</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
         <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
          <div class="text-xs font-bold text-accent">APEX RPE Engine</div>
          <div class="text-[9px] text-slate-300 font-mono">Formula: % = 100 - (Reps - 1 + RIR) &times; 2.15</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Multi-point autoregulated table correlating Reps In Reserve (10.0 - RPE) directly with neurological motor unit recruitment. Most accurate across all rep ranges.
          </p>
         </div>
         <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
          <div class="text-xs font-bold text-blue-400">Epley Formula (1985)</div>
          <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; (1 + Reps / 30)</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Competitive standard for powerlifting. Assumes a linear 3.33% strength drop per repetition; optimal between 1 and 10 reps.
          </p>
         </div>
         <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
          <div class="text-xs font-bold text-indigo-400">Brzycki Formula (1993)</div>
          <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; (36 / (37 - Reps))</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Slightly more conservative than Epley on intermediate rep ranges. Highly reliable between 3 and 8 reps; caps asymptote at 36 reps.
          </p>
         </div>
         <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
          <div class="text-xs font-bold text-emerald-400">Wathan Formula (1994)</div>
          <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = (100 &times; W) / (48.8 + 53.8 &times; e^(-0.075 &times; Reps))</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Exponential decay function preventing 1RM overestimation during high-repetition metabolic endurance efforts (&gt;10 reps).
          </p>
         </div>
         <div class="bg-input p-3 rounded-2xl border border-sub space-y-1 md:col-span-2">
          <div class="text-xs font-bold text-accent">Lombardi Power Law (1989)</div>
          <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; Reps^0.10</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Non-linear geometric power function. Provides a gentle decay curve that models fatigue resistance on high mechanical tension efforts.
          </p>
         </div>
        </div>
       </div>

       <!-- Telemetry Guardrails: Diagnostic e1RM, ACWR, Landmarks & TDEE -->
       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Telemetry Guardrails, Workload &amp; Energy Scaling</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-emerald-300">Diagnostic e1RM Gate</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Charts, TTP, and Emerging Strategies peak tracking require completed sets at <b>RPE ≥ 7.0</b> and automatically exclude Deload, Recovery, Dynamic Effort, BFR, Density, and 3/7 Ladder sessions.
          </p>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-pink-300">ACWR (Foster Load = Duration &times; sRPE)</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Compares 7-day Acute Load to 28-day Chronic Load. <b>0.80–1.30x</b> is the productive sweet spot; <b>&gt;1.35x</b> trips the Systemic Fatigue Alert and biases Adaptive DUP toward Speed / High-SFR work.
          </p>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-accent">Volume Landmarks (MV / MEV / MAV / MRV)</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Tracks weekly fractional sets per muscle group (primary 1.0&times;, synergist 0.5–0.75&times;). Supports both Raw Sets and RPE-weighted Effective Sets in Analytics → Volume.
          </p>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-teal-300">Adaptive TDEE &amp; Calorie-Aware Volume</div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
           Blends 21-day caloric intake with bodyweight trend (3,500 kcal/lb) to estimate live TDEE and automatically trims upper MAV/MRV ceilings during sustained deficits.
          </p>
         </div>
        </div>
       </div>

       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Tension Continuum &amp; Rep Range Architecture</span>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-indigo-300">1 - 5 Reps (High Tension / Neural)</div>
          <p class="text-[9px] text-slate-400 leading-tight">
           &gt;85% 1RM. High-threshold motor unit recruitment and maximal rate coding. Pure strength and myofibrillar force development with minimal intra-set metabolic waste.
          </p>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-accent">6 - 12 Reps (Hypertrophic Optimal)</div>
          <p class="text-[9px] text-slate-400 leading-tight">
           70-82% 1RM. Optimal balance between mechanical tension, effective repetition volume, and manageable joint shear. High stimulus-to-fatigue ratio across compound lifts.
          </p>
         </div>
         <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
          <div class="text-xs font-bold text-emerald-300">12 - 20+ Reps (Metabolic Accumulation)</div>
          <p class="text-[9px] text-slate-400 leading-tight">
           50-68% 1RM. Traps metabolic byproducts (lactate, H+), causing cellular swelling and sarcoplasmic expansion. Ideal for calves, arms, and trunk without axial fatigue.
          </p>
         </div>
        </div>
       </div>

       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Autoregulated Overload &amp; Fatigue Stop Architecture</span>
        <ul class="text-[10px] text-slate-400 space-y-1 list-disc pl-4 pt-1">
         <li><b>Double Progression</b>: Work within phase rep range at a fixed load. Step up weight and reset reps when the ceiling is reached (supports independent per-set progression and back-off wave loading).</li>
         <li><b>Autoregulated Load Drops &amp; RPE Stops</b>: Ramp to top intensity (e.g. 4@8.0 or 6@9.0). Calculate down sets as a strict percentage reduction (-5% to -14%) or repeat until RPE 9.0 is hit.</li>
         <li><b>Non-Specific GPP Work Capacity</b>: Dedicated 20-30 minute circuits (loaded carries, sled medleys, core, arms) 1-2 times weekly to promote systemic recovery and work capacity without competing with axial spinal recovery.</li>
        </ul>
       </div>

       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Mesocycle Periodization Blocks</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${phasesList}</div>
       </div>

       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-accent font-bold uppercase">Hypertrophy &amp; Metabolic Density Schemes (${hypertrophySchemes.length})</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${hSchemesList}</div>
       </div>

       <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
        <span class="text-[10px] text-indigo-400 font-bold uppercase">Strength, Force &amp; Neuromuscular Schemes (${strengthSchemes.length})</span>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${sSchemesList}</div>
       </div>
      `}
     </main>
    `;
   }

    return html;
  };
})();
