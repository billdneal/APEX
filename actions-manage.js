// ============================================================================
// APEX TRAINING ENGINE - ACTIONS MODULE 3 OF 3: CONFIG, BLOCKS, SETTINGS & AUTH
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
    recalculateExerciseTelemetry,
    getMondayIsoForDate,
    applyPivotMainSwaps,
    restorePrePivotSplits
  } = window.apexActionHelpers || {};

  Object.assign(window.appActions, {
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
      const isNowActive = (i === -1);
      if (isNowActive) state.modal.mods.push(m); else state.modal.mods.splice(i, 1);
      const btn = (typeof window !== 'undefined' && window.event && window.event.target)
        ? window.event.target.closest('button')
        : null;
      if (btn) {
        if (isNowActive) {
          btn.classList.remove('bg-input', 'text-slate-300', 'text-slate-400', 'border-sub');
          btn.classList.add('bg-blue-600', 'text-white', 'border-blue-500', 'shadow');
        } else {
          btn.classList.remove('bg-blue-600', 'text-white', 'border-blue-500', 'border-blue-400', 'shadow');
          btn.classList.add('bg-input', 'text-slate-400', 'border-sub');
        }
        return;
      }
      safeRender();
    },

    onModalCatChange(cat) { state.modal.cat = cat; state.modal.ex = state.exercises[cat][0]; state.modal.mods = []; safeRender(); },
    setModalEx(val) { state.modal.ex = val; state.modal.mods = []; safeRender(); },
    setModalScheme(val) { state.modal.scheme = normalizeSchemeName(val); },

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
        const oldModsKey = sanitizeModifiers(t.modifiers || []).slice().sort().join('|');
        const newModsKey = cleanMods.slice().sort().join('|');
        const didChange = (oldScheme !== scheme || oldEx !== state.modal.ex || oldModsKey !== newModsKey);
        t.category = state.modal.cat;
        t.exercise = state.modal.ex;
        t.modifiers = [...cleanMods];
        t.scheme = scheme;
        if (oldScheme !== scheme) {
          t.manualSchemeLock = true;
          t.adaptiveDup = null;
          t.dupOverride = 'auto';
          delete t.dupBucket;
        }

        if (didChange && !state.isEditingHistorical) {
          const anchorE1 = getBaseAnchorE1rm(t.exercise, t.modifiers);
          const buildOpts = {
            dateKey: targetDateKey,
            isGrounding: Boolean(t.isGrounding),
            skipBackoffs: Boolean(t.skipBackoffs),
            manualSchemeLock: Boolean(t.manualSchemeLock)
          };
          if (state.modal.isMid && state.activeWorkoutContext?.phase) {
            buildOpts.phase = state.activeWorkoutContext.phase;
          } else if (!state.modal.isMid && state.stagingContext?.phaseOverride) {
            buildOpts.phase = state.stagingContext.phaseOverride;
          }

          let freshSets = dispatchBuildSets(scheme, anchorE1, 1.0, t.tier, t.exercise, t.modifiers, buildOpts);
          const recMode = state.modal.isMid ? state.activeWorkoutContext?.recoveryMode : state.stagingContext?.recoveryMode;
          if (recMode && typeof applyRecoverySetsTransform === 'function') {
            freshSets = applyRecoverySetsTransform(freshSets, recMode);
          }

          if (state.modal.isMid) {
            const bpObj = state.schemeBlueprints?.[scheme] || DEFAULT_SCHEME_BLUEPRINTS[scheme] || {};
            const recObj = state.schemeRecipes?.[scheme] || {};
            if (scheme === 'Density Block' || scheme === 'Montana 7-Min Density' || bpObj.pattern === 'density_block') {
              if (t.densityTimerObj) { clearInterval(t.densityTimerObj); t.densityTimerObj = null; }
              const dPct = Number(bpObj.targetLoadPct || recObj.targetLoadPct) || 65;
              const dMins = Number(bpObj.defaultMinutes || recObj.defaultMinutes) || (scheme === 'Montana 7-Min Density' ? 7 : 8);
              const dTotalSecs = Math.max(60, dMins * 60);
              t.densityLoad = calcLoad(anchorE1, dPct);
              t.densitySec = dTotalSecs;
              t.densityTotalSec = dTotalSecs;
              t.densityRunning = false;
              t.densityReps = 0;
            }
            const hasLoggedSets = (t.sets || []).some(s => s && s.done);
            delete t.liveAnchorSync;
            t.fatigueWarning = false;
            if (hasLoggedSets) {
              if (oldScheme !== scheme) {
                const doneSets = (t.sets || []).filter(s => s && s.done);
                t.sets = [...doneSets, ...freshSets];
              } else {
                t.sets = (t.sets || []).map((oldS, idx) => (oldS && oldS.done) ? oldS : (freshSets[idx] || freshSets[freshSets.length - 1] || oldS));
              }
            } else {
              t.sets = freshSets;
            }
          } else {
            t.sets = freshSets;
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
      const prevBlk = state.mesocycle?.[state.activeBlockIdx];
      state.activeBlockIdx = Number(idx) || 0;
      state.activeWeek = 1;
      const blk = state.mesocycle?.[state.activeBlockIdx];
      if (blk) blk.blockStartDate = getMondayIsoForDate ? getMondayIsoForDate(new Date()) : '';
      let restoredPivot = false;
      if (prevBlk?.phase === 'Pivot / Washout' && blk?.phase !== 'Pivot / Washout' && typeof restorePrePivotSplits === 'function') {
        restoredPivot = restorePrePivotSplits();
      }
      const swapped = applyLinkedSplitForBlock(blk);
      persist();
      window.pushToCloud(false);
      if (restoredPivot) showToast(`Activated ${blk?.phase || 'Block'} & restored primary Main lifts`);
      else if (swapped) showToast(`Activated ${blk.phase} & switched to "${blk.linkedSplitSchedule}" split`);
      safeRender();
    },

    toggleAutoMondayWeek() {
      if (!state.settings) state.settings = {};
      state.settings.autoMondayWeek = (state.settings.autoMondayWeek === false);
      const curBlk = state.mesocycle?.[state.activeBlockIdx];
      if (state.settings.autoMondayWeek && curBlk && !curBlk.blockStartDate && typeof getMondayIsoForDate === 'function') {
        const d = new Date();
        d.setDate(d.getDate() - (Math.max(0, (Number(state.activeWeek) || 1) - 1) * 7));
        curBlk.blockStartDate = getMondayIsoForDate(d);
      }
      persist();
      window.pushToCloud(false);
      showToast(state.settings.autoMondayWeek ? 'Auto-Monday Week Rollover: ON' : 'Auto-Monday Week Rollover: Manual Only');
      safeRender();
    },

    togglePivotVariationSwaps() {
      if (state.prePivotSplitBackup) {
        if (typeof restorePrePivotSplits === 'function') restorePrePivotSplits();
        persist();
        window.pushToCloud(false);
        showToast('Restored primary Main lifts from pre-pivot backup');
      } else {
        const cnt = typeof applyPivotMainSwaps === 'function' ? applyPivotMainSwaps() : 0;
        persist();
        window.pushToCloud(false);
        showToast(cnt > 0 ? `Swapped ${cnt} Main lift(s) to Pivot variations (auto-restores next block)` : 'No matching Main lifts found to swap');
      }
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
    selectProgramPreset(progId) {
      state.selectedProgramId = progId;
      const all = [...programPresets, ...(Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets : [])];
      const prog = all.find(p => p.id === progId);
      if (prog && prog.variants) {
        const vKeys = Object.keys(prog.variants);
        if (!vKeys.includes(state.selectedProgramVariant)) {
          state.selectedProgramVariant = vKeys.includes('MC') ? 'MC' : vKeys[0];
        }
      }
      safeRender();
    },
    setProgramPresetDays(days) { state.selectedProgramDays = Number(days); safeRender(); },
    setProgramPresetVariant(v) { state.selectedProgramVariant = v; safeRender(); },
    toggleProgramIncludeSingles() { state.selectedProgramIncludeSingles = !state.selectedProgramIncludeSingles; safeRender(); },
    setLibraryCategory(cat) { state.libraryCategory = cat || 'All'; safeRender(); },
    setLibrarySearch(q) { state.librarySearch = String(q || ''); safeRender(); },
    toggleLibraryPrivate() { state.libraryShowPrivate = !state.libraryShowPrivate; safeRender(); },

    importPrivateProgramPack(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(String(e.target?.result || ''));
          const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.programs) ? parsed.programs : null);
          if (!list || !list.length) {
            showToast('Invalid program pack JSON (expected array or { programs: [...] })');
            return;
          }
          const valid = list.filter(p => p && p.id && p.name && (p.splits || p.variants)).map(p => ({ ...p, isPrivate: true }));
          if (!valid.length) {
            showToast('No valid program entries found in pack');
            return;
          }
          const byId = {};
          (Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets : []).forEach(p => { if (p && p.id) byId[p.id] = p; });
          valid.forEach(p => { byId[p.id] = p; });
          state.privateProgramPresets = Object.values(byId);
          state.libraryShowPrivate = true;
          state.selectedProgramId = valid[0].id;
          persist();
          window.pushToCloud(false);
          showToast(`Imported ${valid.length} private program${valid.length === 1 ? '' : 's'} (synced privately)!`);
          safeRender();
        } catch (err) {
          console.error('importPrivateProgramPack error:', err);
          showToast('Failed to parse JSON pack: ' + err.message);
        } finally {
          if (inputEl) inputEl.value = '';
        }
      };
      reader.readAsText(file);
    },

    clearPrivateProgramPack() {
      const count = Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets.length : 0;
      if (!count) return;
      apexConfirm(
        'Clear Private Library',
        `Remove all ${count} imported private programs from this device and your private cloud sync? (Your active schedule & workouts are unaffected.)`,
        () => {
          state.privateProgramPresets = [];
          if (!programPresets.some(p => p.id === state.selectedProgramId)) {
            state.selectedProgramId = programPresets[0]?.id || 'rts_hyp';
          }
          persist();
          window.pushToCloud(false);
          showToast('Private program library cleared.');
          safeRender();
        },
        { confirmLabel: 'Clear Private', tone: 'danger' }
      );
    },

    launchProgramPreset(progId, days) {
      const all = [...programPresets, ...(Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets : [])];
      const prog = all.find(p => p.id === progId);
      if (!prog) return;
      const vKey = prog.variants ? (prog.variants[state.selectedProgramVariant] ? state.selectedProgramVariant : Object.keys(prog.variants)[0]) : null;
      const activeVariant = vKey ? prog.variants[vKey] : null;
      const macroSrc = activeVariant?.macro || prog.macro || [];
      const splitsSrc = activeVariant?.splits || prog.splits || {};
      const blueprintsSrc = activeVariant?.splitBlueprints || prog.splitBlueprints || null;
      const includeSingles = Boolean(state.selectedProgramIncludeSingles);

      if (blueprintsSrc && typeof blueprintsSrc === 'object') {
        if (!state.customSplitBlueprints) state.customSplitBlueprints = {};
        Object.keys(blueprintsSrc).forEach(bpName => {
          const rawSlots = Array.isArray(blueprintsSrc[bpName]) ? blueprintsSrc[bpName] : [];
          state.customSplitBlueprints[bpName] = rawSlots.map(slot => {
            const copy = JSON.parse(JSON.stringify(slot));
            if (!includeSingles) {
              const sch = String(copy.scheme || '');
              if (/primer single|1@8|top single/i.test(sch)) {
                copy.scheme = 'Top Set + Back-off';
                copy.isGrounding = false;
              }
            }
            return copy;
          });
        });
      }

      state.mesocycle = JSON.parse(JSON.stringify(macroSrc));
      state.mesocycleStartDate = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
      syncMesocycleProgression();
      const availDays = Object.keys(splitsSrc).map(Number);
      const chosenDays = splitsSrc[days] ? days : (availDays[0] || 4);
      const assignedSplit = splitsSrc[chosenDays] || {};
      state.weekdaySplit = { ...assignedSplit };
      persist();
      window.pushToCloud(false);
      showToast(`Loaded ${prog.name}${vKey ? ' (' + vKey + ')' : ''} (${chosenDays}-Day${includeSingles ? ', w/ 1@8' : ''})!`);
      state.screen = 'calendar';
      safeRender();
    },

    // Settings & Personalization
    setSetting(k, v) { state.settings[k] = v; persist(); window.pushToCloud(false); safeRender(); },
    updateE1rm(k, v) { 
      const val = Number(v);
      if (isNaN(val) || val <= 0) return;
      state.e1rms[k] = val; 
      if (!state.anchorE1rms) state.anchorE1rms = {};
      state.anchorE1rms[k] = val;
      persist(); 
      triggerCloudSync(2000); 
    },

    recalculateAllE1rmsFromHistory() {
      const activeFormula = (state.settings?.oneRmFormula || 'apex').toUpperCase();
      const rpeLabel = activeFormula === 'APEX' ? `APEX (${state.settings?.rpeTable || 'High Capacity'})` : activeFormula;
      apexConfirm(
        'Recalculate All e1RMs',
        `Rebuild all stored e1RMs, working anchors, and PR ledger entries from your workout history using ${rpeLabel}? Only reliable diagnostic sets (1–10 reps @ ≥7.0 RPE, non-deload) are counted. Manual lifts with no logged history are preserved.`,
        () => {
          const nonDiagSchemes = core.NON_DIAGNOSTIC_E1RM_SCHEMES || {};
          const getUnified = core.getUnifiedE1RM || window.getUnifiedE1RM;
          const cutoff90 = Date.now() - (90 * 86400000);
          const datesAsc = Object.keys(state.dayLogs || {}).sort();

          const allTimePeak = {};
          const recent90Peak = {};
          const latestDiagE1 = {};
          const rebuiltLedger = [];

          datesAsc.forEach(dKey => {
            const normKey = normalizeDateKey(dKey);
            const wk = state.dayLogs[dKey]?.workout;
            if (!wk || !wk.done || wk.isDeload || wk.isRecovery || wk.phase === 'Deload' || !Array.isArray(wk.exercises)) return;

            const parts = normKey.split('-').map(Number);
            const ep = (parts.length >= 3) ? new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime() : 0;
            const in90 = ep >= cutoff90;

            const dayVariantPeaks = {};
            wk.exercises.forEach(exObj => {
              if (!exObj || !exObj.exercise) return;
              const meta = getExMeta(exObj.exercise);
              if (!meta.r) return;
              const scheme = normalizeSchemeName(exObj.scheme || 'Straight Sets');
              if (nonDiagSchemes[scheme] && scheme !== 'Inverted Juggernaut') return;
              const minDiagRpe = (scheme === 'Inverted Juggernaut') ? 8.5 : 7.0;
              const cleanMods = sanitizeModifiers(exObj.modifiers || []);
              const vKey = getVariantKey(exObj.exercise, cleanMods);

              (exObj.sets || []).forEach(s => {
                if (!s || !s.done || !s.actualReps || !s.actualRpe) return;
                const rVal = Number(s.actualReps) || 0;
                const rpeVal = roundRpe(s.actualRpe);
                if (rVal < 1 || rVal > 10 || rpeVal < minDiagRpe) return;
                const effW = getExerciseLoad(exObj.exercise, s.actualWeight, normKey, cleanMods);
                if (effW <= 0) return;
                const est = typeof getUnified === 'function'
                  ? getUnified(s.actualWeight, rVal, rpeVal, exObj.exercise, normKey, cleanMods)
                  : Math.round(effW / (Math.max(30, getPct(rVal, rpeVal)) / 100));
                if (est > 0 && (!dayVariantPeaks[vKey] || est > dayVariantPeaks[vKey])) {
                  dayVariantPeaks[vKey] = est;
                }
              });
            });

            Object.entries(dayVariantPeaks).forEach(([vKey, peak]) => {
              latestDiagE1[vKey] = peak;
              if (in90 && (!recent90Peak[vKey] || peak > recent90Peak[vKey])) {
                recent90Peak[vKey] = peak;
              }
              const prevBest = allTimePeak[vKey] || 0;
              if (peak > prevBest) {
                if (prevBest > 0) {
                  rebuiltLedger.unshift({
                    date: normKey,
                    lift: vKey,
                    oldVal: prevBest,
                    newVal: peak,
                    diff: peak - prevBest
                  });
                }
                allTimePeak[vKey] = peak;
              }
            });
          });

          if (!state.e1rms) state.e1rms = {};
          if (!state.anchorE1rms) state.anchorE1rms = {};
          let updatedCount = 0;

          Object.keys(allTimePeak).forEach(vKey => {
            state.e1rms[vKey] = allTimePeak[vKey];
            state.anchorE1rms[vKey] = recent90Peak[vKey] || latestDiagE1[vKey] || allTimePeak[vKey];
            updatedCount++;
          });

          state.prLedger = rebuiltLedger;
          persist();
          if (typeof window.pushToCloud === 'function') window.pushToCloud(true, true);
          triggerHaptic(60);
          showToast(`Recalculated ${updatedCount} lift(s) using ${rpeLabel} (1–10r @ ≥7.0 RPE)`);
        },
        { confirmLabel: 'Recalculate', tone: 'primary' }
      );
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
    applyVibePreset(presetKey) {
      const vibes = {
        stealth: { label: 'Stealth OLED', theme: 'Carbon', uiStyle: 'minimal', bgStyle: 'solid', fontFamily: 'Plus Jakarta Sans', monoFontFamily: 'Geist Mono', customAccent: '#e2e8f0', secondaryAccent: '#64748b' },
        iron: { label: 'Tactical Iron', theme: 'Oxblood', uiStyle: 'brutalist', bgStyle: 'weave', fontFamily: 'Barlow Condensed', monoFontFamily: 'Azeret Mono', customAccent: '#ef4444', secondaryAccent: '#f97316' },
        neon: { label: 'Neon HUD', theme: 'Abyss', uiStyle: 'neon', bgStyle: 'grid', fontFamily: 'Oxanium', monoFontFamily: 'Share Tech Mono', customAccent: '#00f0ff', secondaryAccent: '#f43f5e' },
        nordic: { label: 'Nordic Clean', theme: 'Nordic', uiStyle: 'elevated', bgStyle: 'horizon', fontFamily: 'Outfit', monoFontFamily: 'JetBrains Mono', customAccent: '#7dd3fc', secondaryAccent: '#cbd5e1' },
        champagne: { label: 'Champagne Dark', theme: 'Espresso', uiStyle: 'glass', bgStyle: 'radial', fontFamily: 'Sora', monoFontFamily: 'IBM Plex Mono', customAccent: '#d6b25e', secondaryAccent: '#a8a29e' }
      };
      const v = vibes[presetKey];
      if (!v) return;
      state.settings.theme = v.theme;
      state.settings.uiStyle = v.uiStyle;
      state.settings.bgStyle = v.bgStyle;
      state.settings.fontFamily = v.fontFamily;
      state.settings.monoFontFamily = v.monoFontFamily;
      state.settings.splitTypography = true;
      state.settings.customAccent = v.customAccent;
      state.settings.secondaryAccent = v.secondaryAccent;
      persist();
      window.pushToCloud(false);
      if (typeof showToast === 'function') showToast(`Applied ${v.label} vibe`);
      safeRender();
    },
    toggleSplitTypography() {
      state.settings.splitTypography = !state.settings.splitTypography;
      state.settings.monoFontFamily = state.settings.splitTypography ? (state.settings.monoFontFamily && state.settings.monoFontFamily !== 'Match UI' ? state.settings.monoFontFamily : 'JetBrains Mono') : 'Match UI';
      persist();
      window.pushToCloud(false);
      safeRender();
    },
    setAudioCue(mode) { state.settings.audioCue = mode; persist(); window.pushToCloud(false); if (mode !== 'off') playAudioBeep(880, 0.16); safeRender(); },
    confirmModalAccept() {
      const cb = window._apexPendingConfirmCallback;
      window._apexPendingConfirmCallback = null;
      state.confirmModal = { open: false };
      if (typeof cb === 'function') cb();
      safeRender();
    },
    confirmModalCancel() {
      window._apexPendingConfirmCallback = null;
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
