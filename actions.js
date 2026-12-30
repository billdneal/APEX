// ============================================================================
// APEX TRAINING ENGINE - PART 3 OF 4: CONTROLLER ACTIONS & RUNTIME ENGINE
// Complete Production Release v4.6.5-PWA (Wizard & 1RM Engine Controllers)
// Includes: Full Integration with Part 2 31-Scheme Mathematical Periodization Engine,
//           Block Transition Wizard (openBlockWizard, commitBlockWizard),
//           Multi-Formula 1RM Selection Controller (setOneRmFormula),
//           Programming Builder Controllers (Save Changes, Recipe Updates, JSON I/O),
//           Strict 0.5 RPE Quantization Across All Inputs & Controllers,
//           Anticipated Workout Date Routing into BuildSets (opts.dateKey),
//           Universal Grounding Set (@9.0) & Skip Back-off Set Controllers,
//           Historical BW e1RM Tie-In & Calisthenics Load Summation,
//           Decoupled Readiness, Sparse BW Quick-Save, PR Ledger Controllers,
//           Dual-Bound Phase Rep Matrix & Lift Override Controllers,
//           Mid-Workout In-Flight Set Protection, Full Data Management Suite
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  const extendRpeMatrix = window.extendRpeMatrix;
  const DEFAULT_HIGH_CAPACITY_BASE = window.DEFAULT_HIGH_CAPACITY_BASE || {};
const getE1RM = window.getE1RM || function() { return 0; };
const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};

  // State initialization safeguards
  if (!state.anchorE1rms) state.anchorE1rms = {};
  if (!state.settings) state.settings = {};
  if (!state.settings.e1rmBlending) state.settings.e1rmBlending = 'moderate';
  if (!state.schemeBlueprints) {
    state.schemeBlueprints = JSON.parse(JSON.stringify(state.schemeRecipes || DEFAULT_SCHEME_BLUEPRINTS));}
  if (!state.settings.oneRmFormula) state.settings.oneRmFormula = 'apex';
  if (!state.schemeRecipes) state.schemeRecipes = JSON.parse(JSON.stringify(core.defaultSchemeRecipes || {}));
  if (!state.activeRecipeScheme) state.activeRecipeScheme = 'Reverse Pyramid';
  if (!state.wizardModal) state.wizardModal = { open: false, data: null };
  if (!state.stagingContext) state.stagingContext = { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false };
  if (state.activeWorkoutContext === undefined) state.activeWorkoutContext = null;
if (!state.rpeProfiles) {
  state.rpeProfiles = {
    high_capacity: {
      id: 'high_capacity',
      name: 'High Capacity',
      matrix: extendRpeMatrix(DEFAULT_HIGH_CAPACITY_BASE, 50)
    }
  };
}
if (!state.activeRpeProfileId) state.activeRpeProfileId = 'high_capacity';
if (!state.editingRpeProfile) {
  state.editingRpeProfile = JSON.parse(JSON.stringify(state.rpeProfiles[state.activeRpeProfileId]));
}
  const { 
    roundRpe = (v) => {
      const num = Number(v);
      if (isNaN(num) || num < 5.0) return 5.5;
      const clamped = Math.min(10.0, Math.max(5.5, num));
      return Math.round(clamped * 2) / 2;
    },
    roundLoad = (v) => Math.round(Number(v) / 5) * 5,
    getPct = (r, rpe, f) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
    calcLoad = (e1, p) => roundLoad(Number(e1) * (Number(p) / 100)),
    fmtTime = (sec) => {
      const s = Math.max(0, Math.floor(Number(sec) || 0));
      return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
    },
    getCurKey = () => '',
    getCurLog = () => ({}),
    getDayFocus = () => 'Rest & Recovery',
    generateBlueprint = () => [],
    getLiftHistory = () => [],
    showToast = (msg) => console.log(msg),
    getExMeta = () => ({ w: true, r: true, t: false, rpe: true }),
    getLatestBodyweight = () => 196.2,
    getReadinessScore = () => 80,
    getReadinessBand = () => ({ name: 'Optimal', badge: '', desc: '', factor: 1.0, rpeCap: 10, setReduction: 0 }),
    getRollingReadiness = () => 80,
    getMesocyclePosition = () => ({ blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } }),
    syncMesocycleProgression = () => {},
    sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
    getVariantKey = (ex, m) => ex,
    requestWakeLock = () => {},
    releaseWakeLock = () => {},
    normalizeRepBookends = (val, fbMin = 6, fbMax = 8) => {
      if (!val && val !== 0) return { min: fbMin, max: fbMax };
      if (typeof val === 'number') return { min: val, max: val };
      if (typeof val === 'object') {
        const min = Number(val.min !== undefined ? val.min : fbMin) || fbMin;
        const max = Number(val.max !== undefined ? val.max : min) || min;
        return { min: Math.min(min, max), max: Math.max(min, max) };
      }
      if (typeof val === 'string') {
        const parts = val.split(/[-–—]/).map(s => Number(s.trim())).filter(n => !isNaN(n) && n > 0);
        if (parts.length === 1) return { min: parts[0], max: parts[0] };
        if (parts.length >= 2) return { min: Math.min(parts[0], parts[1]), max: Math.max(parts[0], parts[1]) };
      }
      return { min: fbMin, max: fbMax };
    },
    monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
    programPresets = [],
    formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
    normalizeDateKey = (k) => k,
    normalizeSchemeName = (s) => s,
    analyzeBlockTransition = () => null
  } = core;

  const persist = window.persist || function() {};

  function safeRender() {
    if (typeof window.render === 'function') {
      window.render();
    }
  }

  function triggerCloudSync(delayMs = 2500) {
    if (typeof window.queueCloudSync === 'function') {
      window.queueCloudSync(delayMs);
    }
  }

  function triggerHaptic(duration = 40) {
    try {
      if (navigator.vibrate) navigator.vibrate(duration);
    } catch(e) {}
  }

  window._apexPendingConfirmCallback = null;
  function apexConfirm(title, message, onConfirm, opts = {}) {
    window._apexPendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
    state.confirmModal = {
      open: true,
      title: title || 'Confirm Action',
      message: message || 'Are you sure?',
      confirmLabel: opts.confirmLabel || 'Delete',
      tone: opts.tone || 'danger'
    };
    safeRender();
  }
  window.apexConfirm = apexConfirm;

  function playAudioBeep(freq = 880, duration = 0.15) {
    try {
      const cueMode = state.settings?.audioCue || 'chime';
      if (cueMode === 'off') return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const playNote = (f, startOffset, dur, vol = 0.1) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = cueMode === 'chime' ? 'triangle' : 'sine';
          osc.frequency.value = f;
          const t0 = ctx.currentTime + startOffset;
          gain.gain.setValueAtTime(vol, t0);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + dur);
        };
        if (cueMode === 'chime') {
          playNote(freq, 0, duration, 0.09);
          playNote(Math.round(freq * 1.25), duration * 0.55, duration * 1.2, 0.08);
        } else {
          playNote(freq, 0, duration, 0.1);
        }
      }
    } catch(e) {}
  }

  // Resolves the Block-Locked Anchor e1RM for Prescriptions
  function getBaseAnchorE1rm(exName, cleanMods = []) {
    if (typeof core.getRecencyCappedAnchor === 'function') { const rc = core.getRecencyCappedAnchor(exName, cleanMods); if (rc > 0) return rc; }
    const vKey = getVariantKey(exName, cleanMods);
    if (state.anchorE1rms && state.anchorE1rms[vKey] !== undefined) {
      return state.anchorE1rms[vKey];
    }
    if (cleanMods.length && state.e1rms && state.e1rms[vKey] !== undefined) {
      return state.e1rms[vKey];
    }
    if (state.anchorE1rms && state.anchorE1rms[exName] !== undefined) {
      return state.anchorE1rms[exName];
    }
    return (state.e1rms && state.e1rms[exName]) ? state.e1rms[exName] : 135;
  }
  core.getBaseAnchorE1rm = getBaseAnchorE1rm;
  window.apexCore.getBaseAnchorE1rm = getBaseAnchorE1rm;

  // Detects two-hand (bilateral) dumbbell movements logged per-hand (excludes Single Arm, Goblet, Suitcase)
  function isBilateralDumbbell(exName = '', mods = []) {
    const cleanMods = Array.isArray(mods) ? mods : [];
    const lower = String(exName || '').toLowerCase();
    const isDb = cleanMods.includes('Dumbbell') || /\b(db|dumbbell|hammer curl|incline curl|lateral raise|lu raise)\b/i.test(lower);
    if (!isDb) return false;
    if (cleanMods.includes('Single Arm')) return false;
    if (/\b(single arm|one arm|1[- ]?arm|suitcase|goblet)\b/i.test(lower)) return false;
    return true;
  }
  core.isBilateralDumbbell = isBilateralDumbbell;
  window.apexCore.isBilateralDumbbell = isBilateralDumbbell;

  // Biomechanical Load Resolver (BW + External Load for Calisthenics, x2 for Bilateral DBs)
  function getExerciseLoad(exName, inputWeight = 0, targetDateKey = null, mods = []) {
  const name = String(exName || '').trim();
  const lower = name.toLowerCase();
  const meta = getExMeta(name);
  const bw = getLatestBodyweight(targetDateKey);
  const w = Number(inputWeight) || 0;

  if (lower.includes('pull up') || lower.includes('pull-up') || lower.includes('chin up') || lower.includes('chin-up')) {
    return Math.round(bw * 1.0) + w;
  }
  if (lower === 'dips' || lower.startsWith('dips ') || lower.includes('bw dips') || lower.includes('weighted dips') || lower.includes('dip +') || lower.includes('dips +')) {
    return Math.round(bw * 0.90) + w;
  }
  if (lower.includes('push up') || lower.includes('push-up')) {
    return Math.round(bw * 0.65) + w;
  }
  if (lower.includes('ab wheel') || lower.includes('hanging leg raise')) {
    return Math.round(bw * 0.50) + w;
  }
  if (!meta.w && meta.r) {
    return Math.round(bw * 0.70) + w;
  }
  if (w > 0 && isBilateralDumbbell(name, mods)) {
    return Math.round(w * 2 * 10) / 10;
  }
  return w;
}
  core.getExerciseLoad = getExerciseLoad;
  window.apexCore.getExerciseLoad = getExerciseLoad;

  // e1RM Blending Calculator (Conservative 20% / Moderate 40% / Aggressive 60%)
  function blendE1rmValues(priorAnchor, testedValue, sensitivity = 'moderate') {
    const prior = Number(priorAnchor) || 135;
    const tested = Number(testedValue) || prior;
    const alphaMap = { conservative: 0.20, moderate: 0.40, aggressive: 0.60 };
    const alpha = alphaMap[sensitivity] || 0.40;

    if (tested < prior) {
      const rawBlended = (alpha * tested) + ((1 - alpha) * prior);
      const floorValue = prior * 0.975;
      return roundLoad(Math.max(floorValue, rawBlended));
    }
    return roundLoad((alpha * tested) + ((1 - alpha) * prior));
  }
  core.blendE1rmValues = blendE1rmValues;
  window.apexCore.blendE1rmValues = blendE1rmValues;

// ============================================================================
// Unified Multi-Engine e1RM Calculator
// Evaluates performance across APEX (RPE/RIR), Epley, Brzycki, Wathan, & Lombardi
// Incorporates biomechanical bodyweight factoring via getExerciseLoad
// ============================================================================
function getUnifiedE1RM(weight, reps, rpe = 10, exName = '', targetDateKey = null, mods = []) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (r <= 0) return 0;

  // 1. Resolve true biomechanical system load (e.g. +90% BW for Dips, +100% BW for Pull-Ups, x2 for Bilateral DBs)
  const loadResolver = core.getExerciseLoad || window.apexCore?.getExerciseLoad;
  const effectiveLoad = typeof loadResolver === 'function' ? loadResolver(exName, w, targetDateKey, mods) : w;
  if (effectiveLoad <= 0) return 0;

  // 2. Read user's chosen formula from Settings
  const formula = (state.settings?.oneRmFormula || 'apex').toLowerCase();

  // Mode A: APEX RPE / RIR Decay Engine
  if (formula === 'apex') {
    const pctResolver = core.getPct || window.apexCore?.getPct;
    const pct = typeof pctResolver === 'function' ? pctResolver(r, Number(rpe) || 10) : (100 - (r - 1 + (10 - (Number(rpe) || 10))) * 2.15);
    return Math.round(effectiveLoad / (Math.max(30, pct) / 100));
  }

  // Mode B: Classical formulas adjusted for Reps in Reserve (RIR)
  const rir = Math.max(0, 10 - (Number(rpe) || 10));
  const effectiveReps = r + rir;

  if (formula === 'brzycki') {
    return Math.round(effectiveLoad * (36 / Math.max(1, 37 - effectiveReps)));
  }
  if (formula === 'wathan') {
    return Math.round((100 * effectiveLoad) / (48.8 + 53.8 * Math.exp(-0.075 * effectiveReps)));
  }
  if (formula === 'lombardi') {
    return Math.round(effectiveLoad * Math.pow(effectiveReps, 0.10));
  }

  // Fallback: Epley
  return Math.round(effectiveLoad * (1 + (effectiveReps / 30)));
}

// Export to both internal core and global window scopes
core.getUnifiedE1RM = getUnifiedE1RM;
window.getUnifiedE1RM = getUnifiedE1RM;
if (window.apexCore) window.apexCore.getUnifiedE1RM = getUnifiedE1RM;

  // Alias legacy calls so all existing calculators automatically use the unified engine
function calculate1RmEquivalent(w, r, rpe = 10, ex = '') {
  return getUnifiedE1RM(w, r, rpe, ex);
}
core.calculate1RmEquivalent = calculate1RmEquivalent;
window.calculate1RmEquivalent = calculate1RmEquivalent;
if (window.apexCore) window.apexCore.calculate1RmEquivalent = calculate1RmEquivalent;

  // Dedicated execution router referencing Phase 4 Custom Schemes & Part 2's Mathematical Derivation Engine
  function dispatchBuildSets(scheme, e1rmVal, readyFactor = 1.0, tier = 'Main', exercise = 'Squat', mods = [], opts = {}) {
    const cleanScheme = normalizeSchemeName(scheme);
    const p4Builder = core.buildPhase4SchemeSets || window.apexCore?.buildPhase4SchemeSets;
    if (typeof p4Builder === 'function') {
      const p4Sets = p4Builder(cleanScheme, e1rmVal, readyFactor, tier, exercise, mods, opts);
      if (Array.isArray(p4Sets) && p4Sets.length) return p4Sets;
    }
    const builder = core.buildSets || window.apexCore?.buildSets || window.buildSets;
    if (typeof builder === 'function') {
      return builder(cleanScheme, e1rmVal, readyFactor, tier, exercise, mods, opts);
    }
    console.error("Critical: Part 2 buildSets engine not detected.");
    return [];
  }

  function resumeStopwatch() {
    clearInterval(window.apexTimers.sInterval);
    if (state.sStart) {
      state.sessionSecs = Math.max(0, Math.floor((Date.now() - state.sStart) / 1000));
      window.apexTimers.sInterval = setInterval(() => {
        state.sessionSecs = Math.max(0, Math.floor((Date.now() - state.sStart) / 1000));
        const el = document.getElementById('workout-elapsed-time');
        if (el) el.innerText = fmtTime(state.sessionSecs);
      }, 1000);
    }
    clearInterval(window.apexTimers.restInterval);
    if (state.restStart) {
      state.restStopwatchSecs = Math.max(0, Math.floor((Date.now() - state.restStart) / 1000));
      window.apexTimers.restInterval = setInterval(() => {
        state.restStopwatchSecs = Math.max(0, Math.floor((Date.now() - state.restStart) / 1000));
        const rEl = document.getElementById('workout-rest-display');
        if (rEl) rEl.innerText = fmtTime(state.restStopwatchSecs);

        if (state.restCountdownTarget && state.restCountdownTarget > 0) {
          const rem = Math.max(0, Math.ceil((state.restCountdownTarget - Date.now()) / 1000));
          state.restCountdownSecs = rem;
          const cEl = document.getElementById('workout-rest-countdown');
          if (cEl) {
            cEl.innerText = rem > 0 ? fmtTime(rem) : 'GO!';
            if (rem === 0) {
              cEl.classList.remove('text-accent');
              cEl.classList.add('text-emerald-400', 'animate-pulse');
            }
          }
          const barEl = document.getElementById('workout-rest-progress-bar');
          if (barEl) {
            const tot = Math.max(1, Number(state.restCountdownTotal) || 90);
            const pctLeft = Math.min(100, Math.max(0, Math.round((rem / tot) * 100)));
            barEl.style.width = pctLeft + '%';
          }
          if (rem === 0 && !state.restCountdownChimed) {
            state.restCountdownChimed = true;
            playAudioBeep(880, 0.25);
            triggerHaptic([60, 40, 60]);
          }
        }
      }, 1000);
    }
  }

  // Restore Active Timers from Persistent Storage Cache
  try {
    const savedActive = localStorage.getItem('apex_activeWorkout');
    if (savedActive) {
      const parsed = JSON.parse(savedActive);
      if (Array.isArray(parsed) && parsed.length > 0) {
        state.activeWorkout = parsed.map(ex => ({
          ...ex,
          scheme: normalizeSchemeName(ex.scheme),
          densityRunning: false,
          densityTimerObj: null,
          timedRunning: false,
          timedTimerObj: null,
          sets: (ex.sets || []).map(s => ({
            ...s,
            lapRunning: false,
            lapTimerObj: null
          }))
        }));
        state.activeWorkoutDay = localStorage.getItem('apex_activeWorkoutDay') || state.selectedDay;
        state.activeWorkoutDateKey = normalizeDateKey(localStorage.getItem('apex_activeWorkoutDateKey')) || getCurKey();
        state.sStart = Number(localStorage.getItem('apex_sStart') || Date.now());
        state.restStart = Number(localStorage.getItem('apex_restStart') || Date.now());
        resumeStopwatch();
      }
    }
  } catch(e) {}

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.keepScreenAwake) {
        state.keepScreenAwake = false;
        releaseWakeLock(true);
        safeRender();
      }
      return;
    }
    if (!document.hidden && state.activeWorkout && state.activeWorkout.length) {
      if (state.sStart) {
        state.sessionSecs = Math.max(0, Math.floor((Date.now() - state.sStart) / 1000));
        const el = document.getElementById('workout-elapsed-time');
        if (el) el.innerText = fmtTime(state.sessionSecs);
      }
      if (state.restStart) {
        state.restStopwatchSecs = Math.max(0, Math.floor((Date.now() - state.restStart) / 1000));
        const rEl = document.getElementById('workout-rest-display');
        if (rEl) rEl.innerText = fmtTime(state.restStopwatchSecs);
      }
      if (typeof core.hasActiveRunningTimers === 'function' && core.hasActiveRunningTimers()) {
        requestWakeLock();
      }
    }
  });

  // Detects earlier scheduled training splits in the same Mon-Sun week that were missed or bypassed by a detour
  function getMissedSplitsForWeek(targetDateKey) {
    try {
      const normKey = normalizeDateKey(targetDateKey);
      const [y, m, d] = normKey.split('-').map(Number);
      const targetDate = new Date(y, m - 1, d);
      targetDate.setHours(0, 0, 0, 0);

      const dow = targetDate.getDay();
      const diffToMon = (dow === 0 ? -6 : 1) - dow;
      const monDate = new Date(targetDate);
      monDate.setDate(targetDate.getDate() + diffToMon);

      // Collect all completed non-detour splits already logged this week (Mon..targetDate-1)
      const completedSplits = new Set();
      const completedDates = new Set();
      const cursor = new Date(monDate);
      while (cursor < targetDate) {
        const ck = formatIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        const wk = state.dayLogs?.[ck]?.workout;
        if (wk && wk.done && !wk.isDetour) {
          completedDates.add(ck);
          if (wk.splitName) completedSplits.add(wk.splitName);
        }
        cursor.setDate(cursor.getDate() + 1);
      }

      const dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const missed = [];
      const scan = new Date(monDate);
      while (scan < targetDate) {
        const sk = formatIsoDate(scan.getFullYear(), scan.getMonth(), scan.getDate());
        const scheduledSplit = state.weekdaySplit?.[scan.getDay()] || '';
        const isRest = !scheduledSplit || /rest|recovery/i.test(scheduledSplit);
        if (!isRest && !completedDates.has(sk) && !completedSplits.has(scheduledSplit)) {
          missed.push({
            dateKey: sk,
            dayName: dayShort[scan.getDay()],
            splitName: scheduledSplit
          });
        }
        scan.setDate(scan.getDate() + 1);
      }
      return missed;
    } catch (e) {
      return [];
    }
  }
  core.getMissedSplitsForWeek = getMissedSplitsForWeek;
  if (window.apexCore) window.apexCore.getMissedSplitsForWeek = getMissedSplitsForWeek;

  function halveRepTarget(repVal) {
    if (repVal === undefined || repVal === null || repVal === '') return repVal;
    const str = String(repVal).trim();
    if (str.includes('-')) {
      const parts = str.split('-').map(p => Math.max(1, Math.round((Number(p.trim()) || 2) / 2)));
      return parts[0] === parts[1] ? `${parts[0]}` : `${Math.min(parts[0], parts[1])}-${Math.max(parts[0], parts[1])}`;
    }
    const num = Number(str);
    if (!isNaN(num) && num > 0) return Math.max(1, Math.round(num / 2));
    return repVal;
  }

  function applyRecoverySetsTransform(sets, recoveryMode) {
    if (!recoveryMode || !Array.isArray(sets) || !sets.length) return sets;
    const keepCount = Math.max(1, Math.ceil(sets.length / 2));
    return sets.slice(0, keepCount).map((s, idx) => {
      const next = { ...s };
      next.targetRpe = 6.0;
      next.actualRpe = 6.0;
      next.label = `Recovery ${idx + 1}`;
      if (recoveryMode === 'sets_reps') {
        next.targetReps = halveRepTarget(s.targetReps);
        const minR = parseInt(String(next.targetReps).split('-')[0], 10);
        if (!isNaN(minR) && minR > 0) next.actualReps = minR;
      } else if (recoveryMode === 'sets_load') {
        if (Number(s.targetLoad) > 0) {
          const halfLoad = roundLoad(Number(s.targetLoad) * 0.5);
          next.targetLoad = halfLoad;
          next.actualWeight = halfLoad;
        }
      }
      return next;
    });
  }

  function applyLinkedSplitForBlock(block) {
    if (!block || !block.linkedSplitSchedule) return false;
    const sched = state.savedSplitSchedules?.[block.linkedSplitSchedule];
    if (sched && typeof sched === 'object') {
      state.weekdaySplit = { ...sched };
      return true;
    }
    return false;
  }

  function rebuildStagedSlotSets(slots, targetDateKey, phaseOverride = null, recoveryMode = null) {
    const r = getRollingReadiness(targetDateKey, 3);
    const readyBand = getReadinessBand(r);
    const activeRecovery = recoveryMode !== undefined ? recoveryMode : (state.stagingContext?.recoveryMode || null);
    const pos = getMesocyclePosition(targetDateKey);
    const effectivePhase = phaseOverride || pos.phase;
    const sessionDupOverride = state.stagingContext?.dupOverride || 'auto';
    const acwrSnap = typeof window.apexCore?.computeAcwrMetrics === 'function' ? window.apexCore.computeAcwrMetrics() : null;
    const isRedFatigue = (r < 55) || (acwrSnap && acwrSnap.ready && acwrSnap.ratio > 1.35);

    return (slots || []).map(s => {
      const cleanMods = sanitizeModifiers(s.modifiers);
      let normScheme = normalizeSchemeName(s.scheme);
      let adaptiveDup = null;
      const cardDupOverride = s.dupOverride || 'auto';
      const effectiveDupOverride = (cardDupOverride !== 'auto') ? cardDupOverride : sessionDupOverride;

      // Check most recent joint discomfort flag for this exact variant (or base lift fallback)
      const histForJoint = typeof getLiftHistory === 'function'
        ? getLiftHistory(s.exercise, true, cleanMods).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(targetDateKey))
        : [];
      const prevJointScore = (histForJoint.length && Number(histForJoint[0]?.jointDiscomfort) >= 2)
        ? Number(histForJoint[0].jointDiscomfort)
        : 0;

      if (effectiveDupOverride === 'bfr') {
        normScheme = 'BFR Occlusion (30-15-15-15)';
        adaptiveDup = {
          bucket: 'bfr',
          scheme: normScheme,
          minRep: 15,
          maxRep: 30,
          reason: 'BFR Joint-Safe Override (27.5% e1RM)',
          badge: 'bg-teal-500/20 text-teal-300 border-teal-500/50',
          isManual: true
        };
      } else if (effectivePhase === 'DUP' && !(s.manualSchemeLock && effectiveDupOverride === 'auto') && typeof window.apexCore?.resolveAdaptiveDupForMovement === 'function') {
        adaptiveDup = window.apexCore.resolveAdaptiveDupForMovement(
          s.exercise,
          s.tier || 'Main',
          cleanMods,
          targetDateKey,
          effectiveDupOverride
        );

        // Sticky Rotation Memory: avoid repeating the exact same DUP bucket back-to-back unless fatigue/joint guard forces it
        if (adaptiveDup && effectiveDupOverride === 'auto' && !isRedFatigue && prevJointScore < 2 && typeof window.apexCore?.getLastLoggedDupBucket === 'function') {
          const lastDup = window.apexCore.getLastLoggedDupBucket(s.exercise, cleanMods, targetDateKey);
          const resolvedBucket = String(adaptiveDup.bucket || (window.apexCore.inferDupBucketFromScheme ? window.apexCore.inferDupBucketFromScheme(adaptiveDup.scheme) : '')).toLowerCase();
          if (lastDup && lastDup.bucket && resolvedBucket && lastDup.bucket === resolvedBucket) {
            const tierStr = s.tier || 'Main';
            let nextBucket = 'hypertrophy';
            if (resolvedBucket === 'speed') nextBucket = (tierStr === 'Main') ? 'force' : 'hypertrophy';
            else if (resolvedBucket === 'force') nextBucket = 'hypertrophy';
            else if (resolvedBucket === 'hypertrophy') nextBucket = (tierStr === 'Main') ? 'force' : 'speed';

            const rotated = window.apexCore.resolveAdaptiveDupForMovement(
              s.exercise,
              tierStr,
              cleanMods,
              targetDateKey,
              nextBucket
            );
            if (rotated && rotated.scheme) {
              adaptiveDup = {
                ...rotated,
                bucket: nextBucket,
                reason: `${rotated.reason || nextBucket.toUpperCase()} • Rotated from prev ${lastDup.bucket}`,
                rotatedFrom: lastDup.bucket
              };
            }
          }
        }

        if (adaptiveDup) {
          if (!adaptiveDup.bucket && typeof window.apexCore?.inferDupBucketFromScheme === 'function') {
            adaptiveDup.bucket = window.apexCore.inferDupBucketFromScheme(adaptiveDup.scheme);
          }
          if (cardDupOverride !== 'auto') {
            adaptiveDup = {
              ...adaptiveDup,
              isManual: true,
              reason: `Manual ${cardDupOverride.toUpperCase()} • ${adaptiveDup.scheme || normScheme}`
            };
          }
          if (adaptiveDup.scheme) {
            normScheme = normalizeSchemeName(adaptiveDup.scheme);
          }
        }
      }

      const anchorE1 = getBaseAnchorE1rm(s.exercise, cleanMods);
      const opts = {
        dateKey: targetDateKey,
        isGrounding: Boolean(s.isGrounding),
        skipBackoffs: Boolean(s.skipBackoffs),
        manualSchemeLock: Boolean(s.manualSchemeLock && effectiveDupOverride === 'auto')
      };
      if (phaseOverride) opts.phase = phaseOverride;
      if (adaptiveDup) {
        opts.adaptiveDup = adaptiveDup;
        opts.dupOverride = effectiveDupOverride;
      }

      let builtSets = dispatchBuildSets(normScheme, anchorE1, readyBand.factor, s.tier || 'Main', s.exercise, cleanMods, opts);
      if (activeRecovery) {
        builtSets = applyRecoverySetsTransform(builtSets, activeRecovery);
      }
      return {
        ...s,
        tier: s.tier || 'Main',
        category: s.category || 'Logged',
        modifiers: cleanMods,
        scheme: normScheme,
        dupOverride: cardDupOverride,
        manualSchemeLock: Boolean(s.manualSchemeLock && effectiveDupOverride === 'auto'),
        adaptiveDup: adaptiveDup || null,
        prevJointScore,
        isGrounding: Boolean(s.isGrounding),
        skipBackoffs: Boolean(s.skipBackoffs),
        sets: builtSets
      };
    });
  }

  function getLastExerciseNote(exName) {
    if (!exName || !state.dayLogs) return '';
    const dates = Object.keys(state.dayLogs).sort().reverse();
    for (const dKey of dates) {
      const exs = state.dayLogs[dKey]?.workout?.exercises;
      if (!Array.isArray(exs)) continue;
      const match = exs.find(e => e && e.exercise === exName && e.notes && String(e.notes).trim());
      if (match) return String(match.notes).trim();
    }
    return '';
  }

  function recalculateExerciseTelemetry(exIdx, sIdx, opts = {}) {
    const { playAlerts = false } = opts;
    const ex = state.activeWorkout?.[exIdx];
    if (!ex) return;
    const s = ex.sets?.[sIdx];
    const meta = getExMeta(ex.exercise);
    const sessionDate = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
    const cleanMods = sanitizeModifiers(ex.modifiers || []);
    const variantKey = getVariantKey(ex.exercise, cleanMods);

    // 1. Live Set-1 Autoregulated Anchor Re-Calibration
    const s0 = ex.sets?.[0];
    if (s0 && s0.done && meta.w && meta.r && Number(s0.actualWeight) > 0 && Number(s0.actualReps) > 0) {
      const actW = Number(s0.actualWeight);
      const actR = Number(s0.actualReps);
      const actRpe = roundRpe(s0.actualRpe || s0.targetRpe || 8.0);
      const liveE1 = getUnifiedE1RM(actW, actR, actRpe, ex.exercise, sessionDate, cleanMods);
      const anchorE1 = Number(
        ex.e1rm ||
        getBaseAnchorE1rm(ex.exercise, cleanMods) ||
        state.anchorE1rms?.[variantKey] ||
        state.anchorE1rms?.[ex.exercise] ||
        state.e1rms?.[variantKey] ||
        state.e1rms?.[ex.exercise] ||
        liveE1
      );
      const pctDiff = anchorE1 > 0 ? ((liveE1 - anchorE1) / anchorE1) * 100 : 0;
      const isTopSetScheme = ['Primer Single + % Back-offs', 'Top Set + Back-off', 'Benchmark + Density Back-Off'].includes(ex.scheme);
      const openBackoffs = (ex.sets || []).filter((x, i) => i > 0 && x && !x.done);
      if (isTopSetScheme && openBackoffs.length > 0 && actW !== Number(s0.targetLoad)) {
        const bp = state.schemeBlueprints?.[ex.scheme] || DEFAULT_SCHEME_BLUEPRINTS?.[ex.scheme] || {};
        const rec = state.schemeRecipes?.[ex.scheme] || {};
        const dropPct = ex.scheme === 'Benchmark + Density Back-Off'
          ? (Number(rec.densityDropPct || bp.densityDropPct) || 14)
          : (ex.scheme === 'Primer Single + % Back-offs'
            ? (Number(rec.backoffDropPct || bp.backoffDropPct) || 12)
            : (Number(rec.backoffDropPct || bp.backoffDropPct) || 10));
        const scaledBackoffLoad = roundLoad(actW * (1 - (dropPct / 100)));
        ex.liveAnchorSync = {
          mode: 'top_set_backoff',
          liveE1,
          pctDiff: Math.round(pctDiff * 10) / 10,
          dropPct,
          scaledBackoffLoad
        };
      } else if (Math.abs(pctDiff) >= 2.5) {
        ex.liveAnchorSync = {
          mode: 'e1rm',
          liveE1,
          pctDiff: Math.round(pctDiff * 10) / 10
        };
      } else {
        delete ex.liveAnchorSync;
      }
    } else if (s0 && !s0.done) {
      delete ex.liveAnchorSync;
    }

    // 2. Session Peak e1RM & PR Ledger Reconciliation (with 1-10r / >=7.0 RPE Reliability Guardrail)
    const isNonDiagSession = Boolean(state.activeWorkoutContext?.isRecovery || state.activeWorkoutContext?.phase === 'Deload');
    const nonDiagSchemes = core.NON_DIAGNOSTIC_E1RM_SCHEMES || {};
    if (meta.r && !isNonDiagSession) {
      let sessionPeak = 0;
      (state.activeWorkout || []).forEach(wEx => {
        if (!wEx) return;
        const wKey = getVariantKey(wEx.exercise, sanitizeModifiers(wEx.modifiers || []));
        if (wKey !== variantKey) return;
        const wScheme = normalizeSchemeName(wEx.scheme || 'Straight Sets');
        if (nonDiagSchemes[wScheme] && wScheme !== 'Inverted Juggernaut') return;
        const minDiagRpe = (wScheme === 'Inverted Juggernaut') ? 8.5 : 7.0;
        (wEx.sets || []).forEach(wSet => {
          if (!wSet || !wSet.done || !wSet.actualReps || !wSet.actualRpe) return;
          const rVal = Number(wSet.actualReps) || 0;
          const rpeVal = roundRpe(wSet.actualRpe);
          // Reliability guardrail: exclude >12-rep high-fatigue sets and <7.0 RPE warmups from stamping e1RM PRs
          if (rVal < 1 || rVal > 12 || rpeVal < minDiagRpe) return;
          const wMods = sanitizeModifiers(wEx.modifiers || []);
          const effW = getExerciseLoad(wEx.exercise, wSet.actualWeight, sessionDate, wMods);
          if (effW <= 0) return;
          const ach = getUnifiedE1RM(wSet.actualWeight, rVal, rpeVal, wEx.exercise, sessionDate, wMods);
          if (ach > sessionPeak) sessionPeak = ach;
        });
      });

      const priorSessionPR = state.sessionPRs?.[variantKey];
      const currentStored = state.e1rms[variantKey] !== undefined
        ? state.e1rms[variantKey]
        : (cleanMods.length ? 0 : (state.e1rms[ex.exercise] || 0));
      const baselinePreSession = priorSessionPR ? priorSessionPR.oldVal : currentStored;

      if (sessionPeak > baselinePreSession) {
        const diff = baselinePreSession === 0 ? sessionPeak : (sessionPeak - baselinePreSession);
        const isBrandNewPR = !priorSessionPR || sessionPeak > priorSessionPR.newVal;
        state.e1rms[variantKey] = sessionPeak;
        state.sessionPRs[variantKey] = { oldVal: baselinePreSession, newVal: sessionPeak, diff };

        if (!Array.isArray(state.prLedger)) state.prLedger = [];
        const existingLedgerIdx = state.prLedger.findIndex(p => p && p.date === sessionDate && p.lift === variantKey);
        if (existingLedgerIdx >= 0) {
          state.prLedger[existingLedgerIdx].oldVal = baselinePreSession;
          state.prLedger[existingLedgerIdx].newVal = sessionPeak;
          state.prLedger[existingLedgerIdx].diff = diff;
        } else {
          state.prLedger.unshift({
            date: sessionDate,
            lift: variantKey,
            oldVal: baselinePreSession,
            newVal: sessionPeak,
            diff
          });
        }
        if (playAlerts && isBrandNewPR) {
          triggerHaptic([60, 40, 100]);
          playAudioBeep(1046, 0.25);
        }
        if (typeof window.pushToCloud === 'function') window.pushToCloud(false);
      } else if (priorSessionPR) {
        // User corrected a mis-logged set downward below the pre-session PR baseline -> roll back cleanly
        if (baselinePreSession > 0) {
          state.e1rms[variantKey] = baselinePreSession;
        } else {
          delete state.e1rms[variantKey];
        }
        delete state.sessionPRs[variantKey];
        if (Array.isArray(state.prLedger)) {
          const existingLedgerIdx = state.prLedger.findIndex(p => p && p.date === sessionDate && p.lift === variantKey);
          if (existingLedgerIdx >= 0) state.prLedger.splice(existingLedgerIdx, 1);
        }
        if (typeof window.pushToCloud === 'function') window.pushToCloud(false);
      }
    }

    // 3. Re-evaluate Fatigue Overshoot Warning against latest completed set
    const doneSets = (ex.sets || []).filter(x => x && x.done);
    const evalSet = (s && s.done) ? s : (doneSets.length ? doneSets[doneSets.length - 1] : null);
    const rem = (ex.sets || []).filter(x => x && !x.done).length;
    if (evalSet && rem >= 1) {
      const rpeOvershoot = (roundRpe(evalSet.actualRpe) >= roundRpe(evalSet.targetRpe) + 1.0);
      const minTargetRep = parseInt(String(evalSet.targetReps || '').split('-')[0], 10);
      const repMiss = (meta.r && !isNaN(minTargetRep) && minTargetRep > 0 && Number(evalSet.actualReps) > 0 && Number(evalSet.actualReps) < minTargetRep);
      const readyScore = state.dayLogs?.[sessionDate]?.recovery?.score || getRollingReadiness(sessionDate, 3);
      const lowReadiness = Number(readyScore) < 65;

      if (rpeOvershoot || (lowReadiness && repMiss)) {
        ex.fatigueWarning = {
          lowReadiness,
          readyScore: Number(readyScore) || 75,
          reason: rpeOvershoot
            ? `RPE exceeded target by ≥1.0${lowReadiness ? ` with ${readyScore}% readiness` : ''}.`
            : `Missed target reps (${evalSet.actualReps} vs ${evalSet.targetReps}r) with ${readyScore}% readiness.`
        };
        if (playAlerts) playAudioBeep(440, 0.3);
      } else {
        ex.fatigueWarning = false;
      }
    } else {
      ex.fatigueWarning = false;
    }

    // 4. APRE-6 Mid-Session Set 3 -> Set 4 Auto-Adjustment
    if (ex.scheme === 'APRE (6RM Autoregulated)' && sIdx === 2 && s && s.done && ex.sets?.[3]) {
      const s3Weight = Number(s.actualWeight || s.targetLoad) || 0;
      const s3Reps = Number(s.actualReps) || 0;
      const adj = typeof core.getApre6Adjustment === 'function' ? core.getApre6Adjustment(s3Reps) : 0;
      const nextLoad = Math.max(0, roundLoad(s3Weight + adj));
      if (!ex.sets[3].done && nextLoad > 0) {
        ex.sets[3].targetLoad = nextLoad;
        ex.sets[3].actualWeight = nextLoad;
      }
      ex.apreVerdict = `APRE-6 S3 (${s3Reps}r) → S4 ${adj >= 0 ? '+' : ''}${adj} lbs (${nextLoad} lbs)`;
      if (playAlerts) showToast(ex.apreVerdict);
    }

    // 5. Kizen Auto-AMRAP & SBS RTF Final AMRAP Next-Week Directive
    const lastIdx = (ex.sets || []).length - 1;
    if (sIdx === lastIdx && s && s.done) {
      const repsDone = Number(s.actualReps) || 0;
      if (ex.scheme === 'Kizen Auto-AMRAP (5s)' && repsDone > 0) {
        const deltaStr = repsDone >= 8 ? '+2.5% next week' : (repsDone >= 5 ? 'Hold load next week' : '-2.5% next week');
        ex.amrapVerdict = `Kizen AMRAP: ${repsDone}r → ${deltaStr}`;
      } else if (ex.scheme === 'SBS Reps-to-Failure (RTF)' && repsDone > 0) {
        const targetGoal = parseInt(String(s.targetReps || '10').replace(/[^0-9]/g, ''), 10) || 10;
        const diff = repsDone - targetGoal;
        const tmPct = diff > 0 ? Math.min(3.0, Math.round(diff * 0.5 * 10) / 10) : (diff < 0 ? Math.max(-5.0, diff * 1.0) : 0);
        ex.amrapVerdict = `SBS RTF: ${repsDone}/${targetGoal}r → TM ${tmPct > 0 ? '+' : ''}${tmPct}% next week`;
      }
    }

    // 6. Rep-Zone Bucket PR Detection (1-2r, 3-5r, 6-8r, 9-12r, 13+r)
    const curSchemeClean = normalizeSchemeName(ex.scheme || 'Straight Sets');
    const skipZonePr = isNonDiagSession || Boolean(nonDiagSchemes[curSchemeClean] && curSchemeClean !== 'Inverted Juggernaut');
    if (meta.w && meta.r && !skipZonePr && typeof core.computeRepZoneMatrix === 'function' && typeof core.getRepZoneForReps === 'function') {
      if (!state.sessionRepMaxPRs) state.sessionRepMaxPRs = {};
      const zoneMatrix = core.computeRepZoneMatrix(ex.exercise, cleanMods, sessionDate);
      let bestNewRm = null;
      (ex.sets || []).forEach(wSet => {
        if (!wSet || !wSet.done) return;
        const w = Number(wSet.actualWeight) || 0;
        const r = Number(wSet.actualReps) || 0;
        if (w <= 0 || r < 1) return;
        const zone = core.getRepZoneForReps(r);
        if (!zone) return;
        const prev = zoneMatrix[zone.id];
        const score = w * (1 + (r / 30));
        const beatsPrev = prev && (
          score > (prev.score + 0.25) ||
          (w > prev.weight && r >= prev.reps) ||
          (w >= prev.weight && r > prev.reps)
        );
        if (beatsPrev) {
          if (!bestNewRm || score > bestNewRm.score) {
            bestNewRm = {
              zoneId: zone.id,
              zoneLabel: zone.label,
              reps: r,
              weight: w,
              prevWeight: prev.weight,
              prevReps: prev.reps,
              diff: Math.round((w - prev.weight) * 10) / 10,
              score
            };
          }
        }
      });
      if (bestNewRm) {
        const prevBadge = state.sessionRepMaxPRs[variantKey];
        const isFresh = !prevBadge || bestNewRm.score > (prevBadge.score || 0) || bestNewRm.zoneId !== prevBadge.zoneId;
        state.sessionRepMaxPRs[variantKey] = bestNewRm;
        if (playAlerts && isFresh) {
          triggerHaptic([50, 30, 80]);
          playAudioBeep(1046, 0.22);
          showToast(`New ${bestNewRm.zoneLabel} PR: ${bestNewRm.weight}×${bestNewRm.reps} (prev ${bestNewRm.prevWeight}×${bestNewRm.prevReps})!`);
        }
      } else {
        delete state.sessionRepMaxPRs[variantKey];
      }
    }
  }

  // ==========================================================================
  // EMERGING STRATEGIES (ES) RUNTIME ENHANCEMENTS:
  // 1. Auto-Monday Week Rollover via blockStartDate + Open-Ended ES Projection
  // 2. DUP/ES Hybrid "Non-Diag (Skipped)" Guard
  // 3. 1-Tap ES Pivot Variation Swaps (Auto-Backup & Auto-Restore)
  // ==========================================================================
  function getMondayIsoForDate(dateInput = null) {
    let d = new Date();
    if (typeof dateInput === 'string' && dateInput.includes('-')) {
      const [y, m, day] = dateInput.split('-').map(Number);
      if (y && m && day) d = new Date(y, m - 1, day);
    } else if (dateInput instanceof Date) {
      d = new Date(dateInput);
    }
    d.setHours(0, 0, 0, 0);
    const dow = d.getDay();
    const diff = (dow === 0 ? -6 : 1) - dow;
    d.setDate(d.getDate() + diff);
    return formatIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function computeAutoMondayWeek(blockStartDate, refDate = null) {
    if (!blockStartDate || !String(blockStartDate).includes('-')) return 1;
    const [sy, sm, sd] = String(blockStartDate).split('-').map(Number);
    const startMon = new Date(sy, sm - 1, sd);
    startMon.setHours(0, 0, 0, 0);
    const refMonStr = getMondayIsoForDate(refDate || new Date());
    const [ry, rm, rd] = refMonStr.split('-').map(Number);
    const refMon = new Date(ry, rm - 1, rd);
    refMon.setHours(0, 0, 0, 0);
    const diffWks = Math.floor((refMon - startMon) / (7 * 86400000));
    return Math.max(1, diffWks + 1);
  }

  const PIVOT_VARIATION_MAP = {
    'Squat': 'Front Squat',
    'Bench Press': 'Incline Bench',
    'Deadlift (conv)': 'RDL',
    'Deadlift (sumo)': 'RDL',
    'Standing Military': 'Seated Military'
  };

  function applyPivotMainSwaps() {
    if (!state.customSplitBlueprints) return 0;
    if (!state.prePivotSplitBackup) {
      state.prePivotSplitBackup = JSON.parse(JSON.stringify(state.customSplitBlueprints));
    }
    let swapped = 0;
    Object.keys(state.customSplitBlueprints).forEach(sp => {
      const list = state.customSplitBlueprints[sp];
      if (!Array.isArray(list)) return;
      list.forEach(slot => {
        if (!slot || slot.tier !== 'Main') return;
        const alt = PIVOT_VARIATION_MAP[slot.exercise];
        if (alt) {
          slot.exercise = alt;
          slot.modifiers = [];
          swapped++;
        }
      });
    });
    return swapped;
  }

  function restorePrePivotSplits() {
    if (!state.prePivotSplitBackup) return false;
    state.customSplitBlueprints = JSON.parse(JSON.stringify(state.prePivotSplitBackup));
    delete state.prePivotSplitBackup;
    return true;
  }

  // Upgrade core.getMesocyclePosition to support Auto-Monday blockStartDate & Open-Ended ES future projection
  if (typeof core.getMesocyclePosition === 'function' && !core._esPosUpgraded) {
    core._esPosUpgraded = true;
    const upgradedGetPos = function(targetDate = null) {
      if (!state.mesocycle || !state.mesocycle.length) {
        return { blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } };
      }
      const activeIdx = Math.min(Math.max(0, Number(state.activeBlockIdx) || 0), state.mesocycle.length - 1);
      const activeBlock = state.mesocycle[activeIdx] || state.mesocycle[0];
      const isOpenEnded = Boolean(activeBlock.openEnded);
      const maxBlockWeeks = Math.max(1, Number(activeBlock.weeks) || 3);

      // Auto-Monday week calculation when enabled and blockStartDate is stamped
      const autoMonday = state.settings?.autoMondayWeek !== false;
      let baseWeek = Math.max(1, Number(state.activeWeek) || 1);
      if (autoMonday && activeBlock.blockStartDate) {
        const calcW = computeAutoMondayWeek(activeBlock.blockStartDate, new Date());
        baseWeek = isOpenEnded ? calcW : Math.min(calcW, maxBlockWeeks);
        if (state.activeWeek !== baseWeek) state.activeWeek = baseWeek;
      } else if (!isOpenEnded) {
        baseWeek = Math.min(baseWeek, maxBlockWeeks);
      }

      if (!targetDate) {
        return { blockIdx: activeIdx, week: baseWeek, phase: activeBlock.phase, block: activeBlock };
      }

      try {
        const todayMonStr = getMondayIsoForDate(new Date());
        const targetMonStr = getMondayIsoForDate(targetDate);
        const [ty, tm, td] = todayMonStr.split('-').map(Number);
        const [cy, cm, cd] = targetMonStr.split('-').map(Number);
        const diffWeeks = Math.floor((new Date(cy, cm - 1, cd) - new Date(ty, tm - 1, td)) / (7 * 86400000));
        if (diffWeeks <= 0) {
          if (autoMonday && activeBlock.blockStartDate) {
            const exactW = computeAutoMondayWeek(activeBlock.blockStartDate, targetDate);
            return { blockIdx: activeIdx, week: isOpenEnded ? exactW : Math.min(exactW, maxBlockWeeks), phase: activeBlock.phase, block: activeBlock };
          }
          return { blockIdx: activeIdx, week: baseWeek, phase: activeBlock.phase, block: activeBlock };
        }

        // Open-ended ES blocks keep incrementing weeks into the future instead of capping at block.weeks
        if (isOpenEnded) {
          return { blockIdx: activeIdx, week: baseWeek + diffWeeks, phase: activeBlock.phase, block: activeBlock };
        }

        let remWeeks = diffWeeks;
        let bIdx = activeIdx;
        let wNum = baseWeek;
        while (remWeeks > 0 && bIdx < state.mesocycle.length) {
          const bLimit = Math.max(1, Number(state.mesocycle[bIdx].weeks) || 3);
          if (wNum < bLimit) {
            wNum++;
            remWeeks--;
          } else if (bIdx < state.mesocycle.length - 1) {
            bIdx++;
            wNum = 1;
            remWeeks--;
          } else {
            wNum = bLimit;
            break;
          }
        }
        const resolvedBlock = state.mesocycle[bIdx];
        return { blockIdx: bIdx, week: wNum, phase: resolvedBlock.phase, block: resolvedBlock };
      } catch (e) {}

      return { blockIdx: activeIdx, week: baseWeek, phase: activeBlock.phase, block: activeBlock };
    };
    core.getMesocyclePosition = upgradedGetPos;
    window.apexCore.getMesocyclePosition = upgradedGetPos;
  }

  // Upgrade core.computeEmergingStrategiesSummary with DUP/ES "Non-Diag (Skipped)" Guard
  if (typeof core.computeEmergingStrategiesSummary === 'function' && !core._esGuardUpgraded) {
    core._esGuardUpgraded = true;
    const origEsFn = core.computeEmergingStrategiesSummary;
    const wrappedEsFn = function() {
      const res = origEsFn.apply(this, arguments);
      if (!res || !Array.isArray(res.lifts)) return res;
      const nonDiagSchemes = core.NON_DIAGNOSTIC_E1RM_SCHEMES || {};
      const curMonStr = getMondayIsoForDate(new Date());
      const nonDiagThisWeekSet = new Set();
      Object.keys(state.dayLogs || {}).forEach(dKey => {
        if (normalizeDateKey(dKey) < curMonStr) return;
        const wk = state.dayLogs[dKey]?.workout;
        if (!wk || !wk.done || !Array.isArray(wk.exercises)) return;
        wk.exercises.forEach(exObj => {
          if (!exObj || !exObj.exercise) return;
          const sch = normalizeSchemeName(exObj.scheme || 'Straight Sets');
          const vKey = getVariantKey(exObj.exercise, sanitizeModifiers(exObj.modifiers || []));
          const hasDiagSet = !wk.isDeload && !wk.isRecovery && !nonDiagSchemes[sch] && (exObj.sets || []).some(s => {
            if (!s || !s.done) return false;
            const r = Number(s.actualReps) || 0;
            const rpe = roundRpe(s.actualRpe);
            return r >= 1 && r <= 10 && rpe >= 7.0;
          });
          if (!hasDiagSet) nonDiagThisWeekSet.add(vKey);
        });
      });
      res.lifts.forEach(l => {
        if (l && nonDiagThisWeekSet.has(l.variant)) {
          l.nonDiagThisWeek = true;
          if (l.status === 'Past Peak' && Number(l.flatOrDownStreak) <= 1) {
            l.status = 'Non-Diag (Skipped)';
            l.badge = 'bg-slate-700/60 text-slate-300 border-slate-500/60';
          }
        }
      });
      return res;
    };
    core.computeEmergingStrategiesSummary = wrappedEsFn;
    window.apexCore.computeEmergingStrategiesSummary = wrappedEsFn;
  }

  window.apexActionHelpers = {
    safeRender,
    triggerCloudSync,
    triggerHaptic,
    apexConfirm,
    playAudioBeep,
    getBaseAnchorE1rm,
    getExerciseLoad,
    blendE1rmValues,
    getUnifiedE1RM,
    calculate1RmEquivalent,
    dispatchBuildSets,
    resumeStopwatch,
    getMissedSplitsForWeek,
    halveRepTarget,
    applyRecoverySetsTransform,
    applyLinkedSplitForBlock,
    rebuildStagedSlotSets,
    getLastExerciseNote,
    recalculateExerciseTelemetry,
    getMondayIsoForDate,
    computeAutoMondayWeek,
    applyPivotMainSwaps,
    restorePrePivotSplits
  };

  Object.assign(window.appActions, {
    // Equipment & Plate Inventory Controllers
    updateEquipmentSetting(category, field, val) {
      if (!state.equipment) state.equipment = JSON.parse(JSON.stringify(window.apexCore.getEquipmentConfig()));
      if (!state.equipment[category]) state.equipment[category] = {};
      state.equipment[category][field] = Number(val) || 0;
      persist();
      triggerCloudSync(1500);
      safeRender();
    },

    updateBarWeight(barName, val) {
      if (!state.equipment) state.equipment = JSON.parse(JSON.stringify(window.apexCore.getEquipmentConfig()));
      if (!state.equipment.bars) state.equipment.bars = {};
      state.equipment.bars[barName] = Math.max(0, Number(val) || 45);
      persist();
      triggerCloudSync(1500);
      safeRender();
    },

    syncLiveAnchor(exIdx) {
    const ex = state.activeWorkout[exIdx];
    if (!ex || !ex.liveAnchorSync) return;

    const info = ex.liveAnchorSync;
    if (info.mode === 'top_set_backoff' && info.scaledBackoffLoad > 0) {
      ex.sets.forEach((s, idx) => {
        if (idx > 0 && !s.done) {
          s.targetLoad = info.scaledBackoffLoad;
          s.actualWeight = info.scaledBackoffLoad;
        }
      });
      showToast(`Synced back-offs to ${info.scaledBackoffLoad} lbs (-${info.dropPct}% off Set 1)`);
    } else {
      const newE1 = info.liveE1;
      ex.e1rm = newE1;
      if (typeof buildSets === 'function') {
        const freshSets = buildSets(ex.scheme, newE1, ex.factor || 1.0, ex.tier || 'Main', ex.exercise, ex.modifiers, { isGrounding: false });
        ex.sets = ex.sets.map((s, idx) => s.done ? s : (freshSets[idx] || s));
      }
      showToast(`Synced remaining sets to ${newE1} lbs live e1RM`);
    }

    delete ex.liveAnchorSync;
    persist();
    triggerCloudSync(1500);
    safeRender();
  },
  

    // Navigation & Shell
    // --- Inline Load & Planner Calculators ---
 // --- Inline Load & e1RM Calculator Actions ---
  toggleExerciseCalc(exIdx) {
    if (state.openExerciseCalc === exIdx) {
      state.openExerciseCalc = null;
    } else {
      state.openExerciseCalc = exIdx;
      if (!state.exerciseCalcState) state.exerciseCalcState = {};
      if (!state.exerciseCalcState[exIdx]) {
        state.exerciseCalcState[exIdx] = { 
          calcMode: 'rpe', // 'rpe' | 'pct'
          reps: 8, 
          rpe: 8.0, 
          modPct: 0, 
          directPct: 75,
          customE1rm: null 
        };
      }
    }
    safeRender();
  },

  updateExerciseCalc(exIdx, field, val) {
    if (!state.exerciseCalcState) state.exerciseCalcState = {};
    if (!state.exerciseCalcState[exIdx]) {
      state.exerciseCalcState[exIdx] = { 
        calcMode: 'rpe', 
        reps: 8, 
        rpe: 8.0, 
        modPct: 0, 
        directPct: 75, 
        customE1rm: null 
      };
    }
    state.exerciseCalcState[exIdx][field] = val;
    safeRender();
  },

  updateCalcFromLoad(exIdx, loadVal) {
    if (!state.exerciseCalcState) state.exerciseCalcState = {};
    if (!state.exerciseCalcState[exIdx]) {
      state.exerciseCalcState[exIdx] = { 
        calcMode: 'rpe', 
        reps: 8, 
        rpe: 8.0, 
        modPct: 0, 
        directPct: 75, 
        customE1rm: null 
      };
    }
    const calc = state.exerciseCalcState[exIdx];
    const load = Number(loadVal) || 0;

    let effectiveDecimal = 0.75;
    if (calc.calcMode === 'pct') {
      effectiveDecimal = (Number(calc.directPct) || 75) / 100;
    } else {
      const rawPct = typeof getPct === 'function' ? getPct(Number(calc.reps) || 8, Number(calc.rpe) || 8.0) : 80.7;
      const basePct = rawPct <= 1 ? rawPct * 100 : rawPct;
      effectiveDecimal = (basePct + (Number(calc.modPct) || 0)) / 100;
    }

    const activeWk = state.activeWorkout || state.stagedWorkout;
    const exArr = Array.isArray(activeWk) ? activeWk : activeWk?.exercises;
    const curExObj = exArr?.[exIdx];
    const isBilat = curExObj ? isBilateralDumbbell(curExObj.exercise, sanitizeModifiers(curExObj.modifiers || [])) : false;
    const totalLoad = isBilat ? (load * 2) : load;
    if (totalLoad > 0 && effectiveDecimal > 0) {
      calc.customE1rm = Math.round(totalLoad / effectiveDecimal);
    }
    safeRender();
  },

  resetExerciseCalcE1rm(exIdx) {
    if (state.exerciseCalcState && state.exerciseCalcState[exIdx]) {
      state.exerciseCalcState[exIdx].customE1rm = null;
    }
    safeRender();
  },

  useHistoryInCalc(exIdx, weight, reps, rpe) {
    if (!state.exerciseCalcState) state.exerciseCalcState = {};
    if (!state.exerciseCalcState[exIdx]) {
      state.exerciseCalcState[exIdx] = { calcMode: 'rpe', reps: 8, rpe: 8.0, modPct: 0, directPct: 75, customE1rm: null };
    }
    const calc = state.exerciseCalcState[exIdx];
    calc.reps = Number(reps) || 8;
    calc.rpe = Number(rpe) || 8.0;
    calc.calcMode = 'rpe';

    if (weight && reps && rpe) {
      const activeWk = state.activeWorkout || state.stagedWorkout;
      const exArr = Array.isArray(activeWk) ? activeWk : activeWk?.exercises;
      const curExObj = exArr?.[exIdx];
      const isBilat = curExObj ? isBilateralDumbbell(curExObj.exercise, sanitizeModifiers(curExObj.modifiers || [])) : false;
      const rawPct = typeof getPct === 'function' ? getPct(calc.reps, calc.rpe) : 80.7;
      const decPct = (rawPct > 1 ? rawPct / 100 : rawPct) || 0.8;
      calc.customE1rm = Math.round((isBilat ? Number(weight) * 2 : Number(weight)) / decPct);
    }

    triggerHaptic(40);
    showToast(`Loaded ${weight} lbs × ${reps} @${Number(rpe).toFixed(1)} into calculator`);
    safeRender();
  },

  applyCalcToSet(exIdx, setIdx, targetLoad, targetReps) {
    const activeWorkout = state.activeWorkout || state.stagedWorkout;
    if (!activeWorkout) return;
    const exList = Array.isArray(activeWorkout) ? activeWorkout : activeWorkout.exercises;
    if (!exList || !exList[exIdx]) return;
    const targetSet = exList[exIdx].sets?.[setIdx];
    if (!targetSet) return;

    if (targetLoad !== undefined && targetLoad !== null) {
      targetSet.targetLoad = targetLoad;
      targetSet.actualWeight = targetLoad;
    }
    if (targetReps !== undefined && targetReps !== null) {
      targetSet.targetReps = targetReps;
      targetSet.actualReps = targetReps;
    }
    
    persist();
    triggerHaptic(50);
    showToast(`Applied ${targetLoad} lbs × ${targetReps} to S${setIdx + 1}`);
    safeRender();
  },

  applyCalcE1rmToAll(exIdx, newE1rm) {
    const activeWorkout = state.activeWorkout || state.stagedWorkout;
    if (!activeWorkout) return;
    const exList = Array.isArray(activeWorkout) ? activeWorkout : activeWorkout.exercises;
    const ex = exList?.[exIdx];
    const e1 = Math.round(Number(newE1rm) || 0);
    if (!ex || e1 <= 0) return;

    const cleanMods = sanitizeModifiers(ex.modifiers || []);
    const sessionDate = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
    const buildOpts = {
      dateKey: sessionDate,
      isGrounding: Boolean(ex.isGrounding),
      skipBackoffs: Boolean(ex.skipBackoffs)
    };
    if (state.activeWorkoutContext?.phase) buildOpts.phase = state.activeWorkoutContext.phase;

    // Temporarily bypass baseOnLastWorkout so the exact user-chosen calculator e1RM drives all open sets
    const prevBaseOnLast = state.settings?.baseOnLastWorkout;
    let freshSets = [];
    try {
      if (state.settings) state.settings.baseOnLastWorkout = false;
      freshSets = dispatchBuildSets(ex.scheme, e1, 1.0, ex.tier || 'Main', ex.exercise, cleanMods, buildOpts);
    } finally {
      if (state.settings) state.settings.baseOnLastWorkout = prevBaseOnLast;
    }

    if (!Array.isArray(freshSets) || !freshSets.length) return;

    let updatedCount = 0;
    ex.e1rm = e1;
    delete ex.liveAnchorSync;
    ex.sets = (ex.sets || []).map((oldSet, idx) => {
      if (oldSet && oldSet.done) return oldSet;
      const rep = freshSets[idx] || freshSets[freshSets.length - 1];
      if (!rep) return oldSet;
      updatedCount++;
      return {
        ...oldSet,
        label: rep.label || oldSet.label,
        targetLoad: rep.targetLoad,
        actualWeight: rep.targetLoad,
        targetReps: rep.targetReps,
        actualReps: rep.actualReps,
        targetRpe: rep.targetRpe,
        actualRpe: rep.targetRpe
      };
    });

    persist();
    triggerCloudSync(1500);
    triggerHaptic(50);
    showToast(`Applied ${e1} lbs e1RM across ${updatedCount} open set${updatedCount === 1 ? '' : 's'}`);
    safeRender();
  },

  togglePlannerCalc() {
    state.plannerCalcOpen = !state.plannerCalcOpen;
    if (!state.plannerCalcState) {
      state.plannerCalcState = { reps: 8, rpe: 8.0, modPct: 0, directPct: '' };
    }
    safeRender();
  },

  updatePlannerCalc(field, val) {
    if (!state.plannerCalcState) {
      state.plannerCalcState = { reps: 8, rpe: 8.0, modPct: 0, directPct: '' };
    }
    state.plannerCalcState[field] = val;

    const resEl = document.getElementById('planner-calc-result');
    const subEl = document.getElementById('planner-calc-sub');
    const applyBtn = document.getElementById('planner-calc-apply-btn');
    if (resEl && state.plannerModal) {
      const calc = state.plannerCalcState;
      const cleanRpe = roundRpe(state.plannerModal.rpe);
      const baseE1rm = Number(getE1RM(state.plannerModal.weight, state.plannerModal.reps, cleanRpe) || 0);
      const rounding = Number(state.settings?.rounding) || 5;
      let effectivePct = 0;
      if (calc.directPct !== '' && calc.directPct !== null && !isNaN(Number(calc.directPct))) {
        effectivePct = Number(calc.directPct);
      } else {
        const rawPct = typeof getPct === 'function' ? getPct(Number(calc.reps) || 8, Number(calc.rpe) || 8.0) : 80.7;
        const basePct = rawPct <= 1 ? rawPct * 100 : rawPct;
        effectivePct = Math.round((basePct + (Number(calc.modPct) || 0)) * 10) / 10;
      }
      const calculatedLoad = baseE1rm > 0
        ? Math.round((baseE1rm * (effectivePct / 100)) / rounding) * rounding
        : 0;
      resEl.innerHTML = `Result: <span class="text-white text-sm font-bold">${calculatedLoad} lbs</span> @ ${effectivePct.toFixed(1)}%`;
      if (subEl) {
        subEl.textContent = calc.directPct
          ? 'Direct % active'
          : `${calc.reps}r @${Number(calc.rpe).toFixed(1)} ${Number(calc.modPct) >= 0 ? '+' : ''}${calc.modPct}%`;
      }
      if (applyBtn) {
        applyBtn.setAttribute('onclick', `appActions.applyPlannerCalc(${calculatedLoad}, ${Number(calc.reps) || 8})`);
      }
      return;
    }
    safeRender();
  },

  applyPlannerCalc(load, reps) {
    if (!state.plannerModal) return;
    if (load) appActions.updatePlannerInput('weight', load);
    if (reps) appActions.updatePlannerInput('reps', reps);
    triggerHaptic(50);
    showToast(`Planner updated to ${load} lbs × ${reps}`);
  },
    toggleDrawer(e) { if (e?.stopPropagation) e.stopPropagation(); state.drawerOpen = !state.drawerOpen; safeRender(); },
    navigate(screen, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (screen !== 'logger' && state.keepScreenAwake) {
        state.keepScreenAwake = false;
        releaseWakeLock(false);
      }
      if (screen === 'about') {
        state.systemGuideTab = 'system';
        state.screen = 'guide';
      } else {
        state.screen = screen;
      }
      state.drawerOpen = false;
      safeRender();
    },

    setSystemGuideTab(tab) {
      state.systemGuideTab = ['howto', 'faq', 'system'].includes(tab) ? tab : 'howto';
      safeRender();
    },

    async toggleKeepScreenAwake(e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!('wakeLock' in navigator)) {
        showToast('Screen Wake Lock is not supported on this browser.');
        return;
      }
      if (state.keepScreenAwake) {
        state.keepScreenAwake = false;
        await releaseWakeLock(false);
        showToast('Keep Screen On: OFF');
        safeRender();
      } else {
        state.keepScreenAwake = true;
        const ok = await requestWakeLock();
        if (!ok) {
          state.keepScreenAwake = false;
          showToast('Could not enable Keep Screen On.');
        } else {
          triggerHaptic(30);
          showToast('Keep Screen On: ON (auto-off after 15m idle)');
        }
        safeRender();
      }
    },
    changeMonth(delta) { state.month += delta; if (state.month > 11) { state.month = 0; state.year++; } if (state.month < 0) { state.month = 11; state.year--; } safeRender(); },
    jumpToToday() { const t = new Date(); state.year = t.getFullYear(); state.month = t.getMonth(); state.selectedDay = t.getDate(); safeRender(); },

    quickLaunchToday(mode = 'plan') {
      const t = new Date();
      state.year = t.getFullYear();
      state.month = t.getMonth();
      state.selectedDay = t.getDate();
      const todayKey = formatIsoDate(state.year, state.month, state.selectedDay);
      if (state.activeWorkout && state.activeWorkout.length > 0 && state.activeWorkoutDateKey === todayKey) {
        state.screen = 'logger';
        safeRender();
        return;
      }
      if (mode === 'review' && state.dayLogs?.[todayKey]?.workout?.done) {
        window.appActions.viewCompletedSession(todayKey);
        return;
      }
      window.appActions.initStaging({ mode: mode || 'plan' });
    },

    convertTodayToRecovery() {
      const t = new Date();
      state.year = t.getFullYear();
      state.month = t.getMonth();
      state.selectedDay = t.getDate();
      if (state.screen === 'staging') {
        window.appActions.setStagingRecoveryMode('sets_reps');
      } else {
        window.appActions.initStaging({ mode: 'plan', recoveryMode: 'sets_reps' });
        showToast('Staged Today as Recovery Session (½ Sets & Reps)');
      }
    },

    insertDeloadWeekNow() {
      if (!Array.isArray(state.mesocycle)) state.mesocycle = [];
      const curIdx = Math.min(Math.max(0, Number(state.activeBlockIdx) || 0), state.mesocycle.length);
      if (state.mesocycle[curIdx]?.phase === 'Deload') {
        state.activeWeek = 1;
        persist();
        showToast('Already on a Deload block (Week 1).');
        safeRender();
        return;
      }
      state.mesocycle.splice(curIdx, 0, {
        id: Date.now(),
        phase: 'Deload',
        weeks: 1,
        progressionMode: 'load',
        rpeCap: 6.5,
        notes: 'Inserted 1-week systemic fatigue deload'
      });
      state.activeBlockIdx = curIdx;
      state.activeWeek = 1;
      state.savedStaged = {};
      persist();
      window.pushToCloud(false);
      triggerHaptic(60);
      showToast('Inserted 1-Week Deload Block (RPE Cap @6.5)');
      safeRender();
    },

    openQuickJump() {
      state.quickJumpModal = { open: true, query: '' };
      safeRender();
      setTimeout(() => {
        const inp = document.getElementById('apex-quick-jump-input');
        if (inp) inp.focus();
      }, 30);
    },

    closeQuickJump() {
      if (state.quickJumpModal) state.quickJumpModal.open = false;
      safeRender();
    },

    setQuickJumpQuery(q) {
      if (!state.quickJumpModal) state.quickJumpModal = { open: true, query: '' };
      state.quickJumpModal.query = String(q || '');
      const listEl = document.getElementById('apex-quick-jump-list');
      if (listEl && typeof window.renderQuickJumpListItems === 'function') {
        listEl.innerHTML = window.renderQuickJumpListItems(state.quickJumpModal.query);
      } else {
        safeRender();
      }
    },

    runQuickJump(targetId) {
      if (state.quickJumpModal) state.quickJumpModal.open = false;
      if (targetId === 'coach') {
        if (typeof window.appActions.toggleCoachDrawer === 'function') window.appActions.toggleCoachDrawer();
        return;
      }
      if (targetId === 'today') {
        window.appActions.quickLaunchToday('plan');
        return;
      }
      window.appActions.navigate(targetId);
    },

    logNextOpenSet() {
      if (state.screen !== 'logger' || !Array.isArray(state.activeWorkout)) return false;
      for (let exIdx = 0; exIdx < state.activeWorkout.length; exIdx++) {
        const sets = state.activeWorkout[exIdx]?.sets || [];
        for (let sIdx = 0; sIdx < sets.length; sIdx++) {
          if (sets[sIdx] && !sets[sIdx].done) {
            window.appActions.logSet(exIdx, sIdx);
            showToast(`Logged ${state.activeWorkout[exIdx].exercise} S${sIdx + 1}`);
            return true;
          }
        }
      }
      return false;
    },
// RPE Chart Actions
  selectRpeProfile(id) {
    state.activeRpeProfileId = id;
    state.editingRpeProfile = JSON.parse(JSON.stringify(state.rpeProfiles[id]));
    persist();
    safeRender();
  },

  createNewRpeProfile() {
    const name = prompt("Enter profile name:", "New Profile");
    if (!name) return;
    const newId = 'rpe_' + Date.now();
    const newProf = {
      id: newId,
      name: name,
      matrix: extendRpeMatrix(DEFAULT_HIGH_CAPACITY_BASE, 50)
    };
    state.rpeProfiles[newId] = newProf;
    state.activeRpeProfileId = newId;
    state.editingRpeProfile = JSON.parse(JSON.stringify(newProf));
    persist();
    triggerCloudSync(1000);
    safeRender();
  },

  updateRpeProfileName(name) {
    if (state.editingRpeProfile) state.editingRpeProfile.name = name;
  },

  updateRpeCell(rep, rpe, val) {
    if (!state.editingRpeProfile.matrix[rep]) state.editingRpeProfile.matrix[rep] = {};
    state.editingRpeProfile.matrix[rep][rpe] = Number(val);
    safeRender();
  },

  autoExtendActiveChart() {
    state.editingRpeProfile.matrix = extendRpeMatrix(state.editingRpeProfile.matrix, 50);
    showToast("Extrapolated reps 13-50 based on 6-12 curve");
    safeRender();
  },

  saveCurrentRpeProfile() {
    const id = state.editingRpeProfile.id;
    state.rpeProfiles[id] = JSON.parse(JSON.stringify(state.editingRpeProfile));
    state.activeRpeProfileId = id;
    persist();
    triggerCloudSync(1000);
    showToast(`Updated "${state.editingRpeProfile.name}" RPE Chart`);
    safeRender();
  },

  saveNewRpeProfile() {
    const name = prompt("Name for new profile:", `${state.editingRpeProfile.name} (Copy)`);
    if (!name) return;
    const newId = 'rpe_' + Date.now();
    state.editingRpeProfile.id = newId;
    state.editingRpeProfile.name = name;
    state.rpeProfiles[newId] = JSON.parse(JSON.stringify(state.editingRpeProfile));
    state.activeRpeProfileId = newId;
    persist();
    triggerCloudSync(1000);
    showToast(`Created "${name}"`);
    safeRender();
  },

  deleteRpeProfile() {
    const id = state.editingRpeProfile.id;
    if (Object.keys(state.rpeProfiles).length <= 1) {
      showToast("Cannot delete the only remaining profile");
      return;
    }
    apexConfirm('Delete RPE Profile', `Delete profile "${state.editingRpeProfile.name}"?`, () => {
      delete state.rpeProfiles[id];
      state.activeRpeProfileId = Object.keys(state.rpeProfiles)[0];
      state.editingRpeProfile = JSON.parse(JSON.stringify(state.rpeProfiles[state.activeRpeProfileId]));
      persist();
      triggerCloudSync(1000);
    });
  },
    // Date Selection & Modal Activation
    selectDate(d) {
      state.selectedDay = Number(d);
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      const l = (state.dayLogs && state.dayLogs[k]) || {};
      
      state.formMetrics.weight = (l && l.weight !== undefined && l.weight !== null && l.weight !== '') ? Number(l.weight) : '';
      
      if (l && l.recovery && l.recovery.metrics) {
        state.formMetrics = {
          ...state.formMetrics,
          ...l.recovery.metrics,
          muscleSoreness: l.recovery.metrics.muscleSoreness ? { ...l.recovery.metrics.muscleSoreness } : {}
        };
      } else {
        state.formMetrics.sleep = 3;
        state.formMetrics.pushSoreness = 4;
        state.formMetrics.pullSoreness = 4;
        state.formMetrics.legSoreness = 4;
        state.formMetrics.energy = 4;
        state.formMetrics.stress = 4;
        state.formMetrics.motivation = 4;
        state.formMetrics.muscleSoreness = {};
      }

      state.dateActionModal = { open: true, d: state.selectedDay };
      safeRender();
    },

    closeDateActionModal() { state.dateActionModal.open = false; safeRender(); },

    // Bodyweight Controllers
    setFormWeight(val) { 
      state.formMetrics.weight = val === '' ? '' : Math.round(Number(val) * 10) / 10;
      persist();
      triggerCloudSync(2500);
    },

    quickSaveBw(dateKey, val) {
      const k = normalizeDateKey(dateKey);
      if (!state.dayLogs) state.dayLogs = {};
      if (!state.dayLogs[k]) state.dayLogs[k] = {};

      if (val === '' || val === null || val === undefined) {
        delete state.dayLogs[k].weight;
        state.formMetrics.weight = '';
        showToast(`Cleared weigh-in for ${k}`);
      } else {
        const num = parseFloat(val);
        if (isNaN(num) || num <= 0) return;
        const rounded = Math.round(num * 10) / 10;
        state.dayLogs[k].weight = rounded;
        state.formMetrics.weight = rounded;
        if (state.profile) state.profile.bodyweight = rounded;
        showToast(`Saved BW: ${rounded} lbs for ${k}`);
        triggerHaptic(50);
      }

      persist();
      triggerCloudSync(1500);
      safeRender();
    },

    quickSaveWaist(dateKey, val) {
      const k = normalizeDateKey(dateKey);
      if (!state.dayLogs) state.dayLogs = {};
      if (!state.dayLogs[k]) state.dayLogs[k] = {};

      if (val === '' || val === null || val === undefined || String(val).trim() === '') {
        delete state.dayLogs[k].waist;
        showToast(`Cleared waist for ${k}`);
      } else {
        const num = parseFloat(val);
        if (isNaN(num) || num < 15 || num > 80) {
          showToast('Enter waist in inches (15–80)');
          return;
        }
        const rounded = Math.round(num * 10) / 10;
        state.dayLogs[k].waist = rounded;
        showToast(`Saved waist: ${rounded}" for ${k}`);
        triggerHaptic(40);
      }

      persist();
      triggerCloudSync(1500);
      safeRender();
    },

    // Readiness & Check-In
    setMetricValue(param, val) {
      state.formMetrics[param] = Number(val);
      persist();
      triggerCloudSync(2500);
      safeRender();
    },

    updateMetric(p, val) {
      state.formMetrics[p] = Number(val);
      const score = getReadinessScore();
      const band = getReadinessBand(score);

      const scoreEl = document.getElementById('readiness-score-text');
      if (scoreEl) scoreEl.innerText = `Readiness: ${score}% (${band.name})`;
      const valEl = document.getElementById(`val-${p}`);
      if (valEl) valEl.innerText = `${val}/5`;
      const descEl = document.getElementById(`desc-${p}`);
      if (descEl && core.metricDescs && core.metricDescs[p]) descEl.innerText = core.metricDescs[p][val];
      persist();
      triggerCloudSync(2500);
    },

    saveCheckin() {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      if (!state.dayLogs[k]) state.dayLogs[k] = {};
      const score = getReadinessScore();
      const band = getReadinessBand(score);

      const cleanPinpoints = {};
      if (state.formMetrics.muscleSoreness && typeof state.formMetrics.muscleSoreness === 'object') {
        Object.entries(state.formMetrics.muscleSoreness).forEach(([m, v]) => {
          const num = Number(v);
          if (num >= 1 && num <= 5) cleanPinpoints[m] = num;
        });
      }

      state.dayLogs[k].recovery = {
        score: score,
        band: band.name,
        metrics: {
          sleep: state.formMetrics.sleep,
          pushSoreness: state.formMetrics.pushSoreness,
          pullSoreness: state.formMetrics.pullSoreness,
          legSoreness: state.formMetrics.legSoreness,
          energy: state.formMetrics.energy,
          stress: state.formMetrics.stress,
          motivation: state.formMetrics.motivation,
          ...(Object.keys(cleanPinpoints).length ? { muscleSoreness: cleanPinpoints } : {})
        }
      };

      persist();
      window.pushToCloud(false);
      showToast(`Logged Readiness: ${score}% (${band.name})`);
      triggerHaptic(60);
      state.screen = 'calendar';
      safeRender();
    },

    setCheckinSorenessMode(mode) {
      if (!state.settings) state.settings = {};
      state.settings.checkinSorenessMode = (mode === 'map') ? 'map' : 'chips';
      persist();
      safeRender();
    },

    toggleCheckinPinpoint() {
      state.checkinPinpointOpen = !state.checkinPinpointOpen;
      safeRender();
    },

    selectCheckinMapMuscle(muscle) {
      state.checkinSelectedMuscle = (state.checkinSelectedMuscle === muscle) ? null : muscle;
      safeRender();
    },

    setMuscleSorenessPinpoint(muscle, val) {
      if (!state.formMetrics.muscleSoreness || typeof state.formMetrics.muscleSoreness !== 'object') {
        state.formMetrics.muscleSoreness = {};
      }
      const num = Number(val);
      if (!num || num < 1 || num > 5) {
        delete state.formMetrics.muscleSoreness[muscle];
      } else {
        state.formMetrics.muscleSoreness[muscle] = num;
      }
      persist();
      triggerCloudSync(2500);
      safeRender();
    },

    clearAllMuscleSorenessPinpoints() {
      state.formMetrics.muscleSoreness = {};
      state.checkinSelectedMuscle = null;
      persist();
      safeRender();
    },

    toggleExMuscleOverride(exName) {
      state.activeMuscleOverrideEx = (state.activeMuscleOverrideEx === exName) ? null : exName;
      if (state.activeMuscleOverrideEx) state.activeRepOverrideEx = null;
      safeRender();
    },

    cycleExMuscleWeight(exName, muscle) {
      if (!state.settings) state.settings = {};
      if (!state.settings.exerciseMuscleOverrides) state.settings.exerciseMuscleOverrides = {};
      const current = state.settings.exerciseMuscleOverrides[exName]
        ? { ...state.settings.exerciseMuscleOverrides[exName] }
        : { ...(core.getMuscleAttribution ? core.getMuscleAttribution(exName) : {}) };

      const curVal = Number(current[muscle]) || 0;
      const nextVal = curVal === 0 ? 1.0 : (curVal >= 1.0 ? 0.75 : (curVal >= 0.75 ? 0.5 : 0));
      if (nextVal === 0) {
        delete current[muscle];
      } else {
        current[muscle] = nextVal;
      }
      state.settings.exerciseMuscleOverrides[exName] = current;
      persist();
      triggerCloudSync(1500);
      safeRender();
    },

    resetExMuscleOverride(exName) {
      if (state.settings?.exerciseMuscleOverrides) {
        delete state.settings.exerciseMuscleOverrides[exName];
      }
      persist();
      triggerCloudSync(1500);
      showToast(`Reset muscle map for ${exName}`);
      safeRender();
    },

    setAnalyticsVolumeMapMode(mode) {
      state.analyticsVolumeMapMode = (mode === 'soreness') ? 'soreness' : 'volume';
      safeRender();
    },

    focusVolumeMuscle(muscle) {
      state.analyticsFocusedMuscle = (state.analyticsFocusedMuscle === muscle) ? null : muscle;
      safeRender();
      if (state.analyticsFocusedMuscle) {
        setTimeout(() => {
          const id = 'vol-bar-' + String(muscle).replace(/[^a-z0-9]/gi, '_').toLowerCase();
          const el = document.getElementById(id);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 40);
      }
    },

    // Workout Staging & Templates (Supports Plan, Catch-Up, Custom Detour, and Blank Slate)
    initStaging(opts = {}) {
      if (state.activeWorkout && state.activeWorkout.length && Number(state.activeWorkoutDay) === Number(state.selectedDay) && !opts.forceNew) {
        state.screen = 'logger';
        safeRender();
        return;
      }
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      const mode = opts.mode || 'plan';
      const splitOverride = opts.splitName || (mode === 'blank' ? '__BLANK__' : null);
      const phaseOverride = opts.phase || null;
      const isDetour = (mode === 'custom' || mode === 'blank' || Boolean(phaseOverride));

      const recoveryMode = opts.recoveryMode || null;
      state.stagingContext = {
        mode,
        phaseOverride,
        splitOverride,
        isDetour: isDetour || Boolean(recoveryMode),
        recoveryMode
      };

      let rawSlots = [];
      if (mode === 'blank') {
        rawSlots = [];
      } else if (splitOverride && state.customSplitBlueprints?.[splitOverride]) {
        rawSlots = JSON.parse(JSON.stringify(state.customSplitBlueprints[splitOverride]));
      } else if (mode === 'plan' && state.savedStaged && state.savedStaged[k] && state.savedStaged[k].length > 0) {
        rawSlots = JSON.parse(JSON.stringify(state.savedStaged[k]));
      } else {
        rawSlots = generateBlueprint(state.selectedDay);
      }

      state.stagedSlots = rebuildStagedSlotSets(rawSlots, k, phaseOverride);
      persist();
      state.dateActionModal.open = false;
      state.screen = 'staging';
      state.drawerOpen = false;
      safeRender();
    },

    setStagingPhase(phaseVal) {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      const activePos = getMesocyclePosition(k);
      if (!state.stagingContext) state.stagingContext = { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false };

      const nextPhase = (!phaseVal || phaseVal === '__ACTIVE__') ? null : phaseVal;
      state.stagingContext.phaseOverride = nextPhase;
      state.stagingContext.isDetour = Boolean(nextPhase && nextPhase !== activePos.phase) || state.stagingContext.mode === 'custom' || state.stagingContext.mode === 'blank';

      state.stagedSlots = rebuildStagedSlotSets(state.stagedSlots, k, nextPhase);
      persist();
      showToast(nextPhase ? `Phase switched to ${nextPhase} (Active Block unchanged)` : `Restored Active Block phase (${activePos.phase})`);
      safeRender();
    },

    setStagingSplit(splitName) {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      if (!state.stagingContext) state.stagingContext = { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false };

      const phaseOverride = state.stagingContext.phaseOverride || null;
      if (splitName === '__BLANK__') {
        state.stagingContext.splitOverride = '__BLANK__';
        state.stagingContext.mode = 'blank';
        state.stagingContext.isDetour = true;
        state.stagedSlots = [];
      } else {
        state.stagingContext.splitOverride = splitName;
        const calendarFocus = getDayFocus(state.selectedDay);
        if (splitName !== calendarFocus && state.stagingContext.mode === 'plan') {
          state.stagingContext.mode = 'custom';
        }
        const tpl = state.customSplitBlueprints?.[splitName] ? JSON.parse(JSON.stringify(state.customSplitBlueprints[splitName])) : [];
        state.stagedSlots = rebuildStagedSlotSets(tpl, k, phaseOverride);
      }
      persist();
      showToast(splitName === '__BLANK__' ? 'Cleared to Blank Slate' : `Loaded split: ${splitName}`);
      safeRender();
    },

    setStagingRecoveryMode(mode) {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      if (!state.stagingContext) state.stagingContext = { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false, recoveryMode: null };
      const nextMode = (mode === 'off' || !mode || state.stagingContext.recoveryMode === mode) ? null : mode;
      state.stagingContext.recoveryMode = nextMode;
      if (nextMode) state.stagingContext.isDetour = true;
      state.stagedSlots = rebuildStagedSlotSets(state.stagedSlots, k, state.stagingContext.phaseOverride || null, nextMode);
      persist();
      const labels = { sets_reps: 'Recovery Mode: ½ Sets & Reps (same weight)', sets_load: 'Recovery Mode: ½ Sets & Load (same reps)' };
      showToast(nextMode ? labels[nextMode] : 'Restored Normal Session Targets');
      safeRender();
    },

    setStagingDupOverride(mode) {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      if (!state.stagingContext) state.stagingContext = { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false, dupOverride: 'auto' };
      state.stagingContext.dupOverride = mode || 'auto';
      (state.stagedSlots || []).forEach(sl => { if (sl) { sl.dupOverride = 'auto'; sl.manualSchemeLock = false; } });
      state.stagedSlots = rebuildStagedSlotSets(state.stagedSlots, k, state.stagingContext.phaseOverride || null, state.stagingContext.recoveryMode || null);
      persist();
      showToast(mode === 'auto' ? 'Adaptive DUP: Auto Telemetry Routing' : `Adaptive DUP Override: ${mode.toUpperCase()}`);
      safeRender();
    },

    cycleSlotDupOverride(slotIdx) {
      const slot = state.stagedSlots?.[slotIdx];
      if (!slot) return;
      const order = ['auto', 'force', 'hypertrophy', 'speed'];
      const cur = slot.dupOverride || 'auto';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      slot.dupOverride = next; slot.manualSchemeLock = false;
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      const rebuilt = rebuildStagedSlotSets([slot], k, state.stagingContext?.phaseOverride || null, state.stagingContext?.recoveryMode || null);
      if (rebuilt && rebuilt[0]) state.stagedSlots[slotIdx] = rebuilt[0];
      persist();
      triggerHaptic(30);
      showToast(next === 'auto'
        ? `${slot.exercise}: Auto DUP Routing`
        : `${slot.exercise}: DUP Locked to ${next.toUpperCase()}`);
      safeRender();
    },

    switchMovementToBfr(idx, isMid = false) {
      const target = isMid ? state.activeWorkout?.[idx] : state.stagedSlots?.[idx];
      if (!target) return;
      const bfrScheme = 'BFR Occlusion (30-15-15-15)';
      const cleanMods = sanitizeModifiers(target.modifiers || []);
      const targetDateKey = isMid
        ? (state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey()))
        : formatIsoDate(state.year, state.month, state.selectedDay);

      target.scheme = bfrScheme;
      target.dupOverride = 'bfr';
      target.dupBucket = 'bfr';
      target.showSwapPrompt = false;
      delete target.liveAnchorSync;
      target.fatigueWarning = false;

      if (!isMid) {
        const rebuilt = rebuildStagedSlotSets([target], targetDateKey, state.stagingContext?.phaseOverride || null, state.stagingContext?.recoveryMode || null);
        if (rebuilt && rebuilt[0]) state.stagedSlots[idx] = rebuilt[0];
      } else {
        const anchorE1 = getBaseAnchorE1rm(target.exercise, cleanMods);
        const freshBfrSets = dispatchBuildSets(bfrScheme, anchorE1, 1.0, target.tier || 'Assistance', target.exercise, cleanMods, {
          dateKey: targetDateKey
        });
        const doneSets = (target.sets || []).filter(s => s && s.done);
        target.sets = doneSets.length ? [...doneSets, ...freshBfrSets] : freshBfrSets;
      }

      persist();
      triggerCloudSync(1500);
      triggerHaptic(45);
      showToast(`Switched ${target.exercise} to BFR Occlusion (30-15-15-15 @ 27.5%)`);
      safeRender();
    },

    saveCurrentStagedBlueprint() {
      const k = formatIsoDate(state.year, state.month, state.selectedDay);
      if (!state.savedStaged) state.savedStaged = {};
      state.stagedSlots.forEach(s => { 
        s.modifiers = sanitizeModifiers(s.modifiers);
        s.scheme = normalizeSchemeName(s.scheme);
      });
      state.savedStaged[k] = JSON.parse(JSON.stringify(state.stagedSlots));

      const isDetour = Boolean(state.stagingContext?.isDetour);
      const focus = (state.stagingContext?.splitOverride && state.stagingContext.splitOverride !== '__BLANK__')
        ? state.stagingContext.splitOverride
        : getDayFocus(state.selectedDay);

      if (!isDetour && focus) {
        if (!state.customSplitBlueprints) state.customSplitBlueprints = {};
        state.customSplitBlueprints[focus] = JSON.parse(JSON.stringify(state.stagedSlots));
      }

      persist();
      window.pushToCloud(false);
      showToast(isDetour ? `Saved custom session for ${k}` : `Saved plan and updated template for ${focus}!`);
      triggerHaptic(40);
      safeRender();
    },

    openCopyModal(sourceDateKey, slots) {
      const dKey = normalizeDateKey(sourceDateKey);
      const fallbackSlots = state.dayLogs?.[dKey]?.workout?.exercises || state.stagedSlots || [];
      state.copyModal = {
        open: true,
        sourceDateKey: dKey,
        targetYear: state.year,
        targetMonth: state.month,
        targetDay: state.selectedDay,
        sourceSlots: JSON.parse(JSON.stringify(slots || fallbackSlots))
      };
      safeRender();
    },

    closeCopyModal() { state.copyModal.open = false; safeRender(); },
    setCopyTarget(field, val) { state.copyModal[field] = Number(val); safeRender(); },

    confirmCopyTemplate() {
      const { targetYear, targetMonth, targetDay, sourceSlots } = state.copyModal;
      const targetKey = formatIsoDate(targetYear, targetMonth, targetDay);
      if (!state.savedStaged) state.savedStaged = {};
      sourceSlots.forEach(s => {
        s.tier = s.tier || 'Main';
        s.category = s.category || 'Logged';
        s.modifiers = sanitizeModifiers(s.modifiers);
        s.scheme = normalizeSchemeName(s.scheme);
      });
      state.savedStaged[targetKey] = JSON.parse(JSON.stringify(sourceSlots));
      persist();
      window.pushToCloud(false);
      state.copyModal.open = false;
      showToast(`Copied plan to ${monthNames[targetMonth]} ${targetDay}!`);
      triggerHaptic(50);
      safeRender();
    },

    moveStagedSlot(i, dir) {
      const target = i + dir;
      if (target < 0 || target >= state.stagedSlots.length) return;
      const temp = state.stagedSlots[i];
      state.stagedSlots[i] = state.stagedSlots[target];
      state.stagedSlots[target] = temp;
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    deleteStagedSlot(i) {
      const slot = state.stagedSlots?.[i];
      if (!slot) return;
      apexConfirm('Remove Staged Movement', `Remove "${slot.exercise}" from this staged workout?`, () => {
        state.stagedSlots.splice(i, 1);
        persist();
        triggerCloudSync(2000);
      }, { confirmLabel: 'Remove' });
    },

    changeSlotScheme(i, val) {
      const cleanVal = normalizeSchemeName(val);
      const slot = state.stagedSlots[i];
      if (!slot) return;
      slot.scheme = cleanVal;
      slot.manualSchemeLock = true;
      slot.adaptiveDup = null;
      slot.dupOverride = 'auto';

      const anchorE1 = getBaseAnchorE1rm(slot.exercise, slot.modifiers);
      const targetDateKey = formatIsoDate(state.year, state.month, state.selectedDay);
      const buildOpts = {
        dateKey: targetDateKey,
        isGrounding: slot.isGrounding,
        skipBackoffs: slot.skipBackoffs,
        manualSchemeLock: true
      };
      if (state.stagingContext?.phaseOverride) buildOpts.phase = state.stagingContext.phaseOverride;
      slot.sets = dispatchBuildSets(cleanVal, anchorE1, 1.0, slot.tier, slot.exercise, slot.modifiers, buildOpts);
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    toggleTopSingle() { state.settings.includeTopSingle = !state.settings.includeTopSingle; persist(); window.pushToCloud(false); safeRender(); },

    // In-Flight Grounding & Back-Off Toggles
    toggleGroundingSet(idx, isMid = false) {
      const target = isMid ? state.activeWorkout[idx] : state.stagedSlots[idx];
      if (!target) return;
      target.isGrounding = !target.isGrounding;

      const targetDateKey = isMid 
        ? (state.activeWorkoutDateKey || getCurKey()) 
        : formatIsoDate(state.year, state.month, state.selectedDay);

      const anchorE1 = getBaseAnchorE1rm(target.exercise, target.modifiers);
      const newSets = dispatchBuildSets(target.scheme, anchorE1, 1.0, target.tier, target.exercise, target.modifiers, {
        dateKey: targetDateKey,
        isGrounding: target.isGrounding,
        skipBackoffs: target.skipBackoffs
      });

      if (isMid && Array.isArray(target.sets) && target.sets.some(s => s && s.done)) {
        target.sets = target.sets.map((oldSet, sIdx) => {
          if (oldSet.done) return oldSet;
          const replacement = newSets[sIdx] || newSets[newSets.length - 1];
          return { ...oldSet, targetLoad: replacement.targetLoad, targetReps: replacement.targetReps, targetRpe: replacement.targetRpe, label: replacement.label };
        });
      } else {
        target.sets = newSets;
      }

      persist();
      showToast(target.isGrounding ? "🔥 Grounding Set Activated (@9.0 Top Set)" : "Standard Top Set Restored");
      safeRender();
    },

    toggleSkipBackoffs(idx, isMid = false) {
      const target = isMid ? state.activeWorkout[idx] : state.stagedSlots[idx];
      if (!target) return;
      target.skipBackoffs = !target.skipBackoffs;

      const targetDateKey = isMid 
        ? (state.activeWorkoutDateKey || getCurKey()) 
        : formatIsoDate(state.year, state.month, state.selectedDay);

      const anchorE1 = getBaseAnchorE1rm(target.exercise, target.modifiers);
      const newSets = dispatchBuildSets(target.scheme, anchorE1, 1.0, target.tier, target.exercise, target.modifiers, {
        dateKey: targetDateKey,
        isGrounding: target.isGrounding,
        skipBackoffs: target.skipBackoffs
      });

      if (isMid && Array.isArray(target.sets) && target.sets.some(s => s && s.done)) {
        if (target.skipBackoffs) {
          target.sets = target.sets.filter((s, sIdx) => s.done || sIdx === 0);
        } else {
          const loggedCount = target.sets.length;
          for (let i = loggedCount; i < newSets.length; i++) {
            target.sets.push(newSets[i]);
          }
        }
      } else {
        target.sets = newSets;
      }

      persist();
      showToast(target.skipBackoffs ? "⚡ Back-off Volume Skipped" : "Back-off Sets Included");
      safeRender();
    },

    // 1RM Prediction Engine Selector
    setOneRmFormula(formulaKey) {
      state.settings.oneRmFormula = formulaKey;
      persist();
      window.pushToCloud(false);
      triggerHaptic(40);
      showToast(`Active 1RM Engine: ${formulaKey.toUpperCase()}`);
      safeRender();
    },

    // Blending Sensitivity Controller
    setE1rmBlending(sensitivity) {
      state.settings.e1rmBlending = sensitivity;
      persist();
      window.pushToCloud(false);
      showToast(`e1RM Blending: ${sensitivity.toUpperCase()}`);
      safeRender();
    },

    // Mesocycle Grounding Reconciliation
    reconcileGroundingE1rms() {
      const sensitivity = state.settings.e1rmBlending || 'moderate';
      let reconciledCount = 0;

      Object.keys(state.e1rms || {}).forEach(vKey => {
        const tested = state.e1rms[vKey];
        const priorAnchor = state.anchorE1rms[vKey] || tested;
        const blended = blendE1rmValues(priorAnchor, tested, sensitivity);
        state.anchorE1rms[vKey] = blended;
        reconciledCount++;
      });

      persist();
      window.pushToCloud(false);
      showToast(`Reconciled ${reconciledCount} movement anchors with ${sensitivity.toUpperCase()} blending!`);
      safeRender();
    },

    // Block Transition Wizard Controllers
    openBlockWizard() {
      const analysis = analyzeBlockTransition(formatIsoDate(state.year, state.month, state.selectedDay));
      if (analysis) {
        analysis.insertBridgeType = (analysis.nextPhase === 'Deload' || analysis.avgReadiness < 65) ? 'Deload' : 'none';
      }
      state.wizardModal = {
        open: true,
        data: analysis
      };
      safeRender();
    },

    closeBlockWizard() {
      state.wizardModal = { open: false, data: null };
      safeRender();
    },

    toggleWizardDelta(muscleIdx) {
      if (!state.wizardModal?.data?.recommendations?.[muscleIdx]) return;
      const rec = state.wizardModal.data.recommendations[muscleIdx];
      rec.applied = (rec.applied === undefined) ? false : !rec.applied;
      safeRender();
    },

    setWizardBridgeType(bridgeType) {
      if (!state.wizardModal?.data) return;
      state.wizardModal.data.insertBridgeType = bridgeType || 'none';
      safeRender();
    },

    commitBlockWizard() {
      if (!state.wizardModal?.data) return;
      const { data } = state.wizardModal;

      // 1. Archive Completed Block Snapshot into state.blockHistory
      const curBlock = (state.mesocycle && state.mesocycle[state.activeBlockIdx]) || { phase: data.currentPhase, weeks: data.currentWeeks };
      const appliedDeltas = {};
      (data.recommendations || []).forEach(rec => {
        if (rec && rec.applied !== false && Number(rec.delta) !== 0) {
          appliedDeltas[rec.muscle] = Number(rec.delta);
        }
      });

      const esSnap = typeof core.computeEmergingStrategiesSummary === 'function' ? core.computeEmergingStrategiesSummary() : null;
      const acwrSnap = typeof window.apexCore?.computeAcwrMetrics === 'function' ? window.apexCore.computeAcwrMetrics() : null;
      const actualWeeksRun = curBlock.openEnded ? Math.max(1, Number(state.activeWeek) || 1) : (Number(curBlock.weeks) || data.currentWeeks || 3);

      if (!Array.isArray(state.blockHistory)) state.blockHistory = [];
      state.blockHistory.unshift({
        id: 'blk_' + Date.now(),
        completedDate: core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(state.year, state.month, state.selectedDay),
        phase: curBlock.phase || data.currentPhase,
        weeks: actualWeeksRun,
        openEnded: Boolean(curBlock.openEnded),
        peakWeek: esSnap?.blockPeakWeek || actualWeeksRun,
        avgAcwr: acwrSnap?.ready ? Math.round(acwrSnap.ratio * 100) / 100 : null,
        topGainers: esSnap?.topGainers || [],
        avgReadiness: data.avgReadiness,
        avgFosterLoad: data.avgFosterLoad,
        startBw: data.startBw,
        endBw: data.endBw,
        bwVelocity: data.bwVelocity,
        notes: curBlock.notes || '',
        appliedDeltas
      });

      // 2. Apply Checked Volume Deltas into Live Engine Adjustments
      state.blockVolumeAdjustments = { ...appliedDeltas };

      // 3. Blend Tested Lifts into Anchor e1RMs
      const blending = data.suggestedBlending || state.settings.e1rmBlending || 'moderate';
      Object.keys(state.e1rms || {}).forEach(vKey => {
        const tested = state.e1rms[vKey];
        const priorAnchor = state.anchorE1rms[vKey] || tested;
        state.anchorE1rms[vKey] = blendE1rmValues(priorAnchor, tested, blending);
      });

      // 4. Advance to Next Block (Optionally Inserting a 1-Week Deload or Pivot / Washout)
      let launchedLabel = data.nextPhase;
      if (state.mesocycle && state.mesocycle.length) {
        const bridgeType = data.insertBridgeType || 'none';
        if (bridgeType === 'Deload' || bridgeType === 'Pivot / Washout') {
          const insertIdx = Math.min(state.mesocycle.length, (Number(state.activeBlockIdx) || 0) + 1);
          state.mesocycle.splice(insertIdx, 0, {
            id: Date.now(),
            phase: bridgeType,
            weeks: 1,
            blockStartDate: getMondayIsoForDate(new Date()),
            progressionMode: 'load',
            rpeCap: bridgeType === 'Deload' ? 6.5 : 7.5,
            notes: `Auto-inserted 1-week ${bridgeType} bridge`
          });
          state.activeBlockIdx = insertIdx;
          state.activeWeek = 1;
          if (bridgeType === 'Pivot / Washout') {
            const sw = applyPivotMainSwaps();
            launchedLabel = sw > 0 ? `${bridgeType} (1-Wk • ${sw} Main Swaps)` : `${bridgeType} (1-Wk Bridge)`;
          } else {
            launchedLabel = `${bridgeType} (1-Wk Bridge)`;
          }
        } else {
          if (curBlock?.phase === 'Pivot / Washout') restorePrePivotSplits();
          state.activeBlockIdx = (state.activeBlockIdx + 1) % state.mesocycle.length;
          state.activeWeek = 1;
          const nextBlk = state.mesocycle[state.activeBlockIdx];
          if (nextBlk) {
            nextBlk.blockStartDate = getMondayIsoForDate(new Date());
            launchedLabel = nextBlk.phase;
            applyLinkedSplitForBlock(nextBlk);
          }
        }
      }

      // 5. Clear Staged Drafts to Force Clean Regeneration
      state.savedStaged = {};
      state.stagedSlots = [];

      persist();
      window.pushToCloud(false);
      triggerHaptic([100, 50, 100]);
      showToast(`🚀 Block Transition Committed: Launched ${launchedLabel}!`);
      state.wizardModal = { open: false, data: null };
      state.screen = 'blocks';
      safeRender();
    },

    // Programming Builder Controllers
    selectRecipeScheme(schemeName) {
      state.activeRecipeScheme = normalizeSchemeName(schemeName);
      safeRender();
    },

    updateSchemeRecipe(scheme, field, val) {
      const cleanScheme = normalizeSchemeName(scheme);
      if (!state.schemeRecipes) state.schemeRecipes = JSON.parse(JSON.stringify(core.defaultSchemeRecipes || {}));
      if (!state.schemeRecipes[cleanScheme]) state.schemeRecipes[cleanScheme] = {};
      
      let parsedVal = val;
      if (field === 'enableRpeProgression') {
        parsedVal = Boolean(val === true || val === 'true');
      } else if (typeof field === 'string' && field.toLowerCase().includes('rpe')) {
        parsedVal = roundRpe(val);
      } else if (!Array.isArray(val)) {
        const num = Number(val);
        parsedVal = isNaN(num) ? val : num;
      }
      
      state.schemeRecipes[cleanScheme][field] = parsedVal;

      // Pipe to blueprint updater to capture active phase scope overrides
      if (typeof window.appActions.updateSchemeBlueprint === 'function') {
        window.appActions.updateSchemeBlueprint(cleanScheme, field, parsedVal);
      }
      
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    saveCurrentRecipe(schemeName) {
      const scheme = normalizeSchemeName(schemeName || state.activeRecipeScheme);
      persist();
      window.pushToCloud(false);
      triggerHaptic(50);
      showToast(`✓ Saved recipe: ${scheme}`);
      safeRender();
    },

  
    exportProgrammingBuilderJson() {
      const chassisData = {
        version: window.apexCore?.APP_VERSION || 'v4.8.2-PWA',
        timestamp: new Date().toISOString(),
        phaseRepMatrix: state.phaseRepMatrix,
        schemeRecipes: state.schemeRecipes,
        exerciseRepOverrides: state.exerciseRepOverrides,
        customSplitBlueprints: state.customSplitBlueprints
      };
      const blob = new Blob([JSON.stringify(chassisData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `APEX_ProgrammingBuilder_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Exported Programming Builder rules to JSON");
    },

    importProgrammingBuilderJson(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imported = JSON.parse(e.target.result);
          if (imported && typeof imported === 'object') {
            if (imported.phaseRepMatrix) state.phaseRepMatrix = imported.phaseRepMatrix;
            if (imported.schemeRecipes) state.schemeRecipes = imported.schemeRecipes;
            if (imported.exerciseRepOverrides) state.exerciseRepOverrides = imported.exerciseRepOverrides;
            if (imported.customSplitBlueprints) state.customSplitBlueprints = imported.customSplitBlueprints;
            persist();
            window.pushToCloud(false);
            showToast("Programming Builder configuration restored!");
            safeRender();
          }
        } catch(err) {
          showToast("Failed to parse Programming Builder JSON.");
        }
      };
      reader.readAsText(file);
    },

  });
})();
