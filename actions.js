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

  let _pendingConfirmCallback = null;
  function apexConfirm(title, message, onConfirm, opts = {}) {
    _pendingConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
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

  // Biomechanical Load Resolver (BW + External Load for Calisthenics)
  function getExerciseLoad(exName, inputWeight = 0, targetDateKey = null) {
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
function getUnifiedE1RM(weight, reps, rpe = 10, exName = '', targetDateKey = null) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  if (r <= 0) return 0;

  // 1. Resolve true biomechanical system load (e.g. +90% BW for Dips, +100% BW for Pull-Ups)
  const loadResolver = core.getExerciseLoad || window.apexCore?.getExerciseLoad;
  const effectiveLoad = typeof loadResolver === 'function' ? loadResolver(exName, w, targetDateKey) : w;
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
      } else if (effectivePhase === 'DUP' && typeof window.apexCore?.resolveAdaptiveDupForMovement === 'function') {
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
        skipBackoffs: Boolean(s.skipBackoffs)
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
      const liveE1 = getUnifiedE1RM(actW, actR, actRpe, ex.exercise, sessionDate);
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

    // 2. Session Peak e1RM & PR Ledger Reconciliation (handles both new PRs and post-log corrections)
    if (meta.r) {
      let sessionPeak = 0;
      (state.activeWorkout || []).forEach(wEx => {
        if (!wEx) return;
        const wKey = getVariantKey(wEx.exercise, sanitizeModifiers(wEx.modifiers || []));
        if (wKey !== variantKey) return;
        (wEx.sets || []).forEach(wSet => {
          if (!wSet || !wSet.done || !wSet.actualReps || !wSet.actualRpe) return;
          const effW = getExerciseLoad(wEx.exercise, wSet.actualWeight, sessionDate);
          if (effW <= 0) return;
          const ach = getUnifiedE1RM(wSet.actualWeight, wSet.actualReps, roundRpe(wSet.actualRpe), wEx.exercise, sessionDate);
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

    // 6. Actual Rep-Max PR Detection (1RM / 3RM / 5RM / 8RM / 10RM / 12RM)
    if (meta.w && meta.r && typeof core.computeRepMaxMatrix === 'function') {
      if (!state.sessionRepMaxPRs) state.sessionRepMaxPRs = {};
      const rmBrackets = [1, 3, 5, 8, 10, 12];
      const histMatrix = core.computeRepMaxMatrix(ex.exercise, cleanMods, sessionDate);
      let bestNewRm = null;
      (ex.sets || []).forEach(wSet => {
        if (!wSet || !wSet.done) return;
        const w = Number(wSet.actualWeight) || 0;
        const r = Number(wSet.actualReps) || 0;
        if (w <= 0 || !rmBrackets.includes(r)) return;
        const prev = histMatrix[r];
        if (prev && w > prev.weight) {
          if (!bestNewRm || r < bestNewRm.reps || (r === bestNewRm.reps && w > bestNewRm.weight)) {
            bestNewRm = { reps: r, weight: w, prevWeight: prev.weight, diff: w - prev.weight };
          }
        }
      });
      if (bestNewRm) {
        const prevBadge = state.sessionRepMaxPRs[variantKey];
        const isFresh = !prevBadge || bestNewRm.weight > prevBadge.weight || bestNewRm.reps !== prevBadge.reps;
        state.sessionRepMaxPRs[variantKey] = bestNewRm;
        if (playAlerts && isFresh) {
          showToast(`🏆 New ${bestNewRm.reps}RM PR: ${bestNewRm.weight} lbs (+${bestNewRm.diff} lbs)!`);
        }
      } else {
        delete state.sessionRepMaxPRs[variantKey];
      }
    }
  }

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

    if (load > 0 && effectiveDecimal > 0) {
      calc.customE1rm = Math.round(load / effectiveDecimal);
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
      const rawPct = typeof getPct === 'function' ? getPct(calc.reps, calc.rpe) : 80.7;
      const decPct = (rawPct > 1 ? rawPct / 100 : rawPct) || 0.8;
      calc.customE1rm = Math.round(Number(weight) / decPct);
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
      (state.stagedSlots || []).forEach(sl => { if (sl) sl.dupOverride = 'auto'; });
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
      slot.dupOverride = next;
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
      state.stagedSlots[i].scheme = cleanVal; 
      const slot = state.stagedSlots[i];

      // Update recurring day template so next week automatically inherits this scheme
      const focus = getDayFocus(state.selectedDay);
      if (state.customSplitBlueprints && state.customSplitBlueprints[focus] && state.customSplitBlueprints[focus][i]) {
        state.customSplitBlueprints[focus][i].scheme = cleanVal;
      }

      const anchorE1 = getBaseAnchorE1rm(slot.exercise, slot.modifiers);
      const targetDateKey = formatIsoDate(state.year, state.month, state.selectedDay);
      const buildOpts = {
        dateKey: targetDateKey,
        isGrounding: slot.isGrounding,
        skipBackoffs: slot.skipBackoffs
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
            progressionMode: 'load',
            rpeCap: bridgeType === 'Deload' ? 6.5 : 7.5,
            notes: `Auto-inserted 1-week ${bridgeType} bridge`
          });
          state.activeBlockIdx = insertIdx;
          state.activeWeek = 1;
          launchedLabel = `${bridgeType} (1-Wk Bridge)`;
        } else {
          state.activeBlockIdx = (state.activeBlockIdx + 1) % state.mesocycle.length;
          state.activeWeek = 1;
          const nextBlk = state.mesocycle[state.activeBlockIdx];
          if (nextBlk) {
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

    // Active Workout Runtime Execution
    startActiveWorkout() {
      const targetDateKey = formatIsoDate(state.year, state.month, state.selectedDay);
      syncMesocycleProgression(targetDateKey);
      const r = getRollingReadiness(targetDateKey, 3);
      const readyBand = getReadinessBand(r);
      const pos = getMesocyclePosition(targetDateKey);
      const w = pos.week || 1;
      const ctx = state.stagingContext || { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false };
      const effectivePhase = ctx.phaseOverride || pos.phase || 'Hypertrophy';
      const effectiveSplit = (ctx.splitOverride && ctx.splitOverride !== '__BLANK__')
        ? ctx.splitOverride
        : (ctx.mode === 'blank' ? 'Blank Slate' : getDayFocus(state.selectedDay));

      state.activeWorkoutContext = {
        mode: ctx.mode || 'plan',
        phase: effectivePhase,
        week: w,
        splitName: effectiveSplit,
        isDetour: Boolean(ctx.isDetour),
        isRecovery: Boolean(ctx.recoveryMode),
        recoveryMode: ctx.recoveryMode || null
      };

      state.keepScreenAwake = false;
      state.sStart = Date.now();
      state.restStart = Date.now();
      state.sessionSecs = 0;
      state.restStopwatchSecs = 0;
      state.activeWorkoutDay = state.selectedDay;
      state.activeWorkoutDateKey = targetDateKey;
      state.isEditingHistorical = false;
      state.historicalDateKey = null;
      resumeStopwatch();

      state.activeWorkout = (state.stagedSlots || []).map(slot => {
        const cleanMods = sanitizeModifiers(slot.modifiers);
        const anchorE1 = getBaseAnchorE1rm(slot.exercise, cleanMods);
        const normScheme = normalizeSchemeName(slot.scheme);
        const bpObj = state.schemeBlueprints?.[normScheme] || DEFAULT_SCHEME_BLUEPRINTS[normScheme] || {};
        const recObj = state.schemeRecipes?.[normScheme] || {};
        const dPct = Number(bpObj.targetLoadPct || recObj.targetLoadPct) || (w <= 2 ? 65 : 75);
        const dMins = Number(bpObj.defaultMinutes || recObj.defaultMinutes) || 8;
        const dTotalSecs = Math.max(60, dMins * 60);
        return {
          tier: slot.tier || 'Main',
          category: slot.category || 'Logged',
          exercise: slot.exercise,
          modifiers: [...cleanMods],
          scheme: normScheme,
          dupBucket: slot.adaptiveDup?.bucket || (core.inferDupBucketFromScheme ? core.inferDupBucketFromScheme(normScheme) : null),
          isGrounding: Boolean(slot.isGrounding),
          skipBackoffs: Boolean(slot.skipBackoffs),
          notes: slot.notes !== undefined ? slot.notes : getLastExerciseNote(slot.exercise),
          jointDiscomfort: 0,
          fatigueWarning: false,
          fatigueTargetPct: Number(bpObj.fatigueTargetPct || recObj.fatigueTargetPct) || ((normScheme === 'Autoregulated Fatigue Stop' || normScheme === 'Autoregulated Fatigue Drop (-5%)') ? 5 : 0),
          densityLoad: calcLoad(anchorE1 * readyBand.factor, dPct),
          densitySec: dTotalSecs,
          densityTotalSec: dTotalSecs,
          densityRunning: false,
          densityTimerObj: null,
          timedRunning: false,
          timedTimerObj: null,
          densityReps: 0,
          densityPrevReps: 0,
          densityGoalReps: Number(bpObj.repGoal || recObj.repGoal) || 35,
          sets: (() => {
            const rawBuilt = dispatchBuildSets(normScheme, anchorE1, readyBand.factor, slot.tier, slot.exercise, cleanMods, {
              dateKey: targetDateKey,
              phase: effectivePhase,
              isGrounding: slot.isGrounding,
              skipBackoffs: slot.skipBackoffs
            });
            return ctx.recoveryMode ? applyRecoverySetsTransform(rawBuilt, ctx.recoveryMode) : rawBuilt;
          })()
        };
      });

      (state.activeWorkout || []).forEach(ex => {
        if (ex && Array.isArray(ex.sets) && ex.sets[0]?.densityPrevReps) {
          ex.densityPrevReps = Number(ex.sets[0].densityPrevReps) || 0;
        }
      });

      state.collapsedCards = {};
      state.sessionPRs = {};
      state.sessionRepMaxPRs = {};
      state.screen = 'logger';
      persist();
      triggerHaptic(80);
      safeRender();
    },

    // Set Logging with Telemetry PR Recording
    logSet(exIdx, sIdx, event) {
      if (event?.stopPropagation) event.stopPropagation();
      const ex = state.activeWorkout[exIdx];
      const s = ex.sets[sIdx];
      s.done = !s.done;

      if (s.done) {
        state.restStart = Date.now();
        state.restStopwatchSecs = 0;
        const rEl = document.getElementById('workout-rest-display');
        if (rEl) rEl.innerText = '0:00';

        // Protocol-Driven & Superset-Aware Rest Countdown
        const bpObj = state.schemeBlueprints?.[ex.scheme] || DEFAULT_SCHEME_BLUEPRINTS?.[ex.scheme] || {};
        const isBfr = (ex.scheme === 'BFR Occlusion (30-15-15-15)');
        let protoRest = isBfr
          ? 30
          : (Number(s.targetTime) > 0
              ? Number(s.targetTime)
              : (Number(bpObj.restSeconds) || (ex.tier === 'Assistance' ? 90 : 120)));

        // If part of a Superset / Giant Set, only trigger full rest after the last movement in the group
        let isSupersetTransition = false;
        if (!isBfr && ex.supersetGroup) {
          const groupIndices = (state.activeWorkout || [])
            .map((item, idx) => (item && item.supersetGroup === ex.supersetGroup ? idx : -1))
            .filter(idx => idx >= 0);
          const posInGroup = groupIndices.indexOf(exIdx);
          if (posInGroup >= 0 && posInGroup < groupIndices.length - 1) {
            const nextEx = state.activeWorkout[groupIndices[posInGroup + 1]];
            const nextHasOpen = nextEx && (nextEx.sets || []).some(st => st && !st.done);
            if (nextHasOpen) {
              isSupersetTransition = true;
              protoRest = 15;
              showToast(`Superset ${ex.supersetGroup}${posInGroup + 1} done → Next: ${nextEx.exercise} (15s transition)`);
            }
          }
        }

        state.restCountdownTotal = protoRest;
        state.restCountdownSecs = protoRest;
        state.restCountdownTarget = Date.now() + (protoRest * 1000);
        state.restCountdownChimed = false;
        if (isBfr) {
          showToast('BFR Occlusion: 30s strict countdown started');
        }
        triggerHaptic(40);
        if (s.lapRunning) {
          clearInterval(s.lapTimerObj);
          s.lapRunning = false;
          releaseWakeLock();
        }
      }

      recalculateExerciseTelemetry(exIdx, sIdx, { playAlerts: s.done });
      persist();
      triggerCloudSync(1000);
      safeRender();
    },

    addSet(exIdx) {
      const ex = state.activeWorkout[exIdx];
      const l = ex.sets[ex.sets.length - 1];
      ex.sets.push({ ...l, label: `S${ex.sets.length + 1}`, done: false, actualTime: 0, lapRunning: false, lapTimerObj: null });
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    deleteSet(exIdx, sIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex || ex.sets.length <= 1) return;
      const targetSet = ex.sets[sIdx];
      const doDelete = () => {
        const snapshot = { ...ex.sets[sIdx], lapRunning: false, lapTimerObj: null };
        clearInterval(ex.sets[sIdx]?.lapTimerObj);
        ex.sets.splice(sIdx, 1);
        persist();
        triggerCloudSync(2000);
        showToast(`Deleted S${sIdx + 1} (${ex.exercise})`, {
          undoLabel: 'Undo',
          duration: 5000,
          onUndo: () => {
            const curEx = state.activeWorkout?.[exIdx];
            if (!curEx || !Array.isArray(curEx.sets)) return;
            const insertAt = Math.min(sIdx, curEx.sets.length);
            curEx.sets.splice(insertAt, 0, snapshot);
            if (snapshot.done) recalculateExerciseTelemetry(exIdx, insertAt, { playAlerts: false });
            persist();
            triggerCloudSync(1500);
            safeRender();
          }
        });
      };
      if (targetSet?.done) {
        apexConfirm('Delete Logged Set', `Delete logged Set ${sIdx + 1} (${targetSet.actualWeight || 0} lbs x ${targetSet.actualReps || 0}r) from ${ex.exercise}?`, doDelete);
      } else {
        doDelete();
        safeRender();
      }
    },

    deleteActiveEx(exIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex) return;
      const loggedCount = (ex.sets || []).filter(s => s && s.done).length;
      const msg = loggedCount > 0
        ? `Remove "${ex.exercise}" from this active workout? (${loggedCount} logged set${loggedCount === 1 ? '' : 's'} will be lost)`
        : `Remove "${ex.exercise}" from this active workout?`;
      apexConfirm('Remove Movement', msg, () => {
        clearInterval(ex.densityTimerObj);
        clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
        (ex.sets || []).forEach(s => clearInterval(s.lapTimerObj));
        state.activeWorkout.splice(exIdx, 1);
        persist();
        triggerCloudSync(2000);
      }, { confirmLabel: 'Remove' });
    },

    moveActiveEx(i, dir) {
      const target = i + dir;
      if (target < 0 || target >= state.activeWorkout.length) return;
      const temp = state.activeWorkout[i];
      state.activeWorkout[i] = state.activeWorkout[target];
      state.activeWorkout[target] = temp;
      state.cardMenuOpen = null;
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    updateSetInput(exIdx, sIdx, field, val) {
      const ex = state.activeWorkout?.[exIdx];
      const s = ex?.sets?.[sIdx];
      if (!s) return;
      if (field === 'actualRpe' || field === 'targetRpe') {
        val = (val === '' || val === null || val === undefined) ? '' : roundRpe(val);
        s[field] = val === '' ? 0 : Number(val);
      } else {
        s[field] = Number(val);
      }
      if (s.done && ['actualWeight', 'actualReps', 'actualRpe', 'actualTime'].includes(field)) {
        recalculateExerciseTelemetry(exIdx, sIdx, { playAlerts: false });
        persist();
        triggerCloudSync(1500);
        safeRender();
        return;
      }
      persist();
      triggerCloudSync(2500);
      if (getExMeta(ex.exercise)?.t && ['actualWeight', 'actualReps', 'actualTime'].includes(field)) {
        safeRender();
      }
    },

    applyDrop(exIdx) {
    const ex = state.activeWorkout[exIdx];
    const doneSets = (ex.sets || []).filter(s => s.done);
    const lastDone = doneSets.length ? doneSets[doneSets.length - 1] : null;
    const anchorActual = lastDone ? (Number(lastDone.actualWeight) || Number(lastDone.weight) || Number(lastDone.targetLoad)) : 0;
    const anchorTarget = lastDone ? (Number(lastDone.targetLoad) || anchorActual) : 0;

    // RTS FAQ Overshoot Correction: estimate what the target-RPE load should have been (~2.5% per 0.5 RPE overshoot) before taking -5%
    const rpeOver = lastDone ? Math.max(0, roundRpe(lastDone.actualRpe) - roundRpe(lastDone.targetRpe)) : 0;
    const overshootAdjFactor = rpeOver >= 0.5 ? Math.max(0.85, 1 - (rpeOver * 0.05)) : 1.0;
    const correctedAnchor = anchorActual > 0 ? (anchorActual * overshootAdjFactor) : 0;

    ex.sets.forEach(s => {
      if (!s.done) {
        const baseLoad = (correctedAnchor > 0 && anchorTarget > 0)
          ? (s.targetLoad === anchorTarget ? correctedAnchor : (s.targetLoad * (correctedAnchor / anchorTarget)))
          : s.targetLoad;
        s.targetLoad = roundLoad(baseLoad * 0.95);
        s.actualWeight = s.targetLoad;
      }
    });
    ex.fatigueWarning = false;
    persist();
    triggerCloudSync(1500);
    showToast(rpeOver >= 0.5
      ? `Adjusted for +${rpeOver.toFixed(1)} RPE overshoot, then applied -5% drop`
      : "Applied -5% load drop off logged weight");
    safeRender();
  },

    adjustRestCountdown(deltaSecs) {
      const now = Date.now();
      const base = (state.restCountdownTarget && state.restCountdownTarget > now) ? state.restCountdownTarget : now;
      const nextTarget = Math.max(now, base + (Number(deltaSecs) * 1000));
      state.restCountdownTarget = nextTarget;
      state.restCountdownSecs = Math.max(0, Math.ceil((nextTarget - now) / 1000));
      state.restCountdownTotal = Math.max(state.restCountdownSecs, (Number(state.restCountdownTotal) || 0) + Math.max(0, Number(deltaSecs)));
      state.restCountdownChimed = state.restCountdownSecs === 0;
      const cEl = document.getElementById('workout-rest-countdown');
      if (cEl) {
        cEl.innerText = state.restCountdownSecs > 0 ? fmtTime(state.restCountdownSecs) : 'GO!';
        cEl.classList.remove('text-emerald-400', 'animate-pulse');
        cEl.classList.add('text-accent');
      }
      safeRender();
    },

    clearRestCountdown() {
      const prevTarget = Number(state.restCountdownTarget) || 0;
      const prevTotal = Number(state.restCountdownTotal) || 90;
      const prevSecs = Math.max(0, Math.ceil((prevTarget - Date.now()) / 1000));
      state.restCountdownTarget = 0;
      state.restCountdownSecs = 0;
      state.restCountdownChimed = true;
      if (prevSecs > 2) {
        showToast('Rest countdown cleared', {
          undoLabel: 'Undo',
          duration: 5000,
          onUndo: () => {
            state.restCountdownTotal = prevTotal;
            state.restCountdownSecs = prevSecs;
            state.restCountdownTarget = Date.now() + (prevSecs * 1000);
            state.restCountdownChimed = false;
            safeRender();
          }
        });
      }
      safeRender();
    },

    dismissFatigueWarning(exIdx) {
      if (state.activeWorkout[exIdx]) {
        state.activeWorkout[exIdx].fatigueWarning = false;
        safeRender();
      }
    },

    trimRemainingSet(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !Array.isArray(ex.sets)) return;
      for (let i = ex.sets.length - 1; i >= 0; i--) {
        if (!ex.sets[i].done) {
          clearInterval(ex.sets[i].lapTimerObj);
          ex.sets.splice(i, 1);
          break;
        }
      }
      ex.fatigueWarning = false;
      persist();
      triggerCloudSync(1500);
      showToast('Trimmed 1 remaining set');
      safeRender();
    },

    setExerciseJointDiscomfort(exIdx, level) {
      if (!state.activeWorkout?.[exIdx]) return;
      const lvl = Math.max(0, Math.min(3, Number(level) || 0));
      state.activeWorkout[exIdx].jointDiscomfort = lvl;
      state.activeWorkout[exIdx].showSwapPrompt = (lvl >= 2);
      persist();
      triggerCloudSync(2500);
      safeRender();
    },

    // Superset / Giant Set Pairing (A1 / A2 / A3)
    toggleSupersetLink(exIdx) {
      const list = state.activeWorkout;
      if (!Array.isArray(list) || !list[exIdx]) return;
      const cur = list[exIdx];
      state.cardMenuOpen = null;

      const normalizeGroups = () => {
        const counts = {};
        list.forEach(x => { if (x && x.supersetGroup) counts[x.supersetGroup] = (counts[x.supersetGroup] || 0) + 1; });
        list.forEach(x => { if (x && x.supersetGroup && counts[x.supersetGroup] < 2) delete x.supersetGroup; });
        const letterMap = {};
        let nextCharCode = 65; // 'A'
        list.forEach(x => {
          if (x && x.supersetGroup) {
            if (!letterMap[x.supersetGroup]) {
              letterMap[x.supersetGroup] = String.fromCharCode(nextCharCode++);
            }
            x.supersetGroup = letterMap[x.supersetGroup];
          }
        });
      };

      if (cur.supersetGroup) {
        delete cur.supersetGroup;
        normalizeGroups();
        showToast(`Unlinked ${cur.exercise} from superset`);
      } else if (exIdx > 0 && list[exIdx - 1]) {
        const prev = list[exIdx - 1];
        const grp = prev.supersetGroup || ('G_' + Date.now());
        prev.supersetGroup = grp;
        cur.supersetGroup = grp;
        normalizeGroups();
        showToast(`Linked ${prev.exercise} + ${cur.exercise} as Superset ${cur.supersetGroup}`);
      } else {
        showToast('Move this exercise below another movement to link as a superset.');
        return;
      }

      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    // Stale Anchor / Detraining Guard (21+ days since last logged)
    applyStaleReentryDrop(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !Array.isArray(ex.sets)) return;
      let adjusted = 0;
      ex.sets.forEach(s => {
        if (s && !s.done && Number(s.targetLoad) > 0) {
          const nextLoad = roundLoad(Number(s.targetLoad) * 0.95);
          s.targetLoad = nextLoad;
          s.actualWeight = nextLoad;
          adjusted++;
        }
      });
      ex.staleGuardDismissed = true;
      persist();
      triggerCloudSync(1500);
      showToast(`Applied -5% re-entry load to ${adjusted} open set${adjusted === 1 ? '' : 's'} (${ex.exercise})`);
      safeRender();
    },

    dismissStaleGuard(exIdx) {
      if (state.activeWorkout?.[exIdx]) {
        state.activeWorkout[exIdx].staleGuardDismissed = true;
        persist();
        safeRender();
      }
    },

    // Mid-Workout Joint-Safe Quick Swap
    openQuickSwap(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      state.cardMenuOpen = null;
      state.quickSwapModal = { open: true, exIdx, query: '' };
      safeRender();
    },

    closeQuickSwap() {
      if (state.quickSwapModal) state.quickSwapModal.open = false;
      safeRender();
    },

    applyQuickSwap(exIdx, newExName, newCat = '') {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !newExName) return;
      const oldName = ex.exercise;
      const resolvedCat = newCat || ex.category || Object.keys(state.exercises || {}).find(c => (state.exercises[c] || []).includes(newExName)) || 'Isolation';
      const targetDateKey = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());

      ex.exercise = newExName;
      ex.category = resolvedCat;
      ex.modifiers = [];
      ex.jointDiscomfort = 0;
      ex.showSwapPrompt = false;
      ex.staleGuardDismissed = false;
      delete ex.liveAnchorSync;
      ex.fatigueWarning = false;

      const anchorE1 = getBaseAnchorE1rm(newExName, []);
      const freshSets = dispatchBuildSets(ex.scheme, anchorE1, 1.0, ex.tier || 'Main', newExName, [], {
        dateKey: targetDateKey,
        isGrounding: ex.isGrounding,
        skipBackoffs: ex.skipBackoffs
      });

      const hasDone = (ex.sets || []).some(s => s && s.done);
      if (hasDone) {
        ex.sets = (ex.sets || []).map((oldS, idx) => oldS.done ? oldS : (freshSets[idx] || freshSets[freshSets.length - 1] || oldS));
      } else {
        ex.sets = freshSets;
      }

      if (state.quickSwapModal) state.quickSwapModal.open = false;
      persist();
      triggerCloudSync(1500);
      triggerHaptic(50);
      showToast(`Swapped ${oldName} → ${newExName} (scaled to ${anchorE1} lbs e1RM)`);
      safeRender();
    },

    cycleFatigueTarget(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      const cycle = [0, 3, 5, 7, 10];
      const cur = Number(ex.fatigueTargetPct) || 0;
      const next = cycle[(cycle.indexOf(cur) + 1) % cycle.length];
      ex.fatigueTargetPct = next;
      persist();
      triggerCloudSync(2500);
      showToast(next > 0 ? `RTS Fatigue Stop Target: ${next}%` : 'Fatigue Stop Target: Off');
      safeRender();
    },

    toggleTargetEdit(exIdx, sIdx, event) {
      if (event?.stopPropagation) event.stopPropagation();
      if (state.editingTarget && state.editingTarget.exIdx === exIdx && state.editingTarget.sIdx === sIdx) {
        state.editingTarget = null;
      } else {
        state.editingTarget = { exIdx, sIdx };
      }
      safeRender();
    },

    closeTargetEdit() {
      state.editingTarget = null;
      safeRender();
    },

    stepTargetEditLoad(exIdx, sIdx, delta) {
      const el = document.getElementById(`target-edit-load-${exIdx}-${sIdx}`);
      if (!el) return;
      const cur = Number(el.value) || 0;
      const next = Math.max(0, Math.round((cur + Number(delta)) * 10) / 10);
      el.value = next;
    },

    applyTargetEdit(exIdx, sIdx, applyAllOpen = false) {
      const ex = state.activeWorkout?.[exIdx];
      const baseSet = ex?.sets?.[sIdx];
      if (!ex || !baseSet) return;

      const loadEl = document.getElementById(`target-edit-load-${exIdx}-${sIdx}`);
      const repsEl = document.getElementById(`target-edit-reps-${exIdx}-${sIdx}`);
      const rpeEl = document.getElementById(`target-edit-rpe-${exIdx}-${sIdx}`);

      const oldBaseLoad = Number(baseSet.targetLoad) || 0;
      const newLoad = loadEl ? Math.max(0, Number(loadEl.value) || 0) : oldBaseLoad;
      const rawReps = repsEl ? String(repsEl.value || '').trim() : String(baseSet.targetReps || '');
      const newReps = rawReps || baseSet.targetReps;
      const newRpe = rpeEl ? roundRpe(rpeEl.value) : roundRpe(baseSet.targetRpe);
      const parsedMinRep = parseInt(String(newReps).split('-')[0], 10);

      const updateOneSet = (targetSet, scaledLoad, repsVal, rpeVal) => {
        targetSet.targetLoad = scaledLoad;
        targetSet.targetReps = repsVal;
        targetSet.targetRpe = rpeVal;
        if (!targetSet.done) {
          if (scaledLoad > 0) targetSet.actualWeight = scaledLoad;
          if (!isNaN(parsedMinRep) && parsedMinRep > 0) targetSet.actualReps = parsedMinRep;
        }
      };

      updateOneSet(baseSet, newLoad, newReps, newRpe);

      if (applyAllOpen) {
        ex.sets.forEach((other, idx) => {
          if (idx === sIdx || !other || other.done) return;
          const otherOldLoad = Number(other.targetLoad) || 0;
          let scaledLoad = newLoad;
          if (oldBaseLoad > 0 && otherOldLoad > 0 && otherOldLoad !== oldBaseLoad) {
            scaledLoad = roundLoad(newLoad * (otherOldLoad / oldBaseLoad));
          }
          updateOneSet(other, scaledLoad, newReps, newRpe);
        });
      }

      state.editingTarget = null;
      persist();
      triggerCloudSync(2000);
      showToast(applyAllOpen ? `Updated target across open sets` : `Updated S${sIdx + 1} target`);
      safeRender();
    },

    // Lap & Density Timers
    toggleSetLap(exIdx, sIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex?.sets?.[sIdx]) return;
      const s = ex.sets[sIdx];
      s.lapRunning = !s.lapRunning;
      if (s.lapRunning) {
        requestWakeLock();
        clearInterval(s.lapTimerObj);
        s.lapStart = Date.now();
        s.lapAccumulated = s.actualTime || 0;
        s.lapTimerObj = setInterval(() => {
          s.actualTime = s.lapAccumulated + Math.floor((Date.now() - s.lapStart) / 1000);
          const el = document.getElementById(`lap-display-${exIdx}-${sIdx}`);
          if (el) el.innerText = fmtTime(s.actualTime);
        }, 1000);
      } else {
        clearInterval(s.lapTimerObj);
        s.actualTime = (s.lapAccumulated || 0) + Math.floor((Date.now() - (s.lapStart || Date.now())) / 1000);
        s.lapAccumulated = s.actualTime;
        releaseWakeLock();
        persist();
        triggerCloudSync(3000);
      }
      safeRender();
    },

    resetSetLap(exIdx, sIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex?.sets?.[sIdx]) return;
      const s = ex.sets[sIdx];
      clearInterval(s.lapTimerObj);
      s.lapRunning = false;
      s.actualTime = 0;
      s.lapAccumulated = 0;
      releaseWakeLock();
      persist();
      triggerCloudSync(3000);
      safeRender();
    },

    setDensityDuration(exIdx, mins) {
      const ex = state.activeWorkout[exIdx];
      if (!ex) return;
      ex.densityTotalSec = Number(mins) * 60;
      ex.densitySec = ex.densityTotalSec;
      clearInterval(ex.densityTimerObj);
      ex.densityRunning = false;
      ex.densityTargetEnd = null;
      releaseWakeLock();
      persist();
      triggerCloudSync(2500);
      safeRender();
    },

    toggleDensity(exIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex) return;
      ex.densityRunning = !ex.densityRunning;
      if (ex.densityRunning) {
        requestWakeLock();
        clearInterval(ex.densityTimerObj);
        ex.densityTargetEnd = Date.now() + (ex.densitySec * 1000);
        ex.densityTimerObj = setInterval(() => {
          ex.densitySec = Math.max(0, Math.ceil((ex.densityTargetEnd - Date.now()) / 1000));
          const dEl = document.getElementById(`density-timer-disp-${exIdx}`);
          if (dEl) dEl.innerText = fmtTime(ex.densitySec);
          if (ex.densitySec <= 0) {
            clearInterval(ex.densityTimerObj);
            ex.densityRunning = false;
            releaseWakeLock();
            playAudioBeep(659, 0.4);
            if (typeof window.requestDeferredRender === 'function') window.requestDeferredRender();
            else safeRender();
          }
        }, 1000);
      } else {
        clearInterval(ex.densityTimerObj);
        releaseWakeLock();
      }
      safeRender();
    },

    resetDensity(exIdx) {
      const ex = state.activeWorkout[exIdx];
      if (!ex) return;
      clearInterval(ex.densityTimerObj);
      ex.densityRunning = false;
      ex.densitySec = ex.densityTotalSec || 480;
      ex.densityTargetEnd = null;
      releaseWakeLock();
      safeRender();
    },

    setEmomInterval(exIdx, intervalSec) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      clearInterval(ex.emomTimerObj);
      ex.emomRunning = false;
      const cleanSec = Math.max(30, Math.min(300, Number(intervalSec) || 60));
      ex.emomIntervalSec = cleanSec;
      ex.emomSec = cleanSec;
      ex.emomTargetEnd = null;
      releaseWakeLock();
      persist();
      safeRender();
    },

    toggleEmomClock(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      const intervalSec = Math.max(30, Number(ex.emomIntervalSec) || 60);
      const totalRounds = Math.max(1, (ex.sets || []).length || 8);
      ex.emomIntervalSec = intervalSec;
      if (!ex.emomRound) ex.emomRound = 1;
      if (ex.emomSec === undefined || ex.emomSec <= 0) ex.emomSec = intervalSec;
      ex.emomRunning = !ex.emomRunning;

      if (ex.emomRunning) {
        requestWakeLock();
        clearInterval(ex.emomTimerObj);
        ex.emomTargetEnd = Date.now() + (ex.emomSec * 1000);
        ex.emomTimerObj = setInterval(() => {
          ex.emomSec = Math.max(0, Math.ceil((ex.emomTargetEnd - Date.now()) / 1000));
          const el = document.getElementById(`emom-clock-disp-${exIdx}`);
          if (el) el.innerText = fmtTime(ex.emomSec);
          if (ex.emomSec <= 0) {
            playAudioBeep(880, 0.28);
            triggerHaptic([70, 40, 70]);
            if (ex.emomRound < totalRounds) {
              ex.emomRound += 1;
              ex.emomSec = intervalSec;
              ex.emomTargetEnd = Date.now() + (intervalSec * 1000);
              const rEl = document.getElementById(`emom-round-disp-${exIdx}`);
              if (rEl) rEl.innerText = `Round ${ex.emomRound} / ${totalRounds}`;
              if (el) el.innerText = fmtTime(ex.emomSec);
            } else {
              clearInterval(ex.emomTimerObj);
              ex.emomRunning = false;
              releaseWakeLock();
              showToast(`✓ EMOM Complete (${totalRounds} rounds)`);
              if (typeof window.requestDeferredRender === 'function') window.requestDeferredRender();
              else safeRender();
            }
          }
        }, 500);
      } else {
        clearInterval(ex.emomTimerObj);
        releaseWakeLock();
      }
      safeRender();
    },

    resetEmomClock(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      clearInterval(ex.emomTimerObj);
      ex.emomRunning = false;
      ex.emomRound = 1;
      ex.emomSec = Math.max(30, Number(ex.emomIntervalSec) || 60);
      ex.emomTargetEnd = null;
      releaseWakeLock();
      safeRender();
    },

    // Unified Card-Level Timer Bar for Timed Movements (Complexes, Circuits, Carries, Holds)
    setTimedMode(exIdx, mode) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
      ex.timedRunning = false;
      ex.timedMode = (mode === 'countdown') ? 'countdown' : 'stopwatch';
      ex.timedTargetSec = Math.max(10, Number(ex.timedTargetSec) || 60);
      ex.timedAccumulated = 0;
      ex.timedStart = null;
      ex.timedTargetEnd = null;
      ex.timedSec = (ex.timedMode === 'countdown') ? ex.timedTargetSec : 0;
      releaseWakeLock();
      persist();
      safeRender();
    },

    setTimedTargetSec(exIdx, secs) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
      ex.timedRunning = false;
      const clamped = Math.min(3600, Math.max(10, Number(secs) || 60));
      ex.timedTargetSec = clamped;
      ex.timedMode = 'countdown';
      ex.timedSec = clamped;
      ex.timedTargetEnd = null;
      releaseWakeLock();
      persist();
      safeRender();
    },

    toggleTimedClock(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      const mode = ex.timedMode || 'stopwatch';
      ex.timedTargetSec = Math.max(10, Number(ex.timedTargetSec) || 60);
      ex.timedRunning = !ex.timedRunning;

      if (ex.timedRunning) {
        requestWakeLock();
        clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
        if (mode === 'countdown') {
          const startRem = (Number(ex.timedSec) > 0) ? Number(ex.timedSec) : ex.timedTargetSec;
          ex.timedSec = startRem;
          ex.timedTargetEnd = Date.now() + (startRem * 1000);
          ex.timedTimerObj = setInterval(() => {
            ex.timedSec = Math.max(0, Math.ceil((ex.timedTargetEnd - Date.now()) / 1000));
            const el = document.getElementById(`timed-clock-disp-${exIdx}`);
            if (el) el.innerText = fmtTime(ex.timedSec);
            if (ex.timedSec <= 0) {
              clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
              ex.timedRunning = false;
              releaseWakeLock();
              playAudioBeep(659, 0.4);
              triggerHaptic([80, 40, 80]);
              if (typeof window.requestDeferredRender === 'function') window.requestDeferredRender();
              else safeRender();
            }
          }, 1000);
        } else {
          ex.timedAccumulated = Number(ex.timedSec) || 0;
          ex.timedStart = Date.now();
          ex.timedTimerObj = setInterval(() => {
            ex.timedSec = ex.timedAccumulated + Math.floor((Date.now() - ex.timedStart) / 1000);
            const el = document.getElementById(`timed-clock-disp-${exIdx}`);
            if (el) el.innerText = fmtTime(ex.timedSec);
          }, 1000);
        }
      } else {
        clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
        if (mode === 'stopwatch' && ex.timedStart) {
          ex.timedSec = (Number(ex.timedAccumulated) || 0) + Math.floor((Date.now() - ex.timedStart) / 1000);
          ex.timedAccumulated = ex.timedSec;
        }
        releaseWakeLock();
      }
      safeRender();
    },

    resetTimedClock(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
      ex.timedRunning = false;
      const mode = ex.timedMode || 'stopwatch';
      ex.timedTargetSec = Math.max(10, Number(ex.timedTargetSec) || 60);
      ex.timedSec = (mode === 'countdown') ? ex.timedTargetSec : 0;
      ex.timedAccumulated = 0;
      ex.timedStart = null;
      ex.timedTargetEnd = null;
      releaseWakeLock();
      safeRender();
    },

    stampTimedLap(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !Array.isArray(ex.sets) || !ex.sets.length) return;

      const mode = ex.timedMode || 'stopwatch';
      const targetDur = Math.max(10, Number(ex.timedTargetSec) || 60);
      let currentSec = Number(ex.timedSec) || 0;
      if (ex.timedRunning) {
        if (mode === 'stopwatch' && ex.timedStart) {
          currentSec = (Number(ex.timedAccumulated) || 0) + Math.floor((Date.now() - ex.timedStart) / 1000);
        } else if (mode === 'countdown' && ex.timedTargetEnd) {
          currentSec = Math.max(0, Math.ceil((ex.timedTargetEnd - Date.now()) / 1000));
        }
      }

      const elapsed = (mode === 'countdown')
        ? ((currentSec < targetDur) ? (targetDur - currentSec) : targetDur)
        : currentSec;

      if (elapsed <= 0) {
        showToast('Start the timer first to record a round time.');
        return;
      }

      // Target the first unlogged set without a time yet, else first unlogged set, else last set
      let targetIdx = ex.sets.findIndex(s => s && !s.done && !(Number(s.actualTime) > 0));
      if (targetIdx < 0) targetIdx = ex.sets.findIndex(s => s && !s.done);
      if (targetIdx < 0) targetIdx = ex.sets.length - 1;

      ex.sets[targetIdx].actualTime = elapsed;

      // Reset clock cleanly for the next round
      clearInterval(ex.timedTimerObj);
        clearInterval(ex.emomTimerObj);
      ex.timedRunning = false;
      ex.timedSec = (mode === 'countdown') ? targetDur : 0;
      ex.timedAccumulated = 0;
      ex.timedStart = null;
      ex.timedTargetEnd = null;
      releaseWakeLock();

      persist();
      triggerCloudSync(2000);
      triggerHaptic(50);
      showToast(`Stamped ${fmtTime(elapsed)} into S${targetIdx + 1}`);
      safeRender();
    },

    toggleCardCollapse(exIdx) { state.collapsedCards[exIdx] = !state.collapsedCards[exIdx]; safeRender(); },

    toggleCardNoteDrawer(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!state.expandedCardNotes) state.expandedCardNotes = {};
      state.expandedCardNotes[exIdx] = !state.expandedCardNotes[exIdx];
      safeRender();
    },

    toggleCardJointDrawer(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!state.expandedCardJoint) state.expandedCardJoint = {};
      state.expandedCardJoint[exIdx] = !state.expandedCardJoint[exIdx];
      safeRender();
    },

    toggleLastSessionExpand(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!state.expandedLastRef) state.expandedLastRef = {};
      state.expandedLastRef[exIdx] = !state.expandedLastRef[exIdx];
      safeRender();
    },

    copyLastSessionWeights(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !Array.isArray(ex.sets)) return;
      const cleanMods = sanitizeModifiers(ex.modifiers || []);
      const sessionDateKey = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
      const prevHist = (typeof getLiftHistory === 'function')
        ? getLiftHistory(ex.exercise, true, cleanMods).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey))
        : [];
      const lastRef = prevHist.find(h => Array.isArray(h.sets) && h.sets.some(st => st && st.done && Number(st.actualWeight) > 0));
      if (!lastRef) {
        showToast('No weighted sets found in previous session.');
        return;
      }
      const prevWeights = (lastRef.sets || [])
        .filter(st => st && st.done && Number(st.actualWeight) > 0)
        .map(st => Number(st.actualWeight));
      if (!prevWeights.length) {
        showToast('No weighted sets found in previous session.');
        return;
      }

      let updated = 0;
      ex.sets.forEach((s, idx) => {
        if (!s || s.done) return;
        const w = prevWeights[Math.min(idx, prevWeights.length - 1)];
        if (w > 0) {
          s.targetLoad = w;
          s.actualWeight = w;
          updated++;
        }
      });

      if (updated === 0) {
        showToast('All sets are already logged.');
        return;
      }
      persist();
      triggerCloudSync(1500);
      triggerHaptic(45);
      const shortDate = (lastRef.date || '').slice(5).replace('-', '/');
      showToast(`Copied weights from ${shortDate} into ${updated} open set${updated === 1 ? '' : 's'}`);
      safeRender();
    },

    applyPwaUpdate() {
      window._apexReloadingForUpdate = true;
      state.pwaUpdateReady = false;
      const reg = window._apexWaitingSwReg;
      if (reg && reg.waiting) {
        try {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        } catch (_) {}
        setTimeout(() => { window.location.reload(); }, 600);
      } else {
        window.location.reload();
      }
    },

    dismissPwaUpdateBanner() {
      state.pwaUpdateDismissed = true;
      safeRender();
    },
    updateExerciseNotes(exIdx, val) {
      if (!state.activeWorkout || !state.activeWorkout[exIdx]) return;
      state.activeWorkout[exIdx].notes = String(val || '');
      persist();
      triggerCloudSync(2500);
    },

    openSchemeInfoModal(schemeName) {
      const clean = normalizeSchemeName(schemeName || 'Straight Sets');
      const bp = (state.schemeBlueprints && state.schemeBlueprints[clean]) || (DEFAULT_SCHEME_BLUEPRINTS && DEFAULT_SCHEME_BLUEPRINTS[clean]) || {};
      const desc = (core.schemeDescriptions && core.schemeDescriptions[clean]) || '';
      const text = bp.instructions || bp.directive || desc || 'No additional instructions configured for this protocol.';
      state.schemeInfoModal = {
        open: true,
        scheme: clean,
        pattern: bp.pattern || 'straight',
        restSeconds: bp.restSeconds || 120,
        text
      };
      safeRender();
    },

    closeSchemeInfoModal() {
      state.schemeInfoModal = { open: false, scheme: '', text: '' };
      safeRender();
    },

    toggleInstructionCollapse(exIdx) {
      if (!state.collapsedInstructions) state.collapsedInstructions = {};
      state.collapsedInstructions[exIdx] = !state.collapsedInstructions[exIdx];
      safeRender();
    },
    toggleCardMenu(exIdx, e) { if (e?.stopPropagation) e.stopPropagation(); state.cardMenuOpen = (state.cardMenuOpen === exIdx) ? null : exIdx; safeRender(); },
    closeCardMenu() { if (state.cardMenuOpen !== null) { state.cardMenuOpen = null; safeRender(); } },

    // PR Ledger Modal Controllers
    openPrLedgerModal() {
      state.prLedgerModal = { open: true, filterLift: 'All' };
      safeRender();
    },

    closePrLedgerModal() {
      if (state.prLedgerModal) state.prLedgerModal.open = false;
      safeRender();
    },

    setPrLedgerFilter(liftName) {
      if (!state.prLedgerModal) state.prLedgerModal = { open: true };
      state.prLedgerModal.filterLift = liftName;
      safeRender();
    },

    // Finish Workout & History Handling
    openFinishModal() {
      const calculatedMins = Math.max(1, Math.round(state.sessionSecs / 60));
      state.finishModal = { open: true, dur: calculatedMins, srpe: 7.5 };
      safeRender();
    },

    closeFinishModal() { state.finishModal.open = false; safeRender(); },
    adjFinishDur(delta) { state.finishModal.dur = Math.max(5, (state.finishModal.dur || 45) + delta); safeRender(); },
    setFinishDur(val) { state.finishModal.dur = Math.max(1, Number(val) || 1); },
    setFinishSrpe(val) { state.finishModal.srpe = roundRpe(val); safeRender(); },

    confirmFinishSession() {
      clearInterval(window.apexTimers.sInterval);
      clearInterval(window.apexTimers.restInterval);
      releaseWakeLock(true);

      state.activeWorkout.forEach(x => {
        clearInterval(x.densityTimerObj);
        clearInterval(x.timedTimerObj);
        clearInterval(x.emomTimerObj);
        (x.sets || []).forEach(s => clearInterval(s.lapTimerObj));
      });

      const rawTargetKey = state.isEditingHistorical
      ? state.historicalDateKey
      : (state.activeWorkoutDateKey || getCurKey());
    const targetKey = typeof normalizeDateKey === 'function' ? normalizeDateKey(rawTargetKey) : rawTargetKey;

      if (!state.dayLogs[targetKey]) state.dayLogs[targetKey] = {};
      const sessionPos = getMesocyclePosition(state.isEditingHistorical ? null : targetKey);
      const existingWorkout = state.dayLogs[targetKey].workout || {};
      const activeCtx = state.activeWorkoutContext || {};
      const stampedPhase = (state.isEditingHistorical && existingWorkout.phase)
        ? existingWorkout.phase
        : (activeCtx.phase || sessionPos.phase || 'Hypertrophy');
      const stampedWeek = (state.isEditingHistorical && existingWorkout.week)
        ? existingWorkout.week
        : (activeCtx.week || sessionPos.week || 1);
      const stampedSplit = (state.isEditingHistorical && existingWorkout.splitName)
        ? existingWorkout.splitName
        : (activeCtx.splitName || getDayFocus(state.activeWorkoutDay || state.selectedDay));
      const stampedDetour = (state.isEditingHistorical && existingWorkout.isDetour !== undefined)
        ? Boolean(existingWorkout.isDetour)
        : Boolean(activeCtx.isDetour);

      state.dayLogs[targetKey].workout = {
        done: true,
        phase: stampedPhase,
        week: stampedWeek,
        splitName: stampedSplit,
        isDetour: stampedDetour,
        isRecovery: (state.isEditingHistorical && existingWorkout.isRecovery !== undefined)
          ? Boolean(existingWorkout.isRecovery)
          : Boolean(activeCtx.isRecovery),
        isDeload: stampedPhase === 'Deload',
        dur: state.finishModal.dur,
        srpe: roundRpe(state.finishModal.srpe),
        exercises: state.activeWorkout.map(ex => {
          const completedSets = ex.sets.filter(s => s.done);
          const totalReps = completedSets.reduce((sum, s) => sum + (s.actualReps || 0), 0);
          const tonnage = completedSets.reduce((sum, s) => {
            const effW = getExerciseLoad(ex.exercise, s.actualWeight, targetKey);
            return sum + (effW * (s.actualReps || 0));
          }, 0);

          const exMeta = getExMeta(ex.exercise);
          const normScheme = normalizeSchemeName(ex.scheme);
          const bpObj = state.schemeBlueprints?.[normScheme] || DEFAULT_SCHEME_BLUEPRINTS?.[normScheme] || {};
          const isDensityEx = (normScheme === 'Density Block' || bpObj.pattern === 'density_block');
          const dTotal = isDensityEx ? (Number(ex.densityTotalSec) || ((Number(bpObj.defaultMinutes) || 8) * 60)) : 0;
          const dRem = isDensityEx ? Math.max(0, Number(ex.densitySec) || 0) : 0;
          const dElapsed = isDensityEx ? ((dTotal > 0 && dRem < dTotal) ? (dTotal - dRem) : dTotal) : 0;

          return {
            tier: ex.tier || 'Main',
            category: ex.category || 'Logged',
            exercise: ex.exercise,
            modifiers: sanitizeModifiers(ex.modifiers),
            scheme: normScheme,
            dupBucket: ex.dupBucket || (core.inferDupBucketFromScheme ? core.inferDupBucketFromScheme(normScheme) : null),
            isGrounding: Boolean(ex.isGrounding),
            skipBackoffs: Boolean(ex.skipBackoffs),
            notes: ex.notes ? String(ex.notes).trim() : '',
            jointDiscomfort: Number(ex.jointDiscomfort) || 0,
            densityLoad: ex.densityLoad || 0,
            densitySec: dRem,
            densityTotalSec: dTotal,
            densityElapsedSec: dElapsed,
            sets: ex.sets.map(s => ({
              ...s,
              actualTime: exMeta.t ? (Number(s.actualTime) || 0) : 0,
              targetRpe: roundRpe(s.targetRpe),
              actualRpe: roundRpe(s.actualRpe),
              lapRunning: false,
              lapTimerObj: null
            })),
            totalReps,
            tonnage
          };
        })
      };

      // Keep legacy state.history in sync if this date exists there
      if (Array.isArray(state.history)) {
        const hIdx = state.history.findIndex(h => normalizeDateKey(h.date || h.dateKey) === targetKey);
        if (hIdx > -1) {
          state.history[hIdx] = {
            ...state.history[hIdx],
            date: targetKey,
            dur: state.dayLogs[targetKey].workout.dur,
            srpe: state.dayLogs[targetKey].workout.srpe,
            exercises: state.dayLogs[targetKey].workout.exercises,
            workout: state.dayLogs[targetKey].workout
          };
        }
      }
      if (rawTargetKey && rawTargetKey !== targetKey && state.dayLogs[rawTargetKey]?.workout) {
        delete state.dayLogs[rawTargetKey].workout;
      }

      const wasEditingHist = Boolean(state.isEditingHistorical);
      state.activeWorkout = [];
      state.activeWorkoutDay = null;
      state.activeWorkoutContext = null;
      state.activeWorkoutDateKey = null;
      state.sessionSecs = 0;
      state.restStopwatchSecs = 0;
      state.sStart = null;
      state.restStart = null;
      state.isEditingHistorical = false;
      state.historicalDateKey = null;
      state.finishModal.open = false;
      state.sessionPRs = {};
      persist();
      if (typeof window.pushToCloud === 'function') window.pushToCloud(wasEditingHist);
      if (wasEditingHist && typeof showToast === 'function') showToast(`Saved updates to ${targetKey}`);
      triggerHaptic([100, 50, 100]);
      state.screen = 'calendar';
      safeRender();
    },

    viewCompletedSession(dateKey) {
      state.reviewDateKey = normalizeDateKey(dateKey);
      state.dateActionModal.open = false;
      state.screenScrolls['history_review'] = 0;
      state.screen = 'history_review';
      safeRender();
    },

    editCompletedSession(dateKey) {
    const normKey = normalizeDateKey(dateKey);
    const dLog = state.dayLogs?.[normKey] || {};
    const histFallback = (Array.isArray(state.history) ? state.history.find(h => normalizeDateKey(h.date || h.dateKey) === normKey) : null) || {};
    const rawExs = dLog.workout?.exercises || dLog.exercises || histFallback.workout?.exercises || histFallback.exercises || [];

    state.activeWorkout = rawExs.map(ex => ({
      ...ex,
      sets: (ex.sets || []).map(s => {
        const w = s.actualWeight ?? s.weight ?? s.targetWeight ?? 0;
        const r = s.actualReps ?? s.reps ?? s.targetReps ?? 0;
        const rpe = s.actualRpe ?? s.rpe ?? s.targetRpe ?? 8;
        return {
          ...s,
          actualWeight: w,
          actualReps: r,
          actualRpe: roundRpe(rpe),
          targetRpe: roundRpe(s.targetRpe || rpe),
          done: s.done !== undefined ? s.done : true
        };
      })
    }));

    state.activeWorkoutDay = Number(normKey.split('-')[2]) || 1;
    state.activeWorkoutDateKey = normKey;
    state.isEditingHistorical = true;
    state.historicalDateKey = normKey;

    const durSecs = (dLog.workout?.dur || dLog.dur || histFallback.dur || 45) * 60;
    state.sessionSecs = durSecs;
    state.sStart = Date.now() - (state.sessionSecs * 1000);
    state.restStart = Date.now();
    resumeStopwatch();
    state.screen = 'logger';
    state.dateActionModal.open = false;
    persist();
    safeRender();
  },


    mergeLiftVariants(fromVariantKey, toVariantKey) {
      const fromKey = String(fromVariantKey || '').trim();
      const toKey = String(toVariantKey || '').trim();
      if (!fromKey || !toKey) {
        showToast('Select both a source and target variant.');
        return;
      }
      if (fromKey === toKey) {
        showToast('Source and target variants are identical.');
        return;
      }

      const parseV = (vKey) => {
        if (!vKey.includes(' [')) return { baseName: vKey.trim(), mods: [] };
        const parts = vKey.split(' [');
        return {
          baseName: parts[0].trim(),
          mods: parts[1].replace(/\]$/, '').split(',').map(s => s.trim()).filter(Boolean)
        };
      };

      const normSig = (baseName, modsArr) => {
        const cleanB = String(baseName || '').trim().toLowerCase();
        const arr = Array.isArray(modsArr) ? modsArr : (typeof modsArr === 'string' ? modsArr.split(',') : []);
        const cleanM = arr.map(s => String(s || '').trim().toLowerCase()).filter(m => m && m !== 'barbell').sort();
        return cleanM.length ? `${cleanB} [${cleanM.join(', ')}]` : cleanB;
      };

      const src = parseV(fromKey);
      const srcSig = normSig(src.baseName, src.mods);
      const target = parseV(toKey);
      let updatedExercises = 0;
      let updatedSessions = 0;

      const rewriteList = (list) => {
        if (!Array.isArray(list)) return false;
        let touched = false;
        list.forEach(ex => {
          if (!ex) return;
          const exName = ex.exercise || ex.name;
          if (!exName) return;
          const curSig = normSig(exName, ex.modifiers || []);
          if (curSig === srcSig) {
            if (ex.exercise !== undefined) ex.exercise = target.baseName;
            if (ex.name !== undefined) ex.name = target.baseName;
            if (ex.exercise === undefined && ex.name === undefined) ex.exercise = target.baseName;
            ex.modifiers = [...target.mods];
            updatedExercises++;
            touched = true;
          }
        });
        return touched;
      };

      // 1. Rewrite all matching exercises in state.dayLogs (both workout.exercises and legacy top-level exercises)
      Object.keys(state.dayLogs || {}).forEach(dKey => {
        const log = state.dayLogs[dKey];
        if (!log) return;
        const t1 = rewriteList(log.workout?.exercises);
        const t2 = rewriteList(log.exercises);
        if (t1 || t2) updatedSessions++;
      });

      // 2. Rewrite savedStaged, customSplitBlueprints, stagedSlots, activeWorkout & legacy state.history
      Object.keys(state.savedStaged || {}).forEach(dKey => {
        if (rewriteList(state.savedStaged[dKey])) updatedSessions++;
      });
      Object.keys(state.customSplitBlueprints || {}).forEach(sp => {
        rewriteList(state.customSplitBlueprints[sp]);
      });
      rewriteList(state.stagedSlots);
      rewriteList(state.activeWorkout);

      if (Array.isArray(state.history)) {
        state.history.forEach(h => {
          if (!h) return;
          const t1 = rewriteList(h.workout?.exercises);
          const t2 = rewriteList(h.exercises);
          if (t1 || t2) updatedSessions++;
        });
      }

      // 3. Rewrite & deduplicate state.prLedger
      if (Array.isArray(state.prLedger)) {
        const seenPr = new Set();
        const dedupedPr = [];
        state.prLedger.forEach(pr => {
          if (!pr || !pr.lift) return;
          const p = parseV(pr.lift);
          if (pr.lift === fromKey || normSig(p.baseName, p.mods) === srcSig) {
            pr.lift = toKey;
          }
          const sig = `${normalizeDateKey(pr.date)}_${pr.lift}_${pr.newVal}`;
          if (!seenPr.has(sig)) {
            seenPr.add(sig);
            dedupedPr.push(pr);
          }
        });
        state.prLedger = dedupedPr;
      }

      // 4. Merge e1rms & anchorE1rms (including order-insensitive & Barbell-normalized matches)
      [state.e1rms, state.anchorE1rms].forEach(mapObj => {
        if (!mapObj) return;
        Object.keys(mapObj).forEach(k => {
          const p = parseV(k);
          if (k === fromKey || normSig(p.baseName, p.mods) === srcSig) {
            mapObj[toKey] = Math.max(Number(mapObj[toKey]) || 0, Number(mapObj[k]) || 0);
            if (k !== toKey) delete mapObj[k];
          }
        });
      });

      if (state.analyticsSelectedLift === fromKey) {
        state.analyticsSelectedLift = toKey;
      }

      persist();
      if (typeof window.pushToCloud === 'function') window.pushToCloud(true, true);
      showToast(`Merged ${updatedExercises} log(s) across ${updatedSessions} session(s) into ${toKey}`);
      safeRender();
    },

    deleteHistoricalSession(dateKey) {
      const normKey = normalizeDateKey(dateKey);
      apexConfirm('Delete Workout Log', `Permanently delete the completed workout record for ${normKey}?`, () => {
        if (state.dayLogs[normKey] && state.dayLogs[normKey].workout) {
          delete state.dayLogs[normKey].workout;
          persist();
          window.pushToCloud(false, true);
          state.dateActionModal.open = false;
          state.screen = 'calendar';
        }
      });
    },

    discardActiveWorkout() {
      apexConfirm('Discard Active Session', 'Discard this in-progress workout? Unsaved sets will be lost.', () => {
        clearInterval(window.apexTimers.sInterval);
        clearInterval(window.apexTimers.restInterval);
        releaseWakeLock(true);
        if (Array.isArray(state.activeWorkout)) {
          state.activeWorkout.forEach(x => {
            clearInterval(x.densityTimerObj);
            clearInterval(x.timedTimerObj);
        clearInterval(x.emomTimerObj);
            (x.sets || []).forEach(s => clearInterval(s.lapTimerObj));
          });
        }
        state.activeWorkout = [];
        state.activeWorkoutDay = null;
        state.activeWorkoutDateKey = null;
        state.sessionSecs = 0;
        state.restStopwatchSecs = 0;
        state.sStart = null;
        state.restStart = null;
        state.isEditingHistorical = false;
        state.historicalDateKey = null;
        state.sessionPRs = {};
        persist();
        state.screen = 'calendar';
      }, { confirmLabel: 'Discard' });
    },

    forceClearActiveWorkout(e) {
      if (e?.stopPropagation) e.stopPropagation();
      apexConfirm('Reset Active Session', 'Purge and clear this active workout session? This will dismiss any stuck banner.', () => {
        clearInterval(window.apexTimers.sInterval);
        clearInterval(window.apexTimers.restInterval);
        releaseWakeLock(true);
        if (Array.isArray(state.activeWorkout)) {
          state.activeWorkout.forEach(x => {
            clearInterval(x.densityTimerObj);
            clearInterval(x.timedTimerObj);
        clearInterval(x.emomTimerObj);
            (x.sets || []).forEach(s => clearInterval(s.lapTimerObj));
          });
        }
        state.activeWorkout = [];
        state.activeWorkoutDay = null;
        state.activeWorkoutDateKey = null;
        state.sessionSecs = 0;
        state.restStopwatchSecs = 0;
        state.sStart = null;
        state.restStart = null;
        state.isEditingHistorical = false;
        state.historicalDateKey = null;
        state.sessionPRs = {};
        localStorage.removeItem('apex_activeWorkout');
        localStorage.removeItem('apex_activeWorkoutDay');
        localStorage.removeItem('apex_activeWorkoutDateKey');
        localStorage.removeItem('apex_sStart');
        localStorage.removeItem('apex_restStart');
        persist();
        window.pushToCloud(false);
        showToast("Active workout state cleared successfully.");
      }, { confirmLabel: 'Reset' });
    },

    // Planner & History
    openPlanner(exIdx) {
      const ex = state.activeWorkout[exIdx];
      const cleanMods = sanitizeModifiers(ex.modifiers);
      const e1 = getBaseAnchorE1rm(ex.exercise, cleanMods);
      state.plannerModal = { open: true, ex: ex.exercise, mods: [...cleanMods], exIdx: exIdx, weight: roundLoad(e1 * 0.8), reps: 5, rpe: 8.0, withMods: true, savedMsg: '' };
      state.cardMenuOpen = null;
      safeRender();
    },

    closePlanner() { state.plannerModal.open = false; safeRender(); },
    togglePlannerHistoryFilter() { state.plannerModal.withMods = !state.plannerModal.withMods; safeRender(); },

    updatePlannerInput(field, val) {
      state.plannerModal[field] = (field === 'rpe') ? roundRpe(val) : Number(val);
      state.plannerModal.savedMsg = '';
      const pct = getPct(state.plannerModal.reps, state.plannerModal.rpe);
      const pE1 = Math.round(state.plannerModal.weight / (pct / 100));
      const dispEl = document.getElementById('planner-e1-display');
      if (dispEl) dispEl.innerText = `${pE1} lbs e1RM`;
      const pctEl = document.getElementById('planner-pct-display');
      if (pctEl) pctEl.innerText = `${pct}%`;
    },

    savePlannerToLift(exIdx) {
      const { ex, mods, weight, reps, rpe } = state.plannerModal;
      const cleanMods = sanitizeModifiers(mods);
      const cleanRpe = roundRpe(rpe);
      const pct = getPct(reps, cleanRpe);
      const computedE1 = Math.round(weight / (pct / 100));
      if (computedE1 > 0) {
        const variantKey = getVariantKey(ex, cleanMods);
        state.anchorE1rms[variantKey] = computedE1;
        state.e1rms[variantKey] = Math.max(state.e1rms[variantKey] || 0, computedE1);
        const targetEx = state.activeWorkout[exIdx];
        if (targetEx) {
          const sessionDate = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
          targetEx.sets = dispatchBuildSets(targetEx.scheme, computedE1, 1.0, targetEx.tier, targetEx.exercise, targetEx.modifiers, {
            dateKey: sessionDate,
            isGrounding: targetEx.isGrounding,
            skipBackoffs: targetEx.skipBackoffs
          });
        }
        persist();
        window.pushToCloud(false);
        state.plannerModal.savedMsg = `Updated ${variantKey} anchor to ${computedE1} lbs and refreshed targets!`;
        safeRender();
      }
    },

    // Config / Add Movement Modal
    openConfig(idx, isMid) {
      const t = isMid ? state.activeWorkout[idx] : state.stagedSlots[idx];
      const cleanMods = sanitizeModifiers(t.modifiers || []);
      state.modal = { open: true, idx, isMid, isNew: false, isSplitEditor: false, cat: t.category, ex: t.exercise, mods: [...cleanMods], scheme: normalizeSchemeName(t.scheme || 'Straight Sets') };
      state.cardMenuOpen = null;
      safeRender();
    },

    openAdd(isMid) {
      state.modal = { open: true, idx: null, isMid, isNew: true, isSplitEditor: false, cat: 'Isolation', ex: 'Curls', mods: ['Dumbbell'], scheme: 'Straight Sets' };
      safeRender();
    },

    closeModal() { state.modal.open = false; safeRender(); },

    toggleMod(m) {
      const i = state.modal.mods.indexOf(m);
      if (i > -1) state.modal.mods.splice(i, 1); else state.modal.mods.push(m);
      safeRender();
    },

    onModalCatChange(cat) { state.modal.cat = cat; state.modal.ex = state.exercises[cat][0]; state.modal.mods = []; safeRender(); },
    setModalEx(val) { state.modal.ex = val; state.modal.mods = []; safeRender(); },
    setModalScheme(val) { state.modal.scheme = normalizeSchemeName(val); safeRender(); },

    applyConfig() {
      const tier = ['Knee Dominant', 'Hip Dominant', 'Horizontal Push'].includes(state.modal.cat) ? 'Main' : 'Assistance';
      const scheme = normalizeSchemeName(state.modal.scheme || 'Straight Sets');
      const cleanMods = sanitizeModifiers(state.modal.mods);
      const targetDateKey = state.modal.isMid 
        ? (state.activeWorkoutDateKey || getCurKey()) 
        : formatIsoDate(state.year, state.month, state.selectedDay);

      if (state.modal.isSplitEditor) {
        const blueprint = state.customSplitBlueprints[state.editingBlueprintName];
        if (blueprint) {
          blueprint.push({ tier, category: state.modal.cat, exercise: state.modal.ex, modifiers: [...cleanMods], scheme, isGrounding: false, skipBackoffs: false });
          persist();
        }
      } else if (state.modal.isNew) {
        const obj = { tier, category: state.modal.cat, exercise: state.modal.ex, modifiers: [...cleanMods], scheme, isGrounding: false, skipBackoffs: false };
        if (state.modal.isMid) {
          const anchorE1 = getBaseAnchorE1rm(obj.exercise, obj.modifiers);
          obj.sets = dispatchBuildSets(scheme, anchorE1, 1.0, tier, obj.exercise, obj.modifiers, { dateKey: targetDateKey });
          const bpObj = state.schemeBlueprints?.[scheme] || DEFAULT_SCHEME_BLUEPRINTS[scheme] || {};
          const recObj = state.schemeRecipes?.[scheme] || {};
          const dPct = Number(bpObj.targetLoadPct || recObj.targetLoadPct) || 65;
          const dMins = Number(bpObj.defaultMinutes || recObj.defaultMinutes) || 8;
          const dTotalSecs = Math.max(60, dMins * 60);
          obj.fatigueWarning = false;
          obj.densityLoad = calcLoad(anchorE1, dPct);
          obj.densitySec = dTotalSecs;
          obj.densityTotalSec = dTotalSecs;
          obj.densityRunning = false;
          obj.densityTimerObj = null;
          obj.timedMode = 'stopwatch';
          obj.timedSec = 0;
          obj.timedTargetSec = 60;
          obj.timedRunning = false;
          obj.timedTimerObj = null;
          obj.densityReps = 0;
          state.activeWorkout.push(obj);
        } else {
          const anchorE1 = getBaseAnchorE1rm(obj.exercise, obj.modifiers);
          const buildOpts = { dateKey: targetDateKey };
          if (state.stagingContext?.phaseOverride) buildOpts.phase = state.stagingContext.phaseOverride;
          obj.sets = dispatchBuildSets(scheme, anchorE1, 1.0, tier, obj.exercise, obj.modifiers, buildOpts);
          state.stagedSlots.push(obj);
        }
      } else {
        const t = state.modal.isMid ? state.activeWorkout[state.modal.idx] : state.stagedSlots[state.modal.idx];
        const oldScheme = t.scheme;
        const oldEx = t.exercise;
        t.category = state.modal.cat;
        t.exercise = state.modal.ex;
        t.modifiers = [...cleanMods];
        t.scheme = scheme;
        if (state.modal.isMid) {
          const anchorE1 = getBaseAnchorE1rm(t.exercise, t.modifiers);
          const hasLoggedSets = (t.sets || []).some(s => s && s.done);
          if (!state.isEditingHistorical && !hasLoggedSets && (oldScheme !== scheme || oldEx !== t.exercise)) {
            t.sets = dispatchBuildSets(scheme, anchorE1, 1.0, t.tier, t.exercise, t.modifiers, {
              dateKey: targetDateKey,
              isGrounding: t.isGrounding,
              skipBackoffs: t.skipBackoffs
            });
          }
        }
    }
    // Auto-sync modifier/exercise edits directly to historical dayLogs if editing history
    if (state.isEditingHistorical && state.historicalDateKey && state.dayLogs?.[state.historicalDateKey]?.workout?.exercises) {
      const histEx = state.dayLogs[state.historicalDateKey].workout.exercises[state.modal.idx];
      const activeEx = state.activeWorkout?.[state.modal.idx];
      if (histEx && activeEx) {
        histEx.category = activeEx.category;
        histEx.exercise = activeEx.exercise;
        histEx.modifiers = [...(activeEx.modifiers || [])];
        histEx.scheme = activeEx.scheme;
      }
    }
    state.modal.open = false;
    persist();
    triggerCloudSync(1500);
    safeRender();
  },

    // Mesocycle & Blueprint Architecture
    setActiveBlock(idx) {
      state.activeBlockIdx = Number(idx) || 0;
      state.activeWeek = 1;
      const blk = state.mesocycle?.[state.activeBlockIdx];
      const swapped = applyLinkedSplitForBlock(blk);
      persist();
      window.pushToCloud(false);
      if (swapped) showToast(`Activated ${blk.phase} & switched to "${blk.linkedSplitSchedule}" split`);
      safeRender();
    },
    setActiveMacroBlock(idx) {
      window.appActions.setActiveBlock(idx);
    },
    setActiveWeek(w) { state.activeWeek = Math.max(1, Number(w) || 1); persist(); window.pushToCloud(false); safeRender(); },
    stepMesocycleWeek(delta) {
      if (!state.mesocycle || !state.mesocycle.length) return;
      const curIdx = Math.min(Math.max(0, Number(state.activeBlockIdx) || 0), state.mesocycle.length - 1);
      const curBlock = state.mesocycle[curIdx];
      const isOpenEnded = Boolean(curBlock?.openEnded);
      const maxW = Math.max(1, Number(curBlock?.weeks) || 3);
      const nextW = (Number(state.activeWeek) || 1) + Number(delta);
      if (isOpenEnded && nextW >= 1) {
        state.activeWeek = nextW;
      } else if (nextW >= 1 && nextW <= maxW) {
        state.activeWeek = nextW;
      } else if (nextW > maxW && curIdx < state.mesocycle.length - 1) {
        state.activeBlockIdx = curIdx + 1;
        state.activeWeek = 1;
        const nextBlk = state.mesocycle[state.activeBlockIdx];
        const swapped = applyLinkedSplitForBlock(nextBlk);
        showToast(`Advanced to Block ${state.activeBlockIdx + 1}: ${nextBlk.phase} (Week 1)${swapped ? ` • Split: ${nextBlk.linkedSplitSchedule}` : ''}`);
      } else if (nextW < 1 && curIdx > 0) {
        state.activeBlockIdx = curIdx - 1;
        state.activeWeek = Math.max(1, Number(state.mesocycle[state.activeBlockIdx]?.weeks) || 3);
      }
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    toggleBlockOpenEnded(idx) {
      if (!state.mesocycle || !state.mesocycle[idx]) return;
      state.mesocycle[idx].openEnded = !state.mesocycle[idx].openEnded;
      persist();
      window.pushToCloud(false);
      showToast(state.mesocycle[idx].openEnded
        ? `${state.mesocycle[idx].phase}: Open-Ended Emerging Strategies ON`
        : `${state.mesocycle[idx].phase}: Fixed ${state.mesocycle[idx].weeks}-Week Cap Restored`);
      safeRender();
    },
    addMacroBlock() {
      const ph = state.newBlockPhase || 'Hypertrophy';
      const defaultCap = ph === 'Deload' ? 6.5 : (ph === 'Pivot / Washout' ? 7.5 : (ph === 'Maintenance' ? 8.0 : 0));
      state.mesocycle.push({
        id: Date.now(),
        phase: ph,
        weeks: Number(state.newBlockWeeks) || 3,
        progressionMode: (['Accumulation', 'Hypertrophy', 'Deload', 'Resensitization', 'Pivot / Washout', 'Maintenance'].includes(ph) ? 'load' : 'intensity'),
        rpeCap: defaultCap,
        notes: '',
        priorityMuscles: [],
        linkedSplitSchedule: ''
      });
      syncMesocycleProgression();
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    updateBlockMeta(idx, field, val) {
      if (!state.mesocycle || !state.mesocycle[idx]) return;
      if (field === 'rpeCap') {
        state.mesocycle[idx].rpeCap = Number(val) > 0 ? roundRpe(val) : 0;
      } else {
        state.mesocycle[idx][field] = String(val || '');
      }
      if (field === 'linkedSplitSchedule' && idx === state.activeBlockIdx && val) {
        applyLinkedSplitForBlock(state.mesocycle[idx]);
      }
      persist();
      triggerCloudSync(2000);
      if (field !== 'notes') safeRender();
    },

    toggleBlockPriorityMuscle(idx, muscle) {
      if (!state.mesocycle || !state.mesocycle[idx]) return;
      const blk = state.mesocycle[idx];
      if (!Array.isArray(blk.priorityMuscles)) blk.priorityMuscles = [];
      const existing = blk.priorityMuscles.indexOf(muscle);
      if (existing >= 0) {
        blk.priorityMuscles.splice(existing, 1);
      } else {
        if (blk.priorityMuscles.length >= 2) blk.priorityMuscles.shift();
        blk.priorityMuscles.push(muscle);
      }
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    saveCurrentWeekdaySplitSchedule(nameInput) {
      const name = String(nameInput || '').trim();
      if (!name) {
        showToast('Enter a name for this weekly split schedule.');
        return;
      }
      if (!state.savedSplitSchedules || typeof state.savedSplitSchedules !== 'object') state.savedSplitSchedules = {};
      state.savedSplitSchedules[name] = { ...(state.weekdaySplit || {}) };
      persist();
      window.pushToCloud(false);
      showToast(`Saved weekly split schedule "${name}"`);
      safeRender();
    },

    applySavedSplitSchedule(name) {
      const sched = state.savedSplitSchedules?.[name];
      if (!sched) return;
      state.weekdaySplit = { ...sched };
      persist();
      window.pushToCloud(false);
      showToast(`Loaded weekly split "${name}"`);
      safeRender();
    },

    deleteSavedSplitSchedule(name) {
      if (!state.savedSplitSchedules?.[name]) return;
      apexConfirm('Delete Saved Schedule', `Delete saved weekly split schedule "${name}"?`, () => {
        delete state.savedSplitSchedules[name];
        (state.mesocycle || []).forEach(b => {
          if (b && b.linkedSplitSchedule === name) b.linkedSplitSchedule = '';
        });
        persist();
        window.pushToCloud(false);
      });
    },

    deleteBlockHistoryEntry(entryId) {
      if (!Array.isArray(state.blockHistory)) return;
      state.blockHistory = state.blockHistory.filter(h => h && h.id !== entryId);
      persist();
      triggerCloudSync(2000);
      safeRender();
    },
    
    deleteMacroBlock(idx) {
      if (state.mesocycle.length <= 1) return;
      const blk = state.mesocycle[idx];
      apexConfirm('Delete Training Block', `Delete Block ${idx + 1} (${blk?.phase || 'Block'}, ${blk?.weeks || 3} wks) from your mesocycle?`, () => {
        state.mesocycle.splice(idx, 1);
        syncMesocycleProgression();
        persist();
        window.pushToCloud(false);
      });
    },

    setBlockProgressionMode(idx, mode) {
      if (state.mesocycle && state.mesocycle[idx]) {
        state.mesocycle[idx].progressionMode = mode;
        persist();
        if (window.pushToCloud) window.pushToCloud(false);
        safeRender();
      }
    },
    
    moveMacroBlock(idx, dir) {
      const target = idx + dir;
      if (target < 0 || target >= state.mesocycle.length) return;
      const item = state.mesocycle.splice(idx, 1)[0];
      state.mesocycle.splice(target, 0, item);
      syncMesocycleProgression();
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    setMesocycleStartDate(dateStr) {
      state.mesocycleStartDate = normalizeDateKey(dateStr);
      syncMesocycleProgression();
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    setMesocycleStartToMonday() {
      const d = new Date();
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      state.mesocycleStartDate = formatIsoDate(monday.getFullYear(), monday.getMonth(), monday.getDate());
      syncMesocycleProgression();
      persist();
      window.pushToCloud(false);
      showToast("Set start date to current Monday!");
      safeRender();
    },

    setWeekdaySplit(dayIdx, splitValue) { state.weekdaySplit[dayIdx] = splitValue; persist(); window.pushToCloud(false); safeRender(); },
    selectEditingBlueprint(name) { state.editingBlueprintName = name; safeRender(); },

    createNewBlueprint() {
      if (!state.newBlueprintName.trim()) return;
      const name = state.newBlueprintName.trim();
      if (!state.customSplitBlueprints[name]) {
        state.customSplitBlueprints[name] = [{ tier: 'Main', category: 'Knee Dominant', exercise: 'Squat', modifiers: [], scheme: 'Top Set + Back-off', isGrounding: false, skipBackoffs: false }];
        state.editingBlueprintName = name;
        state.newBlueprintName = '';
        persist();
        safeRender();
      }
    },

    deleteBlueprint(name) {
      apexConfirm('Delete Split Template', `Delete the "${name}" split template?`, () => {
        delete state.customSplitBlueprints[name];
        const remaining = Object.keys(state.customSplitBlueprints);
        state.editingBlueprintName = remaining[0] || 'Squat & Push Focus';
        persist();
      });
    },

    addSlotToBlueprint(blueprintName) {
      state.modal = { open: true, idx: null, isMid: false, isNew: true, isSplitEditor: true, cat: 'Horizontal Push', ex: 'Bench Press', mods: [], scheme: 'Straight Sets' };
      safeRender();
    },

    deleteBlueprintSlot(blueprintName, slotIdx) {
      const list = state.customSplitBlueprints?.[blueprintName];
      if (list && list[slotIdx]) {
        const slotName = list[slotIdx].exercise || 'this movement';
        apexConfirm('Remove Split Slot', `Remove "${slotName}" from the "${blueprintName}" split template?`, () => {
          list.splice(slotIdx, 1);
          persist();
        }, { confirmLabel: 'Remove' });
      }
    },
updateSplitSlotTier(splitName, slotIdx, newTier) {
      if (state.customSplitBlueprints?.[splitName]?.[slotIdx]) {
        state.customSplitBlueprints[splitName][slotIdx].tier = newTier;
        persist();
        safeRender();
      }
    },

    toggleSplitGppMode(splitName) {
      if (!state.customSplitBlueprints?.[splitName]) return;
      const slots = state.customSplitBlueprints[splitName];
      const isCurrentlyAllAssistance = slots.every(s => s.tier === 'Assistance');

      slots.forEach((s, idx) => {
        s.tier = isCurrentlyAllAssistance ? (idx === 0 ? 'Main' : 'Secondary') : 'Assistance';
      });

      persist();
      showToast(isCurrentlyAllAssistance ? `Restored standard tiers for ${splitName}` : `Set ${splitName} to GPP (All Assistance)`);
      safeRender();
    },
    selectProgramPreset(progId) { state.selectedProgramId = progId; safeRender(); },
    setProgramPresetDays(days) { state.selectedProgramDays = Number(days); safeRender(); },

    launchProgramPreset(progId, days) {
      const prog = programPresets.find(p => p.id === progId);
      if (!prog) return;
      state.mesocycle = JSON.parse(JSON.stringify(prog.macro));
      state.mesocycleStartDate = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      syncMesocycleProgression();
      const assignedSplit = prog.splits[days] || prog.splits[4];
      state.weekdaySplit = { ...assignedSplit };
      persist();
      window.pushToCloud(false);
      showToast(`Loaded ${prog.name} (${days}-Day)!`);
      state.screen = 'calendar';
      safeRender();
    },

    // Settings & Personalization
    setSetting(k, v) { state.settings[k] = v; persist(); window.pushToCloud(false); safeRender(); },
    updateE1rm(k, v) { 
      state.e1rms[k] = Number(v); 
      if (!state.anchorE1rms[k]) state.anchorE1rms[k] = Number(v);
      persist(); 
      triggerCloudSync(2000); 
    },
    saveSettings() { persist(); window.pushToCloud(false); state.screen = 'calendar'; safeRender(); },
    setTheme(themeName) { state.settings.theme = themeName; persist(); window.pushToCloud(false); safeRender(); },
    setFontFamily(fontName) { state.settings.fontFamily = fontName; persist(); window.pushToCloud(false); safeRender(); },
    setMonoFontFamily(fontName) { state.settings.monoFontFamily = fontName; state.settings.splitTypography = (fontName !== 'Match UI'); persist(); window.pushToCloud(false); safeRender(); },
    setUiScale(scaleKey) { state.settings.uiScale = scaleKey; persist(); window.pushToCloud(false); safeRender(); },
    setUiStyle(styleKey) { state.settings.uiStyle = styleKey; persist(); window.pushToCloud(false); safeRender(); },
    setCustomAccent(colorHex) { state.settings.customAccent = colorHex; persist(); window.pushToCloud(false); safeRender(); },
    setSecondaryAccent(colorHex) { state.settings.secondaryAccent = colorHex; persist(); window.pushToCloud(false); safeRender(); },
    setAccentDuo(primaryHex, secondaryHex) { state.settings.customAccent = primaryHex; state.settings.secondaryAccent = secondaryHex; persist(); window.pushToCloud(false); safeRender(); },
    swapAccentColors() {
      const p = state.settings.customAccent || '#38bdf8';
      const s = state.settings.secondaryAccent || '#a855f7';
      state.settings.customAccent = s;
      state.settings.secondaryAccent = p;
      persist();
      window.pushToCloud(false);
      safeRender();
    },
    setBgStyle(bgKey) { state.settings.bgStyle = bgKey; persist(); window.pushToCloud(false); safeRender(); },
    toggleSplitTypography() {
      state.settings.splitTypography = !state.settings.splitTypography;
      state.settings.monoFontFamily = state.settings.splitTypography ? (state.settings.monoFontFamily && state.settings.monoFontFamily !== 'Match UI' ? state.settings.monoFontFamily : 'JetBrains Mono') : 'Match UI';
      persist();
      window.pushToCloud(false);
      safeRender();
    },
    setAudioCue(mode) { state.settings.audioCue = mode; persist(); window.pushToCloud(false); if (mode !== 'off') playAudioBeep(880, 0.16); safeRender(); },
    confirmModalAccept() {
      const cb = _pendingConfirmCallback;
      _pendingConfirmCallback = null;
      state.confirmModal = { open: false };
      if (typeof cb === 'function') cb();
      safeRender();
    },
    confirmModalCancel() {
      _pendingConfirmCallback = null;
      state.confirmModal = { open: false };
      safeRender();
    },
    restoreDefaultExercises() {
      const defaults = {
        'Knee Dominant': ['Squat', 'Belt Squat', 'Bulgarian Split Squat', 'Front Squat', 'Goblet Squat', 'Hack Squat', 'Leg Extensions', 'Lunges'],
        'Hip Dominant': ['Deadlift (conv)', 'Deadlift (sumo)', 'RDL', 'SLDL', 'Hip Thrust', 'Leg Curls', 'Pull Through'],
        'Horizontal Push': ['Bench Press', 'Incline Bench', 'Floor Press', 'Spoto Press', 'Larsen Bench', 'JM Press', 'Push Up', 'Tricep Extension'],
        'Vertical Push': ['Dips', 'BW Dips', 'Standing Military', 'Seated Military', 'Landmine Press'],
        'Horizontal Pull': ['Row', 'Chest Supported Row', 'Cable Row', 'Pendlay Row', 'Seal Row', 'T-Bar Row', 'Face Pull'],
        'Vertical Pull': ['Pull Down', 'Pull Up', 'BW Pull Up', 'Shrugs', 'Upright Row'],
        'Core': ['Ab Wheel', 'Hanging Leg Raise', 'Plank', 'Pallof Press', 'Suitcase Carry'],
        'Isolation': ['Curls', 'Calf Raise', 'Hammer Curl', 'Incline Curl', 'Lateral Raise', 'Lu Raise', 'Tricep Pushdowns'],
        'Circuits & GPP': ['Barbell Complex (RDL+Row+FSq+Press)', 'KB Swing + Pushup Density', 'Sled Drag + Carry Medley']
      };
      let restored = 0;
      Object.entries(defaults).forEach(([cat, list]) => {
        if (!state.exercises[cat]) state.exercises[cat] = [];
        list.forEach(ex => {
          if (!state.exercises[cat].includes(ex)) {
            state.exercises[cat].push(ex);
            if (!state.e1rms[ex]) state.e1rms[ex] = 135;
            if (!state.anchorE1rms[ex]) state.anchorE1rms[ex] = state.e1rms[ex];
            restored++;
          }
        });
      });
      if (restored > 0) {
        persist();
        window.pushToCloud(false);
        showToast(`Restored ${restored} missing default movement${restored === 1 ? '' : 's'}!`);
      } else {
        showToast('All default movements are already in your catalog.');
      }
      safeRender();
    },
    updateProfile(field, val) {
      if (!state.profile) state.profile = {};
      if (['age', 'bodyweight', 'birthYear', 'heightIn'].includes(field)) {
        const num = Number(val);
        if (!isNaN(num) && num > 0) {
          state.profile[field] = num;
          if (field === 'birthYear') {
            state.profile.age = Math.max(10, new Date().getFullYear() - num);
          }
        }
      } else {
        state.profile[field] = val;
      }
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    // Dual-Bound Rep Matrix & Override Controllers
    updatePhaseRepMatrix(phase, tier, bound, val) {
      if (!state.phaseRepMatrix) state.phaseRepMatrix = JSON.parse(JSON.stringify(core.defaultPhaseRepMatrix));
      if (!state.phaseRepMatrix[phase]) state.phaseRepMatrix[phase] = { Main: { min: 4, max: 6 }, Secondary: { min: 6, max: 8 }, Assistance: { min: 10, max: 15 } };
      if (!state.phaseRepMatrix[phase][tier]) state.phaseRepMatrix[phase][tier] = { min: 6, max: 8 };

      const num = Math.max(1, Math.min(30, Number(val) || 1));
      if (bound === 'min') {
        state.phaseRepMatrix[phase][tier].min = num;
        if (state.phaseRepMatrix[phase][tier].min > state.phaseRepMatrix[phase][tier].max) {
          state.phaseRepMatrix[phase][tier].max = num;
        }
      } else if (bound === 'max') {
        state.phaseRepMatrix[phase][tier].max = num;
        if (state.phaseRepMatrix[phase][tier].max < state.phaseRepMatrix[phase][tier].min) {
          state.phaseRepMatrix[phase][tier].min = num;
        }
      } else if (typeof bound === 'object') {
        state.phaseRepMatrix[phase][tier] = normalizeRepBookends(bound);
      }

      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    resetPhaseRepMatrix() {
      apexConfirm('Reset Phase Rep Matrix', 'Reset all Phase Target Rep Ranges back to factory defaults?', () => {
        state.phaseRepMatrix = JSON.parse(JSON.stringify(core.defaultPhaseRepMatrix));
        persist();
        triggerCloudSync(2000);
        showToast("Reset Phase Rep Matrix to defaults");
      }, { confirmLabel: 'Reset' });
    },

    setExerciseRepOverride(exName, phaseOrAll, minVal, maxVal) {
      if (!state.exerciseRepOverrides) state.exerciseRepOverrides = {};
      if (!state.exerciseRepOverrides[exName]) state.exerciseRepOverrides[exName] = {};

      if ((minVal === '' || minVal === null || minVal === undefined) && (maxVal === '' || maxVal === null || maxVal === undefined)) {
        delete state.exerciseRepOverrides[exName][phaseOrAll];
        if (Object.keys(state.exerciseRepOverrides[exName]).length === 0) {
          delete state.exerciseRepOverrides[exName];
        }
      } else {
        const norm = normalizeRepBookends({ min: minVal, max: maxVal !== undefined ? maxVal : minVal }, 6, 8);
        state.exerciseRepOverrides[exName][phaseOrAll] = norm;
      }

      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    deleteExerciseRepOverride(exName, phaseOrAll) {
      if (state.exerciseRepOverrides && state.exerciseRepOverrides[exName]) {
        apexConfirm('Remove Rep Override', `Remove custom rep override (${phaseOrAll}) for "${exName}"?`, () => {
          delete state.exerciseRepOverrides[exName][phaseOrAll];
          if (Object.keys(state.exerciseRepOverrides[exName]).length === 0) {
            delete state.exerciseRepOverrides[exName];
          }
          persist();
          triggerCloudSync(2000);
        }, { confirmLabel: 'Remove' });
      }
    },

    // Movement & Modifier Registry Management
    setResTab(tab) { state.resTab = tab; safeRender(); },
    toggleNewExMeta(field) { state.newExMeta[field] = !state.newExMeta[field]; safeRender(); },

    toggleExMeta(exName, field) {
      if (!state.exerciseMeta[exName]) state.exerciseMeta[exName] = { ...getExMeta(exName) };
      state.exerciseMeta[exName][field] = !state.exerciseMeta[exName][field];
      persist();
      window.pushToCloud(false);
      safeRender();
    },

    addCustomExercise() {
      if (!state.newExName.trim()) return;
      const name = state.newExName.trim();
      const cat = state.newExCat;
      if (!state.exercises[cat]) state.exercises[cat] = [];
      if (!state.exercises[cat].includes(name)) {
        state.exercises[cat].push(name);
        state.exerciseMeta[name] = { ...state.newExMeta };
        if (!state.e1rms[name]) state.e1rms[name] = 135;
        if (!state.anchorE1rms[name]) state.anchorE1rms[name] = 135;
        persist();
        window.pushToCloud(false);
      }
      state.newExName = '';
      safeRender();
    },

    deleteExercise(cat, ex) {
      apexConfirm('Delete Movement', `Delete "${ex}" from the ${cat} catalog? Past workout logs and e1RMs remain intact.`, () => {
        state.exercises[cat] = state.exercises[cat].filter(x => x !== ex);
        delete state.exerciseMeta[ex];
        if (state.exerciseRepOverrides && state.exerciseRepOverrides[ex]) {
          delete state.exerciseRepOverrides[ex];
        }
        persist();
        window.pushToCloud(false);
        showToast(`Deleted "${ex}" from ${cat}`);
      });
    },

    addCustomModifier() {
      if (!state.newModName.trim()) return;
      const name = state.newModName.trim();
      const catObj = state.modifierCats.find(c => c.name === state.newModCat);
      if (catObj && !catObj.opts.includes(name)) {
        catObj.opts.push(name);
        persist();
        window.pushToCloud(false);
      }
      state.newModName = '';
      safeRender();
    },

    deleteModifier(catName, mod) {
      apexConfirm('Delete Modifier', `Delete modifier tag "${mod}" from ${catName}?`, () => {
        const catObj = state.modifierCats.find(c => c.name === catName);
        if (catObj) catObj.opts = catObj.opts.filter(x => x !== mod);
        persist();
        window.pushToCloud(false);
        showToast(`Deleted modifier "${mod}"`);
      });
    },

    // Analytics Controllers
    setAnalyticsLift(lift) { state.analyticsSelectedLift = lift; safeRender(); },
    setAnalyticsCalc(field, val) {
      state[field] = Number(val);
      const w = Number(state.analyticsCalcWeight) || 0;
      const r = Number(state.analyticsCalcReps) || 1;
      const elApex = document.getElementById('calc-1rm-apex');
      if (elApex) {
        const calcFn = (formula) => {
          if (w <= 0 || r <= 0) return 0;
          if (formula === 'apex') return Math.round(w / (Math.max(30, getPct(r, 10)) / 100));
          if (formula === 'brzycki') return Math.round(w * (36 / Math.max(1, 37 - r)));
          if (formula === 'wathan') return Math.round((100 * w) / (48.8 + 53.8 * Math.exp(-0.075 * r)));
          if (formula === 'lombardi') return Math.round(w * Math.pow(r, 0.10));
          return Math.round(w * (1 + (r / 30)));
        };
        const map = {
          'calc-1rm-apex': calcFn('apex'),
          'calc-1rm-epley': calcFn('epley'),
          'calc-1rm-brzycki': calcFn('brzycki'),
          'calc-1rm-wathan': calcFn('wathan'),
          'calc-1rm-lombardi': calcFn('lombardi')
        };
        Object.entries(map).forEach(([id, v]) => {
          const el = document.getElementById(id);
          if (el) el.textContent = `${v} lbs`;
        });
        return;
      }
      safeRender();
    },
    setAnalyticsMicrocycle(val) { state.analyticsMicrocycle = val; safeRender(); },

    setVolumeWeighting(mode) {
      state.analyticsVolumeWeighting = (mode === 'effective') ? 'effective' : 'raw';
      safeRender();
    },

    generateFittedRpeProfile() {
      const cal = core.analyzePersonalRpeCalibration ? core.analyzePersonalRpeCalibration() : null;
      if (!cal || !cal.ready) {
        showToast('Need at least 5 logged high-rep sets (6–20r @8.0+) to auto-calibrate.');
        return;
      }
      const factor = Number(cal.slopeFactor) || 1.0;
      const base = {};
      Object.keys(DEFAULT_HIGH_CAPACITY_BASE).forEach(repKey => {
        const rep = Number(repKey);
        base[rep] = {};
        Object.keys(DEFAULT_HIGH_CAPACITY_BASE[rep]).forEach(rpeKey => {
          const rpe = Number(rpeKey);
          const origPct = DEFAULT_HIGH_CAPACITY_BASE[rep][rpe];
          const dropFrom100 = 100.0 - origPct;
          const fitted = Math.max(40.0, Math.min(100.0, Math.round((100.0 - (dropFrom100 * factor)) * 10) / 10));
          base[rep][rpe] = fitted;
        });
      });

      const tag = cal.profileType === 'Endurance-Biased'
        ? 'Endurance'
        : (cal.profileType === 'Fast-Twitch / Neural' ? 'Fast-Twitch' : 'Balanced');
      const newId = 'rpe_fitted_' + Date.now();
      const newProf = {
        id: newId,
        name: `Personal Fitted (${tag})`,
        matrix: extendRpeMatrix(base, 50)
      };
      if (!state.rpeProfiles) state.rpeProfiles = {};
      state.rpeProfiles[newId] = newProf;
      state.activeRpeProfileId = newId;
      state.editingRpeProfile = JSON.parse(JSON.stringify(newProf));
      persist();
      triggerCloudSync(1500);
      triggerHaptic(50);
      showToast(`Created & activated "${newProf.name}" (slope ${factor.toFixed(2)}x)`);
      safeRender();
    },

    runDataHealthCheck() {
      if (typeof core.runDataHealthScan !== 'function') return;
      const report = core.runDataHealthScan();
      state.dataHealthReport = report;
      showToast(report.totalIssues === 0
        ? '✓ Data Health Check: All clear (0 issues found)'
        : `Data Health Check: ${report.totalIssues} issue${report.totalIssues === 1 ? '' : 's'} detected`);
      safeRender();
    },

    repairDataHealth() {
      if (typeof core.repairDataHealthIssues !== 'function') return;
      const fixed = core.repairDataHealthIssues();
      state.dataHealthReport = core.runDataHealthScan ? core.runDataHealthScan() : { totalIssues: 0, details: [] };
      if (typeof window.pushToCloud === 'function') window.pushToCloud(false, true);
      triggerHaptic(50);
      showToast(fixed > 0 ? `✓ Repaired ${fixed} data issue${fixed === 1 ? '' : 's'} & synced` : 'Data is already clean');
      safeRender();
    },

    // Data Backup, Migration & CSV Export
    exportBackup() {
      const backupData = {
        version: window.apexCore?.APP_VERSION || 'v4.8.2-PWA',
        timestamp: new Date().toISOString(),
        settings: state.settings,
        profile: state.profile,
        mesocycle: state.mesocycle,
        mesocycleStartDate: state.mesocycleStartDate,
        weekdaySplit: state.weekdaySplit,
        customSplitBlueprints: state.customSplitBlueprints,
        exerciseMeta: state.exerciseMeta,
        exercises: state.exercises,
        phaseRepMatrix: state.phaseRepMatrix,
        schemeRecipes: state.schemeRecipes,
        exerciseRepOverrides: state.exerciseRepOverrides,
        modifierCats: state.modifierCats,
        dayLogs: state.dayLogs,
        e1rms: state.e1rms,
        anchorE1rms: state.anchorE1rms,
        prLedger: state.prLedger
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `APEX_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Data backup file exported successfully!");
    },

    importBackup(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const imported = JSON.parse(e.target.result);
          if (imported && typeof imported === 'object') {
            if (imported.settings) state.settings = { ...state.settings, ...imported.settings };
            if (imported.profile) state.profile = { ...state.profile, ...imported.profile };
            if (imported.mesocycle) state.mesocycle = imported.mesocycle;
            if (imported.mesocycleStartDate) state.mesocycleStartDate = imported.mesocycleStartDate;
            if (imported.weekdaySplit) state.weekdaySplit = imported.weekdaySplit;
            if (imported.customSplitBlueprints) state.customSplitBlueprints = imported.customSplitBlueprints;
            if (imported.exerciseMeta) state.exerciseMeta = imported.exerciseMeta;
            if (imported.exercises) state.exercises = imported.exercises;
            if (imported.phaseRepMatrix) state.phaseRepMatrix = imported.phaseRepMatrix;
            if (imported.schemeRecipes) state.schemeRecipes = imported.schemeRecipes;
            if (imported.exerciseRepOverrides) state.exerciseRepOverrides = imported.exerciseRepOverrides;
            if (imported.modifierCats) state.modifierCats = imported.modifierCats;
            if (imported.dayLogs) state.dayLogs = imported.dayLogs;
            if (imported.e1rms) state.e1rms = imported.e1rms;
            if (imported.anchorE1rms) state.anchorE1rms = imported.anchorE1rms;
            else state.anchorE1rms = { ...imported.e1rms };
            if (imported.prLedger) state.prLedger = imported.prLedger;

            persist();
            window.pushToCloud(false);
            showToast("Backup restored successfully!");
            safeRender();
          }
        } catch(err) {
          showToast("Failed to parse backup JSON file.");
        }
      };
      reader.readAsText(file);
    },

    exportCsvSummary() {
      const rows = [["Date", "Weight", "ReadinessScore", "WorkoutDuration", "WorkoutSRPE", "ExercisesCount", "Calories", "Protein", "Carbs", "Fat"]];
      const dates = Object.keys(state.dayLogs || {}).sort();
      dates.forEach(dKey => {
        const log = state.dayLogs[dKey];
        const nut = log.nutrition?.totals || {};
        rows.push([
          dKey,
          log.weight || "",
          log.recovery?.score || "",
          log.workout?.dur || "",
          log.workout?.srpe || "",
          log.workout?.exercises?.length || 0,
          nut.kcal || "",
          nut.p || "",
          nut.c || "",
          nut.f || ""
        ]);
      });

      const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `APEX_Summary_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },

    // PWA & Supabase Cloud Auth
    promptInstallApp() {
      if (window.deferredPrompt) {
        window.deferredPrompt.prompt();
        window.deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') state.canInstall = false;
          window.deferredPrompt = null;
          safeRender();
        });
      } else {
        state.showInstallGuide = true;
        safeRender();
      }
    },

    closeInstallGuide() { state.showInstallGuide = false; safeRender(); },
    openAuthModal() { state.authModal.open = true; state.authModal.msg = ''; safeRender(); },
    closeAuthModal() { state.authModal.open = false; safeRender(); },
    setAuthMode(mode) { state.authModal.mode = mode; safeRender(); },
    setAuthEmail(val) { state.authModal.email = val; },
    setAuthPassword(val) { state.authModal.password = val; },

    async handleAuthSubmit() {
      if (!window.sbClient && typeof window.initSupabase === 'function') window.initSupabase();
      if (!window.supabase) { 
        state.authModal.msg = 'Supabase client library missing.'; 
        state.authModal.msgType = 'err'; 
        safeRender(); 
        return; 
      }
      const { email, password, mode } = state.authModal;
      if (!email || !password) { 
        state.authModal.msg = 'Please enter both an email and password.'; 
        state.authModal.msgType = 'err'; 
        safeRender(); 
        return; 
      }
      state.authModal.msg = 'Connecting to Supabase...'; 
      state.authModal.msgType = 'info'; 
      safeRender();

      try {
        const client = window.supabase.createClient(state.supabaseConfig.url, state.supabaseConfig.anonKey);
        if (mode === 'signup') {
          const { error } = await client.auth.signUp({ email, password });
          if (error) throw error;
          state.authModal.msg = 'Account created! Signing in...'; 
          state.authModal.msgType = 'ok'; 
          safeRender();
          const { data, error: inErr } = await client.auth.signInWithPassword({ email, password });
          if (!inErr && data.user) { 
            state.user = data.user; 
            state.authModal.open = false; 
            await window.pushToCloud(true); 
          }
        } else {
          const { data, error: inErr } = await client.auth.signInWithPassword({ email, password });
          if (inErr) throw inErr;
          state.user = data.user; 
          state.authModal.open = false; 
          await window.pullFromCloud(true); 
        }
      } catch (err) {
        state.authModal.msg = err.message; 
        state.authModal.msgType = 'err'; 
      }
      safeRender();
    },

    async handleSignOut() {
      try {
        const client = window.supabase.createClient(state.supabaseConfig.url, state.supabaseConfig.anonKey);
        await client.auth.signOut();
      } catch(e) {}
      state.user = null; 
      state.syncStatus = 'offline'; 
      state.authModal.open = false;
      showToast("Signed out of Supabase");
      safeRender();
    }
  });

  // Desktop Keyboard Shortcuts (Ctrl/Cmd+K Quick Jump, Esc Close, Enter Log Next Set)
  if (!window._apexKeybindsInstalled) {
    window._apexKeybindsInstalled = true;
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (state.quickJumpModal?.open) window.appActions.closeQuickJump();
        else window.appActions.openQuickJump();
        return;
      }
      if (e.key === 'Escape' && state.quickJumpModal?.open) {
        e.preventDefault();
        window.appActions.closeQuickJump();
        return;
      }
      if (e.key === 'Enter' && state.screen === 'logger' && !state.quickJumpModal?.open && !state.finishModal?.open && !state.modal?.open && !state.plannerModal?.open && !state.confirmModal?.open) {
        const tag = (document.activeElement?.tagName || '').toUpperCase();
        if (!['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) {
          e.preventDefault();
          window.appActions.logNextOpenSet();
        }
      }
    });
  }
})();
