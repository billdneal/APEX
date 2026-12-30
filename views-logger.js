// ============================================================================
// APEX TRAINING ENGINE - VIEW MODULE: ACTIVE WORKOUT LOGGER
// Load order in index.html: views-helpers.js -> views-logger.js -> views-modals.js -> views.js
// ============================================================================

(function() {
  window.renderLoggerScreen = function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  const vh = window.apexViewHelpers || {};
  const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};
  const getE1RM = window.getE1RM || function() { return 0; };
  const {
    ic = window.apexIcon || (() => ''),
    alphaSort = (arr) => [...(arr || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' })),
    applyGlobalThemeAndFont = () => {},
    dateKeyToEpoch = () => 0,
    computeDualGhostPacer = () => null,
    getRpeToneClass = () => 'text-accent',
    renderRadialRingSvg = () => '',
    renderRpeMatrixComponent = () => '',
    renderBottomNav = () => '',
    renderMuscleBodyMapSvg = () => '',
    renderSystemicFatigueBanner = () => ''
  } = vh;
  const {
    fmtTime = (sec) => {
      const s = Math.max(0, Math.floor(Number(sec) || 0));
      return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
    },
    getCurKey = () => '',
    getDayFocus = () => 'Rest & Recovery',
    monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
    availablePhases = [],
    hypertrophySchemes = [],
    strengthSchemes = [],
    muscleGroupTaxonomy = [],
    getReadinessScore = () => 80,
    getReadinessBand = () => ({ name: 'Optimal', badge: '', desc: '', factor: 1.0, rpeCap: 10, setReduction: 0 }),
    getMesocyclePosition = () => ({ blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } }),
    metricDescs = {},
    getLiftHistory = () => [],
    getPct = (r, rpe, f) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
    roundLoad = (v) => Math.round(v / 5) * 5,
    roundRpe = (v) => Math.round(Math.min(10, Math.max(5.5, Number(v) || 5.5)) * 2) / 2,
    sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
    formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
    normalizeDateKey = (k) => k,
    getExerciseLoad = (exName, w) => Number(w) || 0
  } = core;
    let html = '';
        const exercisesHtml = (state.activeWorkout || []).map((ex, exIdx) => {
          const meta = core.getExMeta ? core.getExMeta(ex.exercise) : { w: true, r: true, t: false, rpe: true };
          const isCollapsed = state.collapsedCards[exIdx];
          const cleanMods = sanitizeModifiers(ex.modifiers);
          const variantKey = core.getVariantKey ? core.getVariantKey(ex.exercise, cleanMods) : ex.exercise;
          const prEvent = state.sessionPRs[variantKey];
          const rmPrEvent = state.sessionRepMaxPRs?.[variantKey] || null;
          const sessionDateKey = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
          const prevLiftHist = (typeof getLiftHistory === 'function')
            ? getLiftHistory(ex.exercise, true, cleanMods).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey))
            : [];
          const prevJointScore = (prevLiftHist && prevLiftHist.length && Number(prevLiftHist[0]?.jointDiscomfort) >= 2)
            ? Number(prevLiftHist[0].jointDiscomfort)
            : 0;

          // Inline Last Session Reference (strictly tied to selected modifiers)
          const lastRefSession = prevLiftHist.find(h => Array.isArray(h.sets) && h.sets.some(st => st && st.done)) || null;
          let lastSessionRefStr = '';
          let lastRefShortDate = '';
          let lastRefSetBits = [];
          let lastRefHasWeights = false;
          if (lastRefSession && Array.isArray(lastRefSession.sets)) {
            const lastDoneSets = lastRefSession.sets.filter(st => st && st.done);
            if (lastDoneSets.length) {
              lastRefShortDate = (lastRefSession.date || '').slice(5).replace('-', '/');
              lastRefSetBits = lastDoneSets.map(st => {
                const lw = Number(st.actualWeight) || 0;
                const lr = Number(st.actualReps) || 0;
                const lt = meta.t ? (Number(st.actualTime) || 0) : 0;
                const lrpe = st.actualRpe ? `@${roundRpe(st.actualRpe).toFixed(1)}` : '';
                if (lw > 0) lastRefHasWeights = true;
                if (lt > 0 && !lr) return `${lw > 0 ? lw + '×' : ''}${fmtTime(lt)}${lrpe}`;
                if (lw > 0) return `${lw}×${lr}${lrpe}`;
                return `${lr}r${lrpe}`;
              });
              lastSessionRefStr = `Last (${lastRefShortDate}): ${lastRefSetBits.slice(0, 3).join(', ')}${lastRefSetBits.length > 3 ? ` +${lastRefSetBits.length - 3}` : ''}`;
            }
          }
          const isLastRefExpanded = Boolean(state.expandedLastRef && state.expandedLastRef[exIdx]);
          const hasOpenSetsForCopy = (ex.sets || []).some(st => st && !st.done);

          // Stale Anchor / Detraining Guard (21+ days since last logged)
          let staleDays = 0;
          if (lastRefSession && lastRefSession.date && meta.w && !ex.staleGuardDismissed) {
            const lastEp = dateKeyToEpoch(lastRefSession.date);
            if (lastEp > 0) {
              staleDays = Math.floor((Date.now() - lastEp) / 86400000);
            }
          }
          const isStaleAnchor = staleDays >= 21;

          // Superset / Giant Set Position Badge (A1, A2, B1, B2)
          let supersetBadge = '';
          let supersetRailCls = '';
          if (ex.supersetGroup) {
            const grpMembers = (state.activeWorkout || [])
              .map((item, idx) => (item && item.supersetGroup === ex.supersetGroup ? idx : -1))
              .filter(idx => idx >= 0);
            const grpPos = grpMembers.indexOf(exIdx);
            if (grpMembers.length >= 2 && grpPos >= 0) {
              supersetBadge = `${ex.supersetGroup}${grpPos + 1}`;
              const isAlt = (ex.supersetGroup.charCodeAt(0) % 2 === 0);
              supersetRailCls = isAlt ? 'border-l-4 border-l-purple-500' : 'border-l-4 border-l-accent';
            }
          }
          const isBfrCard = (ex.scheme === 'BFR Occlusion (30-15-15-15)');
          const isEmomCard = (ex.scheme === 'EMOM / E2MOM Interval');

          const exBpObj = state.schemeBlueprints?.[ex.scheme] || DEFAULT_SCHEME_BLUEPRINTS?.[ex.scheme] || {};
          const isDensity = (ex.scheme === 'Density Block' || exBpObj.pattern === 'density_block');
          const isDensityRunning = ex.densityRunning;
          const isTimedCard = Boolean(meta.t && !isDensity);
          const liveTotalTimeSec = meta.t ? (ex.sets || []).reduce((sum, s) => sum + (s && (s.done || Number(s.actualTime) > 0) ? (Number(s.actualTime) || 0) : 0), 0) : 0;

          const completedSets = (ex.sets || []).filter(s => s && s.done);
          const liveReps = completedSets.reduce((sum, s) => sum + (Number(s.actualReps) || 0), 0);

          let livePeakE1 = 0;
          let liveLastE1 = 0;
         completedSets.forEach(s => {
  const rawW = Number(s.actualWeight) || 0;
  if (s.actualReps && s.actualRpe) {
    const cleanRpe = roundRpe(s.actualRpe);
    const c = getUnifiedE1RM(rawW, s.actualReps, cleanRpe, ex.exercise, sessionDateKey, cleanMods);
    if (c > 0) {
      if (c > livePeakE1) livePeakE1 = c;
      liveLastE1 = c;
    }
  }
});
          const liveFatiguePct = (livePeakE1 > 0 && liveLastE1 > 0)
            ? Math.max(0, Math.round(((livePeakE1 - liveLastE1) / livePeakE1) * 100))
            : 0;

          const nextOpenSet = (ex.sets || []).find(s => s && !s.done) || (ex.sets || [])[0] || {};
          const nextOpenReps = Number(nextOpenSet.actualReps) || parseInt(String(nextOpenSet.targetReps || '').split('-')[0], 10) || 0;
          const ghostPacer = (meta.t || (meta.w && meta.r))
            ? computeDualGhostPacer(ex.exercise, cleanMods, nextOpenSet.actualWeight || nextOpenSet.targetLoad || 0, nextOpenSet.targetRpe || 8.5, livePeakE1, nextOpenReps, completedSets, sessionDateKey)
            : null;

          const firstOpenIdx = (ex.sets || []).findIndex(x => x && !x.done);
          const setRows = (ex.sets || []).map((s, sIdx) => {
         const isLapActive = s.lapRunning;
         const isNextSpotlight = (!s.done && sIdx === firstOpenIdx);
const targetRpenum = roundRpe(s.targetRpe);
const displayTargetRpe = targetRpenum <= 5.5 ? '&lt;6.0' : targetRpenum.toFixed(1);
const actualRpenum = (s.actualRpe !== undefined && s.actualRpe !== null && s.actualRpe !== '') ? Number(s.actualRpe) : 0;
const targetRpeTone = getRpeToneClass(targetRpenum);
const actualRpeTone = getRpeToneClass(actualRpenum > 0 ? actualRpenum : targetRpenum);

          const rawLabel = String(s.label || '').trim();
          const isGroundingLabel = /🔥|grounding|calibration/i.test(rawLabel);
          const cleanCustomLabel = rawLabel.replace(/🔥\s*/g, '').trim();
          const rowStateCls = s.done
            ? 'bg-emerald-950/20 border-emerald-600/40 opacity-75 hover:opacity-100'
            : (isNextSpotlight
                ? 'bg-accent/10 border-accent/60 border-l-4 border-l-accent shadow-sm'
                : 'bg-input border-sub');

            return `
              <div id="set-row-${exIdx}-${sIdx}" class="px-2 py-1.5 rounded-xl border transition-all ${rowStateCls}">
                <div class="grid grid-cols-[44px_minmax(0,1fr)_136px_38px] sm:grid-cols-[50px_minmax(0,1fr)_172px_46px] gap-1.5 items-center">
                  
                  <!-- Col 1: Delete & Tight Compact Set Pill -->
                  <div class="flex items-center gap-1 min-w-0">
                    <button type="button" onclick="appActions.deleteSet(${exIdx},${sIdx})" class="w-3.5 text-[10px] text-slate-500 hover:text-rose-400 flex items-center justify-center shrink-0" title="Remove Set">✕</button>
                    <span title="${cleanCustomLabel || `Set ${sIdx + 1}`}" class="w-6 sm:w-7 h-7 rounded-md bg-card-sub border ${(isGroundingLabel || isNextSpotlight) ? 'border-accent/70 text-accent' : 'border-sub text-slate-300'} font-mono text-[10px] font-bold flex items-center justify-center shrink-0">S${sIdx + 1}</span>
                  </div>

                  <!-- Col 2: Target Prescription (Tap to Edit Inline) -->
                  <button type="button" onclick="appActions.toggleTargetEdit(${exIdx}, ${sIdx}, event)" title="Tap to edit target" class="min-w-0 flex items-center justify-start text-left font-mono leading-tight group cursor-pointer focus:outline-none">
                    <span class="inline-flex flex-wrap items-baseline gap-x-1 max-w-full border-b border-dotted border-slate-500/60 group-hover:border-accent pb-0.5">
                      <span class="text-[10px] sm:text-xs font-bold text-slate-200 group-hover:text-accent whitespace-nowrap">
                        ${(s.targetLoad !== undefined && s.targetLoad !== null && s.targetLoad !== '' && Number(s.targetLoad) > 0) ? s.targetLoad + 'x' : ''}${s.targetReps || ''}${meta.r ? 'r' : ''}
                      </span>
                      <span class="text-[9.5px] sm:text-[10.5px] font-bold ${targetRpeTone} group-hover:text-white whitespace-nowrap">@${displayTargetRpe}</span>
                    </span>
                  </button>

                  <!-- Col 3: Actual Inputs (Lbs, Reps, RPE) -->
                  <div class="grid grid-cols-[1.15fr_0.85fr_1fr] gap-1 items-center">
                    ${meta.w ? `
                      <input type="number" step="2.5" inputmode="decimal" placeholder="lbs" value="${s.actualWeight !== undefined && s.actualWeight !== null && s.actualWeight !== '' ? s.actualWeight : (s.targetLoad || '')}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualWeight', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-white px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    ` : `
                      <div class="w-full h-8 bg-card-sub/40 border border-sub/50 rounded-lg flex items-center justify-center font-mono text-xs font-bold text-slate-400">—</div>
                    `}

                    ${(meta.t && !meta.r) ? `
                      <input type="number" step="1" inputmode="numeric" placeholder="sec" value="${s.actualTime || ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualTime', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-accent px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    ` : `
                      <input type="number" step="1" inputmode="numeric" placeholder="Reps" value="${s.actualReps !== undefined && s.actualReps !== null ? s.actualReps : ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualReps', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-white px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    `}

                    <select onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualRpe', this.value)" style="background-image: none;" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold ${actualRpeTone} px-0.5 appearance-none cursor-pointer">
                      <option value="">RPE</option>
                      <option value="5.5" ${actualRpenum > 0 && actualRpenum <= 5.5 ? 'selected' : ''}>&lt;6.0</option>
                      <option value="6.0" ${actualRpenum === 6 ? 'selected' : ''}>6.0</option>
                      <option value="6.5" ${actualRpenum === 6.5 ? 'selected' : ''}>6.5</option>
                      <option value="7.0" ${actualRpenum === 7 ? 'selected' : ''}>7.0</option>
                      <option value="7.5" ${actualRpenum === 7.5 ? 'selected' : ''}>7.5</option>
                      <option value="8.0" ${actualRpenum === 8 ? 'selected' : ''}>8.0</option>
                      <option value="8.5" ${actualRpenum === 8.5 ? 'selected' : ''}>8.5</option>
                      <option value="9.0" ${actualRpenum === 9 ? 'selected' : ''}>9.0</option>
                      <option value="9.5" ${actualRpenum === 9.5 ? 'selected' : ''}>9.5</option>
                      <option value="10.0" ${actualRpenum === 10 ? 'selected' : ''}>10.0</option>
                    </select>
                  </div>

                  <!-- Col 4: Compact Log Button -->
                  <div class="flex justify-end">
                    <button type="button" id="set-btn-${exIdx}-${sIdx}" onclick="appActions.logSet(${exIdx}, ${sIdx}, event)" class="w-full h-8 rounded-lg font-bold text-[11px] transition-all flex items-center justify-center ${s.done ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' : 'bg-card-sub border border-sub text-slate-400 hover:text-white'}">
                      ${s.done ? '✓' : 'Log'}
                    </button>
                  </div>

                </div>

                ${(state.editingTarget && state.editingTarget.exIdx === exIdx && state.editingTarget.sIdx === sIdx) ? `
                  <div class="mt-1.5 pt-1.5 border-t border-accent/40 space-y-1.5 font-mono text-[10px]" onclick="event.stopPropagation()">
                    <div class="flex items-center justify-between text-[8.5px] uppercase font-bold text-accent">
                      <span>Edit S${sIdx + 1} Target</span>
                      <button type="button" onclick="appActions.closeTargetEdit()" class="text-slate-400 hover:text-white">✕</button>
                    </div>
                    <div class="grid grid-cols-12 gap-1.5 items-center">
                      <div class="col-span-5 flex items-center space-x-1">
                        <button type="button" onclick="appActions.stepTargetEditLoad(${exIdx}, ${sIdx}, -5)" class="px-1.5 h-7 bg-card-sub border border-sub rounded-lg text-[9.5px] font-bold text-slate-300 hover:text-white tactile">-5</button>
                        <input type="number" step="2.5" id="target-edit-load-${exIdx}-${sIdx}" value="${s.targetLoad || 0}" placeholder="lbs" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-white text-[11px] font-bold focus:outline-none focus:border-accent">
                        <button type="button" onclick="appActions.stepTargetEditLoad(${exIdx}, ${sIdx}, 5)" class="px-1.5 h-7 bg-card-sub border border-sub rounded-lg text-[9.5px] font-bold text-accent hover:text-white tactile">+5</button>
                      </div>
                      <div class="col-span-4">
                        <input type="text" id="target-edit-reps-${exIdx}-${sIdx}" value="${String(s.targetReps ?? '')}" placeholder="8 or 8-12" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-white text-[11px] font-bold focus:outline-none focus:border-accent">
                      </div>
                      <div class="col-span-3">
                        <select id="target-edit-rpe-${exIdx}-${sIdx}" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-accent text-[11px] font-bold focus:outline-none focus:border-accent">
                          <option value="5.5" ${targetRpenum <= 5.5 ? 'selected' : ''}>&lt;6.0</option>
                          ${[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].map(r => `<option value="${r}" ${targetRpenum === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`).join('')}
                        </select>
                      </div>
                    </div>
                    <div class="flex justify-end space-x-1.5">
                      <button type="button" onclick="appActions.closeTargetEdit()" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[9.5px] text-slate-400 hover:text-white tactile">Cancel</button>
                      <button type="button" onclick="appActions.applyTargetEdit(${exIdx}, ${sIdx}, false)" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg text-[9.5px] text-white font-bold tactile">This Set</button>
                      <button type="button" onclick="appActions.applyTargetEdit(${exIdx}, ${sIdx}, true)" class="px-2.5 py-1 bg-card-sub hover:bg-slate-800 border border-accent/60 rounded-lg text-[9.5px] text-accent font-bold tactile">All Open</button>
                    </div>
                  </div>
                ` : ''}

                ${(meta.t && meta.r) ? `
                  <div class="pt-1 mt-1 border-t border-sub/40 flex items-center justify-between text-[10px] font-mono">
                    <span class="text-slate-400">Round Time: <b class="${Number(s.actualTime) > 0 ? 'text-accent' : 'text-slate-500'}">${Number(s.actualTime) > 0 ? fmtTime(s.actualTime) : '—'}</b></span>
                    <div class="flex items-center space-x-1">
                      <input type="number" min="0" inputmode="numeric" placeholder="0" value="${s.actualTime || ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualTime', this.value)" class="w-14 h-6 text-center bg-card-sub border border-sub/60 rounded-md text-white text-[10px] font-bold focus:outline-none focus:border-accent">
                      <span class="text-[9px] text-slate-500">sec</span>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('');

// Build Inline Load Calculator Drawer
   // --- Inline Load & e1RM Calculator Actions ---
 // Build Inline Load & e1RM Calculator Drawer
    let calcDrawerHtml = '';
    if (state.openExerciseCalc === exIdx) {
      const calcState = (state.exerciseCalcState && state.exerciseCalcState[exIdx]) || { 
        calcMode: 'rpe', reps: 8, rpe: 8.0, modPct: 0, directPct: 75, customE1rm: null 
      };
      const isPctMode = calcState.calcMode === 'pct';

      const cleanMods = sanitizeModifiers(ex.modifiers || []);
      const variantKey = core.getVariantKey ? core.getVariantKey(ex.exercise, cleanMods) : ex.exercise;
      const baseAnchor = Number(
        (core.getBaseAnchorE1rm ? core.getBaseAnchorE1rm(ex.exercise, cleanMods) : null) || 
        state.anchorE1rms?.[variantKey] || 
        state.anchorE1rms?.[ex.exercise] || 
        state.e1rms?.[variantKey] || 
        state.e1rms?.[ex.exercise] || 0
      );
      
      const prVal = Number(state.e1rms?.[variantKey] || state.e1rms?.[ex.exercise] || baseAnchor || 0);
      const activeE1rm = calcState.customE1rm !== null && calcState.customE1rm !== undefined 
        ? Number(calcState.customE1rm) 
        : baseAnchor;

      const rounding = Number(state.settings?.rounding) || 5;
      const firstOpenSetIdx = (ex.sets || []).findIndex(s => !s.done);
      const targetSetIdx = firstOpenSetIdx !== -1 ? firstOpenSetIdx : 0;

      // Calculate Effective Percentage based on mode
      let effectivePct = 75.0;
      if (isPctMode) {
        effectivePct = Number(calcState.directPct) || 75.0;
      } else {
        const rawPct = typeof getPct === 'function' ? getPct(Number(calcState.reps) || 8, Number(calcState.rpe) || 8.0) : 80.7;
        const basePct = rawPct <= 1 ? rawPct * 100 : rawPct;
        effectivePct = Math.round((basePct + (Number(calcState.modPct) || 0)) * 10) / 10;
      }

      // Recommended Load calculation (halved to per-hand for bilateral Dumbbell lifts)
      const isBilatCalc = core.isBilateralDumbbell ? core.isBilateralDumbbell(ex.exercise, cleanMods) : false;
      const rawRecLoad = activeE1rm * (effectivePct / 100);
      const perHandRec = isBilatCalc ? (rawRecLoad / 2) : rawRecLoad;
      const recommendedLoad = activeE1rm > 0 
        ? (typeof roundLoad === 'function' ? roundLoad(perHandRec, rounding) : Math.round(perHandRec / rounding) * rounding) 
        : 0;

      // Delta against movement anchor
      const isCustomE1rm = calcState.customE1rm !== null && calcState.customE1rm !== undefined && calcState.customE1rm !== baseAnchor;
      const e1rmDiff = activeE1rm - baseAnchor;
      const diffColor = e1rmDiff > 0 ? 'text-emerald-400' : (e1rmDiff < 0 ? 'text-rose-400' : 'text-slate-400');
      const diffSign = e1rmDiff > 0 ? '+' : '';

      // Pre-build RPE dropdown options
      let rpeOptions = '';
      [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].forEach(r => {
        rpeOptions += `<option value="${r}" ${Number(calcState.rpe) === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`;
      });

      // Fetch recent history for this exact modifier variant (up to 10 prior sessions)
      const liftHistory = ((typeof getLiftHistory === 'function' 
        ? getLiftHistory(ex.exercise, true, cleanMods) 
        : (core.getLiftHistory ? core.getLiftHistory(ex.exercise, true, cleanMods) : [])) || [])
        .filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey));

      const calcExMeta = core.getExMeta ? core.getExMeta(ex.exercise) : { w: true, r: true, t: false, rpe: true };
      const recentSets = [];
      for (const h of liftHistory) {
        if (!h.sets || !h.sets.length) continue;
        const isDensityHist = h.scheme === 'Density Block';
        const validSets = h.sets.filter(s => s && s.done && ((Number(s.actualWeight) > 0 && Number(s.actualReps) > 0) || (calcExMeta.t && Number(s.actualTime) > 0)));
        if (validSets.length) {
          const topSet = validSets.reduce((prev, cur) => {
            const cw = Number(cur.actualWeight) || 0;
            const pw = Number(prev.actualWeight) || 0;
            if (cw !== pw) return cw > pw ? cur : prev;
            return (Number(cur.actualTime) || 0) > (Number(prev.actualTime) || 0) ? cur : prev;
          }, validSets[0]);
          const totalTimeSec = calcExMeta.t ? validSets.reduce((sum, s) => sum + (Number(s.actualTime) || 0), 0) : 0;
          const bestTimeSec = calcExMeta.t ? Math.max(0, ...validSets.map(s => Number(s.actualTime) || 0)) : 0;
          const densityBlockSec = isDensityHist ? (Number(h.densityTotalSec) || Number(h.densityElapsedSec) || 0) : 0;
          const computedE1 = (Number(topSet.actualWeight) > 0 && Number(topSet.actualReps) > 0)
            ? (h.topE1 || Math.round(topSet.actualWeight / ((typeof getPct === 'function' ? getPct(topSet.actualReps, topSet.actualRpe || 8) : 80) / 100)))
            : 0;
          recentSets.push({
            date: h.date,
            weight: Number(topSet.actualWeight) || 0,
            reps: Number(topSet.actualReps) || 0,
            time: calcExMeta.t ? (Number(topSet.actualTime) || 0) : 0,
            bestTime: bestTimeSec,
            totalTime: totalTimeSec,
            densityBlockSec,
            rpe: topSet.actualRpe || topSet.rpe || 8.0,
            e1rm: computedE1
          });
        }
        if (recentSets.length >= 10) break;
      }

      let historyRowsHtml = '';
      if (recentSets.length) {
        historyRowsHtml = recentSets.map(h => {
          let formattedDate = h.date.slice(5);
          if (h.date.includes('-')) {
            const parts = h.date.split('-');
            const mIdx = Number(parts[1]) - 1;
            const shortMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            if (shortMonths[mIdx]) formattedDate = `${shortMonths[mIdx]} ${Number(parts[2])}`;
          }

          let perfLabel = '';
          if (h.weight > 0 && h.reps > 0) {
            perfLabel = `${h.weight} lbs × ${h.reps}${h.time > 0 ? ` (${fmtTime(h.time)})` : ''}`;
          } else if (h.weight > 0 && h.time > 0) {
            perfLabel = `${h.weight} lbs × ${fmtTime(h.time)}`;
          } else if (h.time > 0) {
            perfLabel = `${fmtTime(h.time)}`;
          } else {
            perfLabel = `${h.weight} lbs × ${h.reps}`;
          }

          const blockTag = h.densityBlockSec > 0 ? ` • ${fmtTime(h.densityBlockSec)} Block` : (h.totalTime > 0 ? ` • ${fmtTime(h.totalTime)}` : '');
          const rightMetric = h.e1rm > 0
            ? `${h.e1rm} e1RM${blockTag}`
            : (h.densityBlockSec > 0 ? `${fmtTime(h.densityBlockSec)} Block` : (h.totalTime > 0 ? `Total ${fmtTime(h.totalTime)}` : ''));

          return `
            <div class="flex items-center justify-between py-1.5 text-[10px] hover:bg-card-sub/40 transition-colors px-1 rounded-lg">
              <span class="text-slate-400 font-medium w-16 shrink-0">${formattedDate}</span>
              <span class="text-white font-bold flex-1 text-left pl-1">
                ${perfLabel} <span class="text-accent font-normal">@${Number(h.rpe).toFixed(1)}</span>
              </span>
              <span class="text-slate-400 font-mono text-[9px] pr-2 shrink-0">${rightMetric}</span>
              ${h.weight > 0 && h.reps > 0 ? `
                <button type="button" 
                  onclick="appActions.useHistoryInCalc(${exIdx}, ${h.weight}, ${h.reps}, ${h.rpe})"
                  class="px-2 py-0.5 bg-input hover:bg-accent hover:text-black border border-sub text-slate-300 rounded text-[9px] font-bold transition-all tactile shrink-0">
                  Use
                </button>
              ` : ''}
            </div>
          `;
        }).join('');
      } else {
        historyRowsHtml = `<div class="text-[10px] text-slate-500 py-3 text-center">No prior completed sessions logged</div>`;
      }

      calcDrawerHtml = `
        <div class="mb-2 p-3 rounded-2xl bg-card-sub/95 border border-amber-500/30 font-mono space-y-3 text-xs shadow-xl" onclick="event.stopPropagation()">
          
          <!-- Top Row: Editable e1RM + Reset & PR -->
          <div class="flex justify-between items-center pb-2 border-b border-sub/50">
            <div class="flex items-center space-x-1.5">
              <span class="text-[9px] uppercase font-bold text-slate-400">e1RM</span>
              <div class="flex items-center bg-input border border-sub rounded-lg px-2 py-0.5">
                <input type="number" step="2.5" value="${activeE1rm}" 
                  onchange="appActions.updateExerciseCalc(${exIdx}, 'customE1rm', Number(this.value))"
                  class="w-14 bg-transparent text-white font-bold text-center text-xs focus:outline-none" />
                <span class="text-[9px] text-slate-400 ml-1">lbs</span>
              </div>
              <button type="button" 
                onclick="appActions.resetExerciseCalcE1rm(${exIdx})" 
                title="Reset to Anchor (${baseAnchor} lbs)" 
                class="text-slate-400 hover:text-accent p-1 text-sm transition-colors">
                ↺
              </button>
              ${isCustomE1rm ? `
                <span class="${diffColor} text-[10px] font-bold">
                  (${diffSign}${e1rmDiff} lbs)
                </span>
              ` : ''}
            </div>

            <div class="text-[10px] text-slate-400">
              PR: <span class="text-white font-bold">${prVal > 0 ? prVal + ' lbs' : 'None'}</span>
            </div>
          </div>

          <!-- Section: Inputs + RPE/% Toggle Switch -->
          <div class="space-y-1.5">
            <div class="flex justify-between items-center">
              <span class="text-[9px] font-bold uppercase tracking-wider text-slate-400">Inputs</span>
              
              <!-- Segmented RPE vs % Switch -->
              <div class="flex items-center space-x-1.5 bg-input px-2 py-0.5 rounded-lg border border-sub">
                <span class="text-[8.5px] font-bold ${!isPctMode ? 'text-accent' : 'text-slate-500'}">RPE</span>
                <button type="button" 
                  onclick="appActions.updateExerciseCalc(${exIdx}, 'calcMode', '${isPctMode ? 'rpe' : 'pct'}')"
                  class="w-7 h-3.5 bg-card-sub border border-sub rounded-full p-0.5 transition-colors relative flex items-center">
                  <span class="w-2.5 h-2.5 rounded-full transition-transform transform ${isPctMode ? 'translate-x-3 bg-accent' : 'translate-x-0 bg-slate-400'}"></span>
                </button>
                <span class="text-[8.5px] font-bold ${isPctMode ? 'text-accent' : 'text-slate-500'}">%</span>
              </div>
            </div>

            ${!isPctMode ? `
              <!-- RPE Mode: Reps, RPE, % Mod -->
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Reps</label>
                  <input type="number" min="1" max="30" value="${calcState.reps}" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'reps', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-white text-xs font-bold focus:outline-none focus:border-accent">
                </div>
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">RPE</label>
                  <select onchange="appActions.updateExerciseCalc(${exIdx}, 'rpe', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-accent text-xs font-bold focus:outline-none focus:border-accent">
                    ${rpeOptions}
                  </select>
                </div>
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Percent Mod</label>
                  <input type="number" step="0.5" value="${calcState.modPct || 0}" placeholder="±%" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'modPct', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-amber-400 text-xs font-bold focus:outline-none focus:border-accent">
                </div>
              </div>
            ` : `
              <!-- Percent Mode: Direct Percent Input -->
              <div class="flex items-center justify-between bg-input/70 border border-sub rounded-xl px-3 py-1.5">
                <label class="text-[9px] uppercase text-slate-400 font-bold">Target % of e1RM</label>
                <div class="flex items-center space-x-1">
                  <input type="number" step="0.5" min="10" max="120" value="${calcState.directPct || 75}" placeholder="75" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'directPct', Number(this.value))"
                    class="w-20 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent text-xs font-bold focus:outline-none focus:border-accent">
                  <span class="text-[10px] text-slate-400 font-bold">%</span>
                </div>
              </div>
            `}
          </div>

          <!-- Section: Recommendation -->
          <div class="space-y-1 pt-1 border-t border-sub/40">
            <div class="text-[9px] font-bold uppercase tracking-wider text-slate-400">Recommendation</div>
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center space-x-2">
                <div class="bg-input border border-sub rounded-xl px-2 py-1 text-center min-w-[70px]">
                  <span class="block text-[8px] uppercase text-slate-400">Load</span>
                  <input type="number" step="2.5" value="${recommendedLoad}" 
                    onchange="appActions.updateCalcFromLoad(${exIdx}, this.value)"
                    title="Edit to reverse-project e1RM"
                    class="w-full bg-transparent text-sm font-black text-white text-center focus:outline-none focus:text-accent">
                </div>
                <div class="bg-input border border-sub rounded-xl px-2 py-1 text-center min-w-[50px]">
                  <span class="block text-[8px] uppercase text-slate-400">Reps</span>
                  <input type="number" min="1" max="30" value="${calcState.reps}"
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'reps', Number(this.value))"
                    title="Target reps for this set"
                    class="w-full bg-transparent text-sm font-bold text-slate-200 text-center focus:outline-none focus:text-accent">
                </div>
                <div class="text-[10px] text-slate-400 pl-1 leading-tight">
                  <span class="text-amber-300 font-bold text-xs">${effectivePct.toFixed(1)}%</span><br>of e1RM
                </div>
              </div>

              <div class="flex flex-col gap-1 shrink-0">
                <button type="button" 
                  onclick="appActions.applyCalcToSet(${exIdx}, ${targetSetIdx}, ${recommendedLoad}, ${Number(calcState.reps) || 8})"
                  class="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold shadow-md transition-colors whitespace-nowrap tactile">
                  ↳ Apply to S${targetSetIdx + 1}
                </button>
                <button type="button" 
                  onclick="appActions.applyCalcE1rmToAll(${exIdx}, ${activeE1rm})"
                  title="Rebuild all open sets using ${activeE1rm} lbs e1RM"
                  class="px-2.5 py-1.5 bg-input hover:bg-slate-800 border border-accent/60 text-accent rounded-xl text-[10px] font-bold transition-colors whitespace-nowrap tactile">
                  ↳ Apply e1RM to All
                </button>
              </div>
            </div>
          </div>

          <!-- Section: Recent History (Scrollable Window) -->
          <div class="pt-2 border-t border-sub/40 space-y-1.5">
            <div class="flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-slate-400">
              <span class="flex items-center gap-1">
                <span>Recent History</span>
                <span class="text-[10px] bg-input border border-sub px-1.5 py-0.5 rounded text-slate-300 font-mono">${recentSets.length}</span>
              </span>
              <span class="text-[8px] text-slate-500 font-normal">Scroll for past entries</span>
            </div>

            <div class="bg-input/40 rounded-xl p-1 border border-sub/30 max-h-32 overflow-y-auto divide-y divide-sub/20 space-y-0.5" style="scrollbar-width: thin;">
              ${historyRowsHtml}
            </div>
          </div>

        </div>
      `;
    }

          const totalCardSets = (ex.sets || []).length;
          const cardProgPct = totalCardSets > 0 ? Math.round((completedSets.length / totalCardSets) * 100) : 0;
          return `
            <div id="active-ex-card-${exIdx}" class="bg-card-sub rounded-2xl border ${(isDensity || isTimedCard || isBfrCard) ? 'border-blue-700/80 shadow-lg' : 'border-sub'} ${(prEvent || rmPrEvent) ? 'apex-pr-card' : ''} ${supersetRailCls} p-3 space-y-2 relative overflow-hidden shadow-md scroll-mt-24">
              <div class="absolute top-0 left-0 right-0 h-[2px] bg-input/70">
                <div class="h-full transition-all duration-300 ${cardProgPct >= 100 ? 'bg-emerald-500' : 'bg-accent-gradient'}" style="width: ${cardProgPct}%"></div>
              </div>
              <div class="flex justify-between items-start border-b border-sub pb-1.5 cursor-pointer" onclick="appActions.toggleCardCollapse(${exIdx})">
                <div class="flex items-center space-x-2 min-w-0 flex-1 pr-1">
                  <span class="text-xs text-slate-400 shrink-0">${isCollapsed ? '▶' : '▼'}</span>
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      ${supersetBadge ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent/20 text-accent border border-accent/60 font-black">${supersetBadge}</span>` : ''}
                      <span class="text-[9px] font-mono uppercase text-slate-400 truncate">${ex.tier} • <b class="text-accent">${ex.scheme}</b></span>
                      ${prEvent ? `<span class="inline-flex items-center gap-0.5 text-[10px] font-mono border px-1.5 py-0.5 rounded font-bold sem-ok apex-pop-once">${ic('flame', 'w-3 h-3')} PR +${prEvent.diff} lbs</span>` : ''}
                      ${rmPrEvent ? `<span class="inline-flex items-center gap-0.5 text-[10px] font-mono border px-1.5 py-0.5 rounded font-bold sem-ok apex-pop-once">${ic('trophy', 'w-3 h-3')} ${rmPrEvent.zoneLabel ? `New ${rmPrEvent.zoneLabel} PR (${rmPrEvent.weight}×${rmPrEvent.reps})` : `New ${rmPrEvent.reps}RM (${rmPrEvent.weight} lbs)`}</span>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <h3 class="text-xs md:text-sm font-bold text-white">${ex.exercise}</h3>
                      ${prevJointScore >= 2 ? `<span class="text-[10px] font-mono border px-1.5 py-0.5 rounded font-bold sem-danger" title="Previous session logged joint discomfort ${prevJointScore}/3">Prev Joint: ${prevJointScore}/3</span>` : ''}
                    </div>

                    <div class="flex flex-wrap gap-1 mt-1 cursor-pointer" onclick="event.stopPropagation(); appActions.openConfig(${exIdx}, true)" title="Tap to adjust modifiers">
                      ${cleanMods.length ? cleanMods.map(m => `<span class="text-[10px] font-mono bg-input text-slate-300 hover:text-white px-1.5 py-0.5 rounded border border-sub">${m}</span>`).join('') : `<span class="text-[10px] font-mono text-slate-500 hover:text-accent">+ Add Modifiers</span>`}
                    </div>
                    ${lastSessionRefStr ? `
                      <button type="button" onclick="appActions.toggleLastSessionExpand(${exIdx}, event)" title="Tap to expand all sets or copy weights"
                        class="mt-1 text-left max-w-full inline-flex items-center gap-1 text-[9.5px] font-mono ${isLastRefExpanded ? 'text-accent font-bold' : 'text-slate-400 hover:text-slate-200'} truncate transition">
                        <span class="truncate">${lastSessionRefStr}</span>
                        <span class="text-[8px] shrink-0">${isLastRefExpanded ? '▴' : '▾'}</span>
                      </button>
                    ` : ''}
                  </div>
                </div>

                <div class="relative flex items-center gap-1.5" onclick="event.stopPropagation()">
      <!-- Protocol Instructions Info Icon -->
      <button type="button"
        onclick="appActions.openSchemeInfoModal('${String(ex.scheme || '').replace(/'/g, "\\'")}')"
        title="Protocol Instructions"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center bg-input text-slate-400 hover:text-accent border-sub tactile">
        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </button>

      <!-- Load Calculator Bolt Icon -->
      <button type="button" 
        onclick="appActions.toggleExerciseCalc(${exIdx})" 
        title="Load Calculator"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center tactile ${state.openExerciseCalc === exIdx ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-white border-sub'}">
        ${ic('bolt', 'w-3.5 h-3.5')}
      </button>

      <!-- Card Action Menu Button -->
      <button type="button" onclick="appActions.toggleCardMenu(${exIdx}, event)" title="Movement Options"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center tactile ${state.cardMenuOpen === exIdx ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input border-sub text-slate-400 hover:text-white'}">
        ${ic('more', 'w-3.5 h-3.5')}
      </button>
                  ${state.cardMenuOpen === exIdx ? `
        <div class="absolute right-0 top-9 w-52 bg-card border border-sub rounded-2xl shadow-2xl z-40 p-1.5 font-mono text-[11px] space-y-0.5 backdrop-blur-md">
          <button type="button" onclick="appActions.openConfig(${exIdx}, true)" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('sliders','w-3.5 h-3.5 text-slate-400')}<span>Edit Modifiers / Lift</span></button>
          <button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-accent flex items-center gap-2 transition">${ic('refresh','w-3.5 h-3.5 text-accent')}<span>Swap Movement</span></button>
          <button type="button" onclick="appActions.toggleSupersetLink(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('layers','w-3.5 h-3.5 text-slate-400')}<span>${ex.supersetGroup ? `Unlink Superset (${ex.supersetGroup})` : 'Link Superset ↑'}</span></button>
          <button type="button" onclick="appActions.openPlanner(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('chart','w-3.5 h-3.5 text-slate-400')}<span>Planner & History</span></button>
          <div class="grid grid-cols-2 gap-1 pt-0.5 border-t border-sub/50">
            <button type="button" onclick="appActions.moveActiveEx(${exIdx}, -1)" class="px-2 py-1.5 rounded-xl hover:bg-input text-slate-300 flex items-center justify-center gap-1 transition">${ic('arrowUp','w-3.5 h-3.5')}<span>Up</span></button>
            <button type="button" onclick="appActions.moveActiveEx(${exIdx}, 1)" class="px-2 py-1.5 rounded-xl hover:bg-input text-slate-300 flex items-center justify-center gap-1 transition">${ic('arrowDown','w-3.5 h-3.5')}<span>Down</span></button>
          </div>
          <div class="pt-0.5 border-t border-sub/50">
            <button type="button" onclick="appActions.deleteActiveEx(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-red-950/60 text-red-400 flex items-center gap-2 transition">${ic('trash','w-3.5 h-3.5')}<span>Remove Movement</span></button>
          </div>
        </div>
      ` : ''}
                </div>
              </div>

              ${(isLastRefExpanded && lastRefSetBits.length) ? `
                <div class="p-2.5 rounded-xl bg-input/90 border border-accent/40 space-y-1.5 font-mono text-[10px]" onclick="event.stopPropagation()">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <span class="text-[9px] uppercase font-bold text-accent">Last Session (${lastRefShortDate}) • ${lastRefSetBits.length} Set${lastRefSetBits.length === 1 ? '' : 's'}</span>
                    <div class="flex items-center gap-1.5">
                      ${(meta.w && lastRefHasWeights && hasOpenSetsForCopy) ? `
                        <button type="button" onclick="appActions.copyLastSessionWeights(${exIdx}, event)" class="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[9px] font-bold tactile shadow">
                          ↳ Copy Weights
                        </button>
                      ` : ''}
                      <button type="button" onclick="appActions.toggleLastSessionExpand(${exIdx}, event)" class="text-slate-400 hover:text-white text-[10px] px-1">✕</button>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1">
                    ${lastRefSetBits.map((bit, bIdx) => `
                      <span class="px-2 py-0.5 rounded-lg bg-card-sub border border-sub text-slate-200 text-[9.5px]">
                        <b class="text-slate-400">S${bIdx + 1}:</b> ${bit}
                      </span>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${calcDrawerHtml}

              ${isStaleAnchor ? `
                <div class="bg-input/90 border border-blue-500/50 px-2.5 py-1.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                  <span class="text-slate-200">⏱ <b class="text-accent">Stale Anchor (${staleDays}d)</b> — re-entry load guard</span>
                  <div class="flex items-center space-x-1 shrink-0">
                    <button type="button" onclick="appActions.applyStaleReentryDrop(${exIdx})" class="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[9.5px] tactile">-5% Re-entry</button>
                    <button type="button" onclick="appActions.dismissStaleGuard(${exIdx})" class="px-1.5 py-0.5 bg-card-sub border border-sub text-slate-400 hover:text-white rounded-lg text-[9.5px] tactile">✕</button>
                  </div>
                </div>
              ` : ''}

              ${isBfrCard ? `
                <div class="bg-input/90 border border-accent/40 px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[9.5px] font-mono">
                  <span class="text-accent font-bold uppercase">BFR Occlusion (30-15-15-15)</span>
                  <span class="text-slate-300">25–30% e1RM • Auto 30s Rest</span>
                </div>
              ` : ''}

              ${isEmomCard ? (() => {
                const eInt = Math.max(30, Number(ex.emomIntervalSec) || 60);
                const eSec = ex.emomSec !== undefined ? Number(ex.emomSec) : eInt;
                const eRnd = Math.max(1, Number(ex.emomRound) || 1);
                const eTot = Math.max(1, (ex.sets || []).length || 8);
                const isERun = Boolean(ex.emomRunning);
                return `
                  <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                    <div class="flex flex-wrap justify-between items-center gap-2">
                      <div class="flex items-center space-x-2">
                        <span id="emom-round-disp-${exIdx}" class="text-[8.5px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">Round ${eRnd} / ${eTot}</span>
                        <div id="emom-clock-disp-${exIdx}" class="text-base font-black tracking-wider ${isERun ? 'text-emerald-400 animate-pulse' : 'text-accent'}">${fmtTime(eSec)}</div>
                      </div>
                      <div class="flex items-center space-x-1">
                        ${[60, 90, 120].map(sec => `
                          <button type="button" onclick="appActions.setEmomInterval(${exIdx}, ${sec})" class="px-2 py-0.5 rounded-lg border text-[9px] font-bold tactile ${eInt === sec ? 'bg-blue-600 text-white border-blue-500' : 'bg-card-sub text-slate-400 border-sub hover:text-white'}">${sec === 60 ? 'EMOM' : (sec === 120 ? 'E2MOM' : '90s')}</button>
                        `).join('')}
                        <button type="button" onclick="appActions.toggleEmomClock(${exIdx})" class="px-2.5 py-0.5 rounded-lg text-[9.5px] font-bold tactile shadow ${isERun ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">${isERun ? '⏸' : '▶'}</button>
                        <button type="button" onclick="appActions.resetEmomClock(${exIdx})" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded-lg text-[9.5px] text-slate-300 hover:text-white tactile">↺</button>
                      </div>
                    </div>
                  </div>
                `;
              })() : ''}

              ${(ex.apreVerdict || ex.amrapVerdict) ? `
                <div class="bg-emerald-950/40 border border-emerald-500/50 px-2.5 py-1.5 rounded-xl text-[9.5px] font-mono text-emerald-200 font-bold">
                  ${ic('bolt', 'w-3 h-3')} ${ex.apreVerdict || ex.amrapVerdict}
                </div>
              ` : ''}

              ${ex.tier === 'Main' ? `
                <div class="flex items-center space-x-1.5 pt-0.5 font-mono">
                  <button type="button" onclick="appActions.toggleGroundingSet(${exIdx}, true)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${ex.isGrounding ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                    ${ic('flame','w-3 h-3')}<span>${ex.isGrounding ? 'Calibration (@9.0)' : 'Calibration Set'}</span>
                  </button>
                  <button type="button" onclick="appActions.toggleSkipBackoffs(${exIdx}, true)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${ex.skipBackoffs ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                    ${ic('bolt','w-3 h-3')}<span>${ex.skipBackoffs ? 'Skip Back-offs (ON)' : 'Skip Back-offs'}</span>
                  </button>
                </div>
              ` : ''}

              ${ex.fatigueWarning ? `
                <div class="border sem-warn p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div class="flex items-center space-x-2 min-w-0">
                    ${ic('alert','w-4 h-4 sem-text-warn shrink-0')}
                    <div class="min-w-0">
                      <div class="sem-text-warn font-bold">${ex.fatigueWarning.lowReadiness ? 'Readiness + Deviation Pullback' : 'Fatigue Overshoot Detected'}</div>
                      <div class="text-[10px] text-slate-300">${ex.fatigueWarning.reason || 'RPE exceeded target by ≥1.0. Recommend -5% back-off.'}</div>
                    </div>
                  </div>
                  <div class="flex items-center space-x-1 shrink-0">
                    <button type="button" onclick="appActions.applyDrop(${exIdx})" class="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-lg text-[9.5px] uppercase shadow tactile">
                      -5% Load
                    </button>
                    <button type="button" onclick="appActions.trimRemainingSet(${exIdx})" class="px-2 py-1 bg-card-sub hover:bg-slate-800 border border-sub text-slate-200 font-bold rounded-lg text-[9.5px] tactile">
                      Trim 1 Set
                    </button>
                    <button type="button" onclick="appActions.dismissFatigueWarning(${exIdx})" class="px-1.5 py-1 bg-input text-slate-400 hover:text-white rounded-lg text-[10px] tactile">✕</button>
                  </div>
                </div>
              ` : ''}

              ${!isCollapsed ? `
                <div class="space-y-2">
                  ${isDensity ? `
                    <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                      <div class="flex flex-wrap justify-between items-center gap-2">
                        <div class="flex items-center space-x-2">
                          <span class="text-[8px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">⏱ Density Block</span>
                          <div id="density-timer-disp-${exIdx}" class="text-base font-black tracking-wider ${isDensityRunning ? 'text-emerald-400 animate-pulse' : 'text-accent'}">
                            ${fmtTime(ex.densitySec !== undefined ? ex.densitySec : 480)}
                          </div>
                        </div>
                        <div class="flex items-center space-x-1.5">
                          <button type="button" onclick="appActions.setDensityDuration(${exIdx}, Math.max(1, Math.round((ex.densityTotalSec || 480) / 60) - 1))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center tactile" title="-1 Minute">−</button>
                          <select onchange="appActions.setDensityDuration(${exIdx}, Number(this.value))" class="bg-card-sub border border-sub rounded-lg px-2 py-1 text-[10px] font-bold text-white focus:outline-none focus:border-accent">
                            ${Array.from({ length: 20 }, (_, i) => i + 1).map(m => `
                              <option value="${m}" ${Math.round((ex.densityTotalSec || 480) / 60) === m ? 'selected' : ''}>${m}:00 (${m}m)</option>
                            `).join('')}
                          </select>
                          <button type="button" onclick="appActions.setDensityDuration(${exIdx}, Math.min(20, Math.round((ex.densityTotalSec || 480) / 60) + 1))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-xs font-bold text-accent hover:text-white flex items-center justify-center tactile" title="+1 Minute">+</button>
                          <button type="button" onclick="appActions.toggleDensity(${exIdx})" class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition tactile shadow ${isDensityRunning ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">
                            ${isDensityRunning ? '⏸ Pause' : '▶ Start'}
                          </button>
                          <button type="button" onclick="appActions.resetDensity(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white tactile">
                            ↺
                          </button>
                        </div>
                      </div>
                      ${(() => {
                        const prevTotal = Number(ex.densityPrevReps || ex.sets?.[0]?.densityPrevReps) || 0;
                        const goalTotal = Number(ex.densityGoalReps || ex.sets?.[0]?.densityGoalReps) || 35;
                        const targetTotal = prevTotal > 0 ? Math.max(goalTotal, prevTotal + 1) : goalTotal;
                        const pct = targetTotal > 0 ? Math.min(100, Math.round((liveReps / targetTotal) * 100)) : 0;
                        const beatPrev = prevTotal > 0 && liveReps > prevTotal;
                        const hitGoal = liveReps >= goalTotal;
                        const hasDone = (ex.sets || []).some(s => s && s.done);
                        return `
                          <div class="space-y-1.5 pt-1.5 border-t border-blue-900/50">
                            <div class="flex items-center justify-between text-[9.5px]">
                              <span class="text-slate-400">Block Volume: <b class="${(beatPrev || hitGoal) ? 'text-emerald-400' : 'text-white'}">${liveReps}r</b> <span class="text-slate-500">/ ${targetTotal}r</span></span>
                              <span class="${(beatPrev || hitGoal) ? 'text-emerald-400 font-bold' : 'text-accent font-semibold'}">
                                ${beatPrev ? `✓ Beat Last (${prevTotal}r)` : (prevTotal > 0 ? `Beat Last: ${prevTotal}r • Goal: ${targetTotal}r` : `Target Goal: ${goalTotal}r`)}
                              </span>
                            </div>
                            <div class="w-full h-1.5 bg-card-sub rounded-full overflow-hidden border border-sub/60">
                              <div class="h-full bg-accent rounded-full transition-all duration-200" style="width:${pct}%"></div>
                            </div>
                            <div class="flex items-center gap-1 pt-0.5 flex-wrap">
                              <span class="text-[9px] text-slate-400 uppercase font-bold mr-0.5">Quick Log:</span>
                              ${[1, 2, 3, 4, 5, 6, 8, 10].map(r => `
                                <button type="button" onclick="appActions.quickLogDensityCluster(${exIdx}, ${r})"
                                  class="px-2 py-1 rounded-lg bg-card-sub hover:bg-blue-600/30 border border-sub text-[10px] font-black text-white tactile">+${r}</button>
                              `).join('')}
                              ${hasDone ? `
                                <button type="button" onclick="appActions.undoDensityCluster(${exIdx})" title="Undo last cluster"
                                  class="ml-auto px-2 py-1 rounded-lg bg-card-sub border border-sub text-[9.5px] font-bold text-slate-400 hover:text-rose-400 tactile">Undo</button>
                              ` : ''}
                            </div>
                          </div>
                        `;
                      })()}
                    </div>
                  ` : ''}

                  ${isTimedCard ? (() => {
                    const tMode = ex.timedMode || 'stopwatch';
                    const tTarget = Math.max(10, Number(ex.timedTargetSec) || 60);
                    const tSec = ex.timedSec !== undefined ? Number(ex.timedSec) : (tMode === 'countdown' ? tTarget : 0);
                    const isTRunning = Boolean(ex.timedRunning);
                    let nextLapIdx = (ex.sets || []).findIndex(s => s && !s.done && !(Number(s.actualTime) > 0));
                    if (nextLapIdx < 0) nextLapIdx = (ex.sets || []).findIndex(s => s && !s.done);
                    if (nextLapIdx < 0) nextLapIdx = Math.max(0, (ex.sets || []).length - 1);
                    const prevTimedSec = (prevLiftHist && prevLiftHist.length)
                      ? (prevLiftHist[0].sets || []).reduce((sum, s) => sum + (s && s.done ? (Number(s.actualTime) || 0) : 0), 0)
                      : 0;
                    const presets = [30, 45, 60, 90, 120, 180, 300, 600];
                    return `
                      <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                        <div class="flex flex-wrap justify-between items-center gap-2">
                          <div class="flex items-center space-x-2">
                            <span class="text-[8px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">⏱ ${tMode === 'countdown' ? 'Countdown' : 'Timed Circuit'}</span>
                            <div id="timed-clock-disp-${exIdx}" class="text-base font-black tracking-wider ${isTRunning ? 'text-emerald-400 animate-pulse' : 'text-accent'}">
                              ${fmtTime(tSec)}
                            </div>
                          </div>
                          <div class="flex items-center space-x-1 bg-card-sub p-0.5 rounded-lg border border-sub text-[9px]">
                            <button type="button" onclick="appActions.setTimedMode(${exIdx}, 'stopwatch')" class="px-2 py-0.5 rounded font-bold tactile ${tMode === 'stopwatch' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Up</button>
                            <button type="button" onclick="appActions.setTimedMode(${exIdx}, 'countdown')" class="px-2 py-0.5 rounded font-bold tactile ${tMode === 'countdown' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Down</button>
                          </div>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          ${tMode === 'countdown' ? `
                            <div class="flex items-center space-x-1">
                              <button type="button" onclick="appActions.setTimedTargetSec(${exIdx}, Math.max(15, ${tTarget} - 15))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white flex items-center justify-center tactile" title="-15s">−</button>
                              <select onchange="appActions.setTimedTargetSec(${exIdx}, Number(this.value))" class="bg-card-sub border border-sub rounded-lg px-1.5 py-1 text-[10px] font-bold text-white focus:outline-none focus:border-accent">
                                ${(!presets.includes(tTarget) ? [tTarget, ...presets].sort((a, b) => a - b) : presets).map(sec => `
                                  <option value="${sec}" ${tTarget === sec ? 'selected' : ''}>${fmtTime(sec)}</option>
                                `).join('')}
                              </select>
                              <button type="button" onclick="appActions.setTimedTargetSec(${exIdx}, Math.min(3600, ${tTarget} + 15))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-accent hover:text-white flex items-center justify-center tactile" title="+15s">+</button>
                            </div>
                          ` : '<div></div>'}

                          <div class="flex items-center space-x-1.5">
                            <button type="button" onclick="appActions.toggleTimedClock(${exIdx})" class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition tactile shadow ${isTRunning ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">
                              ${isTRunning ? '⏸ Pause' : '▶ Start'}
                            </button>
                            <button type="button" onclick="appActions.stampTimedLap(${exIdx})" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold transition tactile shadow" title="Stamp elapsed time into S${nextLapIdx + 1} and reset">
                              Lap → S${nextLapIdx + 1}
                            </button>
                            <button type="button" onclick="appActions.resetTimedClock(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white tactile" title="Reset clock">
                              ↺
                            </button>
                          </div>
                        </div>

                        <div class="flex items-center justify-between pt-1.5 border-t border-blue-900/50 text-[9.5px]">
                          <span class="text-slate-400">Total Time: <b class="${liveTotalTimeSec > 0 ? 'text-white' : 'text-slate-500'}">${liveTotalTimeSec > 0 ? fmtTime(liveTotalTimeSec) : '0:00'}</b></span>
                          <span class="text-accent font-semibold">${prevTimedSec > 0 ? `Last Session: ${fmtTime(prevTimedSec)}` : 'Stamp rounds with Lap'}</span>
                        </div>
                      </div>
                    `;
                  })() : ''}

                  <div class="space-y-1.5">
                    <div class="grid grid-cols-[44px_minmax(0,1fr)_136px_38px] sm:grid-cols-[50px_minmax(0,1fr)_172px_46px] gap-1.5 px-2 text-[9px] sm:text-[10px] font-mono text-slate-400 font-bold items-end pb-0.5">
      <div class="pl-[18px] text-center pb-0.5">SET</div>
      <div class="text-left pb-0.5">TARGET</div>
      
      <!-- Stacked Actual + Sub-columns -->
      <div class="flex flex-col items-center">
        <span class="text-[7.5px] uppercase tracking-widest text-slate-500 font-semibold mb-0.5">
          ACTUAL
        </span>
        <div class="w-full grid grid-cols-[1.15fr_0.85fr_1fr] gap-1 text-center text-[9px] sm:text-[10px] text-slate-400">
          <span>LBS</span>
          <span>${(meta.t && !meta.r) ? 'SEC' : 'REPS'}</span>
          <span>RPE</span>
        </div>
      </div>

      <div class="text-center pb-0.5">LOG</div>
    </div>
    ${ex.liveAnchorSync ? `
                <div class="mb-2 p-2 bg-amber-500/10 border border-amber-500/40 rounded-xl flex items-center justify-between gap-2 font-mono text-[10.5px]">
                  <span class="text-amber-300">
                    ${ic('bolt','w-3 h-3 text-accent mr-1')}${ex.liveAnchorSync.mode === 'top_set_backoff'
                      ? `Top Set Logged &rarr; Scale Back-offs (-${ex.liveAnchorSync.dropPct}%): <b>${ex.liveAnchorSync.scaledBackoffLoad} lbs</b>`
                      : `Set 1 Drift: <b>${ex.liveAnchorSync.pctDiff > 0 ? '+' : ''}${ex.liveAnchorSync.pctDiff}%</b> (Live e1RM: <b>${ex.liveAnchorSync.liveE1} lbs</b>)`}
                  </span>
                  <button type="button" onclick="appActions.syncLiveAnchor(${exIdx})" class="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold shadow-sm transition tactile shrink-0">
                    ${ex.liveAnchorSync.mode === 'top_set_backoff' ? `Sync ${ex.liveAnchorSync.scaledBackoffLoad} lbs` : 'Sync Remaining'}
                  </button>
                </div>
              ` : ''}
              ${typeof window.renderCascadeBanner === 'function' ? window.renderCascadeBanner(exIdx) : ''}
                    <div class="space-y-1">
                  ${setRows}
                </div>
                    
                    ${ghostPacer ? (() => {
                      const isGhostCollapsed = Boolean(state.collapsedGhostPacers && state.collapsedGhostPacers[exIdx]);
                      return `
                      <div class="p-2 mt-1 rounded-xl bg-input/70 border border-sub/70 ${isGhostCollapsed ? '' : 'space-y-1.5'} text-[9.5px] font-mono">
                        <button type="button" onclick="appActions.toggleGhostPacer(${exIdx}, event)" class="w-full flex items-center justify-between gap-2 text-left tactile">
                          <span class="text-slate-400 font-bold uppercase tracking-wider shrink-0 inline-flex items-center">${ic('activity','w-3 h-3 text-slate-400 mr-1')}Ghost Pacer</span>
                          <span class="flex items-center gap-1.5 min-w-0">
                            ${ghostPacer.statusLabel ? `<span class="text-[9px] truncate ${ghostPacer.statusTone}">${ghostPacer.statusLabel}</span>` : ''}
                            <span class="text-[9px] text-slate-400 shrink-0">${isGhostCollapsed ? '▾' : '▴'}</span>
                          </span>
                        </button>
                        ${!isGhostCollapsed ? `
                          <div class="grid grid-cols-2 gap-1.5">
                            <div class="bg-card-sub/80 px-2 py-1 rounded-lg border ${ghostPacer.recent.beaten ? 'border-emerald-500/60' : 'border-sub/70'} min-w-0">
                              <div class="text-[8px] text-slate-400 uppercase font-bold truncate">${ghostPacer.recent.title}</div>
                              <div class="text-[10.5px] font-bold truncate ${ghostPacer.recent.beaten ? 'text-emerald-400' : 'text-accent'}">${ghostPacer.recent.primary}</div>
                              <div class="text-[8px] text-slate-500 truncate">${ghostPacer.recent.sub}</div>
                            </div>
                            <div class="bg-card-sub/80 px-2 py-1 rounded-lg border ${ghostPacer.allTime.beaten ? 'border-emerald-500/60' : 'border-sub/70'} min-w-0">
                              <div class="text-[8px] text-slate-400 uppercase font-bold truncate">${ghostPacer.allTime.title}</div>
                              <div class="text-[10.5px] font-bold truncate ${ghostPacer.allTime.beaten ? 'text-emerald-400' : 'text-slate-200'}">${ghostPacer.allTime.primary}</div>
                              <div class="text-[8px] text-slate-500 truncate">${ghostPacer.allTime.sub}</div>
                            </div>
                          </div>
                        ` : ''}
                      </div>
                    `;
                    })() : ''}

                    <div class="mt-1.5 space-y-1.5">
                      ${(() => {
                        const hasNote = Boolean(ex.notes && String(ex.notes).trim());
                        const curJ = Number(ex.jointDiscomfort) || 0;
                        const noteOpen = Boolean(state.expandedCardNotes && state.expandedCardNotes[exIdx]);
                        const jointOpen = Boolean((state.expandedCardJoint && state.expandedCardJoint[exIdx]) || curJ >= 2);
                        const cueOpen = Boolean(state.expandedCardCues && state.expandedCardCues[exIdx]);
                        const jointChipCls = curJ === 0
                          ? 'bg-input border-sub text-slate-400 hover:text-white'
                          : (curJ === 1 ? 'bg-blue-600/20 border-blue-500/60 text-blue-300 font-bold' : 'bg-rose-600/25 border-rose-500/70 text-rose-200 font-bold');

                        // Variation-aware SBD Technique Cues (Nuckols Non-Negotiables vs. Preferences)
                        const sbdCues = (() => {
                          const rawName = String(ex.exercise || '');
                          const modStr = Array.isArray(ex.modifiers) ? ex.modifiers.join(' ') : '';
                          const full = `${rawName} ${modStr}`.toLowerCase();
                          let family = null;
                          if (/\b(squat|safety bar|ssb|zercher)\b/.test(full) && !/\b(split squat|bulgarian|sissy)\b/.test(full)) {
                            family = 'squat';
                          } else if (/\b(bench|spoto|floor press|board press|larsen|swiss bar|football bar|close.?grip)\b/.test(full) && !/\b(bench row|db row|bench dip|curl|pullover)\b/.test(full)) {
                            family = 'bench';
                          } else if (/\b(deadlift|rdl|romanian|stiff.?leg|sldl|rack pull|block pull|trap bar|hex bar|sumo pull)\b/.test(full)) {
                            family = 'deadlift';
                          }
                          if (!family) return null;

                          const base = {
                            squat: {
                              label: 'Squat Cues',
                              nonNeg: [
                                '360° rib-down brace; keep spine neutral (no excessive rounding).',
                                'Keep bar balanced over mid-foot; do not let knees cave inward.',
                                'Through sticking point: drive traps back into bar & hips under bar.'
                              ],
                              prefs: 'Individual: stance width, toe angle, high vs. low bar, grip width, heel elevation.'
                            },
                            bench: {
                              label: 'Bench Cues',
                              nonNeg: [
                                'Scapulae retracted & depressed into the bench; wrists stacked over elbows.',
                                'J-curve bar path: press UP and BACK toward shoulders off the chest.',
                                'Maintain leg drive and glute contact through reversal.'
                              ],
                              prefs: 'Individual: grip width, arch height, flat vs. toes foot position, touch point.'
                            },
                            deadlift: {
                              label: 'Deadlift Cues',
                              nonNeg: [
                                'Pull slack out of the bar & lock lats down before breaking the floor.',
                                'Bar stays tight to shins/thighs over mid-foot; avoid drifting onto toes.',
                                'Control the eccentric & finish with glutes/hips through (not low-back hyperextension).'
                              ],
                              prefs: 'Individual: conventional vs. sumo, toe angle, hip height, double-overhand/hook/straps.'
                            }
                          }[family];

                          const varCues = [];
                          if (/\b(pause|2ct|3ct|pin)\b/.test(full)) varCues.push('Pause/Pin: hold full tension at the stop — zero relaxation or rebound.');
                          if (/\b(tempo|3-0-0|3-1-0|eccentric)\b/.test(full)) varCues.push('Tempo: own the lowering speed all the way down; match comp bar path.');
                          if (/\b(close.?grip|cgbp)\b/.test(full)) varCues.push('Close-Grip: keep elbows stacked under wrists; touch slightly lower to bias triceps.');
                          if (/\b(swiss|football|neutral grip)\b/.test(full)) varCues.push('Swiss/Neutral Bar: keep wrists stacked over forearms and drive back toward shoulders.');
                          if (/\b(trap bar|hex bar|high handle)\b/.test(full)) varCues.push('Trap Bar: centered load biases quads — wedge hips in and push the floor straight down.');
                          if (/\b(front squat|ssb|safety bar)\b/.test(full)) varCues.push('Front/SSB: keep upper back & elbows high; fight thoracic rounding to keep quads loaded.');
                          if (/\b(spoto)\b/.test(full)) varCues.push('Spoto: stop 1–2" off chest under full pec/lat tension — crisp, bounce-free reversal.');
                          if (/\b(deficit)\b/.test(full)) varCues.push('Deficit: stay patient off the floor; do not let hips shoot up early.');
                          if (/\b(sumo)\b/.test(full)) varCues.push('Sumo: open knees toward toes, pull slack vertically, stay centered over mid-foot.');
                          if (/\b(rdl|romanian|stiff.?leg|sldl)\b/.test(full)) varCues.push('RDL/SLDL: hinge hips straight back with soft knees; stop when hip travel stops.');
                          if (/\b(incline)\b/.test(full)) varCues.push('Incline: keep scapulae pinned down, touch high on upper chest, press over shoulders.');
                          if (/\b(belt)\b/.test(full) && !/\b(beltless|belt squat)\b/.test(full)) varCues.push('Belt: expand 360° into sides & back of the belt, not just pushing stomach forward.');

                          return { ...base, varCues };
                        })();

                        return `
                          <div class="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px]">
                            <button type="button" onclick="appActions.toggleCardNoteDrawer(${exIdx}, event)" class="px-2 py-0.5 rounded-lg border transition tactile max-w-full truncate ${hasNote ? 'bg-input border-accent/50 text-slate-200 font-semibold' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                              ${hasNote ? `✎ ${String(ex.notes).trim().slice(0, 34)}${String(ex.notes).trim().length > 34 ? '…' : ''}` : '+ Note'}
                            </button>
                            <button type="button" onclick="appActions.toggleCardJointDrawer(${exIdx}, event)" class="px-2 py-0.5 rounded-lg border transition tactile shrink-0 ${jointChipCls}">
                              Joint: ${curJ}/3 ${jointOpen ? '▴' : '▾'}
                            </button>
                            ${sbdCues ? `
                              <button type="button" onclick="appActions.toggleCardCueDrawer(${exIdx}, event)" class="px-2 py-0.5 rounded-lg border transition tactile shrink-0 ${cueOpen ? 'bg-accent/15 border-accent text-accent font-bold' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                                ${sbdCues.label} ${cueOpen ? '▴' : '▾'}
                              </button>
                            ` : ''}
                          </div>
                          ${noteOpen ? `
                            <input type="text" placeholder="${isBfrCard ? 'BFR cuff pressure / tightness (e.g. 7/10, 180 mmHg, strap notch 4)...' : 'Note (e.g. J-cup hole 11, bench notch 3, elbow cue)...'}"
                              value="${String(ex.notes || '').replace(/"/g, '&quot;')}"
                              onchange="appActions.updateExerciseNotes(${exIdx}, this.value)"
                              class="w-full bg-input/80 border border-accent/50 rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-accent" />
                          ` : ''}
                          ${jointOpen ? `
                            <div class="flex items-center justify-between px-1 font-mono text-[9.5px]">
                              <span class="text-slate-400 uppercase font-bold">Joint Discomfort</span>
                              <div class="flex items-center space-x-1">
                                ${[
                                  { v: 0, lbl: '0 Clean' },
                                  { v: 1, lbl: '1 Mild' },
                                  { v: 2, lbl: '2 Nag' },
                                  { v: 3, lbl: '3 Sharp' }
                                ].map(opt => {
                                  const active = curJ === opt.v;
                                  const activeCls = opt.v === 0
                                    ? 'bg-card-sub border-slate-400 text-white font-bold'
                                    : (opt.v === 1 ? 'bg-blue-600/30 border-blue-500 text-blue-300 font-bold'
                                      : (opt.v === 2 ? 'bg-rose-500/20 border-rose-400 text-rose-200 font-bold'
                                        : 'bg-rose-600/30 border-rose-500 text-rose-200 font-bold'));
                                  return `<button type="button" onclick="appActions.setExerciseJointDiscomfort(${exIdx}, ${opt.v})" class="px-1.5 py-0.5 rounded-lg border text-[9px] transition tactile ${active ? activeCls : 'bg-input border-sub text-slate-500 hover:text-slate-300'}">${opt.lbl}</button>`;
                                }).join('')}
                              </div>
                            </div>
                          ` : ''}
                          ${(sbdCues && cueOpen) ? `
                            <div class="p-2.5 rounded-xl bg-input/80 border border-accent/40 space-y-1.5 font-mono text-[9.5px] leading-relaxed">
                              <div class="text-[8.5px] text-accent font-bold uppercase tracking-wider">Non-Negotiables</div>
                              <ul class="space-y-0.5 text-slate-200 list-disc pl-3.5">
                                ${sbdCues.nonNeg.map(c => `<li>${c}</li>`).join('')}
                              </ul>
                              ${sbdCues.varCues.length ? `
                                <div class="pt-1 border-t border-sub/50 space-y-0.5">
                                  <div class="text-[8.5px] text-amber-300 font-bold uppercase tracking-wider">Variation Focus</div>
                                  ${sbdCues.varCues.map(vc => `<div class="text-slate-200">• ${vc}</div>`).join('')}
                                </div>
                              ` : ''}
                              <div class="pt-1 border-t border-sub/50 text-[9px] text-slate-400">${sbdCues.prefs}</div>
                            </div>
                          ` : ''}
                        `;
                      })()}
                      ${(Number(ex.jointDiscomfort) >= 2 || ex.showSwapPrompt) ? (() => {
                        const swapOpts = (core.getJointSafeSwapSuggestions ? core.getJointSafeSwapSuggestions(ex.exercise, ex.category) : []).filter(o => !o.isIrritated).slice(0, 3);
                        return `
                          <div class="p-2 rounded-xl border border-rose-500/50 space-y-1.5 font-mono text-[9.5px]" style="background: rgba(76, 5, 25, 0.45);">
                            <div class="flex justify-between items-center">
                              <span class="text-rose-200 font-bold uppercase">Joint-Safe Quick Swap</span>
                              <button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="text-accent underline font-bold text-[9px]">All Options &rarr;</button>
                            </div>
                            <div class="flex flex-wrap gap-1">
                              ${!isBfrCard ? `
                                <button type="button" onclick="appActions.switchMovementToBfr(${exIdx}, true)"
                                  class="px-2 py-1 bg-teal-600/80 hover:bg-teal-500 text-white border border-teal-400/60 rounded-lg font-bold text-[9.5px] tactile">
                                  ${ic('bolt', 'w-3 h-3')} Switch to BFR (30-15-15-15)
                                </button>
                              ` : ''}
                              ${swapOpts.length ? swapOpts.map(opt => `
                                <button type="button" onclick="appActions.applyQuickSwap(${exIdx}, '${String(opt.exercise).replace(/'/g, "\'")}', '${String(opt.category).replace(/'/g, "\'")}')"
                                  class="px-2 py-1 bg-card-sub hover:bg-blue-600 hover:text-white border border-sub rounded-lg text-slate-200 font-bold text-[9.5px] tactile">
                                  ⇄ ${opt.exercise}
                                </button>
                              `).join('') : `<button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-slate-200 font-bold text-[9.5px] tactile">Pick Alternative Movement</button>`}
                            </div>
                          </div>
                        `;
                      })() : ''}
                    </div>

                    <div class="flex justify-between items-center pt-2 mt-1 border-t border-sub/40 font-mono text-[10px]">
                      <button type="button" onclick="appActions.addSet(${exIdx})" class="text-[9px] md:text-xs font-mono text-slate-300 bg-input px-2.5 py-1 rounded-xl border border-sub font-semibold hover:text-white tactile">+ Add Set</button>
                      <div class="flex items-center space-x-2 text-[10px] text-slate-400">
                        <span>e1RM: <b class="text-accent">${livePeakE1 > 0 ? livePeakE1 + 'lbs' : '—'}</b></span>
                        <span>•</span>
                        <span>Reps: <b class="text-slate-200">${liveReps}</b></span>
                        <span>•</span>
                        ${(() => {
                          const fTarget = Number(ex.fatigueTargetPct) || 0;
                          const hitStop = fTarget > 0 && liveFatiguePct >= fTarget;
                          return `<button type="button" onclick="appActions.cycleFatigueTarget(${exIdx})" title="Tap to set RTS Fatigue Stop % (3/5/7/10%)" class="px-1.5 py-0.5 rounded-md border transition tactile ${hitStop ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold' : (fTarget > 0 ? 'bg-input border-accent/50 text-slate-200' : 'border-transparent hover:border-sub text-slate-400')}">Drop: <b class="${hitStop ? 'text-amber-300' : (liveFatiguePct >= 5 ? 'text-amber-400' : 'text-slate-200')}">${liveFatiguePct}%</b>${fTarget > 0 ? `/${fTarget}%${hitStop ? ' STOP' : ''}` : ''}</button>`;
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 max-w-6xl mx-auto w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="sticky top-0 z-30 bg-card/95 backdrop-blur-md border border-sub p-2.5 rounded-2xl space-y-2 text-[10px] md:text-xs font-mono shadow-xl w-full relative overflow-hidden">
              ${state.restCountdownTarget > 0 ? (() => {
                const totR = Math.max(1, Number(state.restCountdownTotal) || 90);
                const remR = Math.max(0, Number(state.restCountdownSecs) || 0);
                const barPct = Math.min(100, Math.max(0, Math.round((remR / totR) * 100)));
                return `<div class="absolute bottom-0 left-0 right-0 h-[2.5px] bg-input/60"><div id="workout-rest-progress-bar" class="h-full transition-all duration-700 ${remR === 0 ? 'bg-emerald-500' : 'bg-accent-gradient'}" style="width: ${barPct}%"></div></div>`;
              })() : ''}
              ${(() => {
                const totSets = (state.activeWorkout || []).reduce((acc, x) => acc + ((x && x.sets) ? x.sets.length : 0), 0);
                const doneSets = (state.activeWorkout || []).reduce((acc, x) => acc + ((x && x.sets) ? x.sets.filter(st => st && st.done).length : 0), 0);
                const sessPct = totSets > 0 ? Math.round((doneSets / totSets) * 100) : 0;
                const ringCol = sessPct >= 100 ? '#10b981' : 'var(--accent-primary, #38bdf8)';
                return `
              <div class="flex flex-wrap justify-between items-center gap-2">
                <div class="flex items-center space-x-2">
                  <div title="Session Progress: ${doneSets}/${totSets} sets (${sessPct}%)">
                    ${renderRadialRingSvg(sessPct, 32, 3.0, `${doneSets}/${totSets}`, ringCol)}
                  </div>
                  <span class="text-slate-400 font-semibold">Session:</span>
                  <span id="workout-elapsed-time" class="text-slate-200 font-bold">${fmtTime(state.sessionSecs)}</span>`;
              })()}
                  <button type="button" onclick="appActions.toggleKeepScreenAwake(event)"
                    title="${state.keepScreenAwake ? 'Keep Screen On: ON (auto-off when leaving or after 15m idle)' : 'Keep screen awake during workout'}"
                    class="px-2 py-0.5 rounded-lg border text-[9.5px] font-bold flex items-center space-x-1 transition tactile ${state.keepScreenAwake ? 'bg-accent/20 border-accent text-accent shadow-sm' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
                    <span>Awake</span>
                  </button>
                </div>
                <div class="flex items-center space-x-2.5">
                  ${state.restCountdownTarget > 0 ? `
                    <div class="flex items-center space-x-1 bg-input px-2 py-0.5 rounded-xl border border-accent/50">
                      <span class="text-[9px] text-slate-400 uppercase">Target:</span>
                      <span id="workout-rest-countdown" class="font-black text-xs ${state.restCountdownSecs > 0 ? 'text-accent' : 'text-emerald-400 animate-pulse'}">${state.restCountdownSecs > 0 ? fmtTime(state.restCountdownSecs) : 'GO!'}</span>
                      <button type="button" onclick="appActions.adjustRestCountdown(-15)" class="px-1 text-[9px] text-slate-400 hover:text-white">-15</button>
                      <button type="button" onclick="appActions.adjustRestCountdown(15)" class="px-1 text-[9px] text-slate-400 hover:text-white">+15</button>
                      <button type="button" onclick="appActions.clearRestCountdown()" class="px-1 text-[9px] text-slate-500 hover:text-rose-400">✕</button>
                    </div>
                  ` : ''}
                  <div class="flex items-center space-x-1.5">
                    <span class="text-slate-400 font-semibold">Rest:</span>
                    <span id="workout-rest-display" class="text-accent-secondary font-bold text-sm">${fmtTime(state.restStopwatchSecs)}</span>
                  </div>
                </div>
              </div>

              ${(state.activeWorkout || []).length > 1 ? `
                <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 border-t border-sub/50 pt-1.5" style="scrollbar-width: none;">
                  ${(state.activeWorkout || []).map((ex, idx) => {
                    const allDone = (ex.sets || []).length > 0 && (ex.sets || []).every(s => s && s.done);
                    return `
                      <button type="button" onclick="document.getElementById('active-ex-card-${idx}')?.scrollIntoView({ behavior: 'smooth', block: 'start' })"
                        class="px-2 py-0.5 rounded-lg border text-[9.5px] font-bold whitespace-nowrap shrink-0 tactile ${allDone ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300' : 'bg-input border-sub text-slate-300 hover:border-accent hover:text-white'}">
                        ${allDone ? '✓ ' : ''}${ex.exercise}
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 w-full items-start">${exercisesHtml}</div>
            <button type="button" onclick="appActions.openAdd(true)" class="w-full py-2.5 bg-card-sub rounded-2xl text-xs font-bold text-slate-300 border border-sub hover:text-white tactile font-mono">+ Add Movement</button>
            
            <div class="space-y-2 pt-1.5 border-t border-sub/50 font-mono w-full">
              <button type="button" onclick="appActions.openFinishModal()" class="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 font-bold rounded-2xl text-xs text-white transition shadow-lg tactile">
                ${state.isEditingHistorical ? 'Update & Save Changes \u2192' : 'Finish Session \u2192'}
              </button>
              <button type="button" onclick="appActions.discardActiveWorkout()" class="w-full py-2 bg-input hover:bg-red-950/40 text-red-400 border border-sub rounded-2xl text-xs font-bold font-mono tactile">
                ${ic('trash','w-3.5 h-3.5 mr-1')}Discard Active Session
              </button>
            </div>
          </main>
        `;
    return html;
  };
})();
