// ============================================================================
// APEX TRAINING ENGINE - ACTIONS MODULE 2 OF 3: ACTIVE WORKOUT, TIMERS & HISTORY
// Load order in index.html: actions.js -> actions-workout.js -> actions-manage.js
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  const persist = window.persist || function() {};
  const extendRpeMatrix = window.extendRpeMatrix;
  const DEFAULT_HIGH_CAPACITY_BASE = window.DEFAULT_HIGH_CAPACITY_BASE || {};
  const getE1RM = window.getE1RM || function() { return 0; };
  const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};

  const {
    roundRpe = (v) => Math.round(Math.min(10, Math.max(5.5, Number(v) || 5.5)) * 2) / 2,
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
    normalizeRepBookends = (val, fbMin = 6, fbMax = 8) => ({ min: fbMin, max: fbMax }),
    monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
    programPresets = [],
    formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
    normalizeDateKey = (k) => k,
    normalizeSchemeName = (s) => s,
    analyzeBlockTransition = () => null
  } = core;

  const {
    safeRender,
    triggerCloudSync,
    triggerHaptic,
    apexConfirm,
    playAudioBeep,
    getBaseAnchorE1rm,
    getExerciseLoad,
    blendE1rmValues,
    dispatchBuildSets,
    resumeStopwatch,
    applyRecoverySetsTransform,
    applyLinkedSplitForBlock,
    getLastExerciseNote,
    recalculateExerciseTelemetry
  } = window.apexActionHelpers || {};

  Object.assign(window.appActions, {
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
      state.cardMenuOpen = null;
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
        state.cardMenuOpen = null;
        if (state.openExerciseCalc === exIdx) state.openExerciseCalc = null;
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

    quickLogDensityCluster(exIdx, reps) {
      const ex = state.activeWorkout?.[exIdx];
      const r = Math.max(1, Math.round(Number(reps) || 0));
      if (!ex || r <= 0) return;
      if (!Array.isArray(ex.sets)) ex.sets = [];
      const refLoad = Number(ex.sets[0]?.actualWeight || ex.sets[0]?.targetLoad) || 0;
      const prevRepsTotal = ex.sets.reduce((sum, s) => sum + (s && s.done ? (Number(s.actualReps) || 0) : 0), 0);
      const openIdx = ex.sets.findIndex(s => s && !s.done);
      if (openIdx >= 0) {
        const s = ex.sets[openIdx];
        s.actualWeight = Number(s.actualWeight || s.targetLoad || refLoad) || 0;
        s.actualReps = r;
        s.actualRpe = Number(s.actualRpe || s.targetRpe) || 8.0;
        s.done = true;
        s._quickCluster = true;
      } else {
        const setNum = ex.sets.length + 1;
        ex.sets.push({
          label: `Cluster ${setNum}`,
          targetLoad: refLoad,
          targetReps: r,
          targetTime: 0,
          targetRpe: 8.0,
          actualWeight: refLoad,
          actualReps: r,
          actualTime: 0,
          actualRpe: 8.0,
          done: true,
          lapRunning: false,
          _quickCluster: true
        });
      }
      const newRepsTotal = prevRepsTotal + r;
      const prevBest = Number(ex.densityPrevReps || ex.sets?.[0]?.densityPrevReps) || 0;
      const goalTotal = Number(ex.densityGoalReps || ex.sets?.[0]?.densityGoalReps) || 35;
      triggerHaptic(25);
      if (prevBest > 0 && prevRepsTotal <= prevBest && newRepsTotal > prevBest) {
        playAudioBeep(1046, 0.2);
        showToast(`Beat last Density Block (${newRepsTotal}r > ${prevBest}r)!`);
      } else if (prevBest === 0 && prevRepsTotal < goalTotal && newRepsTotal >= goalTotal) {
        playAudioBeep(1046, 0.2);
        showToast(`Density Goal reached (${newRepsTotal}/${goalTotal}r)!`);
      }
      persist();
      triggerCloudSync(2000);
      safeRender();
    },

    undoDensityCluster(exIdx) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex || !Array.isArray(ex.sets)) return;
      for (let i = ex.sets.length - 1; i >= 0; i--) {
        if (ex.sets[i] && ex.sets[i].done) {
          if (ex.sets[i]._quickCluster && ex.sets.length > 1) {
            ex.sets.splice(i, 1);
          } else {
            ex.sets[i].done = false;
          }
          triggerHaptic(15);
          persist();
          triggerCloudSync(2000);
          safeRender();
          return;
        }
      }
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

    toggleGhostPacer(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!state.collapsedGhostPacers) state.collapsedGhostPacers = {};
      state.collapsedGhostPacers[exIdx] = !state.collapsedGhostPacers[exIdx];
      safeRender();
    },

    toggleCardCueDrawer(exIdx, e) {
      if (e?.stopPropagation) e.stopPropagation();
      if (!state.expandedCardCues) state.expandedCardCues = {};
      state.expandedCardCues[exIdx] = !state.expandedCardCues[exIdx];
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
            const effW = getExerciseLoad(ex.exercise, s.actualWeight, targetKey, sanitizeModifiers(ex.modifiers || []));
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

  });
})();
