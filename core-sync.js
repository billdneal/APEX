// ============================================================================
// APEX TRAINING ENGINE - CORE MODULE 3 OF 3: CLOUD SYNC, WIZARD & TELEMETRY
// Load order in index.html: core-data.js -> core.js -> core-sync.js
// ============================================================================

(function() {
  try {
    const state = window.state;
    const persist = window.persist;
    const {
      defaultEquipmentInventory,
      DEFAULT_SCHEME_BLUEPRINTS,
      defaultSchemeRecipes,
      muscleGroupTaxonomy,
      landmarkThresholds,
      normalizeSchemeName
    } = window.apexCoreData || {};
    const {
      roundRpe,
      roundLoad,
      getPct,
      calcLoad,
      getTodayDateString,
      normalizeDateKey,
      sanitizeModifiers,
      getVariantKey,
      getExMeta,
      getLatestBodyweight,
      getMesocyclePosition,
      syncMesocycleProgression,
      getMuscleAttribution,
      getMuscleSorenessFromMetrics,
      evaluateDiagnosticE1rm,
      getLiftHistory,
      showToast,
      safeSaveDayLogsLocal,
      extendRpeMatrix
    } = window.apexCore || {};

    // ========================================================================
    // MULTI-VARIABLE BLOCK TRANSITION WIZARD HEURISTICS ENGINE
    // ========================================================================
    function analyzeBlockTransition(targetDateKey = null) {
      const pos = getMesocyclePosition(targetDateKey || new Date());
      const curPhase = pos.phase;
      const curWeeks = Number(pos.block.weeks) || 3;
      const lifterType = state.profile?.lifterType || 'Natural';
      const thresholds = landmarkThresholds[lifterType] || landmarkThresholds.Natural;

      // 1. Gather DayLogs for the Current Block Window
      const allDates = Object.keys(state.dayLogs || {}).sort();
      const [sY, sM, sD] = (state.mesocycleStartDate || getTodayDateString()).split('-').map(Number);
      const startOfCycle = new Date(sY, sM - 1, sD).getTime();

      let accumWeeks = 0;
      for (let i = 0; i < pos.blockIdx; i++) {
        accumWeeks += Number(state.mesocycle[i].weeks) || 1;
      }
      const blockStartEpoch = startOfCycle + (accumWeeks * 7 * 86400000);
      const blockEndEpoch = blockStartEpoch + (curWeeks * 7 * 86400000);

      const blockLogs = allDates.filter(k => {
        const [y, m, d] = k.split('-').map(Number);
        const ep = new Date(y, m - 1, d, 12, 0).getTime();
        return ep >= blockStartEpoch && ep <= blockEndEpoch;
      });

      // 2. Bodyweight Trajectory & Velocity
      const bwEntries = blockLogs
        .filter(k => state.dayLogs[k]?.weight)
        .map(k => ({ date: k, val: Number(state.dayLogs[k].weight) }))
        .filter(b => !isNaN(b.val) && b.val > 0);

      let bwVelocity = 0.0;
      let startBw = Number(state.profile?.bodyweight || 196.2);
      let endBw = startBw;
      if (bwEntries.length >= 2) {
        startBw = bwEntries[0].val;
        endBw = bwEntries[bwEntries.length - 1].val;
        bwVelocity = Math.round(((endBw - startBw) / Math.max(1, curWeeks)) * 10) / 10;
      }

      // 3. Systemic Readiness & Foster Load
      const readinessScores = blockLogs
        .filter(k => state.dayLogs[k]?.recovery?.score)
        .map(k => Number(state.dayLogs[k].recovery.score));
      const avgReadiness = readinessScores.length 
        ? Math.round(readinessScores.reduce((a, b) => a + b, 0) / readinessScores.length) 
        : 78;

      const fosterLoads = blockLogs
        .filter(k => state.dayLogs[k]?.workout?.done && state.dayLogs[k].workout.dur && state.dayLogs[k].workout.srpe)
        .map(k => Math.round(Number(state.dayLogs[k].workout.dur) * Number(state.dayLogs[k].workout.srpe)));
      const avgFosterLoad = fosterLoads.length 
        ? Math.round(fosterLoads.reduce((a, b) => a + b, 0) / fosterLoads.length) 
        : 320;

      // 4. Localized Muscle Soreness & Volume Accretion
      const muscleVolume = {};
      const muscleSoreness = {};
      muscleGroupTaxonomy.forEach(m => {
        muscleVolume[m] = 0;
        muscleSoreness[m] = [];
      });

      blockLogs.forEach(k => {
        const log = state.dayLogs[k];
        if (log?.recovery?.metrics) {
          muscleGroupTaxonomy.forEach(m => {
            const sVal = getMuscleSorenessFromMetrics(log.recovery.metrics, m);
            if (sVal !== null && sVal > 0) muscleSoreness[m].push(sVal);
          });
        }
        if (log?.workout?.exercises) {
          log.workout.exercises.forEach(exObj => {
            const completedSets = (exObj.sets || []).filter(s => s && s.done).length;
            if (completedSets > 0) {
              const attribution = getMuscleAttribution(exObj.exercise, exObj.category);
              Object.keys(attribution).forEach(muscle => {
                if (muscleVolume[muscle] !== undefined) {
                  muscleVolume[muscle] += completedSets * (attribution[muscle] || 0);
                }
              });
            }
          });
        }
      });

      // 5. Build Granular Tier-Specific Recommendations
      const recommendations = [];
      muscleGroupTaxonomy.forEach(m => {
        const totalSets = muscleVolume[m] || 0;
        const weeklySets = Math.round((totalSets / Math.max(1, curWeeks)) * 10) / 10;
        const sArr = muscleSoreness[m] || [];
        const avgSoreness = sArr.length 
          ? Math.round((sArr.reduce((a, b) => a + b, 0) / sArr.length) * 10) / 10 
          : 4.0;
        const { mv, mev, mav, mrv } = thresholds[m] || { mv: 4, mev: 8, mav: 16, mrv: 22 };

        let delta = 0;
        let targetTier = 'Secondary';
        let reason = 'Volume and recovery within normal parameters.';

        // Extreme Reading Checks (+-2 sets)
        if (avgSoreness <= 1.8 || weeklySets >= mrv + 2) {
          delta = -2;
          targetTier = (weeklySets >= mrv + 3) ? 'Main & Secondary (-1 each)' : 'Assistance (-2)';
          reason = `Extreme localized fatigue (${avgSoreness}/5) or volume exceeding MRV ceiling (${weeklySets} sets vs ${mrv} limit).`;
        } else if (avgSoreness >= 4.5 && weeklySets <= mev && bwVelocity > 0.25 && avgReadiness >= 80) {
          delta = 2;
          targetTier = 'Secondary (+1) & Assistance (+1)';
          reason = `High recovery rate (${avgSoreness}/5) with caloric surplus (+${bwVelocity} lbs/wk) and volume below MEV (${weeklySets} sets).`;
        }
        // Standard Micro-Adjustment Checks (+-1 set)
        else if (avgSoreness <= 2.6 || weeklySets > mav) {
          delta = -1;
          targetTier = (bwVelocity < -0.4) ? 'Assistance' : 'Secondary';
          reason = `Elevated localized DOMS (${avgSoreness}/5) near upper MAV threshold (${weeklySets} sets).`;
        } else if (avgSoreness >= 3.8 && weeklySets < mav && avgReadiness >= 70 && bwVelocity >= -0.3) {
          delta = 1;
          targetTier = 'Secondary';
          reason = `Optimal recovery state (${avgSoreness}/5) with capacity below MAV (${weeklySets} sets).`;
        } else {
          delta = 0;
          targetTier = 'None';
          reason = `Well-calibrated within optimal MAV range (${weeklySets} sets) with stable recovery.`;
        }

        recommendations.push({
          muscle: m,
          weeklySets,
          avgSoreness,
          landmarks: { mv, mev, mav, mrv },
          delta,
          targetTier,
          reason
        });
      });

      // 6. Phase Advance & Blending Recommendation
      let nextPhase = 'Hypertrophy';
      if (curPhase === 'Accumulation') nextPhase = 'Hypertrophy';
      else if (curPhase === 'Hypertrophy') nextPhase = 'Intensification';
      else if (curPhase === 'Intensification') nextPhase = 'Strength';
      else if (curPhase === 'Strength') nextPhase = 'Deload';
      else if (curPhase === 'Deload') nextPhase = 'Accumulation';

      if (avgReadiness < 60 || avgFosterLoad > 450) {
        nextPhase = 'Deload';
      }

      // Track movements with repeated joint discomfort (>= 2) across 2+ sessions in this block
      const jointMap = {};
      blockLogs.forEach(k => {
        const exs = state.dayLogs[k]?.workout?.exercises;
        if (!Array.isArray(exs)) return;
        exs.forEach(exObj => {
          const jd = Number(exObj?.jointDiscomfort) || 0;
          if (jd >= 2 && exObj.exercise) {
            const vKey = getVariantKey(exObj.exercise, exObj.modifiers || []);
            if (!jointMap[vKey]) jointMap[vKey] = { variant: vKey, count: 0, maxScore: 0 };
            jointMap[vKey].count += 1;
            if (jd > jointMap[vKey].maxScore) jointMap[vKey].maxScore = jd;
          }
        });
      });
      const jointSwapCandidates = Object.values(jointMap)
        .filter(item => item.count >= 2)
        .sort((a, b) => b.maxScore - a.maxScore || b.count - a.count);

      const suggestedBlending = (avgReadiness >= 75 && bwVelocity >= 0) ? 'moderate' : (avgReadiness < 65 ? 'conservative' : 'moderate');

      return {
        currentPhase: curPhase,
        currentWeeks: curWeeks,
        nextPhase,
        suggestedBlending,
        avgReadiness,
        avgFosterLoad,
        startBw,
        endBw,
        bwVelocity,
        recommendations,
        jointSwapCandidates
      };
    }

   let sbClient = null;
  let _deferredRenderPending = false;
  function isEditableElementFocused() {
    const el = document.activeElement;
    if (!el || el === document.body) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return !['checkbox', 'radio', 'button', 'submit', 'reset', 'color', 'file', 'range'].includes(t);
    }
    return false;
  }
  window.requestDeferredRender = function() {
    if (!isEditableElementFocused()) {
      _deferredRenderPending = false;
      if (typeof window.render === 'function') window.render();
      return;
    }
    if (_deferredRenderPending) return;
    _deferredRenderPending = true;
    const flushOnBlur = () => {
      setTimeout(() => {
        if (!_deferredRenderPending) return;
        if (isEditableElementFocused()) {
          document.activeElement.addEventListener('blur', flushOnBlur, { once: true });
          return;
        }
        _deferredRenderPending = false;
        if (typeof window.render === 'function') window.render();
      }, 150);
    };
    document.activeElement.addEventListener('blur', flushOnBlur, { once: true });
  };

  let realtimeChannel = null;
  let isPushingToCloud = false;
  let lastPushStartedAt = 0;

  // Shared per-date deep merge so neither Pull nor Push can EVER erase a completed workout
  function mergeDayLogs(localRaw = {}, cloudRaw = {}) {
    const normLocal = {};
    const normCloud = {};
    Object.keys(localRaw || {}).forEach(k => { normLocal[normalizeDateKey(k)] = localRaw[k]; });
    Object.keys(cloudRaw || {}).forEach(k => { normCloud[normalizeDateKey(k)] = cloudRaw[k]; });

    const allDates = new Set([...Object.keys(normCloud), ...Object.keys(normLocal)]);
    const merged = {};

    const getWorkoutScore = (log) => {
      const w = log?.workout;
      if (!w) return -1;
      const exList = Array.isArray(w.exercises) ? w.exercises : (Array.isArray(w.lifts) ? w.lifts : []);
      const doneSets = exList.reduce((acc, ex) => acc + (Array.isArray(ex.sets) ? ex.sets.filter(s => s && s.done).length : 0), 0);
      const totalSets = exList.reduce((acc, ex) => acc + (Array.isArray(ex.sets) ? ex.sets.length : 1), 0);
      return (w.done ? 10000 : 0) + (doneSets * 100) + totalSets;
    };

    allDates.forEach(k => {
      const cLog = normCloud[k];
      const lLog = normLocal[k];
      if (cLog && lLog) {
        const lScore = getWorkoutScore(lLog);
        const cScore = getWorkoutScore(cLog);
        const bestWorkout = (lScore >= cScore)
          ? (lLog.workout || cLog.workout)
          : (cLog.workout || lLog.workout);

        merged[k] = {
          ...cLog,
          ...lLog,
          weight: lLog.weight || cLog.weight,
          recovery: { ...(cLog.recovery || {}), ...(lLog.recovery || {}) },
          ...(bestWorkout ? { workout: bestWorkout } : {})
        };
      } else {
        merged[k] = lLog || cLog;
      }
    });
    return merged;
  }

  function subscribeToRealtime() {
    if (!sbClient || !state.user || realtimeChannel) return;
    try {
      realtimeChannel = sbClient
        .channel('apex_userdata_changes')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'apex_userdata',
          filter: `user_id=eq.${state.user.id}`
        }, (payload) => {
          if (isPushingToCloud || (Date.now() - lastPushStartedAt < 4000)) return;
          if (payload.new && payload.new.updated_at) {
            const cloudTime = new Date(payload.new.updated_at).getTime();
            const localTime = Number(localStorage.getItem('apex_last_sync_timestamp') || 0);
            if (cloudTime > localTime + 3000) {
              window.pullFromCloud(false, true);
            }
          }
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log("Supabase Realtime synchronized");
          }
        });
    } catch (e) {
      console.warn("Realtime subscription warning:", e);
    }
  }

  window.initSupabase = function() {
    if (typeof window.supabase === 'undefined') return;
    const { url, anonKey } = state.supabaseConfig;
    if (url && anonKey) {
      try {
        sbClient = window.supabase.createClient(url, anonKey);
        sbClient.auth.getSession().then(({ data: { session } }) => {
          state.user = session?.user || null;
          state.syncStatus = state.user ? 'synced' : 'offline';
          if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
          if (state.user) {
            window.pullFromCloud(false);
            subscribeToRealtime();
          }
        });
        sbClient.auth.onAuthStateChange((_event, session) => {
          const prevUser = state.user;
          state.user = session?.user || null;
          state.syncStatus = state.user ? 'synced' : 'offline';
          if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
          if (state.user && !prevUser) {
            window.pullFromCloud(false);
            subscribeToRealtime();
          } else if (!state.user && realtimeChannel) {
            sbClient.removeChannel(realtimeChannel);
            realtimeChannel = null;
          }
        });
      } catch (e) {
        console.warn("Supabase init error:", e);
      }
    }
  };

  // Payload Compaction & Deduplication Helpers (Minimizes Supabase Disk IO / TOAST Rewrites)
  let lastPushedPayloadFingerprint = '';

  function compactDiffAgainstDefaults(currentObj, defaultObj) {
    if (!currentObj || typeof currentObj !== 'object') return {};
    const out = {};
    Object.keys(currentObj).forEach(k => {
      const curVal = currentObj[k];
      const defVal = defaultObj ? defaultObj[k] : undefined;
      if (defVal === undefined || JSON.stringify(curVal) !== JSON.stringify(defVal)) {
        out[k] = curVal;
      }
    });
    return out;
  }

  function compactRpeProfilesForCloud(profiles) {
    if (!profiles || typeof profiles !== 'object') return undefined;
    const out = {};
    Object.keys(profiles).forEach(id => {
      const p = profiles[id];
      if (!p || !p.matrix) return;
      // Only sync base rows 1-12; rows 13-50 are deterministically rebuilt by extendRpeMatrix()
      const compactMatrix = {};
      for (let r = 1; r <= 12; r++) {
        if (p.matrix[r]) compactMatrix[r] = p.matrix[r];
      }
      out[id] = { id: p.id || id, name: p.name || id, matrix: compactMatrix };
    });
    return out;
  }

  function expandRpeProfilesFromCloud(profiles) {
    if (!profiles || typeof profiles !== 'object') return profiles;
    const out = {};
    Object.keys(profiles).forEach(id => {
      const p = profiles[id];
      if (!p || !p.matrix) return;
      const rowCount = Object.keys(p.matrix).length;
      out[id] = {
        ...p,
        matrix: rowCount <= 12 ? extendRpeMatrix(p.matrix, 50) : p.matrix
      };
    });
    return out;
  }

  function compactDayLogsForCloud(dayLogsObj) {
    if (!dayLogsObj || typeof dayLogsObj !== 'object') return {};
    const out = {};
    Object.keys(dayLogsObj).forEach(k => {
      const log = dayLogsObj[k];
      if (!log || typeof log !== 'object') return;
      const cleanLog = { ...log };
      if (cleanLog.workout && Array.isArray(cleanLog.workout.exercises)) {
        cleanLog.workout = {
          ...cleanLog.workout,
          exercises: cleanLog.workout.exercises.map(ex => {
            if (!ex || typeof ex !== 'object') return ex;
            const cleanEx = { ...ex };
            delete cleanEx.densityTimerObj;
            delete cleanEx.densityRunning;
            delete cleanEx.densityTargetEnd;
            delete cleanEx.timedTimerObj;
            delete cleanEx.timedRunning;
            delete cleanEx.timedStart;
            delete cleanEx.timedTargetEnd;
            delete cleanEx.timedAccumulated;
            delete cleanEx.fatigueWarning;
            delete cleanEx.liveAnchorSync;
            if (!cleanEx.notes) delete cleanEx.notes;
            if (!cleanEx.jointDiscomfort) delete cleanEx.jointDiscomfort;
            if (Array.isArray(cleanEx.sets)) {
              cleanEx.sets = cleanEx.sets.map(s => {
                if (!s || typeof s !== 'object') return s;
                const cleanS = { ...s };
                delete cleanS.lapTimerObj;
                delete cleanS.lapRunning;
                delete cleanS.lapStart;
                delete cleanS.lapAccumulated;
                if (!cleanS.targetTime) delete cleanS.targetTime;
                if (!cleanS.actualTime) delete cleanS.actualTime;
                return cleanS;
              });
            }
            return cleanEx;
          })
        };
      }
      out[k] = cleanLog;
    });
    return out;
  }

  function buildCompactCloudPayload() {
    const slimSettings = {
      ...state.settings,
      customSplitBlueprints: state.customSplitBlueprints,
      schemeRecipes: compactDiffAgainstDefaults(state.schemeRecipes, defaultSchemeRecipes),
      anchorE1rms: state.anchorE1rms,
      oneRmFormula: state.settings.oneRmFormula || 'apex',
      rpeProfiles: compactRpeProfilesForCloud(state.rpeProfiles),
      privateProgramPresets: Array.isArray(state.privateProgramPresets) ? state.privateProgramPresets : []
    };

    return {
      user_id: state.user.id,
      settings: slimSettings,
      profile: state.profile,
      mesocycle: state.mesocycle,
      weekday_split: state.weekdaySplit,
      exercise_meta: state.exerciseMeta,
      phase_rep_matrix: state.phaseRepMatrix,
      scheme_blueprints: compactDiffAgainstDefaults(state.schemeBlueprints, DEFAULT_SCHEME_BLUEPRINTS),
      exercise_rep_overrides: state.exerciseRepOverrides,
      active_block_idx: state.activeBlockIdx,
      active_week: state.activeWeek,
      exercises: state.exercises,
      modifier_cats: state.modifierCats,
      day_logs: compactDayLogsForCloud(state.dayLogs),
      e1rms: state.e1rms,
      pr_ledger: state.prLedger
    };
  }

  window.pushToCloud = async function(isManual = false, forceOverwrite = false) {
    if (!sbClient) window.initSupabase();
    if (!sbClient || !state.user) {
      state.syncStatus = 'offline';
      if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
      if (isManual) showToast("❌ Please sign in to Supabase first.");
      return;
    }
    if (cloudSyncTimeout) {
      clearTimeout(cloudSyncTimeout);
      cloudSyncTimeout = null;
    }

    // Deduplicate: skip no-op background pushes when nothing has changed since the last push
    const prePayload = buildCompactCloudPayload();
    const preFingerprint = JSON.stringify(prePayload);
    if (!isManual && !forceOverwrite && preFingerprint === lastPushedPayloadFingerprint) {
      localStorage.setItem('apex_has_unsynced_changes', 'false');
      localStorage.setItem('apex_pending_edits_count', '0');
      state.syncStatus = 'synced';
      if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
      return;
    }

    isPushingToCloud = true;
    lastPushStartedAt = Date.now();
    localStorage.setItem('apex_last_sync_timestamp', String(lastPushStartedAt));
    state.syncStatus = 'syncing';
    if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();

    try {
      // Only run pre-flight SELECT if not a destructive overwrite and (manual or >3 minutes since last sync)
      const prevSyncTs = Number(localStorage.getItem('apex_last_sync_timestamp_prev') || 0);
      if (!forceOverwrite && (isManual || (Date.now() - prevSyncTs > 180000))) {
        const { data: existingCloud } = await sbClient
          .from('apex_userdata')
          .select('day_logs, e1rms, pr_ledger')
          .eq('user_id', state.user.id)
          .maybeSingle();

        if (existingCloud?.day_logs) {
          state.dayLogs = mergeDayLogs(state.dayLogs, existingCloud.day_logs);
          safeSaveDayLogsLocal(state.dayLogs);
        }
        if (existingCloud?.e1rms) {
          state.e1rms = { ...existingCloud.e1rms, ...state.e1rms };
        }
      }

      const finalBody = buildCompactCloudPayload();
      const finalFingerprint = JSON.stringify(finalBody);
      const payload = {
        ...finalBody,
        updated_at: new Date().toISOString()
      };

      const { error } = await sbClient.from('apex_userdata').upsert(payload, { onConflict: 'user_id' });
      if (error) throw error;
      const doneTs = Date.now();
      lastPushStartedAt = doneTs;
      lastPushedPayloadFingerprint = finalFingerprint;
      localStorage.setItem('apex_last_sync_timestamp', String(doneTs));
      localStorage.setItem('apex_last_sync_timestamp_prev', String(doneTs));
      localStorage.setItem('apex_has_unsynced_changes', 'false');
      localStorage.setItem('apex_pending_edits_count', '0');
      state.syncStatus = 'synced';
      if (isManual) {
        const kb = Math.round(finalFingerprint.length / 1024);
        showToast(`✅ Synced to Supabase (${kb} KB)`);
      }
    } catch (err) {
      console.error("Cloud push error:", err);
      state.syncStatus = 'error';
      if (isManual) showToast(`❌ Push Error: ${err.message || 'Check database permissions'}`);
    } finally {
      isPushingToCloud = false;
      if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
    }
  };

  window.pullFromCloud = async function(isManual = false, isSilent = false) {
    if (!sbClient) window.initSupabase();
    if (!sbClient || !state.user) {
      state.syncStatus = 'offline';
      if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
      if (isManual) showToast("❌ Please sign in to Supabase first.");
      return;
    }
    if (!isManual && (isPushingToCloud || (Date.now() - lastPushStartedAt < 3500))) {
      return;
    }
    if (!isSilent) {
      state.syncStatus = 'syncing';
      if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
    }
    try {
      const { data, error } = await sbClient.from('apex_userdata').select('*').eq('user_id', state.user.id).single();
      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        const hasUnsyncedLocal = !isManual && localStorage.getItem('apex_has_unsynced_changes') === 'true';

        if (data.settings) {
          state.settings = { ...state.settings, ...data.settings };
          if (data.settings.customSplitBlueprints) state.customSplitBlueprints = data.settings.customSplitBlueprints;
          if (data.settings.schemeRecipes) state.schemeRecipes = { ...defaultSchemeRecipes, ...data.settings.schemeRecipes };
          if (data.settings.anchorE1rms) state.anchorE1rms = { ...state.e1rms, ...data.settings.anchorE1rms };
          if (data.settings.oneRmFormula) state.settings.oneRmFormula = data.settings.oneRmFormula;
          if (data.settings.mesocycleStartDate) state.mesocycleStartDate = data.settings.mesocycleStartDate;
          if (data.settings.rpeProfiles) state.rpeProfiles = expandRpeProfilesFromCloud(data.settings.rpeProfiles);
          if (data.settings.activeRpeProfileId) state.activeRpeProfileId = data.settings.activeRpeProfileId;
          if (Array.isArray(data.settings.blockHistory)) state.blockHistory = data.settings.blockHistory;
          if (data.settings.savedSplitSchedules && typeof data.settings.savedSplitSchedules === 'object') state.savedSplitSchedules = { ...(state.savedSplitSchedules || {}), ...data.settings.savedSplitSchedules };
          if (data.settings.blockVolumeAdjustments && typeof data.settings.blockVolumeAdjustments === 'object') state.blockVolumeAdjustments = data.settings.blockVolumeAdjustments;
          if (Array.isArray(data.settings.privateProgramPresets)) {
            if (!hasUnsyncedLocal || !Array.isArray(state.privateProgramPresets) || state.privateProgramPresets.length === 0) {
              state.privateProgramPresets = data.settings.privateProgramPresets;
            }
          }
          if (Array.isArray(data.settings.bpLogs)) {
            const seenBp = new Set();
            state.bpLogs = [...data.settings.bpLogs, ...(Array.isArray(state.bpLogs) ? state.bpLogs : [])]
              .filter(e => e && e.id && !seenBp.has(e.id) && seenBp.add(e.id))
              .sort((a, b) => (b.ts || 0) - (a.ts || 0));
          }
          if (data.settings.equipment) {
            state.equipment = {
              ...defaultEquipmentInventory,
              ...data.settings.equipment,
              dumbbells: { ...defaultEquipmentInventory.dumbbells, ...(data.settings.equipment.dumbbells || {}) },
              cable: { ...defaultEquipmentInventory.cable, ...(data.settings.equipment.cable || {}) },
              bars: { ...defaultEquipmentInventory.bars, ...(data.settings.equipment.bars || {}) }
            };
          }
        }
        if (data.profile) state.profile = { ...state.profile, ...data.profile };
        if (data.mesocycle) state.mesocycle = data.mesocycle;
        if (data.active_block_idx !== undefined && data.active_block_idx !== null) {
          state.activeBlockIdx = Math.max(0, Number(data.active_block_idx) || 0);
        } else if (data.settings?.activeBlockIdx !== undefined) {
          state.activeBlockIdx = Math.max(0, Number(data.settings.activeBlockIdx) || 0);
        }
        if (data.active_week !== undefined && data.active_week !== null) {
          state.activeWeek = Math.max(1, Number(data.active_week) || 1);
        } else if (data.settings?.activeWeek !== undefined) {
          state.activeWeek = Math.max(1, Number(data.settings.activeWeek) || 1);
        }
        if (data.weekday_split) state.weekdaySplit = data.weekday_split;
        if (data.exercise_meta) state.exerciseMeta = { ...state.exerciseMeta, ...data.exercise_meta };
        if (data.phase_rep_matrix) state.phaseRepMatrix = data.phase_rep_matrix;
        if (data.scheme_blueprints) state.schemeBlueprints = { ...(typeof DEFAULT_SCHEME_BLUEPRINTS !== 'undefined' ? DEFAULT_SCHEME_BLUEPRINTS : {}), ...data.scheme_blueprints };
        if (data.scheme_recipes) state.schemeRecipes = { ...defaultSchemeRecipes, ...data.scheme_recipes };
        if (data.exercise_rep_overrides) state.exerciseRepOverrides = data.exercise_rep_overrides;
        if (data.modifier_cats) state.modifierCats = data.modifier_cats;
        if (data.exercises) state.exercises = Array.isArray(data.exercises) ? data.exercises : { ...state.exercises, ...data.exercises };
        if (data.day_logs) {
          state.dayLogs = mergeDayLogs(state.dayLogs, data.day_logs);
        }
        if (data.e1rms) state.e1rms = { ... data.e1rms, ...state.e1rms };
        if (data.anchor_e1rms) state.anchorE1rms = { ...state.e1rms, ...data.anchor_e1rms };
        else if (!state.anchorE1rms || !Object.keys(state.anchorE1rms).length) state.anchorE1rms = { ...state.e1rms };
        if (Array.isArray(data.pr_ledger)) {
          const combinedLedger = [...(state.prLedger || []), ...data.pr_ledger];
          const seen = new Set();
          state.prLedger = combinedLedger.filter(item => {
            if (!item) return false;
            const sig = `${item.date}_${item.lift}_${item.newVal}`;
            if (seen.has(sig)) return false;
            seen.add(sig);
            return true;
          });
        }
        localStorage.setItem('apex_last_sync_timestamp', String(Date.now()));
        syncMesocycleProgression();
        state.formMetrics.weight = getLatestBodyweight();
        if (typeof window.persist === 'function') window.persist();
        // Prevent window.persist() from falsely marking a cloud pull as an unsynced local edit:
        if (cloudSyncTimeout) {
          clearTimeout(cloudSyncTimeout);
          cloudSyncTimeout = null;
        }
        localStorage.setItem('apex_has_unsynced_changes', 'false');
      localStorage.setItem('apex_pending_edits_count', '0');
        localStorage.setItem('apex_last_sync_timestamp_prev', String(Date.now()));
        try { lastPushedPayloadFingerprint = JSON.stringify(buildCompactCloudPayload()); } catch (_) {}
        state.syncStatus = 'synced';
        if (hasUnsyncedLocal) {
          await window.pushToCloud(false);
        }
        if (isManual) showToast("✅ Latest cloud data loaded!");
        if (isSilent) showToast("⚡ Cloud data auto-synced via Realtime");
        if (isSilent && typeof window.requestDeferredRender === 'function') {
          window.requestDeferredRender();
        } else if (typeof window.render === 'function') {
          window.render();
        }
      } else {
        await window.pushToCloud(false);
      }
    } catch (err) {
      console.error("Cloud pull error:", err);
      state.syncStatus = 'error';
      if (isManual) showToast(`❌ Pull Error: ${err.message || 'Check RLS / Table'}`);
    }
    if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();
  };

  // Debounced Auto-Sync Engine (Batches rapid taps into a single Postgres write)
  let cloudSyncTimeout = null;
  function queueCloudSync(delayMs = 5000) {
    localStorage.setItem('apex_has_unsynced_changes', 'true');
    localStorage.setItem('apex_last_local_edit', String(Date.now()));
    const prevPending = Number(localStorage.getItem('apex_pending_edits_count') || 0);
    localStorage.setItem('apex_pending_edits_count', String(prevPending + 1));
    if (!state.user) return;
    if (cloudSyncTimeout) clearTimeout(cloudSyncTimeout);
    state.syncStatus = 'syncing';
    if (typeof window.renderSyncIndicator === 'function') window.renderSyncIndicator();

    const effectiveDelay = Math.max(Number(delayMs) || 0, 5000);
    cloudSyncTimeout = setTimeout(() => {
      cloudSyncTimeout = null;
      window.pushToCloud(false);
    }, effectiveDelay);
  }
  window.queueCloudSync = queueCloudSync;

  // Flush any pending cloud sync immediately if the page is refreshed or backgrounded
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && localStorage.getItem('apex_has_unsynced_changes') === 'true' && !isPushingToCloud) {
      window.pushToCloud(false);
    }
  });

  // 60-Second Background Heartbeat: ONLY push if there are actual unsynced local edits
  setInterval(() => {
    if (
      state.user &&
      state.activeWorkout &&
      state.activeWorkout.length &&
      !isPushingToCloud &&
      localStorage.getItem('apex_has_unsynced_changes') === 'true'
    ) {
      window.pushToCloud(false);
    }
  }, 60000);


  function getCloudSyncTelemetry() {
    const lastTs = Number(localStorage.getItem('apex_last_sync_timestamp') || 0);
    const hasUnsynced = localStorage.getItem('apex_has_unsynced_changes') === 'true';
    const pendingCount = hasUnsynced ? Math.max(1, Number(localStorage.getItem('apex_pending_edits_count') || 1)) : 0;
    let lastSyncRel = 'Never synced';
    let lastSyncClock = '';
    if (lastTs > 0) {
      const diffSec = Math.max(0, Math.floor((Date.now() - lastTs) / 1000));
      if (diffSec < 60) lastSyncRel = `${diffSec}s ago`;
      else if (diffSec < 3600) lastSyncRel = `${Math.floor(diffSec / 60)}m ago`;
      else if (diffSec < 86400) lastSyncRel = `${Math.floor(diffSec / 3600)}h ago`;
      else lastSyncRel = `${Math.floor(diffSec / 86400)}d ago`;
      try {
        const dt = new Date(lastTs);
        lastSyncClock = dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      } catch (_) {}
    }
    return {
      lastSyncTs: lastTs,
      lastSyncRel,
      lastSyncClock,
      pendingCount,
      hasUnsynced,
      syncStatus: state.syncStatus || 'offline'
    };
  }

  function analyzePersonalRpeCalibration() {
    const dlKeys = Object.keys(state.dayLogs || {});
    let doneCount = 0;
    let lastDoneKey = '';
    for (let i = 0; i < dlKeys.length; i++) {
      const k = dlKeys[i];
      if (state.dayLogs[k]?.workout?.done) {
        doneCount++;
        if (k > lastDoneKey) lastDoneKey = k;
      }
    }
    const cacheKey = `${dlKeys.length}|${doneCount}|${lastDoneKey}|${state.activeRpeProfileId || 'default'}|${Object.keys(state.e1rms || {}).length}`;
    if (analyzePersonalRpeCalibration._cacheKey === cacheKey && analyzePersonalRpeCalibration._cacheVal) {
      return analyzePersonalRpeCalibration._cacheVal;
    }

    const liftSamples = {};
    let totalSamples = 0;
    let weightedDeltaSum = 0;

    dlKeys.forEach(dKey => {
      const exs = state.dayLogs[dKey]?.workout?.exercises;
      if (!Array.isArray(exs)) return;
      exs.forEach(exObj => {
        if (!exObj || !exObj.exercise) return;
        const meta = getExMeta(exObj.exercise);
        if (!meta.w || !meta.r) return;
        const cleanMods = sanitizeModifiers(exObj.modifiers || []);
        const vKey = getVariantKey(exObj.exercise, cleanMods);
        const refE1 = Number(state.e1rms?.[vKey] || state.anchorE1rms?.[vKey] || state.e1rms?.[exObj.exercise] || 0);
        if (refE1 <= 0) return;

        (exObj.sets || []).forEach(s => {
          if (!s || !s.done) return;
          const w = Number(s.actualWeight) || 0;
          const r = Number(s.actualReps) || 0;
          const rpe = Number(s.actualRpe) || 0;
          if (w <= 0 || r < 6 || r > 20 || rpe < 8.0 || rpe > 10.0) return;

          const actualPct = (w / refE1) * 100;
          const expectedPct = getPct(r, rpe);
          if (actualPct < 35 || actualPct > 105) return;

          const delta = Math.max(-12, Math.min(12, actualPct - expectedPct));
          totalSamples++;
          weightedDeltaSum += delta;

          if (!liftSamples[vKey]) liftSamples[vKey] = { lift: vKey, count: 0, deltaSum: 0 };
          liftSamples[vKey].count++;
          liftSamples[vKey].deltaSum += delta;
        });
      });
    });

    const meanDelta = totalSamples > 0 ? Math.round((weightedDeltaSum / totalSamples) * 10) / 10 : 0;
    let profileType = 'Insufficient Data';
    let badge = 'bg-slate-800 text-slate-300 border-sub';
    let summary = 'Log at least 5 high-rep sets (6–20 reps @8.0–10.0) to calibrate your personal rep-decay curve.';
    let slopeFactor = 1.0;

    if (totalSamples >= 5) {
      // Positive delta => athlete lifts a higher % of 1RM at high reps (endurance-biased, shallower decay)
      // Negative delta => athlete drops off faster at high reps (fast-twitch, steeper decay)
      slopeFactor = Math.max(0.75, Math.min(1.25, Math.round((1 - (meanDelta * 0.025)) * 100) / 100));
      if (meanDelta >= 1.5) {
        profileType = 'Endurance-Biased';
        badge = 'bg-teal-500/20 text-teal-300 border-teal-500/50';
        summary = `You average +${meanDelta.toFixed(1)}% higher load than predicted on 6–20 rep sets. A shallower rep-decay curve will keep hypertrophy targets from feeling too light.`;
      } else if (meanDelta <= -1.5) {
        profileType = 'Fast-Twitch / Neural';
        badge = 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50';
        summary = `Your strength drops ${Math.abs(meanDelta).toFixed(1)}% faster than predicted on 6–20 rep sets. A steeper rep-decay curve will prevent RPE overshoots on volume work.`;
      } else {
        profileType = 'Well-Calibrated';
        badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
        summary = `Your logged high-rep sets track within ${meanDelta >= 0 ? '+' : ''}${meanDelta.toFixed(1)}% of your active RPE chart.`;
      }
    }

    const perLift = Object.values(liftSamples)
      .filter(x => x.count >= 2)
      .map(x => {
        const avgD = Math.round((x.deltaSum / x.count) * 10) / 10;
        const bias = avgD >= 1.5 ? 'Endurance' : (avgD <= -1.5 ? 'Fast-Twitch' : 'Balanced');
        return { lift: x.lift, count: x.count, avgDelta: avgD, bias };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const result = {
      ready: totalSamples >= 5,
      totalSamples,
      meanDelta,
      profileType,
      badge,
      summary,
      slopeFactor,
      perLift
    };
    analyzePersonalRpeCalibration._cacheKey = cacheKey;
    analyzePersonalRpeCalibration._cacheVal = result;
    return result;
  }

  function getReferencedVariantSigSet() {
    const sigs = new Set();
    const normSig = (baseName, modsArr) => {
      const cleanB = String(baseName || '').trim().toLowerCase();
      if (!cleanB) return '';
      const arr = Array.isArray(modsArr) ? modsArr : (typeof modsArr === 'string' ? modsArr.split(',') : []);
      const cleanM = arr.map(s => String(s || '').trim().toLowerCase()).filter(m => m && m !== 'barbell').sort();
      return cleanM.length ? `${cleanB} [${cleanM.join(', ')}]` : cleanB;
    };
    const parseKeySig = (vKey) => {
      const s = String(vKey || '').trim();
      if (!s) return '';
      if (!s.includes(' [')) return normSig(s, []);
      const parts = s.split(' [');
      return normSig(parts[0], parts[1].replace(/\]$/, '').split(','));
    };
    const scanList = (list) => {
      if (!Array.isArray(list)) return;
      list.forEach(ex => {
        if (!ex) return;
        const n = ex.exercise || ex.name;
        if (!n) return;
        const sig = normSig(n, ex.modifiers || []);
        if (sig) sigs.add(sig);
      });
    };

    Object.keys(state.dayLogs || {}).forEach(dKey => {
      const log = state.dayLogs[dKey];
      if (!log) return;
      scanList(log.workout?.exercises);
      scanList(log.exercises);
    });
    Object.keys(state.savedStaged || {}).forEach(dKey => scanList(state.savedStaged[dKey]));
    Object.keys(state.customSplitBlueprints || {}).forEach(sp => scanList(state.customSplitBlueprints[sp]));
    scanList(state.stagedSlots);
    scanList(state.activeWorkout);
    if (Array.isArray(state.history)) {
      state.history.forEach(h => {
        if (!h) return;
        scanList(h.workout?.exercises);
        scanList(h.exercises);
      });
    }
    if (Array.isArray(state.prLedger)) {
      state.prLedger.forEach(pr => {
        if (pr && pr.lift) {
          const sig = parseKeySig(pr.lift);
          if (sig) sigs.add(sig);
        }
      });
    }
    return { sigs, parseKeySig };
  }

  function runDataHealthScan() {
    let nonIsoDates = 0;
    let malformedSets = 0;
    let badAnchors = 0;
    let orphanVariants = 0;
    let dupPrs = 0;
    const details = [];

    // 1. Scan dayLogs for non-ISO keys & malformed sets
    const isoSeen = new Set();
    Object.keys(state.dayLogs || {}).forEach(k => {
      const norm = normalizeDateKey(k);
      if (norm !== k || isoSeen.has(norm)) {
        nonIsoDates++;
      }
      isoSeen.add(norm);
      const exs = state.dayLogs[k]?.workout?.exercises;
      if (exs && Array.isArray(exs)) {
        exs.forEach(ex => {
          if (!ex || !Array.isArray(ex.sets)) {
            malformedSets++;
            return;
          }
          if (ex.densityRunning || ex.timedRunning) malformedSets++;
          ex.sets.forEach(s => {
            if (!s) { malformedSets++; return; }
            if (s.lapRunning) malformedSets++;
            if (isNaN(Number(s.actualWeight || 0)) || isNaN(Number(s.actualReps || 0))) malformedSets++;
            if (s.actualRpe && Math.abs((Number(s.actualRpe) * 2) - Math.round(Number(s.actualRpe) * 2)) > 0.01) malformedSets++;
          });
        });
      }
    });

    // 2. Scan e1rms & anchorE1rms for invalid or 0-log orphaned variants/legacy names
    const { sigs: activeVariantSigs, parseKeySig } = getReferencedVariantSigSet();
    const catalogNames = new Set();
    Object.values(state.exercises || {}).forEach(list => {
      if (Array.isArray(list)) list.forEach(n => {
        const clean = String(n || '').trim().toLowerCase();
        if (clean) catalogNames.add(clean);
      });
    });
    const isOrphanAnchor = (k) => {
      const trimmed = String(k || '').trim();
      if (!trimmed) return false;
      if (activeVariantSigs.has(parseKeySig(trimmed))) return false;
      return trimmed.includes(' [') || !catalogNames.has(trimmed.toLowerCase());
    };
    const orphanKeysSeen = new Set();
    [state.e1rms, state.anchorE1rms].forEach(mapObj => {
      if (!mapObj || typeof mapObj !== 'object') return;
      Object.entries(mapObj).forEach(([k, v]) => {
        if (!String(k || '').trim() || isNaN(Number(v)) || Number(v) <= 0) {
          badAnchors++;
        } else if (isOrphanAnchor(k)) {
          orphanKeysSeen.add(k);
        }
      });
    });
    orphanVariants = orphanKeysSeen.size;

    // 3. Scan prLedger for duplicate records
    const prSigs = new Set();
    (state.prLedger || []).forEach(pr => {
      if (!pr || !pr.lift) { dupPrs++; return; }
      const sig = `${normalizeDateKey(pr.date)}_${pr.lift}_${pr.newVal}`;
      if (prSigs.has(sig)) dupPrs++;
      else prSigs.add(sig);
    });

    if (nonIsoDates) details.push(`${nonIsoDates} non-ISO or duplicate date key(s) in dayLogs`);
    if (malformedSets) details.push(`${malformedSets} malformed set(s) or stuck timer flag(s)`);
    if (badAnchors) details.push(`${badAnchors} invalid or zeroed e1RM anchor(s)`);
    if (orphanVariants) details.push(`${orphanVariants} orphaned 0-log variant anchor(s)`);
    if (dupPrs) details.push(`${dupPrs} duplicate or malformed PR ledger row(s)`);

    const totalIssues = nonIsoDates + malformedSets + badAnchors + orphanVariants + dupPrs;
    return {
      scannedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      totalIssues,
      nonIsoDates,
      malformedSets,
      badAnchors,
      orphanVariants,
      dupPrs,
      details
    };
  }

  function repairDataHealthIssues() {
    let fixed = 0;

    // 1. Normalize & merge dayLogs date keys
    const normLogs = {};
    Object.keys(state.dayLogs || {}).forEach(k => {
      const nk = normalizeDateKey(k);
      if (nk !== k) fixed++;
      if (normLogs[nk]) {
        const merged = mergeDayLogs({ [nk]: normLogs[nk] }, { [nk]: state.dayLogs[k] });
        normLogs[nk] = merged[nk];
        fixed++;
      } else {
        normLogs[nk] = state.dayLogs[k];
      }
    });
    state.dayLogs = normLogs;

    // 2. Clean malformed sets & stuck timer flags
    Object.keys(state.dayLogs).forEach(k => {
      const exs = state.dayLogs[k]?.workout?.exercises;
      if (!Array.isArray(exs)) return;
      exs.forEach(ex => {
        if (!ex) return;
        if (ex.densityRunning) { ex.densityRunning = false; fixed++; }
        if (ex.timedRunning) { ex.timedRunning = false; fixed++; }
        ex.densityTimerObj = null;
        ex.timedTimerObj = null;
        if (!Array.isArray(ex.sets)) { ex.sets = []; fixed++; return; }
        ex.sets = ex.sets.filter(Boolean).map(s => {
          const next = { ...s };
          if (next.lapRunning) { next.lapRunning = false; fixed++; }
          next.lapTimerObj = null;
          if (isNaN(Number(next.actualWeight || 0))) { next.actualWeight = 0; fixed++; }
          if (isNaN(Number(next.actualReps || 0))) { next.actualReps = 0; fixed++; }
          if (next.actualRpe) {
            const q = roundRpe(next.actualRpe);
            if (Math.abs(Number(next.actualRpe) - q) > 0.01) { next.actualRpe = q; fixed++; }
          }
          return next;
        });
      });
    });

    // 3. Prune invalid anchors & 0-log orphaned variants / non-catalog legacy names
    const { sigs: activeVariantSigs, parseKeySig } = getReferencedVariantSigSet();
    const catalogNames = new Set();
    Object.values(state.exercises || {}).forEach(list => {
      if (Array.isArray(list)) list.forEach(n => {
        const clean = String(n || '').trim().toLowerCase();
        if (clean) catalogNames.add(clean);
      });
    });
    [state.e1rms, state.anchorE1rms].forEach(mapObj => {
      if (!mapObj || typeof mapObj !== 'object') return;
      Object.keys(mapObj).forEach(k => {
        const trimmed = String(k || '').trim();
        if (!trimmed || isNaN(Number(mapObj[k])) || Number(mapObj[k]) <= 0) {
          delete mapObj[k];
          fixed++;
        } else if (!activeVariantSigs.has(parseKeySig(trimmed)) && (trimmed.includes(' [') || !catalogNames.has(trimmed.toLowerCase()))) {
          delete mapObj[k];
          fixed++;
        }
      });
    });

    // 4. Deduplicate PR ledger
    if (Array.isArray(state.prLedger)) {
      const seen = new Set();
      const cleaned = [];
      state.prLedger.forEach(pr => {
        if (!pr || !pr.lift) { fixed++; return; }
        const nDate = normalizeDateKey(pr.date);
        const sig = `${nDate}_${pr.lift}_${pr.newVal}`;
        if (seen.has(sig)) { fixed++; return; }
        seen.add(sig);
        cleaned.push({ ...pr, date: nDate });
      });
      state.prLedger = cleaned;
    }

    persist();
    return fixed;
  }


  function inferDupBucketFromScheme(schemeName = '') {
    const s = normalizeSchemeName(schemeName || '');
    if (s === 'BFR Occlusion (30-15-15-15)') return 'bfr';
    if (s === 'Dynamic Effort (Speed Waves)' || s === 'Inverted Juggernaut') return 'speed';
    if ([
      'Top Set + Back-off', 'Primer Single + % Back-offs', 'Benchmark + Density Back-Off',
      'Wave Loading', 'Strength Cluster', 'Rest-Redistribution Singles',
      'Intra-Set Cluster (4x[2+2+2])', 'Autoregulated Fatigue Stop',
      'Autoregulated Fatigue Drop (-5%)', 'e1RM Grounding AMRAP'
    ].includes(s)) return 'force';
    return 'hypertrophy';
  }

  function getLastLoggedDupBucket(exName, mods = [], excludeDateKey = null) {
    if (!exName) return null;
    const normExcl = excludeDateKey ? normalizeDateKey(excludeDateKey) : null;
    const cleanMods = sanitizeModifiers(mods || []);
    const targetModKey = cleanMods.slice().sort().join('+');
    const dates = Object.keys(state.dayLogs || {}).sort().reverse();

    let baseFallback = null;
    for (const dKey of dates) {
      if (normExcl && normalizeDateKey(dKey) === normExcl) continue;
      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !Array.isArray(wk.exercises)) continue;
      if (wk.phase === 'Deload' || wk.isDeload || wk.isRecovery) continue;
      for (const exObj of wk.exercises) {
        if (!exObj || exObj.exercise !== exName) continue;
        const hasDone = (exObj.sets || []).some(s => s && s.done);
        if (!hasDone) continue;
        const bucket = exObj.dupBucket || inferDupBucketFromScheme(exObj.scheme);
        const curModKey = sanitizeModifiers(exObj.modifiers || []).slice().sort().join('+');
        if (curModKey === targetModKey) {
          return { bucket, date: dKey, scheme: normalizeSchemeName(exObj.scheme || '') };
        }
        if (!baseFallback) {
          baseFallback = { bucket, date: dKey, scheme: normalizeSchemeName(exObj.scheme || '') };
        }
      }
    }
    return baseFallback;
  }

  function computeEmergingStrategiesSummary() {
    const pos = getMesocyclePosition(new Date());
    const activePhase = pos.phase || 'Hypertrophy';
    const curWeek = Math.max(1, Number(state.activeWeek) || pos.week || 1);
    const windowDays = Math.max(28, (curWeek + 1) * 7);
    const cutoffEpoch = Date.now() - (windowDays * 86400000);

    const allDates = Object.keys(state.dayLogs || {}).sort();
    const liftMap = {};

    allDates.forEach(dKey => {
      const parts = dKey.split('-').map(Number);
      if (parts.length < 3) return;
      const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
      if (ep < cutoffEpoch) return;

      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !wk.done || !Array.isArray(wk.exercises)) return;
      const isDeload = wk.phase === 'Deload' || Boolean(wk.isDeload);
      const isRecovery = Boolean(wk.isRecovery);
      if (isDeload || isRecovery) return;

      const wkNum = Number(wk.week) || 1;
      wk.exercises.forEach(exObj => {
        if (!exObj || !exObj.exercise) return;
        const diag = evaluateDiagnosticE1rm(exObj, { isDeload: false, isRecovery: false });
        if (!diag.isDiagnostic || diag.diagnosticE1 <= 0) return;

        const cleanMods = sanitizeModifiers(exObj.modifiers || []);
        const vKey = getVariantKey(exObj.exercise, cleanMods);
        if (!liftMap[vKey]) {
          liftMap[vKey] = {
            variant: vKey,
            baseName: exObj.exercise,
            mods: cleanMods,
            tier: exObj.tier || 'Main',
            sessions: []
          };
        }
        liftMap[vKey].sessions.push({
          date: dKey,
          week: wkNum,
          e1: diag.diagnosticE1
        });
      });
    });

    const lifts = [];
    Object.values(liftMap).forEach(entry => {
      if (entry.sessions.length < 2) return;
      const first = entry.sessions[0];
      const latest = entry.sessions[entry.sessions.length - 1];
      let peak = first;
      entry.sessions.forEach(s => {
        if (s.e1 >= peak.e1) peak = s;
      });

      // Count consecutive diagnostic sessions at/below peak without setting a new high
      let runningPeak = entry.sessions[0].e1;
      let flatOrDownStreak = 0;
      for (let i = 1; i < entry.sessions.length; i++) {
        const curE1 = entry.sessions[i].e1;
        if (curE1 > runningPeak) {
          runningPeak = curE1;
          flatOrDownStreak = 0;
        } else {
          flatOrDownStreak++;
        }
      }

      const deltaFromFirst = latest.e1 - first.e1;
      const deltaFromPeak = latest.e1 - peak.e1;
      const pctFromFirst = first.e1 > 0 ? Math.round((deltaFromFirst / first.e1) * 1000) / 10 : 0;

      let histTtpWeek = null;
      if (typeof window.apexCore?.computeLiftTimeToPeak === 'function') {
        try {
          const ttpRes = window.apexCore.computeLiftTimeToPeak(entry.baseName, entry.mods);
          if (ttpRes && ttpRes.peakWeek) histTtpWeek = Number(ttpRes.peakWeek);
        } catch (_) {}
      }

      let status = 'Holding';
      let badge = 'bg-slate-800 text-slate-300 border-sub';
      if (flatOrDownStreak >= 2 && deltaFromPeak <= 0) {
        status = 'Past Peak';
        badge = 'bg-rose-500/20 text-rose-300 border-rose-500/60';
      } else if (latest.e1 >= peak.e1 && deltaFromFirst > 0) {
        status = 'At Peak';
        badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60';
      } else if (deltaFromFirst > 0) {
        status = 'Climbing';
        badge = 'bg-blue-500/20 text-blue-300 border-blue-500/60';
      }

      lifts.push({
        variant: entry.variant,
        baseName: entry.baseName,
        tier: entry.tier,
        sessionsCount: entry.sessions.length,
        firstE1: first.e1,
        peakE1: peak.e1,
        peakWeek: peak.week,
        latestE1: latest.e1,
        latestWeek: latest.week,
        deltaFromFirst,
        deltaFromPeak,
        pctFromFirst,
        flatOrDownStreak,
        histTtpWeek,
        status,
        badge
      });
    });

    lifts.sort((a, b) => {
      const tierRank = (t) => (t === 'Main' ? 0 : (t === 'Secondary' ? 1 : 2));
      const tr = tierRank(a.tier) - tierRank(b.tier);
      if (tr !== 0) return tr;
      return b.sessionsCount - a.sessionsCount || b.deltaFromFirst - a.deltaFromFirst;
    });

    const pastPeakLifts = lifts.filter(l => l.status === 'Past Peak');
    const climbingOrPeak = lifts.filter(l => l.status === 'At Peak' || l.status === 'Climbing');
    const mainLifts = lifts.filter(l => l.tier === 'Main');
    const mainPastPeak = mainLifts.filter(l => l.status === 'Past Peak');

    let verdict = 'Building Baseline';
    let verdictBadge = 'bg-slate-800 text-slate-300 border-sub';
    let detail = 'Log at least 2 diagnostic sessions (RPE ≥ 7.0) per lift to map your Emerging Strategies peak curve.';

    if (lifts.length > 0) {
      if (pastPeakLifts.length >= 2 || (mainLifts.length > 0 && mainPastPeak.length >= Math.ceil(mainLifts.length / 2))) {
        verdict = 'Past Peak — Pivot / Deload';
        verdictBadge = 'bg-rose-500/20 text-rose-300 border-rose-500/60';
        detail = `${pastPeakLifts.length} of ${lifts.length} tracked lifts have logged 2+ flat/down diagnostic sessions past peak. Consider a 1w Pivot or Deload.`;
      } else if (climbingOrPeak.length > 0) {
        verdict = 'Momentum Active — Keep Rolling';
        verdictBadge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60';
        detail = `${climbingOrPeak.length} of ${lifts.length} tracked lifts are climbing or at block peak. Extend the block until velocity/e1RM stalls.`;
      } else {
        verdict = 'Holding Steady';
        verdictBadge = 'bg-blue-500/20 text-blue-300 border-blue-500/60';
        detail = `Tracked lifts are holding steady in Week ${curWeek}. Watch next week's diagnostic sets for a breakout or stall.`;
      }
    }

    const peakWeeks = lifts.map(l => l.peakWeek).filter(w => w > 0);
    const blockPeakWeek = peakWeeks.length ? Math.round(peakWeeks.reduce((a, b) => a + b, 0) / peakWeeks.length) : curWeek;
    const histTtps = lifts.map(l => l.histTtpWeek).filter(w => w > 0);
    const avgHistTtp = histTtps.length ? Math.round((histTtps.reduce((a, b) => a + b, 0) / histTtps.length) * 10) / 10 : null;
    const topGainers = [...lifts]
      .filter(l => l.deltaFromFirst > 0)
      .sort((a, b) => b.deltaFromFirst - a.deltaFromFirst)
      .slice(0, 3)
      .map(l => ({ lift: l.variant, delta: l.deltaFromFirst, peakE1: l.peakE1, peakWeek: l.peakWeek }));

    return {
      activePhase,
      curWeek,
      blockPeakWeek,
      avgHistTtp,
      verdict,
      verdictBadge,
      detail,
      trackedCount: lifts.length,
      pastPeakCount: pastPeakLifts.length,
      climbingCount: climbingOrPeak.length,
      lifts,
      topGainers
    };
  }


  function computeSessionWorkloadStats(workoutObj, dateKey = null) {
    const exs = Array.isArray(workoutObj?.exercises) ? workoutObj.exercises : [];
    let tonnage = 0;
    let totalSets = 0;
    let effectiveSets = 0;

    const rpeWeight = (s) => {
      const rpe = Number(s?.actualRpe || s?.rpe || 0);
      if (!rpe || isNaN(rpe)) return 0.85;
      if (rpe >= 8.0) return 1.0;
      if (rpe >= 7.5) return 0.9;
      if (rpe >= 7.0) return 0.8;
      if (rpe >= 6.5) return 0.65;
      if (rpe >= 6.0) return 0.5;
      return 0.35;
    };

    exs.forEach(ex => {
      if (!ex) return;
      const doneSets = (ex.sets || []).filter(s => s && s.done);
      totalSets += doneSets.length;
      doneSets.forEach(s => {
        effectiveSets += rpeWeight(s);
        const rawW = Number(s.actualWeight ?? s.weight ?? 0) || 0;
        const rawR = Number(s.actualReps ?? s.reps ?? 0) || 0;
        if (rawR > 0) {
          const effW = (typeof window.apexCore?.getExerciseLoad === 'function')
            ? window.apexCore.getExerciseLoad(ex.exercise || ex.name || '', rawW, dateKey)
            : rawW;
          if (effW > 0) tonnage += effW * rawR;
        }
      });
    });

    if (tonnage === 0) {
      tonnage = exs.reduce((sum, ex) => sum + (Number(ex?.tonnage) || 0), 0);
    }

    return {
      tonnage: Math.round(tonnage),
      totalSets,
      effectiveSets: Math.round(effectiveSets * 10) / 10
    };
  }

  function findPreviousMatchingSplitSession(targetDateKey, splitName = '') {
    const normTarget = normalizeDateKey(targetDateKey);
    const cleanSplit = String(splitName || '').trim().toLowerCase();
    const datesDesc = Object.keys(state.dayLogs || {})
      .map(normalizeDateKey)
      .filter(d => d && d < normTarget)
      .sort()
      .reverse();

    let fallbackAny = null;
    for (const dKey of datesDesc) {
      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !wk.done || !Array.isArray(wk.exercises) || !wk.exercises.length) continue;
      if (wk.phase === 'Deload' || wk.isDeload || wk.isRecovery) continue;

      const wkSplit = String(wk.splitName || '').trim().toLowerCase();
      if (cleanSplit && wkSplit && wkSplit === cleanSplit) {
        return { date: dKey, splitName: wk.splitName, stats: computeSessionWorkloadStats(wk, dKey), exactMatch: true };
      }
      if (!fallbackAny) {
        fallbackAny = { date: dKey, splitName: wk.splitName || '', stats: computeSessionWorkloadStats(wk, dKey), exactMatch: false };
      }
    }
    return fallbackAny;
  }

  let _pwaWatcherInstalled = false;
  let _lastSwUpdateCheck = 0;

  function initPwaUpdateWatcher() {
    if (_pwaWatcherInstalled || !('serviceWorker' in navigator)) return;
    _pwaWatcherInstalled = true;

    const markUpdateReady = (reg) => {
      window._apexWaitingSwReg = reg || window._apexWaitingSwReg || null;
      state.pwaUpdateReady = true;
      state.pwaUpdateDismissed = false;
      if (typeof window.requestDeferredRender === 'function') window.requestDeferredRender();
      else if (typeof window.render === 'function') window.render();
    };

    const bindRegistration = (reg) => {
      if (!reg) return;
      window._apexWaitingSwReg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) {
        markUpdateReady(reg);
      }
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            markUpdateReady(reg);
          }
        });
      });
    };

    try {
      navigator.serviceWorker.getRegistration().then(bindRegistration).catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (window._apexReloadingForUpdate) {
          window.location.reload();
        }
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && (Date.now() - _lastSwUpdateCheck > 900000)) {
          _lastSwUpdateCheck = Date.now();
          navigator.serviceWorker.getRegistration().then(reg => {
            if (reg) {
              bindRegistration(reg);
              reg.update().catch(() => {});
            }
          }).catch(() => {});
        }
      });
    } catch (_) {}
  }


  function getApre6Adjustment(repsCompleted) {
    const r = Number(repsCompleted) || 0;
    if (r <= 2) return -10;
    if (r <= 4) return -5;
    if (r <= 7) return 0;
    if (r <= 12) return 5;
    return 10;
  }

  function buildPhase4SchemeSets(schemeName, e1rmVal, readyFactor = 1.0, tier = 'Main', exercise = 'Squat', mods = [], opts = {}) {
    const scheme = normalizeSchemeName(schemeName || '');
    const handled = [
      'EMOM / E2MOM Interval',
      '3DMJ Compound Wave',
      'DDS Rep-Drop Cluster',
      'APRE (6RM Autoregulated)',
      'Hepburn Method (Power & Pump)',
      'Kizen Auto-AMRAP (5s)',
      'SBS Reps-to-Failure (RTF)',
      'Sheiko Technical Pyramid',
      'Calgary Hybrid Dual-Wave'
    ];
    if (!handled.includes(scheme)) return null;

    const meta = getExMeta(exercise);
    const pos = getMesocyclePosition(opts.dateKey || null);
    const week = Math.max(1, Number(opts.week || pos.week) || 1);
    const effE1 = Math.max(45, (Number(e1rmVal) || 135) * (Number(readyFactor) || 1.0));
    const bp = (state.schemeBlueprints && state.schemeBlueprints[scheme]) || DEFAULT_SCHEME_BLUEPRINTS[scheme] || {};
    const makeSet = (label, load, reps, rpe, targetTime = 0) => {
      const cleanL = meta.w ? Math.max(0, roundLoad(load)) : 0;
      const numR = parseInt(String(reps).replace(/[^0-9]/g, ''), 10) || 1;
      const cleanRpe = roundRpe(rpe);
      return {
        label,
        targetLoad: cleanL,
        targetReps: meta.r ? reps : 0,
        targetTime: targetTime || 0,
        targetRpe: cleanRpe,
        actualWeight: cleanL,
        actualReps: meta.r ? numR : 0,
        actualTime: 0,
        actualRpe: cleanRpe,
        done: false,
        lapRunning: false
      };
    };

    if (scheme === 'EMOM / E2MOM Interval') {
      const rounds = Math.max(3, Math.min(20, Number(bp.baseSets) || 8));
      const pct = Number(bp.targetLoadPct) || 70;
      const reps = Number(Array.isArray(bp.reps) ? bp.reps[0] : bp.reps) || 3;
      const intervalSec = Number(bp.intraSetRest || bp.restSeconds) || 60;
      const load = calcLoad(effE1, pct);
      return Array.from({ length: rounds }, (_, i) =>
        makeSet(`EMOM R${i + 1}`, load, reps, 7.0, intervalSec)
      );
    }

    if (scheme === '3DMJ Compound Wave') {
      const setsCount = Math.max(2, Number(bp.baseSets) || 3);
      const baseRep = tier === 'Assistance' ? 10 : (tier === 'Secondary' ? 9 : 8);
      const wkIdx = Math.min(3, week) - 1;
      const repTarget = Math.max(4, baseRep - wkIdx);
      const baseLoad = calcLoad(effE1, getPct(baseRep, 8.0));
      const stepInc = Number(state.settings?.rounding) || 5;
      const waveLoad = baseLoad + (wkIdx * stepInc);
      const rpe = roundRpe(8.0 + (wkIdx * 0.5));
      return Array.from({ length: setsCount }, (_, i) =>
        makeSet(`Wave W${week} S${i + 1}`, waveLoad, repTarget, rpe)
      );
    }

    if (scheme === 'DDS Rep-Drop Cluster') {
      const pct = Number(bp.targetLoadPct) || 75;
      const load = calcLoad(effE1, pct);
      const repPlan = [7, 6, 5, 4, 2];
      return repPlan.map((r, i) =>
        makeSet(i === 0 ? 'DDS Opener (4 RIR)' : `DDS Cluster ${i + 1}`, load, r, i === 0 ? 6.0 : 6.5)
      );
    }

    if (scheme === 'APRE (6RM Autoregulated)') {
      const sixRm = calcLoad(effE1, Number(bp.targetLoadPct) || 85);
      return [
        makeSet('APRE S1 (50% 6RM)', sixRm * 0.50, 10, 5.5),
        makeSet('APRE S2 (75% 6RM)', sixRm * 0.75, 6, 6.5),
        makeSet('APRE S3 AMRAP (100%)', sixRm, '6+', 9.5),
        makeSet('APRE S4 Auto-Adj', sixRm, '6+', 9.5)
      ];
    }

    if (scheme === 'Hepburn Method (Power & Pump)') {
      const isPump = (tier !== 'Main');
      const totalSets = isPump ? 3 : 8;
      const baseRep = isPump ? 6 : 2;
      const maxRep = isPump ? 8 : 3;
      let load = calcLoad(effE1, isPump ? 70 : 80);
      let repArray = Array(totalSets).fill(baseRep);

      if (!opts.isPreview && typeof getLiftHistory === 'function') {
        const prevHist = getLiftHistory(exercise, true, sanitizeModifiers(mods || []), true)
          .filter(h => h && h.scheme === 'Hepburn Method (Power & Pump)' && (!opts.dateKey || normalizeDateKey(h.date) !== normalizeDateKey(opts.dateKey)));
        if (prevHist.length) {
          const lastDone = (prevHist[0].sets || []).filter(s => s && s.done);
          if (lastDone.length >= totalSets) {
            const lastLoad = Math.max(...lastDone.map(s => Number(s.actualWeight) || 0));
            const lastReps = lastDone.slice(0, totalSets).map(s => Number(s.actualReps) || baseRep);
            if (lastLoad > 0) load = lastLoad;
            const firstBelowMax = lastReps.findIndex(r => r < maxRep);
            if (firstBelowMax === -1) {
              // All sets hit ceiling -> bump +10 lbs (Main) or +5 lbs (Pump) and reset reps
              load = roundLoad(load + (isPump ? 5 : 10));
              repArray = Array(totalSets).fill(baseRep);
            } else {
              repArray = [...lastReps];
              repArray[firstBelowMax] = Math.min(maxRep, repArray[firstBelowMax] + 1);
            }
          }
        }
      }
      return repArray.map((r, i) =>
        makeSet(isPump ? `Hepburn Pump ${i + 1}` : `Hepburn Power ${i + 1}`, load, r, isPump ? 8.0 : 7.5)
      );
    }

    if (scheme === 'Kizen Auto-AMRAP (5s)') {
      const wkPctMap = [70, 72.5, 75, 77.5, 80];
      const pct = wkPctMap[Math.min(wkPctMap.length - 1, week - 1)];
      const load = calcLoad(effE1, pct);
      return [
        makeSet(`Kizen W${week} S1 (${pct}%)`, load, 5, 7.5),
        makeSet(`Kizen W${week} S2 (${pct}%)`, load, 5, 7.5),
        makeSet(`Kizen W${week} S3 (${pct}%)`, load, 5, 8.0),
        makeSet(`Kizen Final AMRAP (5+)`, load, '5+', 9.5)
      ];
    }

    if (scheme === 'SBS Reps-to-Failure (RTF)') {
      const wkSchedule = [
        { pct: 70, reps: 5, amrap: 10 },
        { pct: 75, reps: 4, amrap: 8 },
        { pct: 80, reps: 3, amrap: 6 },
        { pct: 72.5, reps: 5, amrap: 9 }
      ];
      const cfg = wkSchedule[(week - 1) % wkSchedule.length];
      const load = calcLoad(effE1, cfg.pct);
      return [
        makeSet(`SBS RTF S1 (${cfg.pct}%)`, load, cfg.reps, 7.0),
        makeSet(`SBS RTF S2 (${cfg.pct}%)`, load, cfg.reps, 7.5),
        makeSet(`SBS RTF S3 (${cfg.pct}%)`, load, cfg.reps, 7.5),
        makeSet(`SBS RTF S4 (${cfg.pct}%)`, load, cfg.reps, 8.0),
        makeSet(`SBS AMRAP (Goal ${cfg.amrap}+)`, load, `${cfg.amrap}+`, 9.5)
      ];
    }

    if (scheme === 'Sheiko Technical Pyramid') {
      const steps = [
        { pct: 50, r: 5, rpe: 5.5 },
        { pct: 60, r: 4, rpe: 6.0 },
        { pct: 70, r: 3, rpe: 6.5 },
        { pct: 75, r: 3, rpe: 7.0 },
        { pct: 80, r: 2, rpe: 7.5 },
        { pct: 80, r: 2, rpe: 7.5 },
        { pct: 75, r: 3, rpe: 7.0 },
        { pct: 70, r: 3, rpe: 6.5 }
      ];
      return steps.map((st, i) =>
        makeSet(`Sheiko ${i + 1} (${st.pct}%)`, calcLoad(effE1, st.pct), st.r, st.rpe)
      );
    }

    if (scheme === 'Calgary Hybrid Dual-Wave') {
      const wkPlan = [
        { hSets: 3, hReps: 3, hPct: 76, bSets: 2, bReps: 5, bPct: 65 },
        { hSets: 4, hReps: 3, hPct: 78, bSets: 2, bReps: 5, bPct: 66 },
        { hSets: 5, hReps: 2, hPct: 82, bSets: 2, bReps: 4, bPct: 67.5 }
      ];
      const cfg = wkPlan[Math.min(wkPlan.length - 1, week - 1)];
      const heavyLoad = calcLoad(effE1, cfg.hPct);
      const backLoad = calcLoad(effE1, cfg.bPct);
      const out = [];
      for (let i = 0; i < cfg.hSets; i++) {
        out.push(makeSet(`Heavy ${i + 1} (${cfg.hPct}%)`, heavyLoad, cfg.hReps, 7.5));
      }
      for (let j = 0; j < cfg.bSets; j++) {
        out.push(makeSet(`Back-off ${j + 1} (${cfg.bPct}%)`, backLoad, cfg.bReps, 6.5));
      }
      return out;
    }

    return null;
  }

  function computeRepMaxMatrix(exName, mods = [], excludeDateKey = null) {
    const brackets = [1, 3, 5, 8, 10, 12];
    const matrix = {};
    brackets.forEach(r => { matrix[r] = null; });
    if (!exName) return matrix;

    const normExcl = excludeDateKey ? normalizeDateKey(excludeDateKey) : null;
    const cleanMods = sanitizeModifiers(mods || []);
    const hist = getLiftHistory(exName, true, cleanMods, false);

    hist.forEach(h => {
      if (!h || !h.date) return;
      if (normExcl && normalizeDateKey(h.date) === normExcl) return;
      (h.sets || []).forEach(s => {
        if (!s || !s.done) return;
        const w = Number(s.actualWeight) || 0;
        const r = Number(s.actualReps) || 0;
        const rpe = s.actualRpe ? roundRpe(s.actualRpe) : 0;
        if (w <= 0 || !brackets.includes(r)) return;
        const prev = matrix[r];
        if (!prev || w > prev.weight || (w === prev.weight && h.date > prev.date)) {
          matrix[r] = { reps: r, weight: w, rpe, date: h.date };
        }
      });
    });

    return matrix;
  }


  const REP_ZONES = [
    { id: '1-2',  label: '1-2r',  min: 1,  max: 2 },
    { id: '3-5',  label: '3-5r',  min: 3,  max: 5 },
    { id: '6-8',  label: '6-8r',  min: 6,  max: 8 },
    { id: '9-12', label: '9-12r', min: 9,  max: 12 },
    { id: '13+',  label: '13+r',  min: 13, max: 999 }
  ];

  function getRepZoneForReps(reps) {
    const r = Number(reps) || 0;
    if (r < 1) return null;
    return REP_ZONES.find(z => r >= z.min && r <= z.max) || REP_ZONES[REP_ZONES.length - 1];
  }

  function computeRepZoneMatrix(exName, mods = [], excludeDateKey = null) {
    const matrix = {};
    REP_ZONES.forEach(z => { matrix[z.id] = null; });
    if (!exName) return matrix;

    const normExcl = excludeDateKey ? normalizeDateKey(excludeDateKey) : null;
    const cleanMods = sanitizeModifiers(mods || []);
    const hist = getLiftHistory(exName, true, cleanMods, false);

    hist.forEach(h => {
      if (!h || !h.date) return;
      if (normExcl && normalizeDateKey(h.date) === normExcl) return;
      (h.sets || []).forEach(s => {
        if (!s || !s.done) return;
        const w = Number(s.actualWeight) || 0;
        const r = Number(s.actualReps) || 0;
        const rpe = s.actualRpe ? roundRpe(s.actualRpe) : 0;
        if (w <= 0 || r < 1) return;
        const zone = getRepZoneForReps(r);
        if (!zone) return;
        const score = w * (1 + (r / 30));
        const prev = matrix[zone.id];
        if (!prev || score > prev.score || (Math.abs(score - prev.score) < 0.01 && (w > prev.weight || (w === prev.weight && h.date > prev.date)))) {
          matrix[zone.id] = { zoneId: zone.id, zoneLabel: zone.label, reps: r, weight: w, rpe, score, date: h.date };
        }
      });
    });

    return matrix;
  }


    Object.assign(window.apexCore, {
      analyzeBlockTransition,
      queueCloudSync,
      getCloudSyncTelemetry,
      analyzePersonalRpeCalibration,
      runDataHealthScan,
      repairDataHealthIssues,
      inferDupBucketFromScheme,
      getLastLoggedDupBucket,
      computeEmergingStrategiesSummary,
      computeSessionWorkloadStats,
      findPreviousMatchingSplitSession,
      initPwaUpdateWatcher,
      getApre6Adjustment,
      buildPhase4SchemeSets,
      computeRepMaxMatrix,
      getRepZoneForReps,
      computeRepZoneMatrix
    });
  } catch (err) {
    console.error("APEX Core Sync initialization error:", err);
  }
})();
