// ============================================================================
// APEX TRAINING ENGINE - ADAPTIVE INTELLIGENCE SUITE
// Load in index.html right after bp-vitals.js: <script src="apex-intelligence.js"></script>
// Modules:
//   1. Personal "What Works For Me" Fingerprint (Scheme & Rep-Zone ROI)
//   2. Mid-Session 1-Tap "Cascade Remaining Sets" + Undo
//   3. Joint & Tendon Early Warning Radar + Lowest-Joint-Stress Swaps
//   4. 1-Tap "Session Rescue" (20m Express / Low-Axial Back-Safe + Undo)
//   5. Whole-System Fatigue Radar (Vitals BP/HR + Deficit + ACWR/Readiness)
//   6. Block-vs-Block "Ghost Overlay" (Current Block vs Best Past Block)
// ============================================================================

(function() {
  if (window._apexIntelligenceLoaded) return;
  window._apexIntelligenceLoaded = true;

  const ic = (name, cls = 'w-3.5 h-3.5') => (typeof window.apexIcon === 'function' ? window.apexIcon(name, cls) : '');
  const showToast = (msg) => (typeof window.apexCore?.showToast === 'function' ? window.apexCore.showToast(msg) : console.log(msg));
  const persist = () => (typeof window.persist === 'function' ? window.persist() : null);
  const roundLoad = (v) => (typeof window.apexCore?.roundLoad === 'function' ? window.apexCore.roundLoad(v) : Math.round(Number(v) / 5) * 5);

  function triggerSync() {
    const h = window.apexActionHelpers || {};
    if (typeof h.triggerCloudSync === 'function') h.triggerCloudSync(1500);
    else if (typeof window.pushToCloud === 'function') window.pushToCloud(false);
  }

  function haptic(ms = 25) {
    const h = window.apexActionHelpers || {};
    if (typeof h.triggerHaptic === 'function') h.triggerHaptic(ms);
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getPctSafe(reps, rpe) {
    if (typeof window.apexCore?.getPct === 'function') return window.apexCore.getPct(reps, rpe);
    const r = Math.max(1, Number(reps) || 5);
    const e = Math.min(10, Math.max(5.5, Number(rpe) || 8));
    return Math.max(40, Math.round((100 - ((r - 1) + (10 - e)) * 2.15) * 10) / 10);
  }

  function getUnifiedE1Safe(w, r, rpe, exName, dateKey, mods) {
    if (typeof window.getUnifiedE1RM === 'function') return window.getUnifiedE1RM(w, r, rpe, exName, dateKey, mods);
    const weight = Number(w) || 0;
    const reps = Number(r) || 0;
    if (weight <= 0 || reps <= 0) return 0;
    const pct = getPctSafe(reps, rpe);
    return pct > 0 ? Math.round(weight / (pct / 100)) : 0;
  }

  function inferPattern(exName = '', cat = '') {
    const c = String(cat || '').trim();
    if (c && ['Horizontal Push', 'Vertical Push', 'Horizontal Pull', 'Vertical Pull', 'Knee Dominant', 'Hip Dominant', 'Isolation', 'Core'].includes(c)) {
      return c;
    }
    const n = String(exName || '').toLowerCase();
    if (/squat|lunge|leg ext/.test(n)) return 'Knee Dominant';
    if (/deadlift|rdl|sldl|hip thrust|leg curl|pull through/.test(n)) return 'Hip Dominant';
    if (/bench|floor press|spoto|larsen|push up|jm press/.test(n)) return 'Horizontal Push';
    if (/military|overhead|ohp|dip|landmine/.test(n)) return 'Vertical Push';
    if (/row|face pull/.test(n)) return 'Horizontal Pull';
    if (/pull up|chin|pull down|pulldown|shrug|upright/.test(n)) return 'Vertical Pull';
    if (/plank|ab wheel|leg raise|pallof|carry/.test(n)) return 'Core';
    return 'Isolation';
  }

  // ==========================================================================
  // 2. MID-SESSION 1-TAP "CASCADE REMAINING SETS" + UNDO
  // ==========================================================================
  function computeCascadeSuggestion(ex) {
    if (!ex || !Array.isArray(ex.sets) || ex.sets.length < 2) return null;
    if (ex.liveAnchorSync || ex._cascadeDismissed) return null;
    const doneIndices = [];
    const openIndices = [];
    ex.sets.forEach((s, idx) => {
      if (!s) return;
      if (s.done) doneIndices.push(idx);
      else openIndices.push(idx);
    });
    if (!doneIndices.length || !openIndices.length) return null;

    const lastDone = ex.sets[doneIndices[doneIndices.length - 1]];
    const w = Number(lastDone.actualWeight) || 0;
    const r = Number(lastDone.actualReps) || 0;
    const actualRpe = Number(lastDone.actualRpe) || 0;
    const targetRpe = Number(lastDone.targetRpe) || 0;
    if (w <= 0 || r < 1 || r > 15 || actualRpe < 5.5) return null;

    const rpeDrift = targetRpe > 0 ? Math.round((actualRpe - targetRpe) * 10) / 10 : 0;
    const mods = Array.isArray(ex.modifiers) ? ex.modifiers : [];
    const liveE1 = getUnifiedE1Safe(w, r, actualRpe, ex.exercise, window.state?.activeWorkoutDateKey, mods);
    if (liveE1 <= 0) return null;

    const nextOpen = ex.sets[openIndices[0]];
    const nextReps = parseInt(String(nextOpen.actualReps || nextOpen.targetReps || r), 10) || r;
    const nextRpe = Number(nextOpen.targetRpe || nextOpen.actualRpe) || 8.0;
    const nextCurLoad = Number(nextOpen.actualWeight || nextOpen.targetLoad) || 0;
    if (nextCurLoad <= 0) return null;

    const targetNextLoad = Math.max(5, roundLoad(liveE1 * (getPctSafe(nextReps, nextRpe) / 100)));
    const delta = targetNextLoad - nextCurLoad;
    const pctShift = nextCurLoad > 0 ? Math.round(((targetNextLoad - nextCurLoad) / nextCurLoad) * 1000) / 10 : 0;

    if (Math.abs(rpeDrift) < 1.0 && Math.abs(pctShift) < 3.5) return null;
    if (Math.abs(delta) < 2.5) return null;

    return {
      liveE1,
      rpeDrift,
      pctShift,
      delta,
      openCount: openIndices.length,
      previewNextLoad: targetNextLoad,
      fromSetNum: doneIndices[doneIndices.length - 1] + 1
    };
  }

  function renderCascadeBanner(exIdx) {
    try {
      const state = window.state || {};
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return '';

      if (ex._cascadeUndoSnapshot) {
        return `
          <div class="bg-input/80 border border-sub px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[10px] font-mono">
            <span class="text-slate-300">Cascaded remaining sets (${ex._cascadeLastSummary || 'updated'})</span>
            <button type="button" onclick="appActions.undoCascadeSets(${exIdx})" class="px-2 py-0.5 rounded-lg bg-card-sub border border-sub text-amber-300 font-bold tactile shrink-0">
              ${ic('undo', 'w-3 h-3')} Undo
            </button>
          </div>
        `;
      }

      const sug = computeCascadeSuggestion(ex);
      if (!sug) return '';
      const sign = sug.delta > 0 ? '+' : '';
      return `
        <div class="bg-blue-950/50 border border-accent/60 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          <div class="min-w-0">
            <div class="text-white font-bold flex items-center gap-1">
              ${ic('bolt', 'w-3 h-3 text-accent')}
              <span>S${sug.fromSetNum} Live Cascade (${sug.rpeDrift !== 0 ? `RPE ${sug.rpeDrift > 0 ? '+' : ''}${sug.rpeDrift}` : `${sug.pctShift > 0 ? '+' : ''}${sug.pctShift}%`})</span>
            </div>
            <div class="text-slate-300">Live e1RM: <b class="text-accent">${sug.liveE1} lbs</b> → Next set <b>${sug.previewNextLoad} lbs</b> (${sign}${sug.delta} lbs)</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="appActions.cascadeRemainingSets(${exIdx})" class="px-2.5 py-1 rounded-lg bg-accent text-black font-black text-[10px] tactile shadow">
              Cascade ${sug.openCount} Set${sug.openCount === 1 ? '' : 's'}
            </button>
            <button type="button" onclick="appActions.dismissCascadeBanner(${exIdx})" class="px-1.5 py-1 rounded-lg bg-input text-slate-400 hover:text-white text-[10px] tactile">✕</button>
          </div>
        </div>
      `;
    } catch (err) {
      console.error('renderCascadeBanner error:', err);
      return '';
    }
  }

  // ==========================================================================
  // 3. JOINT & TENDON EARLY WARNING RADAR
  // ==========================================================================
  function analyzeJointRadar() {
    const state = window.state || {};
    const dayLogs = state.dayLogs || {};
    const cutoff = Date.now() - (45 * 86400000);
    const byPattern = {};
    const variantScores = {};

    const dates = Object.keys(dayLogs).sort().reverse();
    dates.forEach(dKey => {
      const ts = new Date(`${dKey}T12:00:00`).getTime();
      if (Number.isNaN(ts) || ts < cutoff) return;
      const exList = dayLogs[dKey]?.workout?.exercises;
      if (!Array.isArray(exList)) return;
      exList.forEach(ex => {
        if (!ex || !ex.exercise) return;
        const jScore = Number(ex.jointDiscomfort);
        if (!Number.isFinite(jScore)) return;
        const pat = inferPattern(ex.exercise, ex.category);
        if (!byPattern[pat]) byPattern[pat] = [];
        byPattern[pat].push({ date: dKey, score: jScore, ex: ex.exercise, mods: ex.modifiers || [] });

        const vKey = `${ex.exercise}${Array.isArray(ex.modifiers) && ex.modifiers.length ? ` [${ex.modifiers.join(', ')}]` : ''}`;
        if (!variantScores[pat]) variantScores[pat] = {};
        if (!variantScores[pat][vKey]) variantScores[pat][vKey] = { ex: ex.exercise, mods: ex.modifiers || [], sum: 0, n: 0 };
        variantScores[pat][vKey].sum += jScore;
        variantScores[pat][vKey].n += 1;
      });
    });

    const alerts = [];
    Object.keys(byPattern).forEach(pat => {
      const recent = byPattern[pat].slice(0, 3);
      if (recent.length < 2) return;
      const avg = recent.reduce((s, x) => s + x.score, 0) / recent.length;
      const highStreak = recent.slice(0, 2).every(x => x.score >= 2);
      if (avg >= 1.4 || highStreak) {
        let safest = null;
        const vMap = variantScores[pat] || {};
        Object.keys(vMap).forEach(vk => {
          const item = vMap[vk];
          const vAvg = item.sum / item.n;
          if (!safest || vAvg < safest.avg) {
            safest = { label: vk, ex: item.ex, mods: item.mods, avg: Math.round(vAvg * 10) / 10, n: item.n };
          }
        });
        alerts.push({
          pattern: pat,
          avg: Math.round(avg * 10) / 10,
          sessions: recent.length,
          latestEx: recent[0].ex,
          safest: (safest && safest.avg < avg) ? safest : null
        });
      }
    });
    return alerts.sort((a, b) => b.avg - a.avg);
  }

  // ==========================================================================
  // 4. 1-TAP "SESSION RESCUE" BAR (STAGING SCREEN)
  // ==========================================================================
  const LOW_AXIAL_SWAPS = {
    'Squat': { ex: 'Belt Squat', mods: [] },
    'Front Squat': { ex: 'Bulgarian Split Squat', mods: ['Dumbbell'] },
    'Deadlift (conv)': { ex: 'Hip Thrust', mods: ['Barbell'] },
    'Deadlift (sumo)': { ex: 'Hip Thrust', mods: ['Barbell'] },
    'SLDL': { ex: 'Leg Curls', mods: ['Cable'] },
    'Pendlay Row': { ex: 'Chest Supported Row', mods: ['Dumbbell'] },
    'Row': { ex: 'Chest Supported Row', mods: ['Dumbbell'] },
    'Standing Military': { ex: 'Seated Military', mods: ['Dumbbell'] }
  };

  function renderSessionRescueBar() {
    try {
      const state = window.state || {};
      const slots = Array.isArray(state.stagedSlots) ? state.stagedSlots : [];
      const hasUndo = Boolean(state._sessionRescueUndo);
      const jointAlerts = analyzeJointRadar();
      const stagedPatterns = new Set(slots.map(s => inferPattern(s.exercise, s.category)));
      const matchingAlert = jointAlerts.find(a => stagedPatterns.has(a.pattern)) || null;

      if (!slots.length && !hasUndo) return '';

      return `
        <div class="bg-card-sub p-2.5 rounded-2xl border border-sub space-y-2 font-mono text-[10px] shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <span class="inline-flex items-center gap-1 text-slate-300 font-bold uppercase text-[9.5px]">
              ${ic('bolt', 'w-3 h-3 text-accent')} Session Rescue
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              ${slots.length ? `
                <button type="button" onclick="appActions.rescueSession('express20')" class="px-2.5 py-1 rounded-lg bg-input hover:bg-blue-600/20 border border-sub text-slate-200 font-bold text-[10px] tactile">
                  20m Express
                </button>
                <button type="button" onclick="appActions.rescueSession('low_axial')" class="px-2.5 py-1 rounded-lg bg-input hover:bg-blue-600/20 border border-sub text-slate-200 font-bold text-[10px] tactile">
                  Low-Axial / Back-Safe
                </button>
              ` : ''}
              ${hasUndo ? `
                <button type="button" onclick="appActions.undoSessionRescue()" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/50 border border-amber-600/60 text-amber-300 font-bold text-[10px] tactile">
                  ${ic('undo', 'w-3 h-3')} Undo
                </button>
              ` : ''}
            </div>
          </div>
          ${matchingAlert ? `
            <div class="px-2.5 py-1.5 rounded-xl border sem-danger flex flex-wrap items-center justify-between gap-2 text-[9.5px]">
              <span>
                ${ic('shieldAlert', 'w-3 h-3 mr-1')}<b>Joint Radar:</b> ${escHtml(matchingAlert.pattern)} avg <b>${matchingAlert.avg}/3</b> over last ${matchingAlert.sessions} logs${matchingAlert.safest ? ` • Lowest stress: <b>${escHtml(matchingAlert.safest.label)}</b> (${matchingAlert.safest.avg}/3)` : ''}
              </span>
              ${matchingAlert.safest ? `
                <button type="button" onclick="appActions.applyJointSafeStagingSwap('${escHtml(matchingAlert.pattern)}')" class="px-2 py-0.5 rounded-lg bg-accent text-black font-bold text-[9.5px] tactile shrink-0">
                  Swap to Safest
                </button>
              ` : ''}
            </div>
          ` : ''}
        </div>
      `;
    } catch (err) {
      console.error('renderSessionRescueBar error:', err);
      return '';
    }
  }

  // ==========================================================================
  // 5. WHOLE-SYSTEM FATIGUE RADAR (VITALS + DEFICIT + ACWR/READINESS)
  // ==========================================================================
  function renderWholeSystemFatigueRadar() {
    try {
      const state = window.state || {};
      const core = window.apexCore || {};
      const now = Date.now();
      const flags = [];
      let riskPoints = 0;

      // A. Vitals (BP & Resting HR drift from bpLogs)
      const bpLogs = Array.isArray(state.bpLogs) ? state.bpLogs.slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)) : [];
      const bp7 = bpLogs.filter(e => (e.ts || 0) >= now - 7 * 86400000);
      const bp30 = bpLogs.filter(e => (e.ts || 0) >= now - 30 * 86400000);
      let vitalsSummary = bpLogs.length
        ? `Latest: ${bpLogs[0].sys}/${bpLogs[0].dia}${bpLogs[0].hr ? ` • ${bpLogs[0].hr} bpm` : ''} (${bpLogs[0].date})`
        : 'No BP/HR baseline yet';
      if (bp7.length >= 1 && bp30.length >= 2) {
        const avgSys7 = Math.round(bp7.reduce((s, e) => s + (Number(e.sys) || 0), 0) / bp7.length);
        const avgSys30 = Math.round(bp30.reduce((s, e) => s + (Number(e.sys) || 0), 0) / bp30.length);
        const sysDelta = avgSys7 - avgSys30;
        const hr7List = bp7.map(e => Number(e.hr)).filter(v => v > 0);
        const hr30List = bp30.map(e => Number(e.hr)).filter(v => v > 0);
        const hrDelta = (hr7List.length && hr30List.length)
          ? Math.round((hr7List.reduce((a, b) => a + b, 0) / hr7List.length) - (hr30List.reduce((a, b) => a + b, 0) / hr30List.length))
          : 0;
        vitalsSummary = `7d SYS ${avgSys7} (${sysDelta >= 0 ? '+' : ''}${sysDelta})${hr7List.length ? ` • HR ${hrDelta >= 0 ? '+' : ''}${hrDelta} bpm` : ''}`;
        if (sysDelta >= 8 || hrDelta >= 5) {
          riskPoints += 2;
          flags.push(`Vitals elevated vs 30d baseline (${vitalsSummary})`);
        } else if (sysDelta >= 5 || hrDelta >= 3) {
          riskPoints += 1;
          flags.push(`Mild vitals drift (${vitalsSummary})`);
        }
      }

      // B. Nutrition / Energy Deficit
      const calMod = typeof core.getCalorieAwareVolumeMultiplier === 'function' ? core.getCalorieAwareVolumeMultiplier() : null;
      let energySummary = calMod ? `${calMod.state} (${Math.round((calMod.factor || 1) * 100)}% vol)` : 'Maintenance';
      if (calMod && calMod.factor < 0.88) {
        riskPoints += 2;
        flags.push(`Aggressive calorie deficit compressing recovery (${energySummary})`);
      } else if (calMod && calMod.factor < 0.96) {
        riskPoints += 1;
        flags.push(`Moderate deficit active (${energySummary})`);
      }

      // C. Training Strain (ACWR + Rolling Readiness)
      const acwr = typeof core.computeAcwrMetrics === 'function' ? core.computeAcwrMetrics() : null;
      const todayKey = new Date().toISOString().slice(0, 10);
      const rdy = typeof core.getRollingReadiness === 'function' ? core.getRollingReadiness(todayKey, 3) : 80;
      const strainSummary = `Readiness ${rdy}%${acwr?.ready ? ` • ACWR ${acwr.ratio.toFixed(2)}x` : ''}`;
      if (rdy < 65 || (acwr?.ready && acwr.ratio >= 1.45)) {
        riskPoints += 2;
        flags.push(`High training strain (${strainSummary})`);
      } else if (rdy < 75 || (acwr?.ready && acwr.ratio >= 1.25)) {
        riskPoints += 1;
        flags.push(`Elevated training fatigue (${strainSummary})`);
      }

      // D. Joint Radar
      const jointAlerts = analyzeJointRadar();
      if (jointAlerts.length) {
        riskPoints += 1;
        flags.push(`Joint radar active on ${jointAlerts.map(a => `${a.pattern} (${a.avg}/3)`).join(', ')}`);
      }

      const verdict = riskPoints >= 4
        ? { label: 'Pivot / Deload Recommended', cls: 'sem-danger' }
        : (riskPoints >= 2
          ? { label: 'Autoregulate / Watch', cls: 'sem-warn' }
          : { label: 'Green — Push Training', cls: 'sem-ok' });

      return `
        <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sub pb-2">
            <div>
              <div class="flex items-center gap-1.5 text-[10px] text-accent font-bold uppercase">
                ${ic('shieldAlert', 'w-3.5 h-3.5')} Whole-System Fatigue &amp; Joint Radar
              </div>
              <div class="text-[9px] text-slate-400">Cross-checks Vitals (BP/HR) + Energy Balance + Strain + Joint Stress</div>
            </div>
            <span class="px-2.5 py-1 rounded-xl border text-[10px] font-bold ${verdict.cls}">${verdict.label}</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            <div class="bg-input p-2.5 rounded-xl border border-sub">
              <div class="text-[9px] text-slate-400 uppercase font-bold">Vitals Drift</div>
              <div class="text-white font-bold mt-0.5">${escHtml(vitalsSummary)}</div>
            </div>
            <div class="bg-input p-2.5 rounded-xl border border-sub">
              <div class="text-[9px] text-slate-400 uppercase font-bold">Energy Balance</div>
              <div class="text-white font-bold mt-0.5">${escHtml(energySummary)}</div>
            </div>
            <div class="bg-input p-2.5 rounded-xl border border-sub">
              <div class="text-[9px] text-slate-400 uppercase font-bold">Training Strain</div>
              <div class="text-white font-bold mt-0.5">${escHtml(strainSummary)}</div>
            </div>
          </div>

          ${flags.length ? `
            <div class="space-y-1 bg-input/60 p-2.5 rounded-xl border border-sub/70 text-[10px] text-slate-200">
              ${flags.map(f => `<div class="flex items-start gap-1.5"><span class="text-accent">•</span><span>${escHtml(f)}</span></div>`).join('')}
            </div>
          ` : `<div class="text-[10px] text-slate-400">All systemic recovery channels (vitals, energy balance, strain, joints) are in optimal bounds.</div>`}

          ${jointAlerts.length ? `
            <div class="pt-2 border-t border-sub/60 space-y-1.5">
              <div class="text-[9.5px] sem-text-danger font-bold uppercase flex items-center gap-1">${ic('shieldAlert', 'w-3 h-3')} Joint &amp; Tendon Early Warning (${jointAlerts.length})</div>
              ${jointAlerts.map(a => `
                <div class="p-2 bg-input rounded-xl border border-sub flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <div class="flex items-center flex-wrap gap-1.5">
                    <b class="text-white">${escHtml(a.pattern)}</b>
                    <span class="px-1.5 py-0.5 rounded border sem-danger font-bold text-[9.5px]">${a.avg}/3 avg</span>
                    <span class="text-slate-400">(${a.sessions} recent)</span>
                  </div>
                  <div class="text-slate-300">
                    ${a.safest ? `Lowest stress: <b class="text-accent">${escHtml(a.safest.label)}</b> (${a.safest.avg}/3)` : 'Consider 1-wk BFR or Low-Axial swap'}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } catch (err) {
      console.error('renderWholeSystemFatigueRadar error:', err);
      return '';
    }
  }

  // ==========================================================================
  // 1. PERSONAL "WHAT WORKS FOR ME" FINGERPRINT (SCHEME & REP-ZONE ROI)
  // ==========================================================================
  function renderWhatWorksFingerprint() {
    try {
      const state = window.state || {};
      const core = window.apexCore || {};
      const dayLogs = state.dayLogs || {};
      const dates = Object.keys(dayLogs).sort();
      let doneCount = 0;
      let lastDoneKey = '';
      for (let i = 0; i < dates.length; i++) {
        const k = dates[i];
        if (dayLogs[k]?.workout?.done) {
          doneCount++;
          lastDoneKey = k;
        }
      }
      const cacheKey = `${dates.length}|${doneCount}|${lastDoneKey}|${Object.keys(state.e1rms || {}).length}`;
      if (renderWhatWorksFingerprint._cacheKey === cacheKey && typeof renderWhatWorksFingerprint._cacheHtml === 'string') {
        return renderWhatWorksFingerprint._cacheHtml;
      }

      const lastE1ByVariant = {};
      const schemeStats = {};
      const zoneStats = {
        '1-2r': { gain: 0, n: 0, jSum: 0, jN: 0 },
        '3-5r': { gain: 0, n: 0, jSum: 0, jN: 0 },
        '6-8r': { gain: 0, n: 0, jSum: 0, jN: 0 },
        '9-12r': { gain: 0, n: 0, jSum: 0, jN: 0 },
        '13+r': { gain: 0, n: 0, jSum: 0, jN: 0 }
      };

      const zoneOf = (r) => {
        if (r <= 2) return '1-2r';
        if (r <= 5) return '3-5r';
        if (r <= 8) return '6-8r';
        if (r <= 12) return '9-12r';
        return '13+r';
      };

      dates.forEach(dKey => {
        const wk = dayLogs[dKey]?.workout;
        if (!wk || !wk.done || wk.isDeload || wk.isRecovery || !Array.isArray(wk.exercises)) return;
        wk.exercises.forEach(ex => {
          if (!ex || !ex.exercise || !Array.isArray(ex.sets)) return;
          const mods = Array.isArray(ex.modifiers) ? ex.modifiers : [];
          const vKey = `${ex.exercise}|${mods.slice().sort().join('+')}`;
          const scheme = typeof core.normalizeSchemeName === 'function' ? core.normalizeSchemeName(ex.scheme || 'Straight Sets') : (ex.scheme || 'Straight Sets');

          let bestE1 = 0;
          let bestReps = 0;
          ex.sets.forEach(s => {
            if (!s || !s.done) return;
            const w = Number(s.actualWeight) || 0;
            const r = Number(s.actualReps) || 0;
            const rpe = Number(s.actualRpe) || 8.0;
            if (w <= 0 || r < 1 || r > 15 || rpe < 6.5) return;
            const e1 = getUnifiedE1Safe(w, r, rpe, ex.exercise, dKey, mods);
            if (e1 > bestE1) { bestE1 = e1; bestReps = r; }
          });

          if (bestE1 <= 0) return;
          const prevE1 = lastE1ByVariant[vKey];
          lastE1ByVariant[vKey] = bestE1;
          if (!prevE1 || prevE1 <= 0) return;

          // Cap single-session noise to +/- 12%
          const pctDelta = Math.max(-12, Math.min(12, ((bestE1 - prevE1) / prevE1) * 100));
          const jScore = Number(ex.jointDiscomfort);

          if (!schemeStats[scheme]) schemeStats[scheme] = { gain: 0, n: 0, jSum: 0, jN: 0 };
          schemeStats[scheme].gain += pctDelta;
          schemeStats[scheme].n += 1;
          if (Number.isFinite(jScore)) { schemeStats[scheme].jSum += jScore; schemeStats[scheme].jN += 1; }

          const z = zoneOf(bestReps);
          zoneStats[z].gain += pctDelta;
          zoneStats[z].n += 1;
          if (Number.isFinite(jScore)) { zoneStats[z].jSum += jScore; zoneStats[z].jN += 1; }
        });
      });

      const rankedSchemes = Object.keys(schemeStats)
        .map(name => {
          const st = schemeStats[name];
          return {
            name,
            n: st.n,
            avgPct: Math.round((st.gain / st.n) * 100) / 100,
            avgJoint: st.jN ? Math.round((st.jSum / st.jN) * 10) / 10 : null
          };
        })
        .filter(x => x.n >= 2)
        .sort((a, b) => b.avgPct - a.avgPct)
        .slice(0, 6);

      const rankedZones = Object.keys(zoneStats)
        .map(z => {
          const st = zoneStats[z];
          return {
            zone: z,
            n: st.n,
            avgPct: st.n ? Math.round((st.gain / st.n) * 100) / 100 : 0,
            avgJoint: st.jN ? Math.round((st.jSum / st.jN) * 10) / 10 : null
          };
        })
        .filter(x => x.n >= 2)
        .sort((a, b) => b.avgPct - a.avgPct);

      const outHtml = `
        <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 text-xs font-mono shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sub pb-2">
            <div>
              <div class="flex items-center gap-1.5 text-[10px] text-accent font-bold uppercase">
                ${ic('target', 'w-3.5 h-3.5')} Personal "What Works For Me" Fingerprint
              </div>
              <div class="text-[9px] text-slate-400">Your historical session-to-session e1RM progression &amp; joint cost by protocol &amp; rep zone</div>
            </div>
          </div>

          ${rankedSchemes.length ? `
            <div class="space-y-1.5">
              <div class="text-[9.5px] text-slate-400 uppercase font-bold">Top Protocols (min 2 paired sessions)</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                ${rankedSchemes.map(item => `
                  <div class="bg-input px-2.5 py-2 rounded-xl border border-sub flex items-center justify-between gap-2 text-[10px]">
                    <div class="min-w-0">
                      <div class="font-bold text-white truncate">${escHtml(item.name)}</div>
                      <div class="text-[9px] text-slate-400">n=${item.n}${item.avgJoint !== null ? ` • Joint ${item.avgJoint}/3` : ''}</div>
                    </div>
                    <span class="shrink-0 font-black ${item.avgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                      ${item.avgPct >= 0 ? '+' : ''}${item.avgPct.toFixed(2)}%/sess
                    </span>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : `<div class="text-[10px] text-slate-400">Log 2+ sessions of any protocol to unlock your Personal Response Fingerprint.</div>`}

          ${rankedZones.length ? `
            <div class="space-y-1.5 pt-1 border-t border-sub/50">
              <div class="text-[9.5px] text-slate-400 uppercase font-bold">Sweet-Spot Rep Zones</div>
              <div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-center">
                ${rankedZones.map(z => `
                  <div class="bg-input p-2 rounded-xl border border-sub">
                    <div class="text-[10px] font-black text-white">${z.zone}</div>
                    <div class="text-[10px] font-bold mt-0.5 ${z.avgPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${z.avgPct >= 0 ? '+' : ''}${z.avgPct.toFixed(2)}%</div>
                    <div class="text-[8.5px] text-slate-500">n=${z.n}${z.avgJoint !== null ? ` • J:${z.avgJoint}` : ''}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
      renderWhatWorksFingerprint._cacheKey = cacheKey;
      renderWhatWorksFingerprint._cacheHtml = outHtml;
      return outHtml;
    } catch (err) {
      console.error('renderWhatWorksFingerprint error:', err);
      return '';
    }
  }

  // ==========================================================================
  // 6. BLOCK-VS-BLOCK "GHOST OVERLAY" (ANALYTICS -> LIFTS)
  // ==========================================================================
  function renderBlockGhostOverlay(selectedVariant, rawLiftHistory) {
    try {
      if (!Array.isArray(rawLiftHistory) || rawLiftHistory.length < 4) return '';
      const valid = rawLiftHistory
        .filter(h => h && h.date && (h.diagnosticE1 || h.topE1) > 0)
        .map(h => ({
          date: h.date,
          ts: new Date(`${h.date}T12:00:00`).getTime(),
          e1: Number(h.diagnosticE1 || h.topE1) || 0
        }))
        .filter(h => !Number.isNaN(h.ts) && h.e1 > 0)
        .sort((a, b) => a.ts - b.ts);

      if (valid.length < 4) return '';

      // Group chronological sessions into 28-day block windows working backward from latest
      const latestTs = valid[valid.length - 1].ts;
      const curStart = latestTs - (27 * 86400000);
      const curBlockPts = valid.filter(p => p.ts >= curStart);
      const olderPts = valid.filter(p => p.ts < curStart);
      if (curBlockPts.length < 2 || olderPts.length < 2) return '';

      // Bucket older points into 28-day historical blocks anchored to actual session clusters
      const histBlocks = [];
      let remaining = olderPts.slice();
      for (let b = 0; b < 6 && remaining.length >= 2; b++) {
        const bEnd = remaining[remaining.length - 1].ts;
        const bStart = bEnd - (27 * 86400000);
        const pts = remaining.filter(p => p.ts >= bStart && p.ts <= bEnd);
        if (pts.length >= 2) {
          const peak = Math.max(...pts.map(p => p.e1));
          histBlocks.push({ pts, peak, label: pts[0].date.slice(0, 7) });
        }
        remaining = remaining.filter(p => p.ts < bStart);
      }
      if (!histBlocks.length) return '';
      histBlocks.sort((a, b) => b.peak - a.peak);
      const bestPast = histBlocks[0];

      const bucketByWeek = (pts) => {
        const startTs = pts[0].ts;
        const wk = [null, null, null, null];
        pts.forEach(p => {
          const idx = Math.min(3, Math.max(0, Math.floor((p.ts - startTs) / (7 * 86400000))));
          wk[idx] = Math.max(wk[idx] || 0, p.e1);
        });
        return wk;
      };

      const curWk = bucketByWeek(curBlockPts);
      const pastWk = bucketByWeek(bestPast.pts);
      const curCoords = curWk.map((v, i) => (v ? { i, v } : null)).filter(Boolean);
      const pastCoords = pastWk.map((v, i) => (v ? { i, v } : null)).filter(Boolean);
      if (curCoords.length < 2 || pastCoords.length < 2) return '';

      const allV = [...curCoords.map(c => c.v), ...pastCoords.map(c => c.v)];
      const minV = Math.floor((Math.min(...allV) - 10) / 5) * 5;
      const maxV = Math.ceil((Math.max(...allV) + 10) / 5) * 5;
      const span = Math.max(15, maxV - minV);
      const W = 300, H = 110, padL = 32, padR = 12, padT = 12, padB = 20;
      const xOf = (i) => padL + (i / 3) * (W - padL - padR);
      const yOf = (v) => padT + ((maxV - v) / span) * (H - padT - padB);

      const curLatest = curCoords[curCoords.length - 1];
      const pastAtSame = pastWk[curLatest.i] || pastCoords[pastCoords.length - 1].v;
      const paceDiff = Math.round(curLatest.v - pastAtSame);

      return `
        <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sub pb-2">
            <div>
              <div class="flex items-center gap-1.5 text-[10px] text-accent font-bold uppercase">
                ${ic('trendUp', 'w-3.5 h-3.5')} Block-vs-Block Ghost Overlay
              </div>
              <div class="text-[9px] text-slate-400">${escHtml(selectedVariant)} • Current 4-Wk Block vs Best Past Block (${bestPast.label})</div>
            </div>
            <span class="px-2 py-0.5 rounded-lg border text-[10px] font-bold ${paceDiff >= 0 ? 'sem-ok' : 'sem-warn'}">
              ${paceDiff >= 0 ? `Ahead +${paceDiff} lbs` : `Trailing ${paceDiff} lbs`} at W${curLatest.i + 1}
            </span>
          </div>
          <svg viewBox="0 0 ${W} ${H}" class="w-full h-28 overflow-visible">
            <polyline fill="none" stroke="#94a3b8" stroke-dasharray="4 3" stroke-width="1.6" points="${pastCoords.map(c => `${xOf(c.i).toFixed(1)},${yOf(c.v).toFixed(1)}`).join(' ')}" />
            <polyline fill="none" stroke="var(--accent-primary, #38bdf8)" stroke-width="2.2" points="${curCoords.map(c => `${xOf(c.i).toFixed(1)},${yOf(c.v).toFixed(1)}`).join(' ')}" />
            ${pastCoords.map(c => `<circle cx="${xOf(c.i).toFixed(1)}" cy="${yOf(c.v).toFixed(1)}" r="2.4" fill="#94a3b8"/>`).join('')}
            ${curCoords.map(c => `<circle cx="${xOf(c.i).toFixed(1)}" cy="${yOf(c.v).toFixed(1)}" r="3" fill="var(--accent-primary, #38bdf8)"/>`).join('')}
            ${[0, 1, 2, 3].map(i => `<text x="${xOf(i).toFixed(1)}" y="${H - 4}" text-anchor="middle" fill="#64748b" font-size="8.5" font-family="monospace">W${i + 1}</text>`).join('')}
            <text x="2" y="${padT + 4}" fill="#64748b" font-size="8" font-family="monospace">${maxV}</text>
            <text x="2" y="${H - padB}" fill="#64748b" font-size="8" font-family="monospace">${minV}</text>
          </svg>
        </div>
      `;
    } catch (err) {
      console.error('renderBlockGhostOverlay error:', err);
      return '';
    }
  }

  // Register renderers safely
  window.renderCascadeBanner = renderCascadeBanner;
  window.renderSessionRescueBar = renderSessionRescueBar;
  window.renderWholeSystemFatigueRadar = renderWholeSystemFatigueRadar;
  window.renderWhatWorksFingerprint = renderWhatWorksFingerprint;
  window.renderBlockGhostOverlay = renderBlockGhostOverlay;

  // Register actions safely
  if (!window.appActions) window.appActions = {};
  Object.assign(window.appActions, {
    cascadeRemainingSets(exIdx) {
      try {
        const state = window.state || {};
        const ex = state.activeWorkout?.[exIdx];
        if (!ex) return;
        const sug = computeCascadeSuggestion(ex);
        if (!sug) return;

        ex._cascadeUndoSnapshot = JSON.parse(JSON.stringify(ex.sets));
        let updated = 0;
        ex.sets.forEach(s => {
          if (!s || s.done) return;
          const r = parseInt(String(s.actualReps || s.targetReps || 5), 10) || 5;
          const targetRpe = Number(s.targetRpe || s.actualRpe) || 8.0;
          const newLoad = Math.max(5, roundLoad(sug.liveE1 * (getPctSafe(r, targetRpe) / 100)));
          s.targetLoad = newLoad;
          s.actualWeight = newLoad;
          updated++;
        });
        ex._cascadeLastSummary = `${updated} sets → ${sug.previewNextLoad} lbs`;
        haptic(30);
        persist();
        triggerSync();
        showToast(`Cascaded ${updated} remaining set${updated === 1 ? '' : 's'} to live e1RM (${sug.liveE1} lbs)`);
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('cascadeRemainingSets error:', err);
      }
    },

    undoCascadeSets(exIdx) {
      try {
        const ex = window.state?.activeWorkout?.[exIdx];
        if (!ex || !ex._cascadeUndoSnapshot) return;
        ex.sets = JSON.parse(JSON.stringify(ex._cascadeUndoSnapshot));
        delete ex._cascadeUndoSnapshot;
        delete ex._cascadeLastSummary;
        haptic(20);
        persist();
        triggerSync();
        showToast('Restored original remaining set weights');
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('undoCascadeSets error:', err);
      }
    },

    dismissCascadeBanner(exIdx) {
      const ex = window.state?.activeWorkout?.[exIdx];
      if (!ex) return;
      ex._cascadeDismissed = true;
      if (typeof window.render === 'function') window.render();
    },

    rescueSession(mode) {
      try {
        const state = window.state || {};
        if (!Array.isArray(state.stagedSlots) || !state.stagedSlots.length) return;
        state._sessionRescueUndo = JSON.parse(JSON.stringify(state.stagedSlots));

        if (mode === 'express20') {
          // Compress to top 3-4 slots, pair into antagonist supersets, finish with Density Block
          const kept = state.stagedSlots.slice(0, Math.min(4, state.stagedSlots.length));
          kept.forEach((slot, idx) => {
            if (idx < 2 && kept.length >= 2) slot.supersetGroup = 'A';
            else if (idx < 4 && kept.length >= 4) slot.supersetGroup = 'B';
            if (Array.isArray(slot.sets) && slot.sets.length > 3) {
              slot.sets = slot.sets.slice(0, 3);
            }
            if (idx === kept.length - 1 && kept.length >= 3) {
              slot.scheme = 'Density Block';
            }
          });
          state.stagedSlots = kept;
          showToast(`20m Express Rescue: ${kept.length} supersetted slots ready (Undo available)`);
        } else if (mode === 'low_axial') {
          let swapped = 0;
          state.stagedSlots.forEach(slot => {
            if (!slot) return;
            const swap = LOW_AXIAL_SWAPS[slot.exercise];
            if (swap) {
              slot.exercise = swap.ex;
              slot.modifiers = [...swap.mods];
              swapped++;
            }
            if (Array.isArray(slot.sets)) {
              slot.sets.forEach(s => {
                if (s && Number(s.targetRpe) > 7.5) {
                  s.targetRpe = 7.5;
                  s.actualRpe = 7.5;
                }
              });
            }
          });
          showToast(`Low-Axial Rescue: ${swapped} axial lift${swapped === 1 ? '' : 's'} swapped & RPE capped at 7.5`);
        }

        haptic(35);
        persist();
        triggerSync();
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('rescueSession error:', err);
      }
    },

    undoSessionRescue() {
      try {
        const state = window.state || {};
        if (!state._sessionRescueUndo) return;
        state.stagedSlots = JSON.parse(JSON.stringify(state._sessionRescueUndo));
        delete state._sessionRescueUndo;
        haptic(20);
        persist();
        triggerSync();
        showToast('Restored original staged workout');
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('undoSessionRescue error:', err);
      }
    },

    applyJointSafeStagingSwap(pattern) {
      try {
        const state = window.state || {};
        const alerts = analyzeJointRadar();
        const match = alerts.find(a => a.pattern === pattern && a.safest);
        if (!match || !Array.isArray(state.stagedSlots)) return;
        state._sessionRescueUndo = JSON.parse(JSON.stringify(state.stagedSlots));
        let count = 0;
        state.stagedSlots.forEach(slot => {
          if (inferPattern(slot.exercise, slot.category) === pattern) {
            slot.exercise = match.safest.ex;
            slot.modifiers = [...(match.safest.mods || [])];
            count++;
          }
        });
        haptic(30);
        persist();
        triggerSync();
        showToast(`Swapped ${count} ${pattern} slot${count === 1 ? '' : 's'} → ${match.safest.label}`);
        if (typeof window.render === 'function') window.render();
      } catch (err) {
        console.error('applyJointSafeStagingSwap error:', err);
      }
    }
  });
})();
