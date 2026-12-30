// ============================================================================
// APEX TRAINING ENGINE - VIEW MODULE: ANALYTICS, PRs, AI COACH & HARDWARE
// Screens: Performance Analytics, Personal Records
// Modules: AI Coach Engine/Drawer/Settings, Hardware Inventory & DP Bridge
// ============================================================================

(function() {
  window.renderInsightsScreen = function(screen, ctx = {}) {
    const state = window.state || {};
    const core = window.apexCore || {};
    const vh = window.apexViewHelpers || {};
    const ic = vh.ic || window.apexIcon || (() => '');
    const renderCustomRpeTool = window.renderCustomRpeTool || function() { return ''; };
    const {
      dateKeyToEpoch = () => 0,
      getTimeframeCutoff = () => 0,
      getEverUsedLiftVariants = () => ['Squat', 'Bench Press', 'Deadlift (conv)'],
      parseVariantKey = (k) => ({ baseName: k, mods: [] }),
      getCalendarWeekBounds = () => ({ monTime: 0, sunTime: Infinity, rangeLabel: '' }),
      getCalendarMicrocycleVolume = () => ({}),
      renderRichChartSvg = () => '',
      renderMuscleBodyMapSvg = () => ''
    } = vh;
    const {
      fmtTime = (sec) => {
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
      },
      landmarkThresholds = {},
      muscleGroupTaxonomy = [],
      getLiftHistory = () => [],
      roundRpe = (v) => {
        const num = Number(v);
        if (isNaN(num) || num < 5.0) return 5.5;
        return Math.round(Math.min(10.0, Math.max(5.5, num)) * 2) / 2;
      },
      calculate1RmEquivalent = (w, r) => Math.round(w * (1 + (r / 30)))
    } = core;

    let html = '';

      // 14. ANALYTICS SCREEN (With 1RM Prediction Formula Selector)
      if (screen === 'analytics') {
        const activeTf = state.analyticsTimeframe || '3M';
        const activeTab = state.analyticsTab || 'lifts';
        const cutoffEpoch = getTimeframeCutoff(activeTf);

        let everUsedVariants = [];
        let selectedVariant = state.analyticsSelectedLift || '';
        let baseName = '';
        let mods = [];
        let rawLiftHistory = [];
        let includeNonDiag = Boolean(state.analyticsIncludeNonDiag);
        let filteredLiftHistory = [];
        let chartLiftHistory = [];
        let nonDiagFilteredCount = 0;
        let liftPoints = [];

        if (activeTab === 'lifts') {
          everUsedVariants = getEverUsedLiftVariants();
          if (!everUsedVariants.includes(state.analyticsSelectedLift)) {
            state.analyticsSelectedLift = everUsedVariants[0];
          }
          selectedVariant = state.analyticsSelectedLift;
          const parsedVar = parseVariantKey(selectedVariant);
          baseName = parsedVar.baseName;
          mods = parsedVar.mods;

          rawLiftHistory = getLiftHistory(baseName, true, mods);
          filteredLiftHistory = rawLiftHistory
            .filter(h => dateKeyToEpoch(h.date) >= cutoffEpoch && ((h.rawTopE1 || h.topE1 || 0) > 0 || (h.sets || []).some(s => s && s.done)))
            .reverse();

          chartLiftHistory = filteredLiftHistory.filter(h => {
            if (includeNonDiag) return (h.rawTopE1 || h.topE1 || 0) > 0;
            const isDiag = (h.isDiagnosticE1 !== undefined) ? h.isDiagnosticE1 : (h.topE1 > 0);
            const val = (h.diagnosticE1 !== undefined) ? h.diagnosticE1 : h.topE1;
            return isDiag && val > 0;
          });

          nonDiagFilteredCount = filteredLiftHistory.filter(h => h.isDiagnosticE1 === false && (h.rawTopE1 || h.topE1 || 0) > 0).length;

          liftPoints = chartLiftHistory.map(h => {
            const parts = (h.date || '').split('-');
            const label = parts.length >= 3 ? `${Number(parts[1])}/${Number(parts[2])}` : h.date;
            const val = includeNonDiag ? (h.rawTopE1 || h.topE1) : ((h.diagnosticE1 !== undefined) ? h.diagnosticE1 : h.topE1);
            return { date: h.date, label, val };
          });
        }

        const bwRecords = [];
        if (activeTab === 'bodyweight') {
          const allBwDates = Object.keys(state.dayLogs || {})
            .filter(k => state.dayLogs[k]?.weight && dateKeyToEpoch(k) >= cutoffEpoch)
            .sort();

          let prevWeight = null;
          allBwDates.forEach((dKey) => {
            const w = Number(state.dayLogs[dKey].weight);
            if (isNaN(w) || w <= 0) return;
            const parts = dKey.split('-');
            const epoch = dateKeyToEpoch(dKey);
            
            const windowWeights = allBwDates
              .filter(k => {
                const e = dateKeyToEpoch(k);
                return e <= epoch && e >= (epoch - (6 * 86400000));
              })
              .map(k => Number(state.dayLogs[k].weight))
              .filter(v => !isNaN(v) && v > 0);
            
            const rollingAvg = windowWeights.length 
              ? Math.round((windowWeights.reduce((a, b) => a + b, 0) / windowWeights.length) * 10) / 10 
              : w;

            const delta = prevWeight !== null ? Math.round((w - prevWeight) * 10) / 10 : 0.0;
            prevWeight = w;

            bwRecords.push({
              date: dKey,
              label: parts.length >= 3 ? `${Number(parts[1])}/${Number(parts[2])}` : dKey,
              val: w,
              delta: delta,
              rollingAvg: rollingAvg
            });
          });
        }

        const waistRecords = [];
        if (activeTab === 'bodyweight') {
          const allWaistDates = Object.keys(state.dayLogs || {})
            .filter(k => Number(state.dayLogs[k]?.waist) > 0 && dateKeyToEpoch(k) >= cutoffEpoch)
            .sort();
          allWaistDates.forEach((dKey) => {
            const waistVal = Number(state.dayLogs[dKey].waist);
            if (isNaN(waistVal) || waistVal <= 0) return;
            const parts = dKey.split('-');
            waistRecords.push({
              date: dKey,
              label: parts.length >= 3 ? `${Number(parts[1])}/${Number(parts[2])}` : dKey,
              val: waistVal
            });
          });
        }

        let fatigueRecords = [];
        if (activeTab === 'fatigue') {
          const allWorkoutDates = Object.keys(state.dayLogs || {})
            .filter(k => state.dayLogs[k]?.workout?.done && dateKeyToEpoch(k) >= cutoffEpoch)
            .sort();

          fatigueRecords = allWorkoutDates.map(dKey => {
            const w = state.dayLogs[dKey].workout;
            const dur = Number(w.dur) || 45;
            const srpeNum = roundRpe(w.srpe || 7.5);
            const au = Math.round(dur * srpeNum);
            const ready = state.dayLogs[dKey]?.recovery?.score || 75;
            const parts = dKey.split('-');
            return {
              date: dKey,
              label: parts.length >= 3 ? `${Number(parts[1])}/${Number(parts[2])}` : dKey,
              val: au,
              dur: dur,
              srpe: srpeNum,
              ready: ready
            };
          });
        }

        let curCalBounds = null, prevCalBounds = null, twoWksBounds = null;
        let activeVolumeMode = state.analyticsVolumeMicrocycle || 'cur_cal_week';
        let activeVolumeWeighting = state.analyticsVolumeWeighting || 'raw';
        let volScores = {};
        let lifterType = state.profile?.lifterType || 'Natural';
        let thresholds = landmarkThresholds[lifterType] || landmarkThresholds.Natural || {};
        let calMod = { factor: 1.0, state: 'Maintenance', label: 'Maintenance Baseline', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50', bwVelocity: 0 };
        let volumeBarsHtml = '';

        if (activeTab === 'volume') {
          curCalBounds = getCalendarWeekBounds(0);
          prevCalBounds = getCalendarWeekBounds(-1);
          twoWksBounds = getCalendarWeekBounds(-2);
          volScores = getCalendarMicrocycleVolume(activeVolumeMode, activeVolumeWeighting);
          if (core.getCalorieAwareVolumeMultiplier) {
            calMod = core.getCalorieAwareVolumeMultiplier();
          }
          const rollingSoreness7d = core.getRollingMuscleSoreness ? core.getRollingMuscleSoreness(7) : {};

          volumeBarsHtml = [...(muscleGroupTaxonomy || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' })).map(m => {
            const sets = Math.round((volScores[m] || 0) * 10) / 10;
            const baseT = thresholds[m] || { mv: 4, mev: 8, mav: 16, mrv: 22 };
            const mv = baseT.mv;
            const mev = baseT.mev;
            const mav = Math.max(mev + 2, Math.round(baseT.mav * calMod.factor));
            const mrv = Math.max(mav + 2, Math.round(baseT.mrv * calMod.factor));
            
            let statusBadge = '';
            let barHex = '#475569';
            if (sets < mv) {
              statusBadge = `<span style="color:#94a3b8">Below MV (${mv})</span>`;
              barHex = '#475569';
            } else if (sets < mev) {
              statusBadge = `<span class="font-bold" style="color:#fbbf24">MV &rarr; MEV</span>`;
              barHex = '#d97706';
            } else if (sets <= mav) {
              statusBadge = `<span class="font-bold" style="color:#34d399">Optimal MAV</span>`;
              barHex = '#10b981';
            } else if (sets <= mrv) {
              statusBadge = `<span class="font-bold" style="color:#818cf8">MAV &rarr; MRV</span>`;
              barHex = '#6366f1';
            } else {
              statusBadge = `<span class="font-bold" style="color:#fb7185">Over MRV (${mrv})</span>`;
              barHex = '#f43f5e';
            }

            const barMax = Math.max((mrv || 25) * 1.12, sets, 1);
            const pctOfMrv = Math.min(100, Math.round((sets / barMax) * 100));
            const mevTickPct = Math.min(98, Math.round((mev / barMax) * 100));
            const mavTickPct = Math.min(98, Math.round((mav / barMax) * 100));
            const mrvTickPct = Math.min(98, Math.round((mrv / barMax) * 100));

            const barDomId = 'vol-bar-' + String(m).replace(/[^a-z0-9]/gi, '_').toLowerCase();
            const isFocused = state.analyticsFocusedMuscle === m;
            const sore7d = rollingSoreness7d[m] !== undefined ? rollingSoreness7d[m] : null;
            const soreCls = sore7d === null ? ''
              : (sore7d <= 1.8 ? 'sem-text-danger font-bold' : (sore7d <= 2.6 ? 'sem-text-warn font-bold' : 'text-slate-400'));
            return `
              <div id="${barDomId}" class="bg-input p-2.5 rounded-2xl border ${isFocused ? 'border-accent ring-1 ring-accent shadow-md' : 'border-sub'} space-y-1.5 font-mono text-xs transition">
                <div class="flex justify-between items-center">
                  <span class="font-bold text-white">${m}</span>
                  <div class="text-[10px] space-x-2">
                    <span class="text-slate-300 font-bold text-xs">${sets} <span class="text-[9px] text-slate-500 font-normal">sets</span></span>
                    ${statusBadge}
                  </div>
                </div>
                <div class="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden flex border border-sub/60 relative">
                  <div class="h-full rounded-full transition-all duration-500" style="width: ${pctOfMrv}%; background-color: ${barHex};"></div>
                  ${mev > 0 ? `<span class="absolute top-0 bottom-0 w-[1.5px] pointer-events-none" style="left: ${mevTickPct}%; background-color: rgba(255,255,255,0.25);" title="MEV: ${mev} sets"></span>` : ''}
                  ${mav > 0 ? `<span class="absolute top-0 bottom-0 w-[1.5px] pointer-events-none" style="left: ${mavTickPct}%; background-color: rgba(255,255,255,0.38);" title="MAV: ${mav} sets"></span>` : ''}
                  ${mrv > 0 ? `<span class="absolute top-0 bottom-0 w-[1.5px] pointer-events-none" style="left: ${mrvTickPct}%; background-color: rgba(255,255,255,0.52);" title="MRV: ${mrv} sets"></span>` : ''}
                </div>
                <div class="flex justify-between text-[8px] text-slate-500 pt-0.5">
                  <span>MV: ${mv}</span>
                  <span>MEV: ${mev}</span>
                  <span>MAV: ${mav}</span>
                  <span>MRV: ${mrv}</span>
                  ${sore7d !== null ? `<span class="${soreCls}">7D Sore: ${sore7d}/5</span>` : ''}
                </div>
              </div>
            `;
          }).join('');
        }

        const cWeight = state.analyticsCalcWeight || 315;
        const cReps = state.analyticsCalcReps || 5;
        const brzycki = activeTab === 'lifts' ? calculate1RmEquivalent(cWeight, cReps, 'brzycki') : 0;
        const epley = activeTab === 'lifts' ? calculate1RmEquivalent(cWeight, cReps, 'epley') : 0;
        const wathan = activeTab === 'lifts' ? calculate1RmEquivalent(cWeight, cReps, 'wathan') : 0;
        const lombardi = activeTab === 'lifts' ? calculate1RmEquivalent(cWeight, cReps, 'lombardi') : 0;
        const apexCalc = calculate1RmEquivalent(cWeight, cReps, 'apex');
        const activeFormula = state.settings?.oneRmFormula || 'apex';

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>
  Analytics</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <div class="bg-card-sub p-2 rounded-2xl border border-sub flex flex-wrap items-center justify-between gap-1.5 font-mono text-xs shadow-sm">
              <span class="text-[10px] text-slate-400 font-bold uppercase pl-1 shrink-0">Horizon:</span>
              <div class="flex flex-wrap gap-1 flex-1 justify-end">
                ${['1M', '3M', '6M', '1Y', '3Y', '5Y', 'ALL'].map(tf => `
                  <button type="button" onclick="appActions.setAnalyticsTimeframe('${tf}')" class="px-2 sm:px-2.5 py-1 rounded-xl text-[10px] font-bold transition tactile ${activeTf === tf ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">
                    ${tf}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-6 gap-1 p-1 bg-input rounded-2xl border border-sub font-mono text-[10.5px]">
        <button type="button" onclick="appActions.setAnalyticsTab('lifts')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'lifts' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">Lifts</button>
        <button type="button" onclick="appActions.setAnalyticsTab('bodyweight')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'bodyweight' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">BW</button>
        <button type="button" onclick="appActions.setAnalyticsTab('vitals')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'vitals' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">Vitals</button>
        <button type="button" onclick="appActions.setAnalyticsTab('fatigue')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'fatigue' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">Fatigue</button>
        <button type="button" onclick="appActions.setAnalyticsTab('volume')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'volume' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">Volume</button>
        <button type="button" onclick="appActions.setAnalyticsTab('tools')" class="py-1.5 rounded-xl font-bold transition ${activeTab === 'tools' ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-slate-200'}">Tools</button>
      </div>
            ${activeTab === 'vitals' ? (typeof window.renderVitalsTab === 'function' ? window.renderVitalsTab(activeTf, cutoffEpoch) : '') : ''}
            ${activeTab === 'lifts' ? `
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                  <div class="min-w-0">
                    <span class="text-[10px] text-accent font-bold uppercase">e1RM Performance Trajectory</span>
                    <div class="text-[9px] text-slate-400">Ever-used movement variants with attached modifiers</div>
                  </div>
                  <div class="flex items-center gap-1.5 w-full sm:w-auto">
                    <button type="button" onclick="appActions.openPrLedgerModal()" class="px-2.5 py-1 bg-amber-500/20 border border-amber-500/50 text-amber-300 rounded-xl text-[10px] font-bold tactile shadow-sm shrink-0">
                      ${ic('flame','w-3 h-3 mr-1')}PR Ledger
                    </button>
                    <select onchange="state.analyticsSelectedLift = this.value; window.render();" class="flex-1 sm:flex-initial min-w-0 bg-input border border-sub rounded-xl px-2.5 py-1 text-slate-200 text-xs focus:outline-none sm:max-w-[180px] truncate font-bold">
                      ${everUsedVariants.map(v => `<option value="${v}" ${selectedVariant === v ? 'selected' : ''}>${v}</option>`).join('')}
                    </select>
                  </div>
                </div>

                ${liftPoints.length > 0 ? `
                  <div class="grid grid-cols-3 gap-2 text-center text-xs">
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Current e1RM</div>
                      <div class="text-sm font-black text-accent mt-0.5">${liftPoints[liftPoints.length - 1].val} lbs</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Window Peak</div>
                      <div class="text-sm font-bold text-white mt-0.5">${Math.max(...liftPoints.map(p => p.val))} lbs</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Net &Delta; (${activeTf})</div>
                      <div class="text-sm font-bold ${liftPoints[liftPoints.length - 1].val >= liftPoints[0].val ? 'text-emerald-400' : 'text-red-400'} mt-0.5">
                        ${liftPoints[liftPoints.length - 1].val >= liftPoints[0].val ? '+' : ''}${liftPoints[liftPoints.length - 1].val - liftPoints[0].val} lbs
                      </div>
                    </div>
                  </div>
                ` : ''}

                <div class="flex flex-wrap items-center justify-between gap-2 text-[9.5px]">
                  <span class="text-slate-400">
                    ${includeNonDiag
                      ? 'Plotting all logged sessions (including Speed/BFR/Deload)'
                      : (nonDiagFilteredCount > 0
                        ? `Diagnostic filter active • ${nonDiagFilteredCount} non-diag session${nonDiagFilteredCount === 1 ? '' : 's'} excluded`
                        : 'Diagnostic filter active (RPE ≥ 7.0 • excludes DE/BFR/Deload)')}
                  </span>
                  <button type="button" onclick="state.analyticsIncludeNonDiag = !state.analyticsIncludeNonDiag; window.render();"
                    class="px-2 py-0.5 rounded-lg border font-bold transition tactile ${includeNonDiag ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-input border-sub text-slate-300 hover:text-white'}">
                    ${includeNonDiag ? 'Showing: All' : 'Diagnostic Only'}
                  </button>
                </div>

                <div class="w-full bg-input rounded-2xl border border-sub p-2 flex items-center justify-center">
                  ${renderRichChartSvg(liftPoints, 'lbs', '#38bdf8')}
                </div>

                <!-- 5% MCID Signal vs. Noise & Plateau Detector -->
                ${(() => {
                  const validPts = (liftPoints || []).filter(p => Number(p.val) > 0);
                  if (validPts.length < 2) return '';
                  const firstPt = validPts[0];
                  const lastPt = validPts[validPts.length - 1];
                  const spanDays = Math.max(1, Math.round((dateKeyToEpoch(lastPt.date) - dateKeyToEpoch(firstPt.date)) / 86400000));
                  const spanWks = spanDays / 7;
                  const usePair = validPts.length >= 4;
                  const baseAvg = usePair ? (validPts[0].val + validPts[1].val) / 2 : firstPt.val;
                  const recentAvg = usePair ? (validPts[validPts.length - 1].val + validPts[validPts.length - 2].val) / 2 : lastPt.val;
                  const pctChange = baseAvg > 0 ? Math.round(((recentAvg - baseAvg) / baseAvg) * 1000) / 10 : 0;

                  // Check trailing 5-week window specifically for plateau detection
                  const lastEpoch = dateKeyToEpoch(lastPt.date);
                  const prior5wPts = validPts.filter(p => (lastEpoch - dateKeyToEpoch(p.date)) >= 35 * 86400000);
                  const ref5wVal = prior5wPts.length ? prior5wPts[prior5wPts.length - 1].val : baseAvg;
                  const recent5wPct = ref5wVal > 0 ? Math.round(((recentAvg - ref5wVal) / ref5wVal) * 1000) / 10 : pctChange;

                  let badgeText = 'Normal Variance (±5% Band)';
                  let badgeCls = 'bg-input border-sub text-slate-300';
                  let detail = `Change (${pctChange >= 0 ? '+' : ''}${pctChange}% over ${spanWks.toFixed(1)} wks) is inside the ±5% noise band. Real strength gains average ~4.3 weeks — stay the course.`;

                  if (pctChange >= 5.0 || (spanDays >= 28 && recent5wPct >= 5.0)) {
                    badgeText = '✓ Real Gain (≥5% MCID)';
                    badgeCls = 'sem-ok';
                    detail = `e1RM climbed ${pctChange >= 0 ? '+' : ''}${pctChange}% (${Math.round(baseAvg)} → ${Math.round(recentAvg)} lbs over ${spanWks.toFixed(1)} wks) — clears the 5% MCID threshold for true adaptation.`;
                  } else if (pctChange <= -5.0) {
                    badgeText = '⚠ Real Dip (≤-5% MCID)';
                    badgeCls = 'sem-danger';
                    detail = `e1RM dropped ${pctChange}% (${Math.round(baseAvg)} → ${Math.round(recentAvg)} lbs) — beyond normal noise. Check Fatigue tab sRPE trend, sleep, or calorie deficit.`;
                  } else if (spanDays >= 35 && recent5wPct < 2.0) {
                    badgeText = `⚠ True Plateau Signal (${Math.round(spanWks)}w)`;
                    badgeCls = 'sem-warn';
                    detail = `Trailing 5+ wk e1RM delta is ${recent5wPct >= 0 ? '+' : ''}${recent5wPct}%. Check Fatigue tab: rising sRPE = deload/recovery; flat/falling sRPE = add volume or swap variation.`;
                  }

                  return `
                    <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5 text-[10px]">
                      <div class="flex flex-wrap justify-between items-center gap-1.5">
                        <span class="text-[9px] text-slate-400 font-bold uppercase">Signal vs. Noise (5% MCID)</span>
                        <span class="px-2 py-0.5 rounded-lg border text-[9px] font-bold ${badgeCls}">${badgeText}</span>
                      </div>
                      <div class="text-[9.5px] text-slate-300 leading-relaxed">${detail}</div>
                    </div>
                  `;
                })()}

                <!-- Actual Rep-Max PR Matrix (1RM / 3RM / 5RM / 8RM / 10RM / 12RM) -->
                ${(() => {
                  const rmMat = core.computeRepMaxMatrix ? core.computeRepMaxMatrix(baseName, mods) : null;
                  if (!rmMat) return '';
                  const brackets = [1, 3, 5, 8, 10, 12];
                  const hasAny = brackets.some(r => rmMat[r] !== null);
                  if (!hasAny) return '';
                  return `
                    <div class="space-y-1.5 pt-1 border-t border-sub/50">
                      <div class="flex justify-between items-center text-[9.5px]">
                        <span class="text-accent font-bold uppercase">Actual Rep-Max PR Matrix</span>
                        <span class="text-slate-500">Heaviest completed set by rep count</span>
                      </div>
                      <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center">
                        ${brackets.map(r => {
                          const rec = rmMat[r];
                          return `
                            <div class="bg-input p-2 rounded-xl border ${rec ? 'border-accent/40' : 'border-sub/60 opacity-60'}">
                              <div class="text-[8.5px] text-slate-400 uppercase font-bold">${r}RM</div>
                              <div class="text-xs font-black ${rec ? 'text-white' : 'text-slate-500'} mt-0.5">${rec ? rec.weight + ' lb' : '—'}</div>
                              <div class="text-[8px] text-slate-500 mt-0.5">${rec ? `${rec.date.slice(5).replace('-', '/')}${rec.rpe ? ` @${rec.rpe.toFixed(1)}` : ''}` : 'No log'}</div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    </div>
                  `;
                })()}

                <div class="space-y-1.5 pt-2 border-t border-sub/50">
                  <span class="text-[10px] text-accent font-bold uppercase">Completed Performance Sessions (${filteredLiftHistory.length})</span>
                  <div class="space-y-1 max-h-48 overflow-y-auto pr-1">
                    ${filteredLiftHistory.length ? filteredLiftHistory.slice().reverse().map((h, revIdx, revArr) => {
                      const anaExMeta = core.getExMeta ? core.getExMeta(baseName) : { w: true, r: true, t: false, rpe: true };
                      const doneS = (h.sets || []).filter(s => s && s.done);
                      const effSetsH = Math.round(doneS.reduce((sum, s) => {
                        const r = Number(s.actualRpe || s.rpe || 0);
                        if (!r || isNaN(r)) return sum + 0.85;
                        if (r >= 8.0) return sum + 1.0;
                        if (r >= 7.5) return sum + 0.9;
                        if (r >= 7.0) return sum + 0.8;
                        if (r >= 6.5) return sum + 0.65;
                        if (r >= 6.0) return sum + 0.5;
                        return sum + 0.35;
                      }, 0) * 10) / 10;
                      const prevH = revArr[revIdx + 1] || null;
                      const curTon = Math.round(h.tonnage || 0);
                      const prevTon = prevH ? Math.round(prevH.tonnage || 0) : 0;
                      const tonPctDelta = (curTon > 0 && prevTon > 0) ? Math.round(((curTon - prevTon) / prevTon) * 100) : null;
                      const isDensityH = h.scheme === 'Density Block';
                      const dBlockSec = isDensityH ? (Number(h.densityTotalSec) || Number(h.densityElapsedSec) || 0) : 0;
                      const totT = anaExMeta.t ? doneS.reduce((sum, s) => sum + (Number(s.actualTime) || 0), 0) : 0;
                      const setDetails = doneS.map(s => {
                        const w = Number(s.actualWeight) || 0;
                        const r = Number(s.actualReps) || 0;
                        const t = anaExMeta.t ? (Number(s.actualTime) || 0) : 0;
                        if (t > 0) {
                          if (w > 0 && r > 0) return `${w}lbs×${r}r (${fmtTime(t)})`;
                          if (w > 0) return `${w}lbs×${fmtTime(t)}`;
                          if (r > 0) return `${r}r (${fmtTime(t)})`;
                          return fmtTime(t);
                        }
                        return `${w}lbs×${r}`;
                      }).join(', ');
                      return `
                        <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-[10px]">
                          <div>
                            <span class="font-bold text-white">${h.date}</span>
                            <span class="text-slate-400 ml-1">(${h.scheme}${dBlockSec > 0 ? ` • ${fmtTime(dBlockSec)}` : ''})</span>
                            <div class="text-[9px] text-slate-400 mt-0.5">${setDetails || `${h.totalReps} total reps`}</div>
                          </div>
                          <div class="text-right shrink-0">
                            ${h.isDiagnosticE1 === false ? `
                              <span class="px-1.5 py-0.5 rounded bg-card-sub border border-sub text-slate-400 font-bold text-[9px]" title="Excluded from e1RM trend curve">${h.nonDiagnosticReason || 'Non-Diag'}</span>
                              ${includeNonDiag && (h.rawTopE1 || h.topE1) > 0 ? `<div class="text-[9px] text-slate-500 mt-0.5">raw ${h.rawTopE1 || h.topE1} lbs</div>` : ''}
                            ` : `
                              <span class="text-accent font-bold text-xs">${(h.diagnosticE1 || h.topE1) > 0 ? (h.diagnosticE1 || h.topE1) + ' lbs' : (totT > 0 ? fmtTime(totT) : '—')}</span>
                            `}
                            <div class="text-[9px] text-slate-500">
                              ${curTon > 0 ? `${curTon.toLocaleString()} lb` : (totT > 0 ? 'total time' : '0 lb')}${tonPctDelta !== null ? ` <span class="${tonPctDelta > 0 ? 'text-emerald-400' : (tonPctDelta < 0 ? 'text-rose-400' : 'text-slate-400')} font-bold">(${tonPctDelta > 0 ? '+' : ''}${tonPctDelta}%)</span>` : ''}${effSetsH > 0 ? ` • ${effSetsH} eff` : ''}
                            </div>
                          </div>
                        </div>
                      `;
                    }).join('') : `<div class="text-center text-slate-500 py-4 text-xs">No sessions logged for ${selectedVariant} in the past ${activeTf}.</div>`}
                  </div>
                </div>
              </div>

              <!-- Multi-Week Block Momentum Signal (Extend vs. Transition) -->
              ${(() => {
                const mom = core.computeBlockMomentumSignal ? core.computeBlockMomentumSignal() : null;
                if (!mom) return '';
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Block Momentum Signal (2–4 Wk Trend)</span>
                        <div class="text-[9px] text-slate-400">Evaluates whether to keep rolling or pivot/deload across ${mom.tracked} tracked lifts</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-xl border text-[10px] font-bold ${mom.badge}">${mom.verdict}</span>
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center">
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">Climbing</div>
                        <div class="text-sm font-black text-emerald-400 mt-0.5">${mom.up.length}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">Holding</div>
                        <div class="text-sm font-bold text-slate-200 mt-0.5">${mom.holding.length}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">Stalled / Dip</div>
                        <div class="text-sm font-black ${mom.stalled.length >= 3 ? 'text-rose-400' : 'text-amber-300'} mt-0.5">${mom.stalled.length}</div>
                      </div>
                    </div>
                    <div class="text-[10px] text-slate-300 bg-input/60 px-3 py-2 rounded-xl border border-sub/60">
                      ${mom.detail}
                    </div>
                  </div>
                `;
              })()}

              <!-- Lift-Specific Time-to-Peak (TTP) Tracker -->
              ${(() => {
                const ttp = core.computeLiftTimeToPeak ? core.computeLiftTimeToPeak(baseName, mods) : null;
                if (!ttp) return '';
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex justify-between items-center border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Lift-Specific Time-to-Peak (TTP)</span>
                        <div class="text-[9px] text-slate-400">Average e1RM by block week for ${selectedVariant} (${ttp.sampleSessions} sessions)</div>
                      </div>
                      ${ttp.peakWeek ? `<span class="px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold">Peaks W${ttp.peakWeek}</span>` : ''}
                    </div>
                    ${ttp.weekProfile.length ? `
                      <div class="grid grid-cols-${Math.min(6, Math.max(2, ttp.weekProfile.length))} gap-1.5 text-center">
                        ${ttp.weekProfile.map(wp => `
                          <div class="bg-input p-2 rounded-xl border ${wp.week === ttp.peakWeek ? 'border-emerald-500/70 ring-1 ring-emerald-500/40' : 'border-sub'}">
                            <div class="text-[8.5px] text-slate-400 uppercase font-bold">Week ${wp.week}</div>
                            <div class="text-xs font-black ${wp.week === ttp.peakWeek ? 'text-emerald-300' : 'text-white'} mt-0.5">${wp.avgE1} lbs</div>
                            <div class="text-[8px] text-slate-500">${wp.count}x logged</div>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                    <div class="text-[10px] text-slate-300 bg-input/60 px-3 py-2 rounded-xl border border-sub/60">
                      ${ttp.recommendation}
                    </div>
                  </div>
                `;
              })()}

              <!-- Personal Stimulus-to-Fatigue (SFR) Leaderboard -->
              ${(() => {
                const sfrList = core.computePersonalSfrLeaderboard ? core.computePersonalSfrLeaderboard(cutoffEpoch) : [];
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex justify-between items-center border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Personal Stimulus-to-Fatigue (SFR) Leaderboard</span>
                        <div class="text-[9px] text-slate-400">Ranks movement ROI: e1RM progression vs. next-day localized soreness & sRPE</div>
                      </div>
                      <span class="text-[9px] text-slate-400 font-bold">${sfrList.length} Ranked</span>
                    </div>
                    ${sfrList.length ? `
                      <div class="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                        ${sfrList.slice(0, 10).map((item, idx) => `
                          <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center text-[10px]">
                            <div class="min-w-0 pr-2">
                              <div class="flex items-center space-x-1.5">
                                <span class="text-slate-500 font-bold">#${idx + 1}</span>
                                <span class="font-bold text-white truncate">${item.variant}</span>
                              </div>
                              <div class="text-[9px] text-slate-400 mt-0.5">
                                ${item.sessions} sessions • e1RM: <b class="${item.gainLbs >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${item.gainLbs >= 0 ? '+' : ''}${item.gainLbs} lbs</b> • Recovery: <b>${item.avgNextDaySoreness}/5</b>${item.avgJointDiscomfort > 0 ? ` • Joint: <b class="${item.avgJointDiscomfort >= 1.5 ? 'text-rose-300' : 'text-slate-200'}">${item.avgJointDiscomfort}/3</b>` : ''}
                              </div>
                            </div>
                            <div class="flex items-center space-x-2 shrink-0">
                              <span class="text-xs font-black text-white">${item.sfrScore}</span>
                              <span class="px-2 py-0.5 rounded-lg border text-[10px] font-black ${item.badge}">${item.grade}</span>
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    ` : `<div class="text-center py-4 text-slate-500 text-[10px]">Log at least 2 sessions of a movement within ${activeTf} to generate your personal SFR rankings.</div>`}
                  </div>
                `;
              })()}

              ${typeof window.renderBlockGhostOverlay === 'function' ? window.renderBlockGhostOverlay(selectedVariant, rawLiftHistory) : ''}

              <!-- Interactive 1RM Prediction Engine Section -->
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl w-full">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                  <div class="min-w-0">
                    <span class="text-[10px] text-accent font-bold uppercase">1RM Prediction Engine Selection</span>
                    <div class="text-[9px] text-slate-400">Select which formula drives target load derivation in the app</div>
                  </div>
                  <div class="flex items-center space-x-1.5 shrink-0">
                    <input type="number" step="5" value="${cWeight}" oninput="appActions.setAnalyticsCalc('analyticsCalcWeight', this.value)" class="w-16 bg-input border border-sub rounded-lg p-1 text-center text-white font-bold">
                    <span>lbs ×</span>
                    <input type="number" min="1" max="20" value="${cReps}" oninput="appActions.setAnalyticsCalc('analyticsCalcReps', this.value)" class="w-12 bg-input border border-sub rounded-lg p-1 text-center text-white font-bold">
                    <span>reps</span>
                  </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
                  <div class="bg-input p-2.5 rounded-2xl border ${activeFormula === 'apex' ? 'border-accent ring-1 ring-accent' : 'border-sub'} flex flex-col justify-between space-y-1.5">
                    <div>
                      <div class="text-[9px] text-slate-400 font-bold uppercase">APEX RPE Engine</div>
                      <div id="calc-1rm-apex" class="text-sm font-black text-accent mt-0.5">${apexCalc} lbs</div>
                    </div>
                    <button type="button" onclick="appActions.setOneRmFormula('apex')" class="py-1 rounded-lg text-[9px] font-bold tactile ${activeFormula === 'apex' ? 'bg-accent text-black' : 'bg-card-sub text-slate-300 border border-sub'}">
                      ${activeFormula === 'apex' ? '✓ Active' : 'Select'}
                    </button>
                  </div>

                  <div class="bg-input p-2.5 rounded-2xl border ${activeFormula === 'epley' ? 'border-blue-400 ring-1 ring-blue-400' : 'border-sub'} flex flex-col justify-between space-y-1.5">
                    <div>
                      <div class="text-[9px] text-slate-400 font-bold uppercase">Epley Formula</div>
                      <div id="calc-1rm-epley" class="text-sm font-bold text-white mt-0.5">${epley} lbs</div>
                    </div>
                    <button type="button" onclick="appActions.setOneRmFormula('epley')" class="py-1 rounded-lg text-[9px] font-bold tactile ${activeFormula === 'epley' ? 'bg-blue-600 text-white' : 'bg-card-sub text-slate-300 border border-sub'}">
                      ${activeFormula === 'epley' ? '✓ Active' : 'Select'}
                    </button>
                  </div>

                  <div class="bg-input p-2.5 rounded-2xl border ${activeFormula === 'brzycki' ? 'border-indigo-400 ring-1 ring-indigo-400' : 'border-sub'} flex flex-col justify-between space-y-1.5">
                    <div>
                      <div class="text-[9px] text-slate-400 font-bold uppercase">Brzycki Formula</div>
                      <div id="calc-1rm-brzycki" class="text-sm font-bold text-white mt-0.5">${brzycki} lbs</div>
                    </div>
                    <button type="button" onclick="appActions.setOneRmFormula('brzycki')" class="py-1 rounded-lg text-[9px] font-bold tactile ${activeFormula === 'brzycki' ? 'bg-indigo-600 text-white' : 'bg-card-sub text-slate-300 border border-sub'}">
                      ${activeFormula === 'brzycki' ? '✓ Active' : 'Select'}
                    </button>
                  </div>

                  <div class="bg-input p-2.5 rounded-2xl border ${activeFormula === 'wathan' ? 'border-emerald-400 ring-1 ring-emerald-400' : 'border-sub'} flex flex-col justify-between space-y-1.5">
                    <div>
                      <div class="text-[9px] text-slate-400 font-bold uppercase">Wathan Curve</div>
                      <div id="calc-1rm-wathan" class="text-sm font-bold text-white mt-0.5">${wathan} lbs</div>
                    </div>
                    <button type="button" onclick="appActions.setOneRmFormula('wathan')" class="py-1 rounded-lg text-[9px] font-bold tactile ${activeFormula === 'wathan' ? 'bg-emerald-600 text-white' : 'bg-card-sub text-slate-300 border border-sub'}">
                      ${activeFormula === 'wathan' ? '✓ Active' : 'Select'}
                    </button>
                  </div>

                  <div class="bg-input p-2.5 rounded-2xl border ${activeFormula === 'lombardi' ? 'border-pink-400 ring-1 ring-pink-400' : 'border-sub'} flex flex-col justify-between space-y-1.5">
                    <div>
                      <div class="text-[9px] text-slate-400 font-bold uppercase">Lombardi Power</div>
                      <div id="calc-1rm-lombardi" class="text-sm font-bold text-white mt-0.5">${lombardi} lbs</div>
                    </div>
                    <button type="button" onclick="appActions.setOneRmFormula('lombardi')" class="py-1 rounded-lg text-[9px] font-bold tactile ${activeFormula === 'lombardi' ? 'bg-pink-600 text-white' : 'bg-card-sub text-slate-300 border border-sub'}">
                      ${activeFormula === 'lombardi' ? '✓ Active' : 'Select'}
                    </button>
                  </div>
                </div>
              </div>
            ` : ''}

            ${activeTab === 'bodyweight' ? `
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
                <div class="flex justify-between items-center border-b border-sub pb-2">
                  <div>
                    <span class="text-[10px] style="color: var(--accent-primary) font-bold uppercase">Bodyweight Telemetry</span>
                    <div class="text-[9px] text-slate-400">${bwRecords.length} check-ins recorded in ${activeTf}</div>
                  </div>
                  <button type="button" onclick="appActions.toggleBwView()" class="px-3 py-1.5 bg-input border border-sub text-slate-200 rounded-xl font-bold tactile hover:text-white text-xs">
                    ${state.analyticsBwView === 'table' ? `${ic('trendUp','w-3.5 h-3.5 mr-1')}Graph View` : `${ic('layers','w-3.5 h-3.5 mr-1')}Table View`}
                  </button>
                </div>

                ${bwRecords.length > 0 ? `
                  <div class="grid grid-cols-4 gap-1.5 text-center text-xs">
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[8px] text-slate-400 uppercase">Current</div>
                      <div class="text-xs md:text-sm font-black style="color: var(--accent-primary) mt-0.5">${bwRecords[bwRecords.length - 1].val}lbs</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[8px] text-slate-400 uppercase">Low / High</div>
                      <div class="text-xs font-bold text-white mt-0.5">${Math.min(...bwRecords.map(b => b.val))} / ${Math.max(...bwRecords.map(b => b.val))}</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[8px] text-slate-400 uppercase">Net &Delta;</div>
                      <div class="text-xs font-bold ${bwRecords[bwRecords.length - 1].val - bwRecords[0].val >= 0 ? 'style="color: var(--accent-primary)' : 'text-amber-400'} mt-0.5">
                        ${bwRecords[bwRecords.length - 1].val - bwRecords[0].val >= 0 ? '+' : ''}${Math.round((bwRecords[bwRecords.length - 1].val - bwRecords[0].val) * 10) / 10}lbs
                      </div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[8px] text-slate-400 uppercase">7D Rolling Avg</div>
                      <div class="text-xs md:text-sm font-black text-white mt-0.5">${bwRecords[bwRecords.length - 1].rollingAvg}lbs</div>
                    </div>
                  </div>
                ` : ''}

                ${state.analyticsBwView === 'graph' ? `
                  <div class="w-full bg-input rounded-2xl border border-sub p-2 flex items-center justify-center">
                    ${renderRichChartSvg(bwRecords, 'lbs', '#14b8a6')}
                  </div>
                ` : `
                  <div class="space-y-1.5">
                    <div class="grid grid-cols-12 gap-1 text-[9px] text-slate-400 uppercase font-bold px-2">
                      <span class="col-span-4 text-left">Date</span>
                      <span class="col-span-3 text-right">Weigh-In</span>
                      <span class="col-span-2 text-right">Daily &Delta;</span>
                      <span class="col-span-3 text-right">7D Avg</span>
                    </div>
                    <div class="space-y-1 max-h-56 overflow-y-auto pr-1">
                      ${bwRecords.slice().reverse().map(r => `
                        <div class="bg-input p-2 rounded-xl border border-sub grid grid-cols-12 gap-1 items-center text-[10px]">
                          <span class="col-span-4 text-white font-bold">${r.date}</span>
                          <span class="col-span-3 text-right font-black text-teal-300">${r.val.toFixed(1)} lbs</span>
                          <span class="col-span-2 text-right ${r.delta > 0 ? 'text-emerald-400' : (r.delta < 0 ? 'text-amber-400' : 'text-slate-500')}">
                            ${r.delta > 0 ? '+' : ''}${r.delta ? r.delta.toFixed(1) : '0.0'}
                          </span>
                          <span class="col-span-3 text-right text-slate-400">${r.rollingAvg.toFixed(1)} lbs</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `}
              </div>
              ${waistRecords.length > 0 ? (() => {
                const latestW = waistRecords[waistRecords.length - 1];
                const firstW = waistRecords[0];
                const waistDelta = Math.round((latestW.val - firstW.val) * 10) / 10;
                const bwDelta = bwRecords.length >= 2
                  ? Math.round((bwRecords[bwRecords.length - 1].val - bwRecords[0].val) * 10) / 10
                  : null;
                const isRecompSignal = waistRecords.length >= 2 && waistDelta <= -0.25 && bwDelta !== null && bwDelta >= -1.0;
                return `
                  <div class="bg-card-sub p-3.5 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Waist Circumference Trend</span>
                        <div class="text-[9px] text-slate-400">${waistRecords.length} measurement${waistRecords.length === 1 ? '' : 's'} in ${activeTf}</div>
                      </div>
                      ${isRecompSignal ? `
                        <span class="px-2 py-0.5 rounded-lg border sem-ok text-[9px] font-bold uppercase">✓ Recomp Signal</span>
                      ` : ''}
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center">
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8px] text-slate-400 uppercase">Latest</div>
                        <div class="text-sm font-black text-white mt-0.5">${latestW.val.toFixed(1)}"</div>
                        <div class="text-[8px] text-slate-500">${latestW.label}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8px] text-slate-400 uppercase">Net &Delta;</div>
                        <div class="text-sm font-black mt-0.5 ${waistDelta < 0 ? 'sem-text-ok' : (waistDelta > 0 ? 'sem-text-warn' : 'text-slate-300')}">
                          ${waistDelta > 0 ? '+' : ''}${waistDelta.toFixed(1)}"
                        </div>
                        <div class="text-[8px] text-slate-500">vs ${firstW.label}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8px] text-slate-400 uppercase">Range</div>
                        <div class="text-xs font-bold text-slate-200 mt-1">${Math.min(...waistRecords.map(r => r.val)).toFixed(1)}" – ${Math.max(...waistRecords.map(r => r.val)).toFixed(1)}"</div>
                      </div>
                    </div>
                    <div class="flex flex-wrap gap-1.5 pt-0.5">
                      ${waistRecords.slice(-6).reverse().map(r => `
                        <span class="px-2 py-0.5 rounded-lg bg-input border border-sub text-[9px] text-slate-300">
                          <span class="text-slate-500">${r.label}:</span> <b class="text-white">${r.val.toFixed(1)}"</b>
                        </span>
                      `).join('')}
                    </div>
                  </div>
                `;
              })() : ''}
              ${typeof window.renderAdaptiveTdeeCard === 'function' ? window.renderAdaptiveTdeeCard() : ''}
            ` : ''}

            ${activeTab === 'fatigue' ? `
              ${typeof window.renderWholeSystemFatigueRadar === 'function' ? window.renderWholeSystemFatigueRadar() : ''}
              ${(() => {
                const acwr = core.computeAcwrMetrics ? core.computeAcwrMetrics() : null;
                if (!acwr) return '';
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Acute : Chronic Workload Ratio (AU / CU)</span>
                        <div class="text-[9px] text-slate-400">7-day Acute AU vs. 28-day rolling weekly Chronic AU (${acwr.sessions28} sessions)</div>
                      </div>
                      ${(() => {
                        const st = String(acwr.status || '').toLowerCase();
                        const semCls = !acwr.ready ? 'bg-input border-sub text-slate-400'
                          : (st.includes('optimal') || st.includes('sweet')) ? 'sem-ok'
                          : (st.includes('high') || st.includes('spike') || st.includes('danger') || st.includes('overload')) ? 'sem-danger'
                          : 'sem-warn';
                        return `<span class="px-2.5 py-1 rounded-xl border text-[10px] font-bold ${semCls}">${acwr.status}</span>`;
                      })()}
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center">
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">ACWR Ratio</div>
                        <div class="text-sm font-black text-accent mt-0.5">${acwr.ready ? acwr.ratio.toFixed(2) + 'x' : '—'}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">Acute (7D AU)</div>
                        <div class="text-sm font-bold text-white mt-0.5">${acwr.acute7}</div>
                      </div>
                      <div class="bg-input p-2 rounded-xl border border-sub">
                        <div class="text-[8.5px] text-slate-400 uppercase">Chronic (Wk Avg)</div>
                        <div class="text-sm font-bold text-slate-300 mt-0.5">${acwr.chronicWeeklyAvg}</div>
                      </div>
                    </div>
                  </div>
                `;
              })()}
              <!-- Multi-Week Internal vs. External Load Trend (sRPE vs. Weekly Sets) -->
              ${(() => {
                const nowMs = Date.now();
                const buckets = [3, 2, 1, 0].map(wAgo => {
                  const endMs = nowMs - (wAgo * 7 * 86400000);
                  const startMs = endMs - (7 * 86400000);
                  let sessions = 0, srpeSum = 0, setsTotal = 0;
                  Object.keys(state.dayLogs || {}).forEach(k => {
                    const w = state.dayLogs[k]?.workout;
                    if (!w?.done) return;
                    const ms = dateKeyToEpoch(k);
                    if (ms > startMs && ms <= endMs) {
                      sessions += 1;
                      srpeSum += roundRpe(w.srpe || 7.5);
                      (w.exercises || []).forEach(ex => {
                        setsTotal += (ex.sets || []).filter(s => s && s.done).length;
                      });
                    }
                  });
                  return {
                    label: wAgo === 0 ? 'This Wk' : `W-${wAgo}`,
                    sessions,
                    avgSrpe: sessions > 0 ? Math.round((srpeSum / sessions) * 10) / 10 : null,
                    sets: setsTotal
                  };
                });
                const activeWeeks = buckets.filter(b => b.sessions > 0);
                if (activeWeeks.length < 2) return '';

                const older = activeWeeks.slice(0, Math.max(1, activeWeeks.length - 1));
                const recent = activeWeeks[activeWeeks.length - 1];
                const baseSrpe = Math.round((older.reduce((a, b) => a + b.avgSrpe, 0) / older.length) * 10) / 10;
                const baseSets = Math.round(older.reduce((a, b) => a + b.sets, 0) / older.length);
                const srpeDelta = Math.round((recent.avgSrpe - baseSrpe) * 10) / 10;
                const setsDeltaPct = baseSets > 0 ? Math.round(((recent.sets - baseSets) / baseSets) * 100) : 0;

                let statusLabel = 'Balanced / Steady';
                let statusCls = 'bg-input border-sub text-slate-300';
                let guidance = `sRPE (${baseSrpe} → ${recent.avgSrpe}) and weekly volume (${baseSets} → ${recent.sets} sets) are tracking evenly.`;

                if (srpeDelta >= 0.5 && setsDeltaPct <= 10) {
                  statusLabel = srpeDelta >= 1.0 ? '⚠ High Recovery Drag' : '⚠ Rising Internal Cost';
                  statusCls = srpeDelta >= 1.0 ? 'sem-danger' : 'sem-warn';
                  guidance = `sRPE rose +${srpeDelta.toFixed(1)} (${baseSrpe} → ${recent.avgSrpe}) while weekly sets stayed flat/down (${setsDeltaPct >= 0 ? '+' : ''}${setsDeltaPct}%). Check sleep, calories, or take a low-stress week.`;
                } else if (srpeDelta <= -0.4 && setsDeltaPct >= -10) {
                  statusLabel = '✓ Adapting (Room to Push)';
                  statusCls = 'sem-ok';
                  guidance = `sRPE dropped ${srpeDelta.toFixed(1)} (${baseSrpe} → ${recent.avgSrpe}) at steady/higher volume (${setsDeltaPct >= 0 ? '+' : ''}${setsDeltaPct}% sets) — positive adaptation; safe to add load or sets.`;
                } else if (srpeDelta >= 0.4 && setsDeltaPct > 10) {
                  statusLabel = 'Productive Overload';
                  statusCls = 'sem-ok';
                  guidance = `sRPE (+${srpeDelta.toFixed(1)}) rose alongside a +${setsDeltaPct}% volume ramp (${baseSets} → ${recent.sets} sets) — expected acute overload; monitor recovery.`;
                }

                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Internal vs. External Load (4-Wk Trend)</span>
                        <div class="text-[9px] text-slate-400">Multi-week sRPE drift vs. completed working sets</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-xl border text-[9.5px] font-bold ${statusCls}">${statusLabel}</span>
                    </div>
                    <div class="grid grid-cols-4 gap-1.5 text-center">
                      ${buckets.map(b => `
                        <div class="bg-input p-2 rounded-xl border ${b.sessions > 0 ? 'border-sub' : 'border-sub/40 opacity-50'}">
                          <div class="text-[8px] text-slate-400 uppercase font-bold">${b.label}</div>
                          <div class="text-xs font-black text-white mt-0.5">${b.avgSrpe !== null ? 'sRPE ' + b.avgSrpe.toFixed(1) : '—'}</div>
                          <div class="text-[8px] text-slate-500 mt-0.5">${b.sessions > 0 ? `${b.sets} sets` : 'Rest'}</div>
                        </div>
                      `).join('')}
                    </div>
                    <div class="text-[10px] text-slate-300 bg-input/60 px-3 py-2 rounded-xl border border-sub/60 leading-relaxed">
                      ${guidance}
                    </div>
                  </div>
                `;
              })()}
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
                <div class="flex justify-between items-center border-b border-sub pb-2">
                  <div>
                    <span class="text-[10px] font-bold uppercase" style="color: var(--accent-primary)">Training Stress & Load</span>
                    <div class="text-[9px] text-slate-400">Workload impulse = Session Duration (min) × Session RPE</div>
                  </div>
                  <span class="text-xs font-bold text-white">${fatigueRecords.length} Sessions</span>
                </div>

                ${fatigueRecords.length > 0 ? `
                  <div class="grid grid-cols-3 gap-2 text-center text-xs">
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Latest Load</div>
                      <div class="text-sm font-black text-pink-300 mt-0.5">${fatigueRecords[fatigueRecords.length - 1].val} AU</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Average Session Load</div>
                      <div class="text-sm font-bold text-white mt-0.5">${Math.round(fatigueRecords.reduce((a, b) => a + b.val, 0) / fatigueRecords.length)} AU</div>
                    </div>
                    <div class="bg-input p-2 rounded-xl border border-sub">
                      <div class="text-[9px] text-slate-400 uppercase">Peak Session Spike</div>
                      <div class="text-sm font-bold text-amber-400 mt-0.5">${Math.max(...fatigueRecords.map(f => f.val))} AU</div>
                    </div>
                  </div>
                ` : ''}

                <div class="w-full bg-input rounded-2xl border border-sub p-2 flex items-center justify-center">
                  ${renderRichChartSvg(fatigueRecords, ' AU', '#ec4899')}
                </div>

                <div class="space-y-1 max-h-48 overflow-y-auto pr-1 pt-1 border-t border-sub/50">
                  <span class="text-[10px] font-bold uppercase" style="color: var(--accent-primary)">Completed Stress Load</span>
                  ${fatigueRecords.slice().reverse().map(f => `
                    <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-[10px]">
                      <div>
                        <span class="font-bold text-white">${f.date}</span>
                        <span class="text-slate-400 ml-1.5">${f.dur}m @ sRPE ${f.srpe <= 5.5 ? '&lt;6.0' : f.srpe.toFixed(1)}</span>
                      </div>
                      <div class="text-right">
                        <span class="text-pink-300 font-bold text-xs">${f.val} AU</span>
                        <span class="text-[9px] text-slate-400 ml-1.5">(${f.ready}% Ready)</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${activeTab === 'volume' ? `
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl w-full">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-[10px] text-accent font-bold uppercase">Microcycle Volume Landmarks</span>
                      <span class="text-[8.5px] px-2 py-0.5 rounded-md border font-bold ${calMod.badge}">${calMod.label}</span>
                    </div>
                    <div class="text-[9px] text-slate-400 mt-0.5">Calendar week (Mon-Sun) aggregated sets vs. calorie-adjusted thresholds (${lifterType})</div>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-end">
                    <div class="flex bg-input p-0.5 rounded-xl border border-sub text-[10px]">
                      <button type="button" onclick="appActions.setVolumeWeighting('raw')" class="px-2 py-1 rounded-lg font-bold transition tactile ${activeVolumeWeighting === 'raw' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Raw</button>
                      <button type="button" onclick="appActions.setVolumeWeighting('effective')" class="px-2 py-1 rounded-lg font-bold transition tactile ${activeVolumeWeighting === 'effective' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Effective (RPE)</button>
                    </div>
                    <select onchange="appActions.setVolumeMicrocycle(this.value)" class="flex-1 sm:flex-initial bg-input border border-sub rounded-xl px-2.5 py-1 text-slate-200 text-xs focus:outline-none font-bold">
                      <option value="cur_cal_week" ${activeVolumeMode === 'cur_cal_week' ? 'selected' : ''}>Current Microcycle (${curCalBounds.rangeLabel})</option>
                      <option value="prev_cal_week" ${activeVolumeMode === 'prev_cal_week' ? 'selected' : ''}>Previous Microcycle (${prevCalBounds.rangeLabel})</option>
                      <option value="two_wks_ago" ${activeVolumeMode === 'two_wks_ago' ? 'selected' : ''}>2 Wks Ago (${twoWksBounds.rangeLabel})</option>
                      <option value="last_30" ${activeVolumeMode === 'last_30' ? 'selected' : ''}>Last 30 Calendar Days</option>
                    </select>
                  </div>
                </div>
                ${activeVolumeWeighting === 'effective' ? `
                  <div class="px-2.5 py-1.5 rounded-xl bg-input/70 border border-sub/70 text-[9.5px] text-slate-300 flex flex-wrap justify-between items-center gap-1">
                    <span class="text-accent font-bold uppercase">RPE-Weighted Effective Sets</span>
                    <span class="text-slate-400">@8.0+ = 1.0 • @7.5 = 0.9 • @7.0 = 0.8 • @6.0 = 0.5 • &lt;6.0 = 0.35</span>
                  </div>
                ` : ''}

                ${(() => {
                  const mapMode = state.analyticsVolumeMapMode || 'volume';
                  const sore7dMap = core.getRollingMuscleSoreness ? core.getRollingMuscleSoreness(7) : {};
                  const mapVals = mapMode === 'soreness' ? sore7dMap : volScores;
                  return `
                    <div class="bg-input/60 p-3 rounded-2xl border border-sub space-y-2">
                      <div class="flex flex-wrap justify-between items-center gap-2">
                        <span class="text-[9.5px] text-slate-300 font-bold uppercase">Body Heat Map <span class="text-slate-500 font-normal">(Tap muscle to jump)</span></span>
                        <div class="flex bg-card-sub p-0.5 rounded-xl border border-sub text-[9.5px]">
                          <button type="button" onclick="appActions.setAnalyticsVolumeMapMode('volume')" class="px-2.5 py-0.5 rounded-lg font-bold tactile ${mapMode === 'volume' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Volume</button>
                          <button type="button" onclick="appActions.setAnalyticsVolumeMapMode('soreness')" class="px-2.5 py-0.5 rounded-lg font-bold tactile ${mapMode === 'soreness' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">7D Soreness</button>
                        </div>
                      </div>
                      ${renderMuscleBodyMapSvg({
                        mode: mapMode,
                        values: mapVals,
                        thresholds,
                        calFactor: calMod.factor,
                        selectedMuscle: state.analyticsFocusedMuscle || null,
                        onClickFn: 'appActions.focusVolumeMuscle'
                      })}
                      ${mapMode === 'volume' ? `
                        <div class="flex flex-wrap justify-center gap-2.5 text-[8.5px] text-slate-400 pt-0.5">
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#293548"></span>&lt;MV</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#d97706"></span>MV–MEV</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#10b981"></span>Optimal MAV</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#6366f1"></span>MAV–MRV</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#f43f5e"></span>Over MRV</span>
                        </div>
                      ` : `
                        <div class="flex flex-wrap justify-center gap-2.5 text-[8.5px] text-slate-400 pt-0.5">
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#f43f5e"></span>≤1.8 Severe</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#f59e0b"></span>≤2.6 Heavy</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#38bdf8"></span>≤3.6 Mod</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#10b981"></span>&gt;3.6 Fresh</span>
                          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background-color:#293548"></span>No Data</span>
                        </div>
                      `}
                    </div>
                  `;
                })()}

                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  ${volumeBarsHtml}
                </div>
                ${(() => {
                  // Biarticular Muscle Coverage Audit (Nuckols): checks if heavy compound work lacks pure isolation for rectus femoris, hamstrings, or triceps long head
                  const bounds = activeVolumeMode === 'prev_cal_week' ? prevCalBounds
                    : (activeVolumeMode === 'two_wks_ago' ? twoWksBounds : curCalBounds);
                  const minEpoch = activeVolumeMode === 'last_30' ? (Date.now() - 30 * 86400000) : (bounds?.startEpoch || 0);
                  const maxEpoch = activeVolumeMode === 'last_30' ? Date.now() : (bounds?.endEpoch || Date.now());
                  let squatSets = 0, hingeSets = 0, pressSets = 0;
                  let hasKneeExt = false, hasKneeFlex = false, hasOhTri = false;

                  Object.keys(state.dayLogs || {}).forEach(k => {
                    const w = state.dayLogs[k]?.workout;
                    if (!w?.done) return;
                    const ms = dateKeyToEpoch(k);
                    if (ms < minEpoch || ms > maxEpoch) return;
                    (w.exercises || []).forEach(ex => {
                      const doneN = (ex.sets || []).filter(s => s && s.done).length;
                      if (doneN <= 0) return;
                      const nm = `${ex.exercise || ''} ${(ex.modifiers || []).join(' ')}`.toLowerCase();
                      if (/\b(squat|leg press|hack|split squat|lunge)\b/.test(nm) && !/sissy/.test(nm)) squatSets += doneN;
                      if (/\b(deadlift|rdl|romanian|good morning|stiff|hip thrust)\b/.test(nm)) hingeSets += doneN;
                      if (/\b(bench|press|dip|push.?up)\b/.test(nm) && !/leg press|french press|jm press|overhead.*tricep/.test(nm)) pressSets += doneN;
                      if (/\b(leg extension|knee extension|sissy squat)\b/.test(nm)) hasKneeExt = true;
                      if (/\b(leg curl|hamstring curl|nordic|glute ham|ghr)\b/.test(nm)) hasKneeFlex = true;
                      if (/\b(overhead.*tricep|tricep.*overhead|french press|skull.?crusher|katana|incline.*tricep|overhead.*extension)\b/.test(nm)) hasOhTri = true;
                    });
                  });

                  const gaps = [];
                  if (squatSets >= 4 && !hasKneeExt) {
                    gaps.push({ muscle: 'Rectus Femoris (Quads)', reason: `${squatSets} squat/press sets, 0 knee-extension isolation`, fix: 'Leg Extensions or Sissy Squats' });
                  }
                  if ((squatSets + hingeSets) >= 6 && !hasKneeFlex) {
                    gaps.push({ muscle: 'Hamstrings (Knee Flexion)', reason: `${squatSets + hingeSets} squat/hinge sets, 0 knee-flexion work`, fix: 'Seated/Lying Leg Curls or GHR' });
                  }
                  if (pressSets >= 4 && !hasOhTri) {
                    gaps.push({ muscle: 'Triceps Long Head', reason: `${pressSets} pressing sets, 0 stretched/overhead triceps work`, fix: 'Overhead Cable/DB Extension or Skullcrushers' });
                  }
                  if (!gaps.length) return '';

                  return `
                    <div class="p-3 rounded-2xl bg-input/70 border border-sub space-y-2 text-[10px]">
                      <div class="flex flex-wrap justify-between items-center gap-1.5">
                        <span class="text-[9.5px] text-accent font-bold uppercase">Biarticular Coverage Audit</span>
                        <span class="px-2 py-0.5 rounded-lg border sem-warn text-[8.5px] font-bold">${gaps.length} Compound Gap${gaps.length > 1 ? 's' : ''}</span>
                      </div>
                      <div class="space-y-1.5">
                        ${gaps.map(g => `
                          <div class="bg-card-sub/80 px-2.5 py-1.5 rounded-xl border border-sub/70">
                            <div class="flex flex-wrap justify-between gap-1">
                              <span class="font-bold text-white">${g.muscle}</span>
                              <span class="text-[9px] text-slate-400">${g.reason}</span>
                            </div>
                            <div class="text-[9px] text-slate-300 mt-0.5">Add: <b class="text-accent">${g.fix}</b></div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  `;
                })()}
              </div>
              ${(() => {
                const inv = core.computeIntensityAndNormalizedVolume ? core.computeIntensityAndNormalizedVolume(cutoffEpoch) : null;
                if (!inv) return '';
                const maxB = Math.max(1, ...Object.values(inv.brackets));
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl w-full">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">NL by Intensity Bracket &amp; Normalized Volume (${activeTf})</span>
                        <div class="text-[9px] text-slate-400">Apples-to-apples workload across variations: NL &times; Avg Intensity</div>
                      </div>
                      <div class="flex items-center space-x-2 text-[10px]">
                        <span class="bg-input px-2 py-0.5 rounded-lg border border-sub">Avg Int: <b class="text-accent">${inv.avgIntensityPct}%</b></span>
                        <span class="bg-input px-2 py-0.5 rounded-lg border border-sub">NV: <b class="text-white">${inv.normalizedVolume}</b></span>
                      </div>
                    </div>
                    <div class="grid grid-cols-5 gap-1.5 text-center">
                      ${Object.entries(inv.brackets).map(([bLabel, nlCount]) => {
                        const barH = Math.max(6, Math.round((nlCount / maxB) * 100));
                        return `
                          <div class="bg-input p-2 rounded-xl border border-sub space-y-1.5 flex flex-col justify-end">
                            <div class="h-14 flex items-end justify-center">
                              <div class="w-6 rounded-t-md bg-accent/80 transition-all" style="height: ${barH}%"></div>
                            </div>
                            <div class="text-xs font-black text-white">${nlCount}</div>
                            <div class="text-[8.5px] text-slate-400 font-bold">${bLabel}</div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `;
              })()}
            ` : ''}
          ${activeTab === 'tools' ? `
            <div class="space-y-4 font-mono">
              ${(() => {
                // Big-3 Sticking-Point & Weak-Point Diagnostic Tool (Nuckols Definitive Guides)
                if (!state.weakPointUi) state.weakPointUi = { lift: 'squat', issue: 'good_morning' };
                const wpLift = state.weakPointUi.lift || 'squat';
                const wpCatalog = {
                  squat: [
                    {
                      id: 'good_morning',
                      label: 'Hips Shoot Back',
                      limiter: 'Quad Strength',
                      badge: 'sem-warn',
                      why: 'Your body shifts load from quads onto hip extensors out of the hole ("good-morning squat"). More back squats alone rarely fix it.',
                      accessories: ['Front Squat', 'High-Bar Beltless Squat', 'Hack Squat / Leg Press', '3-1-0 Tempo Squat'],
                      cue: 'Drive knees forward out of the hole and keep torso angle locked through the first half of the ascent.'
                    },
                    {
                      id: 'core_ratio',
                      label: 'Torso Collapse / DL ≫ SQ',
                      limiter: 'Core & Bracing',
                      badge: 'sem-warn',
                      why: 'When Deadlift is >15–20% higher than Squat or upper back folds under load, trunk stiffness is leaking force before legs max out.',
                      accessories: ['Front Squat / Heavy Holds', '2ct Pause Squat', 'Safety Bar (SSB) Squat', 'Ab Wheel / Weighted Planks'],
                      cue: 'Take a 360° rib-down brace before descending; drive traps back into the bar through the sticking point.'
                    },
                    {
                      id: 'hips',
                      label: 'Stall Above Parallel',
                      limiter: 'Hip Extensors (Normal)',
                      badge: 'sem-ok',
                      why: 'Stalling 1–6" above parallel (~70° knee flexion) with a solid back angle is the normal squat sticking point — no glaring weak link.',
                      accessories: ['Comp / Low-Bar Squat Volume', '2ct Pause Squat', 'Good Mornings', 'Romanian Deadlift'],
                      cue: 'Explode out of the hole on every rep; drive traps back and hips under the bar aggressively.'
                    }
                  ],
                  bench: [
                    {
                      id: 'chest',
                      label: 'Miss Off Chest',
                      limiter: 'Pecs / Bottom Control',
                      badge: 'sem-warn',
                      why: 'Weakness in the first 1–3" off the chest points to pec/anterior delt strength or losing tightness/leg drive at reversal.',
                      accessories: ['2ct Pause Bench', 'Spoto Press', 'Wide-Grip Bench', 'DB Bench / Deep Flyes'],
                      cue: 'Control the last 2" onto your sternum, keep scapulae pinned & depressed, and drive explosively off the chest.'
                    },
                    {
                      id: 'midrange',
                      label: 'Miss Midrange',
                      limiter: 'Normal Sticking Point',
                      badge: 'sem-ok',
                      why: 'Missing 3–5" off the chest is the most common, normal sticking point — it usually means you simply need more overall pressing strength.',
                      accessories: ['Higher Bench Frequency/Volume', 'Incline Bench Press', 'Mid-Range Pin Press', 'Swiss Bar / DB Press'],
                      cue: 'Press UP and BACK toward your shoulders (J-curve bar path) immediately off the chest.'
                    },
                    {
                      id: 'lockout',
                      label: 'Miss at Lockout',
                      limiter: 'Triceps / Flare Timing',
                      badge: 'sem-warn',
                      why: 'Lockout should be the strongest zone; misses here stem from triceps strength or keeping elbows tucked too long.',
                      accessories: ['Close-Grip Bench', 'Floor Press', '2-Board / High-Pin Press', 'Overhead Triceps Ext / JM Press'],
                      cue: 'Flare elbows slightly as the bar clears midrange so triceps have optimal leverage to finish.'
                    }
                  ],
                  deadlift: [
                    {
                      id: 'floor',
                      label: 'Stuck Off Floor',
                      limiter: 'Quads / Starting Setup',
                      badge: 'sem-warn',
                      why: 'Failing to break the floor (or stalling within 2") indicates quad drive off the bottom or a compromised starting wedge.',
                      accessories: ['2" Deficit Deadlift', 'Paused Deadlift (1" off floor)', 'Front Squat', 'Leg Press'],
                      cue: 'Pull all slack out of the bar before initiating, wedge hips in, and push the floor straight down with your quads.'
                    },
                    {
                      id: 'knee',
                      label: 'Stall Around Knee',
                      limiter: 'Hip Extensors (Normal)',
                      badge: 'sem-ok',
                      why: 'Mid-shin to knee height is the normal conventional sticking point where hip-extensor torque peaks and bar velocity bottoms out.',
                      accessories: ['Romanian Deadlift (RDL)', 'Pause at Knee Deadlift', 'Low Block Pulls', 'Good Mornings'],
                      cue: 'Keep the bar glued to shins/thighs and weight centered over mid-foot — do not drift onto toes.'
                    },
                    {
                      id: 'lockout',
                      label: 'Miss at Lockout',
                      limiter: 'Glutes / Upper-Back Rounding',
                      badge: 'sem-warn',
                      why: 'Most lockout misses start with upper-back rounding off the floor (forcing thoracic re-extension at the top) or weak hip extension.',
                      accessories: ['Heavy Rows (Pendlay / Chest-Supp)', 'High Block Pulls', 'Hip Thrusts', 'Controlled-Eccentric Deadlifts'],
                      cue: 'Lock lats down before breaking the floor; finish by driving hips through rather than leaning back.'
                    }
                  ]
                };
                const issues = wpCatalog[wpLift] || wpCatalog.squat;
                const activeIssue = issues.find(i => i.id === state.weakPointUi.issue) || issues[0];

                // Pull live Squat vs Deadlift e1RM ratio for automatic diagnostic context
                const findLatestE1 = (rx) => {
                  let best = 0;
                  Object.keys(state.dayLogs || {}).sort().reverse().forEach(k => {
                    if (best > 0) return;
                    const exs = state.dayLogs[k]?.workout?.exercises || [];
                    for (const ex of exs) {
                      if (!rx.test(String(ex.exercise || ''))) continue;
                      const e1 = (ex.sets || []).reduce((mx, s) => {
                        if (!s?.done || !(Number(s.actualWeight) > 0)) return mx;
                        const est = core.calcE1RM ? core.calcE1RM(Number(s.actualWeight), Number(s.actualReps) || 1, Number(s.actualRpe) || 8) : 0;
                        return Math.max(mx, est);
                      }, 0);
                      if (e1 > 0) { best = Math.round(e1); break; }
                    }
                  });
                  return best;
                };
                const sqE1Live = findLatestE1(/\b(back squat|squat)\b/i);
                const dlE1Live = findLatestE1(/\b(deadlift)\b/i);
                const dlOverSq = (sqE1Live > 0 && dlE1Live > 0) ? Math.round(((dlE1Live - sqE1Live) / sqE1Live) * 100) : null;

                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Big-3 Weak-Point Diagnostic</span>
                        <div class="text-[9px] text-slate-400">Sticking-point triage &amp; accessory targeting (Nuckols Guides)</div>
                      </div>
                      <span class="px-2 py-0.5 rounded-lg border text-[9px] font-bold ${activeIssue.badge}">${activeIssue.limiter}</span>
                    </div>

                    <div class="grid grid-cols-3 gap-1.5 bg-input p-1 rounded-2xl border border-sub text-[10px]">
                      ${[
                        { k: 'squat', l: 'Squat', def: 'good_morning' },
                        { k: 'bench', l: 'Bench', def: 'chest' },
                        { k: 'deadlift', l: 'Deadlift', def: 'floor' }
                      ].map(tab => `
                        <button type="button" onclick="state.weakPointUi={lift:'${tab.k}',issue:'${tab.def}'}; window.render();"
                          class="py-1.5 rounded-xl font-bold transition tactile ${wpLift === tab.k ? 'bg-accent text-black shadow' : 'text-slate-400 hover:text-white'}">
                          ${tab.l}
                        </button>
                      `).join('')}
                    </div>

                    ${(wpLift === 'squat' && dlOverSq !== null) ? `
                      <div class="px-2.5 py-1.5 rounded-xl border text-[9.5px] flex flex-wrap justify-between items-center gap-1 ${dlOverSq >= 18 ? 'sem-warn' : 'bg-input border-sub text-slate-300'}">
                        <span>Live Telemetry: SQ <b>${sqE1Live}</b> vs DL <b>${dlE1Live}</b> lbs (${dlOverSq >= 0 ? '+' : ''}${dlOverSq}%)</span>
                        <span class="font-bold">${dlOverSq >= 18 ? 'DL >18% higher → check Core/Quad' : 'Balanced SQ/DL'}</span>
                      </div>
                    ` : ''}

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      ${issues.map(iss => `
                        <button type="button" onclick="state.weakPointUi={lift:'${wpLift}',issue:'${iss.id}'}; window.render();"
                          class="px-2.5 py-2 rounded-xl border text-[10px] font-bold text-left transition tactile ${activeIssue.id === iss.id ? 'bg-accent/15 border-accent text-white' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                          ${iss.label}
                        </button>
                      `).join('')}
                    </div>

                    <div class="bg-input p-3 rounded-2xl border border-sub space-y-2 text-[10px]">
                      <div class="text-slate-200 leading-relaxed">${activeIssue.why}</div>
                      <div>
                        <div class="text-[8.5px] text-slate-400 uppercase font-bold mb-1">Targeted Variations &amp; Accessories</div>
                        <div class="flex flex-wrap gap-1.5">
                          ${activeIssue.accessories.map(a => `<span class="px-2 py-0.5 rounded-lg bg-card-sub border border-sub text-accent font-bold text-[9.5px]">${a}</span>`).join('')}
                        </div>
                      </div>
                      <div class="pt-1.5 border-t border-sub/50 text-[9.5px] text-slate-300">
                        <span class="text-slate-400 font-bold uppercase text-[8.5px]">Key Cue:</span> ${activeIssue.cue}
                      </div>
                    </div>
                  </div>
                `;
              })()}
              ${typeof window.renderWhatWorksFingerprint === 'function' ? window.renderWhatWorksFingerprint() : ''}
              ${(() => {
                const cal = core.analyzePersonalRpeCalibration ? core.analyzePersonalRpeCalibration() : null;
                if (!cal) return '';
                return `
                  <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 text-xs shadow-xl">
                    <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                      <div>
                        <span class="text-[10px] text-accent font-bold uppercase">Personal RPE Curve Auto-Calibration</span>
                        <div class="text-[9px] text-slate-400">Audits logged 6–20 rep sets (@8.0–10.0) against your active RPE chart (${cal.totalSamples} sets)</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-xl border text-[10px] font-bold ${cal.badge}">${cal.profileType}</span>
                    </div>

                    <div class="text-[10.5px] text-slate-200 bg-input/70 px-3 py-2 rounded-xl border border-sub/60 leading-relaxed">
                      ${cal.summary}
                    </div>

                    ${cal.perLift.length ? `
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        ${cal.perLift.map(item => `
                          <div class="bg-input px-2.5 py-1.5 rounded-xl border border-sub flex justify-between items-center text-[10px]">
                            <span class="font-bold text-white truncate pr-2">${item.lift} <span class="text-[9px] text-slate-500 font-normal">(${item.count})</span></span>
                            <span class="shrink-0 font-bold ${item.avgDelta >= 1.5 ? 'text-teal-300' : (item.avgDelta <= -1.5 ? 'text-indigo-300' : 'text-emerald-400')}">${item.avgDelta >= 0 ? '+' : ''}${item.avgDelta.toFixed(1)}% • ${item.bias}</span>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}

                    ${cal.ready ? `
                      <button type="button" onclick="appActions.generateFittedRpeProfile()" class="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow tactile">
                        ${ic('bolt', 'w-3 h-3')} Generate &amp; Activate Fitted RPE Profile (${cal.slopeFactor.toFixed(2)}x Decay)
                      </button>
                    ` : ''}
                  </div>
                `;
              })()}
              ${renderCustomRpeTool()}
            </div>
          ` : ''}
            </main>
        `;
      }
      // PR Ledger Modal
     else if (screen === 'prs') {
  const filterLift = state.prLedgerModal?.filterLift || 'All';
        const allPrLifts = Array.from(new Set((state.prLedger || []).map(p => p.lift))).sort();
        const filteredPRs = (state.prLedger || []).filter(p => filterLift === 'All' || p.lift === filterLift);

        html += `
        <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
        ${typeof window.renderProfileHubBar === 'function' ? window.renderProfileHubBar('prs') : ''}
      <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
        <span class="flex items-center gap-1.5">
          <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>
          PR Tracking
        </span>
        <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
      </div>

              <div class="flex justify-between items-center">
                <span class="text-[10px] text-slate-400 uppercase font-bold">Filter Lift:</span>
                <select onchange="appActions.setPrLedgerFilter(this.value)" class="bg-input border border-sub rounded-xl px-2.5 py-1 text-slate-200 text-xs focus:outline-none max-w-[200px] truncate font-bold">
                  <option value="All" ${filterLift === 'All' ? 'selected' : ''}>All Achievements (${state.prLedger?.length || 0})</option>
                  ${allPrLifts.map(l => `<option value="${l}" ${filterLift === l ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>

              <div class="space-y-1.5 pr-1 pb-24">
                ${filteredPRs.length ? filteredPRs.map(pr => `
                  <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center">
                    <div>
                      <div class="font-bold text-white text-xs">${pr.lift}</div>
                      <div class="text-[9px] text-slate-400 mt-0.5">${pr.date} • Prior: ${pr.oldVal}lbs</div>
                    </div>
                    <div class="text-right">
                      <div class="text-amber-300 font-black text-sm">${pr.newVal}lbs</div>
                      <span class="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/50 px-1 py-0.5 rounded font-bold">+${pr.diff} lbs PR</span>
                    </div>
                  </div>
                `).join('') : `<div class="text-center py-6 text-slate-500">No PR records logged yet.</div>`}
              </div>
            </main>
        `;
      }

    return html;
  };
})();

/* ================================================================= */
/* APEX AI COACH: ENGINE, DOCTRINES & SETTINGS UI                    */
/* ================================================================= */

const COACH_DOCTRINES = {
  adaptive: {
    title: "Adaptive Intelligence",
    subtitle: "Bottom-Up • Time-to-Peak & Empirical ROI",
    prompt: "You are the APEX Adaptive Intelligence Coach. Be extremely direct and concise. Analyze historical Time-to-Peak (TTP) and session loads. If readiness is compressed (<70%), give precise, uncompromising autoregulation directives (e.g. cut working volume by 2 sets or cap RPE at 8.0). NEVER use LaTeX formatting or math symbols like \\rightarrow—use plain text arrows (->) or bullet points."
  },
  phased: {
    title: "Phased Potentiation",
    subtitle: "Top-Down • Sequential Funnel",
    prompt: "You are the APEX Phased Potentiation Coach. Enforce strict block architecture (Accumulation -> Transmutation -> Realization). Give precise, concise volume/intensity adjustments. NEVER use LaTeX formatting or math symbols like \\rightarrow."
  },
  concurrent: {
    title: "Concurrent Matrix",
    subtitle: "Parallel • Multi-Quality & Variation Rotation",
    prompt: "You are the APEX Concurrent Matrix Coach. Focus on simultaneous force and hypertrophy expression with strategic variation rotation. Keep responses brief, tactical, and data-backed. NEVER use LaTeX formatting or math symbols like \\rightarrow."
  },
  minimalist: {
    title: "High-Output Minimalist",
    subtitle: "Intensity-Driven • Neural Efficiency & Low Volume",
    prompt: "You are the APEX High-Output Minimalist Coach. Zero tolerance for junk volume. Demand high-intensity top sets and immediate backoff set trimming when fatigue accumulates. Keep it ultra-concise. NEVER use LaTeX formatting or math symbols like \\rightarrow."
  }
};

const FALLBACK_GEMINI_MODELS = [
  { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash (Fast Workhorse — Recommended)' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite (Ultra-Low Latency)' },
  { id: 'gemini-4-argon', name: 'Gemini 4 Argon (Deep Reasoning & Analysis)' },
  { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon (Frontier Reasoning)' }
];

function getApexCoachConfig() {
  let cachedModels = null;
  try {
    cachedModels = JSON.parse(localStorage.getItem('apex_gemini_models_cache'));
  } catch (e) {}

  const modelsList = (Array.isArray(cachedModels) && cachedModels.length) ? cachedModels : FALLBACK_GEMINI_MODELS;
  let savedModel = localStorage.getItem('apex_gemini_model');
  const legacyOrInvalid = !savedModel || /^gemini-(1\.|2\.0|2\.5)/i.test(savedModel);

  if (legacyOrInvalid) {
    const preferred = modelsList.find(m => /3\.8-flash$/i.test(m.id)) || modelsList[0];
    savedModel = preferred?.id || 'gemini-3.8-flash';
    localStorage.setItem('apex_gemini_model', savedModel);
  }

  return {
    apiKey: localStorage.getItem('apex_gemini_key') || state.profile?.geminiApiKey || '',
    model: savedModel,
    doctrine: localStorage.getItem('apex_coach_doctrine') || 'adaptive',
    modelsList
  };
}

async function fetchDynamicGeminiModels() {
  const config = getApexCoachConfig();
  if (!config.apiKey) return FALLBACK_GEMINI_MODELS;

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${config.apiKey}`);
    const data = await res.json();
    if (!res.ok || !data.models) throw new Error(data.error?.message || 'Failed to fetch live model list');

    const excludedPattern = /(embedding|imagen|veo|tts|aqa|bison|gecko|vision|learnlm|gemma|robotics|computer-use|-\d{3}$|-\d{4}$)/i;
    const legacyPattern = /^gemini-(1\.0|1\.5|2\.0|2\.5)/i;

    const validModels = data.models
      .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => {
        const id = m.name.replace('models/', '');
        return { id, name: `${m.displayName || id} (${id})` };
      })
      .filter(m => /^gemini-/i.test(m.id) && !legacyPattern.test(m.id) && !excludedPattern.test(m.id))
      .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));

    if (validModels.length > 0) {
      localStorage.setItem('apex_gemini_models_cache', JSON.stringify(validModels));
      const curModel = localStorage.getItem('apex_gemini_model');
      if (!validModels.some(m => m.id === curModel)) {
        const preferred = validModels.find(m => /3\.8-flash$/i.test(m.id)) || validModels[0];
        localStorage.setItem('apex_gemini_model', preferred.id);
      }
      return validModels;
    }
    return FALLBACK_GEMINI_MODELS;
  } catch (err) {
    console.warn('Using fallback model list:', err);
    return FALLBACK_GEMINI_MODELS;
  }
}

function buildCoachTelemetryContext() {
  const recentDates = Object.keys(state.dayLogs || {}).sort().slice(-14);
  const recentSummary = recentDates.map(d => {
    const log = state.dayLogs[d] || {};
    const wk = log.workout || {};
    const exList = wk.exercises || log.exercises || [];
    const exSummary = exList.map(ex => {
      const doneSets = (ex.sets || []).filter(s => s && (s.done || s.completed));
      if (!doneSets.length) return null;
      const top = doneSets.reduce((best, cur) => (Number(cur.actualWeight) > Number(best.actualWeight) ? cur : best), doneSets[0]);
      return `${ex.exercise || ex.name}: ${doneSets.length}s (Top: ${top.actualWeight}x${top.actualReps}r @${top.actualRpe})`;
    }).filter(Boolean).join('; ');
    return `${d}: BW=${log.weight || '-'} | Rdy=${log.recovery?.score ? log.recovery.score + '%' : '-'} | sRPE=${wk.srpe || '-'} (${wk.dur || '-'}m) | ${exSummary || 'Rest/No sets'}`;
  }).join('\n');

  const pos = window.apexCore?.getMesocyclePosition ? window.apexCore.getMesocyclePosition(new Date()) : { phase: 'Hypertrophy', week: 1, block: { weeks: 3 } };
  const e1rmSnap = Object.entries(state.e1rms || {}).map(([k, v]) => `${k}: ${v} lbs`).join(', ');

  // Active Phase Rep Targets
  const phaseMatrix = (state.phaseRepMatrix && state.phaseRepMatrix[pos.phase]) || null;
  const repTargetsStr = phaseMatrix
    ? `Main: ${phaseMatrix.Main.min}-${phaseMatrix.Main.max}r | Secondary: ${phaseMatrix.Secondary.min}-${phaseMatrix.Secondary.max}r | Assistance: ${phaseMatrix.Assistance.min}-${phaseMatrix.Assistance.max}r`
    : 'Standard Phase Matrix';

  // 7-Day Bodyweight Trend
  const bwEntries = recentDates.slice(-7).map(d => Number(state.dayLogs[d]?.weight)).filter(w => w > 0);
  const bwTrendStr = bwEntries.length >= 2
    ? `${bwEntries[0]} lbs -> ${bwEntries[bwEntries.length - 1]} lbs (${(bwEntries[bwEntries.length - 1] - bwEntries[0] >= 0 ? '+' : '')}${(bwEntries[bwEntries.length - 1] - bwEntries[0]).toFixed(1)} lbs over ${bwEntries.length} weigh-ins)`
    : `${window.apexCore?.getLatestBodyweight ? window.apexCore.getLatestBodyweight() : '-'} lbs`;

  // Double Progression Status for Active/Staged Movements
  const activeList = (state.activeWorkout && state.activeWorkout.length) ? state.activeWorkout : (state.stagedSlots || []);
  const dpStatusLines = activeList
    .filter(ex => ex && (ex.scheme === 'Double Progression' || state.schemeBlueprints?.[ex.scheme]?.pattern === 'double_progression'))
    .map(ex => {
      const exName = ex.exercise || ex.name;
      const tier = ex.tier || 'Main';
      const bracket = phaseMatrix?.[tier] ? `${phaseMatrix[tier].min}-${phaseMatrix[tier].max}` : '8-12';
      const ev = typeof evaluateDoubleProgression === 'function' ? evaluateDoubleProgression(exName, bracket, 0) : null;
      return ev ? `- ${exName} (${bracket}r): ${ev.status} -> ${ev.coachingCue}` : null;
    }).filter(Boolean).join('\n');

  // 7-Day Nutrition & Adaptive TDEE Summary
  const nut7 = recentDates.slice(-7)
    .map(d => state.dayLogs[d]?.nutrition?.totals)
    .filter(t => t && Number(t.kcal) >= 500);
  const avg7Kcal = nut7.length ? Math.round(nut7.reduce((s, t) => s + Number(t.kcal), 0) / nut7.length) : 0;
  const avg7P = nut7.length ? Math.round(nut7.reduce((s, t) => s + Number(t.p || 0), 0) / nut7.length) : 0;
  const tdeeSnap = window.apexCore?.computeAdaptiveTdee ? window.apexCore.computeAdaptiveTdee(21) : null;
  const nutLine = (avg7Kcal > 0 || tdeeSnap?.ready)
    ? `NUTRITION & ENERGY BALANCE (7D): Avg Intake=${avg7Kcal || '-'} kcal/day, Avg Protein=${avg7P || '-'}g/day${tdeeSnap?.ready ? ` | Adaptive TDEE=${tdeeSnap.estimatedTdee} kcal/day (BW ${tdeeSnap.weeklyBwDelta >= 0 ? '+' : ''}${tdeeSnap.weeklyBwDelta} lbs/wk)` : ''}`
    : '';

  // Analytics Engine: ACWR, Block Momentum, Joint Discomfort Flags, & Current Microcycle Volume
  const acwrSnap = window.apexCore?.computeAcwrMetrics ? window.apexCore.computeAcwrMetrics() : null;
  const acwrLine = acwrSnap?.ready
    ? `ACWR (ACUTE:CHRONIC LOAD): ${acwrSnap.ratio.toFixed(2)}x (${acwrSnap.status}) | 7D Acute=${acwrSnap.acute7} AU vs 28D Wk Avg=${acwrSnap.chronicWeeklyAvg} AU`
    : '';

  const momSnap = window.apexCore?.computeBlockMomentumSignal ? window.apexCore.computeBlockMomentumSignal() : null;
  const momLine = momSnap
    ? `BLOCK MOMENTUM (2-4 WK): ${momSnap.verdict} (${momSnap.up.length} climbing, ${momSnap.holding.length} holding, ${momSnap.stalled.length} stalled/dip) -> ${momSnap.detail}`
    : '';

  // Joint Discomfort Flags (>= 2/3 over last 14 days)
  const jointFlags = [];
  recentDates.forEach(d => {
    const exs = state.dayLogs?.[d]?.workout?.exercises || [];
    exs.forEach(ex => {
      const jd = Number(ex?.jointDiscomfort) || 0;
      if (jd >= 2) {
        jointFlags.push(`${d}: ${ex.exercise || ex.name} (Joint ${jd}/3${ex.notes ? ' - ' + ex.notes : ''})`);
      }
    });
  });
  const jointLine = jointFlags.length
    ? `JOINT DISCOMFORT ALERTS (>=2/3): ${jointFlags.slice(-6).join('; ')}`
    : '';

  // Current Calendar Week Volume vs Calorie-Adjusted MAV/MRV
  let volLine = '';
  if (typeof window.apexCore?.getCalendarMicrocycleVolume === 'function') {
    const volMap = window.apexCore.getCalendarMicrocycleVolume('cur_cal_week');
    const calMod = window.apexCore?.getCalorieAwareVolumeMultiplier ? window.apexCore.getCalorieAwareVolumeMultiplier() : { factor: 1.0, state: 'Maintenance' };
    const lifterType = state.profile?.lifterType || 'Natural';
    const threshMap = window.apexCore?.landmarkThresholds?.[lifterType] || window.apexCore?.landmarkThresholds?.Natural || {};
    const volSummary = Object.entries(volMap)
      .filter(([, sets]) => Number(sets) > 0)
      .map(([m, sets]) => {
        const baseT = threshMap[m] || { mev: 8, mav: 16, mrv: 22 };
        const mav = Math.max(baseT.mev + 2, Math.round(baseT.mav * calMod.factor));
        const mrv = Math.max(mav + 2, Math.round(baseT.mrv * calMod.factor));
        const flag = sets > mrv ? ' [OVER MRV]' : (sets >= mav ? ' [MAV-MRV]' : (sets < baseT.mev ? ' [<MEV]' : ''));
        return `${m}: ${Math.round(sets * 10) / 10}s (MAV ${mav}/MRV ${mrv})${flag}`;
      }).join(', ');
    if (volSummary) {
      volLine = `CURRENT WEEK VOLUME (${calMod.state} Landmarks): ${volSummary}`;
    }
  }

  return [
    `LIFTER PROFILE: Age ${window.apexCore?.getAthleteAge ? window.apexCore.getAthleteAge() : (state.profile?.age || 40)}, ${state.profile?.sex || 'Male'}, Height: ${state.profile?.heightIn || 71}in, Bias: ${state.profile?.trainingBias || 'Powerbuilding'}, Skill: ${state.profile?.skillLevel || 'Advanced'}, 7D BW Trend: ${bwTrendStr}`,
    state.profile?.constraintsNote ? `ATHLETE CONSTRAINTS & PREFERENCES: ${state.profile.constraintsNote}` : '',
    nutLine,
    acwrLine,
    momLine,
    jointLine,
    volLine,
    `ANCHOR e1RMs: ${e1rmSnap || 'None'}`,
    `ACTIVE BLOCK: Phase: ${pos.phase} | Week ${pos.week} of ${pos.block?.weeks || 3} (Mode: ${pos.block?.progressionMode || 'intensity'})`,
    `PHASE TARGET REP RANGES (${pos.phase}): ${repTargetsStr}`,
    dpStatusLines ? `DOUBLE PROGRESSION STATUS:\n${dpStatusLines}` : '',
    window.getHardwareCoachContext ? window.getHardwareCoachContext() : '',
    `RECENT 14-DAY LOGGED WORKOUTS:\n${recentSummary || 'No recent logs found.'}`
  ].filter(Boolean).join('\n');
}

function formatCoachMarkdown(rawText) {
  if (!rawText) return '';
  let safe = String(rawText)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Headings (### or ##)
  safe = safe.replace(/^###\s+(.+)$/gm, '<div class="text-accent font-bold text-xs uppercase tracking-wider mt-2.5 mb-1">$1</div>');
  safe = safe.replace(/^##\s+(.+)$/gm, '<div class="text-white font-bold text-xs uppercase tracking-wider border-b border-sub/50 pb-0.5 mt-3 mb-1.5">$1</div>');
  // Bold (**text**)
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
  // Inline code (`text`)
  safe = safe.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-card-sub text-accent border border-sub/60 text-[10px]">$1</code>');
  // Bullet items (* or -)
  safe = safe.replace(/^\s*[-*]\s+(.+)$/gm, '<div class="pl-3 relative before:content-[\'•\'] before:absolute before:left-0 before:text-accent my-0.5">$1</div>');
  // Numbered items (1. )
  safe = safe.replace(/^\s*(\d+\.)\s+(.+)$/gm, '<div class="pl-4 relative my-0.5"><span class="absolute left-0 text-accent font-bold">$1</span>$2</div>');
  // Line breaks
  safe = safe.replace(/\n\n+/g, '<div class="h-2"></div>').replace(/\n/g, '<br>');
  return safe;
}

function renderApexCoachSettingsCard() {
  const config = getApexCoachConfig();
  const activeDoc = COACH_DOCTRINES[config.doctrine] || COACH_DOCTRINES.adaptive;
  const models = config.modelsList || FALLBACK_GEMINI_MODELS;
  const hasCurrentInList = models.some(m => m.id === config.model);

  return `
    <!-- APEX AI Coach Engine Card -->
    <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-3 shadow-md font-mono text-xs w-full">
      <div class="flex justify-between items-center border-b border-sub pb-2">
        <div>
          <span class="text-[10px] text-accent font-bold uppercase">APEX AI Coach Engine</span>
          <div class="text-[9px] text-slate-400">Bring-your-own-key telemetry analysis & autoregulated block orchestration</div>
        </div>
        <button type="button" onclick="appActions.refreshCoachModels()" class="inline-flex items-center gap-1 px-2.5 py-1 bg-input border border-sub rounded-xl text-[10px] text-slate-200 hover:border-accent tactile">
          ${typeof window.apexIcon === 'function' ? window.apexIcon('refresh', 'w-3 h-3') : '↻'} Sync Models
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <!-- Gemini API Key Input -->
        <div class="space-y-1">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Gemini API Key (Local Device Only)</label>
          <input type="password" id="apexApiKeyInput" value="${config.apiKey}" placeholder="AIzaSy..."
            class="w-full bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-accent"
            onchange="localStorage.setItem('apex_gemini_key', this.value.trim()); showToast('Gemini API Key Saved');" />
        </div>

        <!-- Live-Fetching Model Dropdown -->
        <div class="space-y-1">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Active Gemini Model (${models.length} Available)</label>
          <select id="apexModelSelect" class="w-full bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-accent"
            onchange="localStorage.setItem('apex_gemini_model', this.value); showToast('Model set to ' + this.value);">
            ${!hasCurrentInList ? `<option value="${config.model}" selected>${config.model} (Active)</option>` : ''}
            ${models.map(m => `<option value="${m.id}" ${m.id === config.model ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- Coaching Doctrine Selector -->
      <div class="space-y-1.5 pt-1">
        <label class="text-[9px] text-slate-400 font-bold uppercase">Coaching Philosophy Doctrine</label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${Object.entries(COACH_DOCTRINES).map(([key, doc]) => {
            const isSelected = config.doctrine === key;
            return `
              <button type="button" onclick="appActions.setCoachDoctrine('${key}')"
                class="text-left p-2.5 rounded-2xl border transition tactile ${isSelected ? 'bg-accent/15 border-accent text-white shadow-sm' : 'bg-input border-sub text-slate-300 hover:border-slate-500'}">
                <div class="font-bold text-xs flex items-center justify-between">
                  <span>${doc.title}</span>${isSelected ? '<span class="text-accent text-[10px]">● ACTIVE</span>' : ''}
                </div>
                <div class="text-[9px] text-slate-400 mt-0.5">${doc.subtitle}</div>
              </button>
            `;
          }).join('')}
        </div>
        <div class="p-2.5 bg-input rounded-xl border border-sub text-[10px] text-slate-300 leading-relaxed mt-1">
          <span class="font-bold text-accent">${activeDoc.title} Rule:</span> ${activeDoc.prompt.replace(/^You are the APEX [^.]+\.\s*/, '')}
        </div>
      </div>
    </div>
  `;
}

window.appActions = window.appActions || {};
window.appActions.setCoachDoctrine = (doctrineKey) => {
  localStorage.setItem('apex_coach_doctrine', doctrineKey);
  safeCoachToast(`Doctrine: ${COACH_DOCTRINES[doctrineKey]?.title || doctrineKey}`);
  if (typeof window.render === 'function') window.render();
};

/* ================================================================= */
/* APEX AI COACH: SLIDE-UP COMMAND DRAWER & PIPELINE TRIGGERS        */
/* ================================================================= */

state.coachDrawerOpen = false;
state.coachLoading = false;
state.coachHistory = state.coachHistory || [];

const COACH_PIPELINES = [
  {
    id: 'stage_audit',
    label: '⚡ Audit Today\'s Workout',
    desc: 'Check Readiness & Training Load vs. today\'s staged sets',
    buildPrompt: () => {
      const sourceList = (state.activeWorkout && state.activeWorkout.length) ? state.activeWorkout : (state.stagedSlots || []);
      const activeEx = sourceList.map(ex => {
        const exName = ex.exercise || ex.name || 'Movement';
        const sets = (ex.sets || []).map(s => `${s.targetLoad || s.actualWeight || 0}x${s.targetReps || s.actualReps || 0}r @${s.targetRpe || ''}`).join(', ');
        return `- ${exName} (${ex.tier || 'Main'} / ${ex.scheme || 'Straight Sets'}): [${sets || 'Pending set generation'}]`;
      }).join('\n');
      return `Run a Daily Readiness & Stage Audit for today's session.\nSTAGED WORKOUT:\n${activeEx || 'No exercises staged yet.'}\n\nProvide:\n1. **Bottom-Line Action Plan** (exact load/RPE caps or backoff set trims for today).\n2. **Readiness & Fatigue Verdict** (cite my recent sRPE/training load & readiness %).`;
    }
  },
  {
    id: 'overshoot_check',
    label: '🎯 Overshoot & Fatigue Check',
    desc: 'Evaluate logged sets & prescribe exact backoff adjustments',
    buildPrompt: () => {
      const liveEx = (state.activeWorkout || []).map(ex => {
        const exName = ex.exercise || ex.name || 'Movement';
        const done = (ex.sets || []).filter(s => s.done).map((s, i) => `Set ${i+1} DONE: ${s.actualWeight}x${s.actualReps}r @${s.actualRpe} (Target: ${s.targetLoad}x${s.targetReps}r @${s.targetRpe})`).join(' | ');
        const rem = (ex.sets || []).filter(s => !s.done).length;
        return `- ${exName}: ${done || 'None logged'} (${rem} sets remaining)`;
      }).join('\n');
      return `Analyze my live intra-workout performance so far:\n${liveEx || 'No sets completed yet.'}\n\nGive me an immediate **Action Plan** for my remaining sets: keep current backoff weights, apply a -5% load drop off logged weight, or trim a remaining set to protect recovery.`;
    }
  },
  {
    id: 'block_report',
    label: '📊 Run Block Diagnostic Report',
    desc: 'Time-to-Peak (TTP), e1RM deltas & Stimulus-to-Fatigue audit',
    buildPrompt: () => {
      return `Run an End-of-Block Executive Diagnostic Report based on my telemetry.\nStructure with:\n1. **Verdict & Next Move** (extend block, trigger a 1-week deload/pivot, or transition phases).\n2. **e1RM & Progression Audit** (highlight strongest gainers and stalled lifts).\n3. **Fatigue & Readiness Efficiency** (how session RPE/duration correlated with readiness & BW trend).`;
    }
  },
  {
    id: 'architect_block',
    label: '🏗️ Architect Next Mesocycle Block',
    desc: 'Generate a block blueprint using your active Doctrine & Protocols',
    buildPrompt: () => {
      const schemes = Object.keys(state.schemeBlueprints || DEFAULT_SCHEME_BLUEPRINTS || {}).join(', ');
      return `Architect my next 4-week Mesocycle Block strictly following my active Coaching Philosophy Doctrine.\nAVAILABLE PROGRESSION PROTOCOLS: ${schemes}\n\nOutput a concise blueprint with:\n1. **Block Phase & Progression Mode** (Load vs Intensity Wave).\n2. **Primary & Secondary Slots** tailored to my home gym hardware constraints.\n3. **Assigned Protocol, Rep Range, and Target RPE** (in 0.5 increments) for each slot.`;
    }
  },
  {
    id: 'nutrition_cut_audit',
    label: '🥗 Nutrition & Cut Audit',
    desc: 'Cross-check 7D calories/protein, Adaptive TDEE & recovery fatigue',
    buildPrompt: () => {
      const targets = state.settings?.nutritionTargets || {};
      const goalMode = state.settings?.nutritionGoal?.mode || 'maintain';
      return `Run a Nutrition, Recovery & Cut/Bulk Audit using my 7-day intake, Adaptive TDEE, bodyweight velocity, ACWR, and current week volume.\nCURRENT GOAL MODE: ${goalMode.toUpperCase()} (Targets: ${targets.kcal || '-'} kcal | ${targets.p || '-'}P / ${targets.c || '-'}C / ${targets.f || '-'}F)\n\nProvide:\n1. **Bottom-Line Macro & Volume Action Plan** (adjust calories/protein or trim sets if my deficit is compressing recovery).\n2. **Energy Balance & BW Trend Verdict** (compare actual intake vs Adaptive TDEE and weekly BW rate).\n3. **Recovery Red Flags** (flag any ACWR spikes, readiness dips, or muscle groups approaching calorie-adjusted MRV).`;
    }
  }
];

async function askApexCoach(userPrompt, taskType = 'general') {
  const config = getApexCoachConfig();
  if (!config.apiKey) {
    safeCoachToast('Please add your Gemini API Key in Settings first.');
    return '⚠️ Missing Gemini API Key. Open Preferences → APEX AI Coach Engine and paste your API key.';
  }

  const doctrineObj = COACH_DOCTRINES[config.doctrine] || COACH_DOCTRINES.adaptive;
  const systemInstruction = `${doctrineObj.prompt}

OUTPUT RULES:
- Lead immediately with a **Bottom-Line Action Plan** (exact weights, rep targets like \`295x8r @8.0\`, or set trims) before brief rationale.
- Use clean Markdown headers (## / ###), bold callouts, and concise bullet points.
- Use "lbs" for weights, "295x8r" format for sets, and strict 0.5 RPE increments.
- NEVER use LaTeX math mode or backslashes; use plain text arrows (->).`;
  
  let telemetry = '';
  try {
    telemetry = buildCoachTelemetryContext();
  } catch (tErr) {
    console.warn('Telemetry build warning:', tErr);
    telemetry = 'Telemetry snapshot unavailable.';
  }

  const fullSystemInstruction = `${systemInstruction}

LIVE LIFTER TELEMETRY SNAPSHOT:
${telemetry}`;

  // Build multi-turn conversation history (last 6 completed exchanges, oldest -> newest)
  const historyTurns = [];
  const pastEntries = (state.coachHistory || [])
    .filter(h => h && h.response && !String(h.response).startsWith('Analyzing telemetry') && !String(h.response).startsWith('⚠️'))
    .slice(0, 6)
    .reverse();

  pastEntries.forEach(h => {
    const prevUser = h.userText || String(h.title || '').replace(/^Q:\s*/i, '');
    if (prevUser) {
      historyTurns.push({ role: 'user', parts: [{ text: prevUser }] });
      historyTurns.push({ role: 'model', parts: [{ text: String(h.response) }] });
    }
  });
  historyTurns.push({
    role: 'user',
    parts: [{ text: `TASK: ${taskType}\nDIRECTIVE:\n${userPrompt}` }]
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: fullSystemInstruction }] },
        contents: historyTurns,
        generationConfig: { temperature: 0.3, maxOutputTokens: 2500 }
      })
    });

    clearTimeout(timeoutId);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `HTTP ${res.status}: Failed to call model "${config.model}"`);
    }
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
  } catch (err) {
    clearTimeout(timeoutId);
    console.error('Coach Error:', err);
    if (err.name === 'AbortError') {
      return `⚠️ Request timed out after 45s. Google's API took too long to respond. Try clicking the pipeline button again.`;
    }
    return `⚠️ Coach Error (${config.model}): ${err.message}`;
  }
}

function syncCoachDrawerDOM() {
  let portal = document.getElementById('apexCoachPortal');
  if (!state.coachDrawerOpen) {
    if (portal) portal.remove();
    return;
  }
  if (!portal) {
    portal = document.createElement('div');
    portal.id = 'apexCoachPortal';
    document.body.appendChild(portal);
  }

  const config = getApexCoachConfig();
  const docObj = COACH_DOCTRINES[config.doctrine] || COACH_DOCTRINES.adaptive;

  const historyHtml = state.coachHistory.length === 0
    ? `<div class="p-4 bg-input/60 rounded-2xl border border-sub text-slate-400 text-[11px] leading-relaxed text-center">
         Select a one-tap telemetry pipeline above or ask a tactical programming question below.
       </div>`
    : state.coachHistory.map(item => `
        <div class="space-y-1.5 pb-2 border-b border-sub/50">
          <div class="text-[10px] text-accent font-bold uppercase tracking-wider">${item.title}</div>
          <div class="p-3 bg-input rounded-2xl border border-sub text-slate-200 text-[11px] leading-relaxed font-mono">${formatCoachMarkdown(item.response)}</div>
        </div>
      `).join('');

  portal.innerHTML = `
    <div class="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end apex-backdrop" onclick="appActions.toggleCoachDrawer(event)">
      <div class="bg-card border-t border-sub rounded-t-3xl p-3.5 sm:p-5 max-h-[92vh] sm:max-h-[86vh] flex flex-col space-y-2.5 shadow-2xl font-mono text-xs w-full max-w-2xl mx-auto apex-sheet" onclick="event.stopPropagation()">
        
        <!-- Drawer Header -->
        <div class="flex justify-between items-center border-b border-sub pb-2 shrink-0">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-accent font-bold text-sm">✦ APEX AI COACH</span>
              <span class="text-[9px] px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/40 font-bold uppercase">${docObj.title}</span>
            </div>
            <div class="text-[9px] text-slate-400 mt-0.5">Model: ${config.model} • Live Telemetry Connected</div>
          </div>
          <div class="flex items-center gap-2">
            ${state.coachHistory.length ? `<button type="button" onclick="appActions.clearCoachHistory()" class="px-2 py-1 bg-input border border-sub rounded-lg text-[9px] text-slate-400 hover:text-white">Clear</button>` : ''}
            <button type="button" onclick="appActions.toggleCoachDrawer(event)" class="p-1.5 bg-input border border-sub rounded-xl text-slate-300 hover:text-white">✕</button>
          </div>
        </div>

        <!-- One-Tap Telemetry Pipelines -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0 max-h-[28vh] overflow-y-auto">
          ${COACH_PIPELINES.map(p => `
            <button type="button" onclick="appActions.runCoachPipeline('${p.id}')" ${state.coachLoading ? 'disabled' : ''}
              class="text-left p-2.5 bg-card-sub hover:bg-input border border-sub hover:border-accent rounded-2xl transition tactile group">
              <div class="font-bold text-white text-[11px] group-hover:text-accent transition">${p.label}</div>
              <div class="text-[9px] text-slate-400 truncate mt-0.5">${p.desc}</div>
            </button>
          `).join('')}
        </div>

        <!-- Scrollable Output Feed -->
        <div id="apexCoachFeed" class="flex-1 min-h-[180px] overflow-y-auto space-y-3 pr-1">
          ${state.coachLoading && !state.coachHistory.length ? `
            <div class="p-4 bg-input rounded-2xl border border-accent/40 text-accent text-xs flex items-center justify-center gap-2 animate-pulse">
              <span>✦ Analyzing 14-day telemetry & active block...</span>
            </div>
          ` : ''}
          ${historyHtml}
        </div>

        <!-- Custom Prompt Bar -->
        <div class="flex gap-2 pt-2 border-t border-sub shrink-0">
          <input type="text" id="apexCoachCustomInput" placeholder="Ask about exercise swaps, fatigue, or block tweaks..."
            class="flex-1 bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-accent"
            onkeydown="if(event.key==='Enter') appActions.sendCustomCoachPrompt()" />
          <button type="button" onclick="appActions.sendCustomCoachPrompt()" ${state.coachLoading ? 'disabled' : ''}
            class="px-4 py-2 bg-accent text-black font-bold rounded-xl text-xs tactile">
            Send
          </button>
        </div>

      </div>
    </div>
  `;
}

window.appActions.runCoachPipeline = async (pipelineId) => {
  const pipe = COACH_PIPELINES.find(p => p.id === pipelineId);
  if (!pipe || state.coachLoading) return;

  state.coachLoading = true;
  syncCoachDrawerDOM();

  const builtPrompt = pipe.buildPrompt();
  const reply = await askApexCoach(builtPrompt, pipelineId);
  state.coachLoading = false;

  if (reply) {
    state.coachHistory.unshift({ title: pipe.label, userText: builtPrompt, response: reply });
  }
  syncCoachDrawerDOM();
};

window.appActions.sendCustomCoachPrompt = async () => {
  const inputEl = document.getElementById('apexCoachCustomInput');
  const text = inputEl ? inputEl.value.trim() : '';
  if (!text || state.coachLoading) return;

  inputEl.value = '';
  state.coachLoading = true;
  
  state.coachHistory.unshift({ title: `Q: ${text}`, response: 'Analyzing telemetry & generating response...' });
  syncCoachDrawerDOM();

  try {
    const reply = await askApexCoach(text, 'custom_query');
    if (reply) {
      state.coachHistory[0] = { title: `Q: ${text}`, userText: text, response: reply };
    }
  } catch (err) {
    state.coachHistory[0] = { title: `Q: ${text}`, response: `⚠️ Error: ${err.message}` };
  } finally {
    state.coachLoading = false;
    syncCoachDrawerDOM();
  }
};

function safeCoachToast(msg) {
  if (typeof showToast === 'function') {
    showToast(msg);
  } else if (window.apexCore && typeof window.apexCore.showToast === 'function') {
    window.apexCore.showToast(msg);
  } else {
    console.log('[APEX Coach]:', msg);
  }
}

window.appActions.refreshCoachModels = async () => {
  safeCoachToast('Syncing current Gemini models...');
  const models = await fetchDynamicGeminiModels();
  safeCoachToast(`Synced ${models.length} current Gemini models`);
  if (typeof window.render === 'function') window.render();
  if (state.coachDrawerOpen) syncCoachDrawerDOM();
};

window.appActions = window.appActions || {};

window.appActions.toggleCoachDrawer = (e) => {
  if (e && e.stopPropagation) e.stopPropagation();
  state.coachDrawerOpen = !state.coachDrawerOpen;
  syncCoachDrawerDOM();
  if (typeof window.render === 'function') window.render();
};

window.appActions.clearCoachHistory = () => {
  state.coachHistory = [];
  syncCoachDrawerDOM();
};

window.appActions.adjustBlockWeeks = (blockIndex, delta) => {
  const blocks = Array.isArray(state.mesocycle) ? state.mesocycle : [];
  const targetBlock = blocks[blockIndex];
  if (!targetBlock) return;

  const curWeeks = Number(targetBlock.weeks || targetBlock.durationWeeks || 3);
  const nextWeeks = Math.max(1, Math.min(16, curWeeks + delta));
  targetBlock.weeks = nextWeeks;
  targetBlock.durationWeeks = nextWeeks;

  const inputEl = document.getElementById(`blockWeeksInput_${blockIndex}`);
  if (inputEl) inputEl.value = nextWeeks;

  const saveBtn = document.getElementById(`saveBlockBtn_${blockIndex}`);
  if (saveBtn) {
    saveBtn.textContent = 'Save*';
    saveBtn.classList.add('ring-2', 'ring-white');
  }
};

window.appActions.setBlockWeeksExact = (blockIndex, val) => {
  const blocks = Array.isArray(state.mesocycle) ? state.mesocycle : [];
  const targetBlock = blocks[blockIndex];
  if (!targetBlock) return;

  const nextWeeks = Math.max(1, Math.min(16, parseInt(val, 10) || 1));
  targetBlock.weeks = nextWeeks;
  targetBlock.durationWeeks = nextWeeks;

  const saveBtn = document.getElementById(`saveBlockBtn_${blockIndex}`);
  if (saveBtn) {
    saveBtn.textContent = 'Save*';
    saveBtn.classList.add('ring-2', 'ring-white');
  }
};

window.appActions.saveBlockDuration = (blockIndex) => {
  const blocks = Array.isArray(state.mesocycle) ? state.mesocycle : [];
  const targetBlock = blocks[blockIndex];
  if (!targetBlock) return;

  const inputEl = document.getElementById(`blockWeeksInput_${blockIndex}`);
  if (inputEl) {
    const nextWeeks = Math.max(1, Math.min(16, parseInt(inputEl.value, 10) || targetBlock.weeks || 3));
    targetBlock.weeks = nextWeeks;
    targetBlock.durationWeeks = nextWeeks;
  }

  // Persist to localStorage & Supabase sync if available, and recalculate timeline
  if (typeof syncMesocycleTimeline === 'function') syncMesocycleTimeline();
  if (typeof saveState === 'function') saveState();
  if (typeof saveStateToStorage === 'function') saveStateToStorage();
  localStorage.setItem('apex_state', JSON.stringify(state));

  const saveBtn = document.getElementById(`saveBlockBtn_${blockIndex}`);
  if (saveBtn) {
    saveBtn.textContent = '✓ Saved';
    saveBtn.classList.remove('ring-2', 'ring-white');
  }

  if (typeof safeCoachToast === 'function') {
    safeCoachToast(`${targetBlock.phase || 'Block'} saved (${targetBlock.weeks} weeks).`);
  }

  setTimeout(() => {
    if (typeof safeRender === 'function') safeRender();
  }, 600);
};

// ==========================================
// APEX TRAINING ENGINE - MASTER EXPORT BLOCK
// ==========================================
window.apexCore = window.apexCore || {};
window.apexCore.getExerciseLoad = typeof getExerciseLoad === 'function' 
  ? getExerciseLoad 
  : (window.apexCore.getExerciseLoad || function(exName, rawWeight, dateKey) {
      const w = Number(rawWeight) || 0;
      if (!exName) return w;
      const name = String(exName).toLowerCase();
      const bw = Number(window.state?.settings?.bodyweight || window.state?.profile?.bodyweight) || 200;
      // Hardware-aware bodyweight scaling for home gym setup (90% BW for Dips, 100% BW for Pull-Ups)
      if (/\b(dip|dips)\b/.test(name)) return Math.round(w + (bw * 0.9));
      if (/\b(pull-up|pullup|chin-up|chinup)\b/.test(name)) return Math.round(w + bw);
      return w;
    });

// Bind unified global calculators to both window and apexCore
window.getUnifiedE1RM = typeof getUnifiedE1RM === 'function' ? getUnifiedE1RM : function(w, r, rpe, ex) {
  return Number(w) || 0;
};
window.calculate1RmEquivalent = typeof calculate1RmEquivalent === 'function' ? calculate1RmEquivalent : window.getUnifiedE1RM;
window.getPct = typeof getPct === 'function' ? getPct : function(r, rpe) { return 100 - ((r + Math.max(0, 10 - rpe)) - 1) * 2.15; };

window.apexCore.getUnifiedE1RM = window.getUnifiedE1RM;
window.apexCore.calculate1RmEquivalent = window.calculate1RmEquivalent;
window.apexCore.getPct = window.getPct;

console.log("APEX Training Engine: Master Engine Block Initialized Successfully.");

// ============================================================================
// 6. HARDWARE-AWARE EQUIPMENT INVENTORY, DOUBLE PROGRESSION & AI COACH BRIDGE
// ============================================================================

window.APEX_HARDWARE_PROFILE = {
  dumbbells: { maxLoad: 90, minLoad: 5, increment: 5, unit: 'lbs' },
  cablePulley: { ratio: 0.5, increment: 2.5, notes: 'Plate-loaded 2:1 pulley ratio' },
  specialtyBars: ['Safety Squat Bar (SSB)', 'Trap Bar', 'Neutral Grip Swiss Bar', 'EZ Curl Bar'],
  stations: ['Folding Squat Rack', 'Dip Bar Station', 'Adjustable Bench']
};

/**
 * Resolves hardware profile and constraints for a specific movement
 */
function getMovementHardwareBounds(exName = '') {
  const eq = window.apexCore?.getEquipmentConfig ? window.apexCore.getEquipmentConfig() : {};
  const pairedMax = Number(eq.dumbbells?.pairedMax) || window.APEX_HARDWARE_PROFILE.dumbbells.maxLoad || 90;
  const singleMax = Number(eq.dumbbells?.singleHandleMax) || 185;
  const dbStep = Number(eq.dumbbells?.increment) || 5;
  const cableStep = Number(eq.cable?.increment) || 2.5;

  const name = String(exName).toLowerCase();
  const isDB = /\b(db|dumbbell|dumbbells|hammer curl|incline curl|lateral raise|lu raise)\b/.test(name);
  const isHeavyHandle = /\b(row|one arm|single arm|suitcase|shrug|split squat|lunge)\b/.test(name);
  const isCable = /\b(cable|pulley|pushdown|tricep extension|lat pulldown|pull down|face pull)\b/.test(name);
  const isDip = /\b(dip|dips)\b/.test(name);

  return {
    isDB,
    isCable,
    isDip,
    maxLoad: isDB ? (isHeavyHandle ? Math.max(pairedMax, singleMax) : pairedMax) : Infinity,
    step: isDB ? dbStep : (isCable ? cableStep : 5)
  };
}

/**
 * Historical Lookback Double Progression Engine
 * Respects existing Exercise Catalog / Phase Builder rep ranges (`repRangeStr`).
 * Locks weight until all logged sets clear the rep ceiling, or pivots at the 90lb DB cap.
 */
function evaluateDoubleProgression(exName, repRangeStr = '8-12', fallbackWeight = 0) {
  const bounds = getMovementHardwareBounds(exName);

  // 1. Parse the active Phase / Library rep bracket (e.g. "8-12" or "10-15r")
  const cleanStr = String(repRangeStr || '8-12').replace(/[^0-9-]/g, '');
  const parts = cleanStr.split('-').map(Number).filter(Boolean);
  const repFloor = parts[0] || 8;
  const repCeiling = parts[1] || parts[0] || 12;

  // 2. Scan Deload-safe workout history via getLiftHistory
  let lastSessionSets = null;
  if (typeof window.apexCore?.getLiftHistory === 'function') {
    const hist = window.apexCore.getLiftHistory(exName, false, [], true);
    const valid = (hist || []).find(h => Array.isArray(h.sets) && h.sets.some(s => s && s.done && Number(s.actualReps) > 0));
    if (valid) {
      lastSessionSets = valid.sets.filter(s => s && s.done && Number(s.actualReps) > 0);
    }
  }

  if (!lastSessionSets) {
    return {
      load: fallbackWeight,
      repTarget: `${repFloor}-${repCeiling}`,
      status: 'BASELINE',
      coachingCue: 'Establish baseline working load within target bracket.'
    };
  }

  // 3. Evaluate previous working load & whether all sets cleared the rep ceiling
  const lastLoad = Math.max(...lastSessionSets.map(s => Number(s.actualWeight) || 0));
  const allClearedCeiling = lastSessionSets.every(
    s => (Number(s.actualReps) || 0) >= repCeiling && (Number(s.actualRpe) || 10) <= 9.5
  );

  if (allClearedCeiling) {
    const proposedLoad = lastLoad + bounds.step;

    // Hardware Cap Check: Dynamic Dumbbell Ceiling from Gym Inventory
    if (bounds.isDB && proposedLoad > bounds.maxLoad) {
      const expandedFloor = repFloor + 2;
      const expandedCeiling = repCeiling + 3;
      return {
        load: bounds.maxLoad,
        repTarget: `${expandedFloor}-${expandedCeiling}`,
        status: 'HARDWARE_CAP_PIVOT',
        coachingCue: `${bounds.maxLoad}lb DB ceiling reached. Locking at ${bounds.maxLoad} lbs and shifting bracket to ${expandedFloor}-${expandedCeiling} reps (or pause/tempo density).`
      };
    }

    return {
      load: proposedLoad,
      repTarget: `${repFloor}-${repCeiling}`,
      status: 'LOAD_INCREASE',
      coachingCue: `Cleared ${repCeiling} reps across all sets last session. Bump load +${bounds.step} lbs and build from ${repFloor} reps.`
    };
  }

  // 4. Default Double Progression Hold: Keep load locked until ceiling is cleared
  return {
    load: lastLoad || fallbackWeight,
    repTarget: `${repFloor}-${repCeiling}`,
    status: 'HOLD_LOAD_BUILD_REPS',
    coachingCue: `Hold at ${lastLoad} lbs until all sets hit ${repCeiling} reps.`
  };
}

/**
 * Generates the Hardware & Progression Context Prompt for the AI Coach
 */
function getHardwareCoachContext() {
  const eq = window.apexCore?.getEquipmentConfig ? window.apexCore.getEquipmentConfig() : {};
  const pairedMax = eq.dumbbells?.pairedMax ?? 90;
  const singleMax = eq.dumbbells?.singleHandleMax ?? 185;
  const ratio = Number(eq.cable?.ratio) === 0.5 ? '2:1 mechanical ratio (effective resistance is 50% of loaded plate weight)' : '1:1 ratio';
  const barsList = Object.entries(eq.bars || {}).map(([k, v]) => `${k} (${v}lb)`).join(', ');

  return [
    `[HOME GYM HARDWARE & PROGRESSION CONSTRAINTS]`,
    `- Paired Dumbbells: Capped at ${pairedMax} lbs max per hand for bilateral presses/flyes/curls.`,
    `- Heavy Loadable Single Dumbbell Handle: Capped at ${singleMax} lbs for DB Rows, Shrugs, Carries, and Single-Arm work.`,
    `- Cable Pulley System: Plate-loaded with a ${ratio}.`,
    `- Owned Bars: ${barsList}.`,
    `- Progression Logic: Double Progression is active. Hold working weight constant across sessions until the top of the assigned rep range is hit on all sets.`
  ].join('\n');
}

// Bind to global and apexCore namespaces
window.apexCore = window.apexCore || {};
window.apexCore.hardwareProfile = window.APEX_HARDWARE_PROFILE;
window.apexCore.getMovementHardwareBounds = getMovementHardwareBounds;
window.apexCore.evaluateDoubleProgression = evaluateDoubleProgression;
window.apexCore.getHardwareCoachContext = getHardwareCoachContext;

window.getMovementHardwareBounds = getMovementHardwareBounds;
window.evaluateDoubleProgression = evaluateDoubleProgression;
window.getHardwareCoachContext = getHardwareCoachContext;

// ==========================================
// SVG PATH SANITIZER & MOBILE CLICK GUARD
// ==========================================
window.sanitizeSvgPath = function(pathStr) {
  if (!pathStr || typeof pathStr !== 'string') return 'M0 0H24V24H0z';
  // Check if string contains NaN or invalid number tokens
  if (pathStr.includes('NaN') || pathStr.includes('undefined')) {
    return 'M0 0H24V24H0z';
  }
  return pathStr;
};
window.getApexCoachConfig = typeof getApexCoachConfig === 'function' ? getApexCoachConfig : window.getApexCoachConfig;
window.renderApexCoachSettingsCard = typeof renderApexCoachSettingsCard === 'function' ? renderApexCoachSettingsCard : window.renderApexCoachSettingsCard;
window.syncCoachDrawerDOM = typeof syncCoachDrawerDOM === 'function' ? syncCoachDrawerDOM : window.syncCoachDrawerDOM;
