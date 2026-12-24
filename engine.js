// ============================================================================
// APEX TRAINING ENGINE - PART 2A: HARDWARE & 31-SCHEME PRESCRIPTION MATRIX
// Load order in index.html: engine.js -> engine-analytics.js
// ============================================================================

(function() {
  try {
    const {
      roundRpe, roundLoad, getPct, calcLoad, getCurKey, getDayOfWeek,
      getLiftHistory, getExMeta, getRollingReadiness, getReadinessBand,
      getMesocyclePosition, resolveTargetReps, defaultSchemeRecipes,
      normalizeSchemeName
    } = window.apexCore;

    const state = window.state;

    function getActiveBlock(targetDateKey = null) {
      if (typeof getMesocyclePosition === 'function') {
        const pos = getMesocyclePosition(targetDateKey || new Date());
        return pos.block || { phase: pos.phase || 'Hypertrophy', weeks: 3 };
      }
      if (!state.mesocycle || !state.mesocycle.length) return { phase: 'Hypertrophy', weeks: 3 };
      if (state.activeBlockIdx >= state.mesocycle.length) state.activeBlockIdx = 0;
      return state.mesocycle[state.activeBlockIdx];
    }
  // =========================================================================
  // DYNAMIC EQUIPMENT INVENTORY, PLATE SOLVER & SMART HARDWARE CONSTRAINTS
  // =========================================================================
  function getEquipmentConfig() {
    return state.equipment || state.settings?.equipment || {
      dumbbells: { pairedMax: 90, singleHandleMax: 185, singleHandleTare: 5, increment: 5 },
      cable: { ratio: 0.5, carriageWeight: 0, increment: 2.5 },
      bars: { 'Barbell': 45, 'Safety Bar': 65, 'Trap Bar': 55, 'Swiss Bar': 35, 'EZ Bar': 25 },
// Plates removed
    };
  }

  function resolveActiveBar(exName, mods = []) {
    const eq = getEquipmentConfig();
    const bars = eq.bars || { 'Barbell': 45, 'Safety Bar': 65, 'Trap Bar': 55, 'Swiss Bar': 35, 'EZ Bar': 25 };
    const cleanMods = Array.isArray(mods) ? mods : [];

    for (const bName of ['Safety Bar', 'Trap Bar', 'Swiss Bar', 'EZ Bar', 'Barbell']) {
      if (cleanMods.includes(bName)) return { name: bName, weight: Number(bars[bName]) || 45 };
    }
    if (/\b(ssb|safety)\b/i.test(exName)) return { name: 'Safety Bar', weight: Number(bars['Safety Bar']) || 65 };
    if (/\b(trap)\b/i.test(exName)) return { name: 'Trap Bar', weight: Number(bars['Trap Bar']) || 55 };
    if (/\b(swiss)\b/i.test(exName)) return { name: 'Swiss Bar', weight: Number(bars['Swiss Bar']) || 35 };
    if (/\b(ez|curl|skullcrusher|tricep extension)\b/i.test(exName) && !cleanMods.includes('Barbell')) {
      return { name: 'EZ Bar', weight: Number(bars['EZ Bar']) || 25 };
    }
    return { name: 'Barbell', weight: Number(bars['Barbell']) || 45 };
  }
    // Enforces Dynamic Equipment Ceilings, Smart Handle Recommendations & Rep/Tempo Pivots
    function enforceHardwareConstraints(sets, exName, mods = [], effectiveE1rm = 100) {
      if (!Array.isArray(sets) || !sets.length) return sets;
      const eq = getEquipmentConfig();
      const cleanMods = Array.isArray(mods) ? mods : [];
      const isDB = cleanMods.includes('Dumbbell') || /\b(db|dumbbell|hammer curl|incline curl|lateral raise|lu raise)\b/i.test(exName);
      const isCable = cleanMods.includes('Cable') || /\b(cable|pushdown|pull down|face pull|pull through)\b/i.test(exName);

      const pairedMax = Number(eq.dumbbells?.pairedMax) || 90;
      const singleMax = Number(eq.dumbbells?.singleHandleMax) || 185;
      const dbStep = Number(eq.dumbbells?.increment) || 5;

      // Rows, Shrugs, Split Squats, Carries, or anything tagged 'Single Arm' automatically unlock the Heavy Loadable Handle!
      const isHeavyHandleMovement = cleanMods.includes('Single Arm') || cleanMods.includes('Single Leg') || /\b(row|one arm|single arm|suitcase|shrug|split squat|lunge)\b/i.test(exName);
      const activeDbCeiling = isHeavyHandleMovement ? Math.max(pairedMax, singleMax) : pairedMax;

      return sets.map(s => {
        if (!s || !s.targetLoad || s.targetLoad <= 0) return s;

        // 1. Cable Pulley Rounding
        if (isCable && !isDB) {
          const cStep = Number(eq.cable?.increment) || 2.5;
          const cableLoad = Math.round(Number(s.targetLoad) / cStep) * cStep;
          return { ...s, targetLoad: cableLoad, actualWeight: cableLoad };
        }

        // 2. Dumbbell Dynamic Ceiling & Smart Pivot Engine (with Automatic x2 Bilateral Per-Hand Conversion)
        if (isDB) {
          const isBilatDb = typeof window.apexCore?.isBilateralDumbbell === 'function'
            ? window.apexCore.isBilateralDumbbell(exName, cleanMods)
            : (!cleanMods.includes('Single Arm') && !/\b(single arm|one arm|1[- ]?arm|suitcase|goblet)\b/i.test(exName));
          const rawPerHand = (isBilatDb && !s.alreadyPerHand) ? (Number(s.targetLoad) / 2) : Number(s.targetLoad);
          const perHandE1rm = isBilatDb ? (effectiveE1rm / 2) : effectiveE1rm;
          const dbStepLoad = Math.max(dbStep, Math.round(rawPerHand / dbStep) * dbStep);
          if (dbStepLoad <= activeDbCeiling) {
            const cue = (dbStepLoad > pairedMax && isHeavyHandleMovement)
              ? `Using Heavy Loadable Handle (${dbStepLoad} lbs > ${pairedMax}lb paired max)`
              : undefined;
            return {
              ...s,
              loadBasis: isBilatDb ? 'per_hand_x2' : 'per_hand',
              targetLoad: dbStepLoad,
              actualWeight: dbStepLoad,
              ...(cue ? { smartHardwareCue: cue } : {})
            };
          }

          // Ceiling Exceeded! Calculate exact equivalent reps at the ceiling load to match target RPE
          const targetRpe = roundRpe(s.targetRpe || 8.0);
          const rir = 10.0 - targetRpe;
          const pctAtCap = Math.min(96, Math.max(45, (activeDbCeiling / Math.max(activeDbCeiling, perHandE1rm)) * 100));
          const totalEffReps = Math.round(1 + ((100 - pctAtCap) / 2.15));
          const baseMinRep = parseInt(String(s.targetReps).split('-')[0], 10) || 6;
          const pivotedReps = Math.min(25, Math.max(baseMinRep + 2, Math.round(totalEffReps - rir)));

          let smartRec = pivotedReps >= 15 ? '3010 Tempo' : '1ct Stretch Pause';
          if (/\b(bench|incline|press)\b/i.test(exName)) {
            smartRec += ' (or swap to Swiss/BB)';
          }

          const baseLabel = String(s.label || 'Set').replace(/\s*\[.*Cap.*\]/i, '');
          return {
            ...s,
            loadBasis: 'per_hand',
            targetLoad: activeDbCeiling,
            actualWeight: activeDbCeiling,
            targetReps: `${pivotedReps}`,
            actualReps: pivotedReps,
            smartHardwareCue: `Capped at ${activeDbCeiling}lb/hand (Target was ${dbStepLoad}lb). Pivoted to ${pivotedReps}r • ${smartRec}`,
            label: `${baseLabel} [${activeDbCeiling}lb Cap → ${pivotedReps}r]`
          };
        }

        // 3. Barbell / Specialty Bar rounding to standard 5lb increments (plate solvers removed)
        const roundedBarLoad = Math.round(Number(s.targetLoad) / 5) * 5;
        if (roundedBarLoad > 0 && roundedBarLoad !== s.targetLoad) {
          return {
            ...s,
            targetLoad: roundedBarLoad,
            actualWeight: roundedBarLoad
          };
        }

        return s;
      });
    }

    window.apexCore.getEquipmentConfig = getEquipmentConfig;
    
    window.apexCore.enforceHardwareConstraints = enforceHardwareConstraints;
    


    function _rawBuildSets(scheme, e1rm, factor = 1.0, tier = 'Main', exName = '', mods = [], opts = {}) {
      const isGrounding = Boolean(opts && opts.isGrounding);
      const skipBackoffs = Boolean(opts && opts.skipBackoffs);

      // 1. Normalize Scheme Name with Backward-Compatibility Aliasing
      const cleanScheme = (typeof normalizeSchemeName === 'function') 
        ? normalizeSchemeName(scheme) 
        : (scheme || 'Straight Sets');

      // 2. Contextual Target Date Determination (Anticipated Staging vs. Active)
      const targetDateKey = opts.dateKey || opts.targetDateKey || state.activeWorkoutDateKey || getCurKey();
      
      let curBlock = { phase: 'Hypertrophy', weeks: 3 };
      let phase = 'Hypertrophy';
      let w = 1;

     if (typeof getMesocyclePosition === 'function') {
        const pos = getMesocyclePosition(targetDateKey);
        curBlock = pos.block;
        phase = opts.phase || pos.phase;
        w = opts.week || pos.week;
      } else {
        curBlock = getActiveBlock(targetDateKey);
        phase = curBlock.phase || 'Hypertrophy';
        w = state.activeWeek || 1;
      }

      const skill = state.profile?.skillLevel || 'Advanced';
      const lifterType = state.profile?.lifterType || 'Natural';
      const ready = getRollingReadiness(targetDateKey, 3);
      const readyBand = getReadinessBand(ready);

      // Resolve Day of Week from Target Date Key
      let dow = 1;
      if (targetDateKey && typeof targetDateKey === 'string' && targetDateKey.includes('-')) {
        const [y, m, d] = targetDateKey.split('-').map(Number);
        dow = new Date(y, m - 1, d).getDay();
      } else {
        dow = getDayOfWeek(state.selectedDay || window.apexCore.TODAY_DATE);
      }

      const callerFactor = (typeof factor === 'number' && !isNaN(factor) && factor > 0) ? factor : 1.0;
      // Avoid squaring readyBand.factor when caller (actions.js) already passed it in
      let fatigueMod = (Math.abs(callerFactor - 1.0) > 0.001) ? callerFactor : readyBand.factor;
      let rpeCap = isGrounding ? 10.0 : roundRpe(readyBand.rpeCap);
      let setReduction = (tier === 'Assistance' || ready < 50) ? readyBand.setReduction : 0;

      // Per-block RPE cap guardrail (if configured on active block)
      if (curBlock && Number(curBlock.rpeCap) > 0 && !isGrounding) {
        rpeCap = Math.min(rpeCap, roundRpe(curBlock.rpeCap));
      }

      if (phase === 'Deload') {
        fatigueMod = 0.85;
        rpeCap = Math.min(rpeCap, 6.5);
        setReduction = 1;
      } else if (phase === 'Pivot / Washout') {
        fatigueMod = 0.92;
        rpeCap = Math.min(rpeCap, 7.5);
        setReduction = Math.max(setReduction, 1);
      } else if (phase === 'Maintenance') {
        // Keep load intensity intact, trim set volume ~50% below
        fatigueMod = 1.0;
        rpeCap = Math.min(rpeCap, 8.0);
      }

      const skillMod = skill === 'Beginner' ? 0.95 : (skill === 'Intermediate' ? 0.98 : 1.0);
      
      // Historical Performance Anchoring (baseOnLastWorkout) with Outlier Guardrail
      // Prevents a single high-rep AMAP or extrapolated outlier from overriding the anchor by +100 lbs
      const anchorFloorE1 = Number(e1rm) || 135;
      let baseE1rm = anchorFloorE1;
      let hasHistory = false;
      if (state.settings?.baseOnLastWorkout && exName) {
        const history = getLiftHistory(exName, true, mods, true);
        if (history && history.length > 0 && history[0].topE1 > 0) {
          const lastTop = Number(history[0].topE1);
          const minAllowed = Math.round(anchorFloorE1 * 0.92);
          const maxAllowed = Math.round(anchorFloorE1 * 1.05);
          baseE1rm = Math.max(minAllowed, Math.min(maxAllowed, lastTop));
          hasHistory = true;
        }
      }

      // Microcycle Progressive Overload Acceleration
      let progressionMultiplier = 1.0;
      let progressionAbsolute = 0;
      const weekStep = Math.max(0, w - 1);
      
      if (state.settings?.progressionType === 'reactive') {
        progressionMultiplier = 1.0;
        progressionAbsolute = 0;
      } else if (state.settings?.progressionType === 'absolute') {
        progressionAbsolute = weekStep * (Number(state.settings.progressionRate) || 5.0);
      } else {
        progressionMultiplier = 1.0 + (weekStep * ((Number(state.settings?.progressionRate) || 1.5) / 100));
      }

      const adj = (baseE1rm * fatigueMod * skillMod * progressionMultiplier) + progressionAbsolute;
      const meta = getExMeta(exName);
      const roundingStep = Number(state.settings?.rounding) || 5.0;

    // Pull Declarative Recipe from Programming Builder & Blueprints (Unified Model)
    const bpPool = state.schemeBlueprints || (typeof DEFAULT_SCHEME_BLUEPRINTS !== 'undefined' ? DEFAULT_SCHEME_BLUEPRINTS : {});
    const activeRecipes = state.schemeRecipes || defaultSchemeRecipes || {};
    const baseBp = bpPool[cleanScheme] || {};
    const resolvedBp = (typeof resolveBlueprintForPhase === 'function') 
      ? resolveBlueprintForPhase(baseBp, phase) 
      : baseBp;

    const recipe = {
      ...(defaultSchemeRecipes?.[cleanScheme] || {}),
      ...(activeRecipes[cleanScheme] || {}),
      ...resolvedBp
    };

    const resolveDropPct = (fallbackPct = 10) => {
      if (resolvedBp.fatigueDropPct !== undefined && Number(resolvedBp.fatigueDropPct) > 0) {
        const v = Number(resolvedBp.fatigueDropPct);
        return v <= 1 ? Math.round(v * 1000) / 10 : v;
      }
      if (recipe.backoffDropPct !== undefined && Number(recipe.backoffDropPct) > 0) return Number(recipe.backoffDropPct);
      if (recipe.drop1Pct !== undefined && Number(recipe.drop1Pct) > 0) return Number(recipe.drop1Pct);
      if (recipe.dropPct !== undefined && Number(recipe.dropPct) > 0) return Number(recipe.dropPct);
      return fallbackPct;
    };

    // Microcycle RPE Progression Toggle: strict 0.5 RPE increments
    const enableRpeProgression = recipe.enableRpeProgression !== undefined ? Boolean(recipe.enableRpeProgression) : true;
    const weekRpeBump = (enableRpeProgression && curBlock?.progressionMode !== 'load') ? Math.max(0, (w - 1) * 0.5) : 0; // Exactly 0.0, 0.5, 1.0...

    // Working Set Volume Sizing Matrix
    let baseWorkingSets = Number(recipe.baseSets || recipe.setsCount) || 3;
    
    // Keep live working sets 1-for-1 with Protocol Builder baseSets (apply phase, Specialization, & Wizard volume adjustments)
    if (!opts.isPreview) {
      const primaryMuscle = window.apexCore?.getPrimaryMuscleForEx ? window.apexCore.getPrimaryMuscleForEx(exName) : null;

      // Apply Block Transition Wizard checked volume deltas
      if (primaryMuscle && state.blockVolumeAdjustments && state.blockVolumeAdjustments[primaryMuscle] && !['Deload', 'Maintenance', 'Pivot / Washout'].includes(phase)) {
        const wDelta = Math.max(-2, Math.min(2, Number(state.blockVolumeAdjustments[primaryMuscle]) || 0));
        baseWorkingSets = Math.max(2, baseWorkingSets + wDelta);
      }

      // Specialization block: +1 set to priority muscles, non-priority drops to MV
      if (phase === 'Specialization' && Array.isArray(curBlock?.priorityMuscles) && curBlock.priorityMuscles.length > 0 && primaryMuscle) {
        if (curBlock.priorityMuscles.includes(primaryMuscle)) {
          baseWorkingSets = Math.min(6, baseWorkingSets + 1);
        } else {
          baseWorkingSets = Math.max(2, baseWorkingSets - 1);
        }
      }

      if (phase === 'Deload') baseWorkingSets = Math.max(2, Math.floor(baseWorkingSets * 0.6));
      else if (phase === 'Maintenance') baseWorkingSets = Math.max(1, Math.round(baseWorkingSets * 0.5));
      else if (phase === 'Pivot / Washout') baseWorkingSets = Math.max(2, baseWorkingSets - 1);

      if (setReduction > 0 && phase !== 'Maintenance') baseWorkingSets = Math.max(2, baseWorkingSets - setReduction);
    }

    let setArray = [];

    // Optional Over-Warmup Heavy Primer Single (1@8.0)
    if (tier === 'Main' && state.settings?.includeTopSingle && cleanScheme !== 'e1RM Grounding AMRAP' && cleanScheme !== 'Primer Single + % Back-offs' && ready >= 65 && phase !== 'Deload' && !isGrounding) {
      const top1 = calcLoad(adj, 92);
      setArray.push({
        label: '1@8.0 Primer',
        targetLoad: meta.w ? top1 : 0,
        targetReps: 1,
        targetTime: 0,
        targetRpe: 8.0,
        actualWeight: meta.w ? top1 : 0,
        actualReps: 1,
        actualTime: 0,
        actualRpe: 8.0,
        done: false,
        lapRunning: false
      });
    }

    // Dual-Bound Rep Range Derivation: Check Scheme-Level Blueprint / Recipe Lock First
    let minRep = 6;
    let maxRep = 8;
    const isExplicitlyLocked = recipe.repLockMode === 'locked' || (recipe.repLockMode !== 'phase' && Number(recipe.minReps) > 0 && Number(recipe.maxReps) > 0);
    const hasRecipeRepLock = isExplicitlyLocked;

    if (hasRecipeRepLock) {
      if (Number(recipe.minReps) > 0 && Number(recipe.maxReps) > 0) {
        minRep = Number(recipe.minReps);
        maxRep = Number(recipe.maxReps);
      } else {
        const parsedLock = window.apexCore?.normalizeRepBookends
          ? window.apexCore.normalizeRepBookends(Array.isArray(recipe.reps) ? recipe.reps[0] : recipe.reps, 8, 12)
          : { min: 8, max: 12 };
        minRep = parsedLock.min;
        maxRep = parsedLock.max;
      }
    } else {
      const repResolver = resolveTargetReps || window.apexCore?.resolveTargetReps || function(ex, t, p) {
        if (t === 'Assistance') return { min: 10, max: 15 };
        if (t === 'Secondary') return { min: 6, max: 8 };
        return { min: 4, max: 6 };
      };
      const rawBounds = repResolver(exName, tier, phase);
      minRep = Number(rawBounds.min) || 6;
      maxRep = Number(rawBounds.max) || 8;
    }

    if (minRep > maxRep) {
      const temp = minRep;
      minRep = maxRep;
      maxRep = temp;
    }

    const hasSpecificOverride = state.exerciseRepOverrides && (
      (state.exerciseRepOverrides[exName] && state.exerciseRepOverrides[exName][phase] !== undefined) ||
      (state.exerciseRepOverrides[exName] && state.exerciseRepOverrides[exName]['All'] !== undefined)
    );

    // Adaptive DUP per-movement rep range & RPE cap resolution
    if (phase === 'DUP' && !hasRecipeRepLock && !hasSpecificOverride && !opts.manualSchemeLock) {
      const dupPlan = opts.adaptiveDup || (window.apexCore?.resolveAdaptiveDupForMovement ? window.apexCore.resolveAdaptiveDupForMovement(exName, tier, mods, targetDateKey, opts.dupOverride || null) : null);
      if (dupPlan) {
        minRep = dupPlan.minRep;
        maxRep = dupPlan.maxRep;
        if (!isGrounding && dupPlan.rpeCap) {
          rpeCap = Math.min(rpeCap, roundRpe(dupPlan.rpeCap));
        }
      }
    }

    // Dynamic Microcycle Periodization:
    // - 'load' mode (Accumulation, Hypertrophy, Resensitization): anchor to minRep so loads match prefilled reps & allow upward progression
    // - 'intensity' mode (wave): linear decay from matrix ceiling (maxRep) to floor (minRep) across block weeks
    const totalBlockWeeks = Number(curBlock?.weeks) || 3;
    const blockProgMode = curBlock?.progressionMode || (['Accumulation', 'Hypertrophy', 'Deload', 'Resensitization'].includes(phase) ? 'load' : 'intensity');
    let periodizedRep = (blockProgMode === 'load') ? minRep : maxRep;

    // Only decay reps if the block is set to 'intensity' (wave) mode
    if (blockProgMode === 'intensity' && !hasRecipeRepLock && totalBlockWeeks > 1 && maxRep > minRep && tier !== 'Assistance' && phase !== 'Deload') {
      const progressFraction = Math.min(1, Math.max(0, (w - 1) / (totalBlockWeeks - 1)));
      periodizedRep = Math.round(maxRep - (progressFraction * (maxRep - minRep)));
    } else if (phase === 'Deload') {
      periodizedRep = Math.round((minRep + maxRep) / 2);
    }

    const baseReps = periodizedRep;
    const isFixedRep = (minRep === maxRep);
    const rangeStr = isFixedRep ? `${minRep}` : `${minRep}-${maxRep}`;
    const clampRep = (r) => Math.max(minRep, Math.min(maxRep, Math.round(r)));

    // ====================================================
    // SCHEME ROUTING ENGINE: PARAMETRIC VS SPECIALIZED
    // ====================================================
    const SPECIALIZED_SCHEMES = [
      'Straight Sets',
      'Double Progression',
      'Rep Goal System (Metabolic 50)',
      'Reverse Pyramid',
      'Ascending Pyramid',
      'Hypertrophy Cluster',
      'Ascending RPE Ladder',
      'Autoregulated Fatigue Stop',
      'Autoregulated Fatigue Drop (-5%)',
      'Prescription Table',
      'Myo-reps',
      'Rest-Pause (Dogcrapp)',
      'Density Block',
      'Wave Loading',
      'Double Pyramid',
      'Sawtooth',
      'Primer Single + % Back-offs',
      'Benchmark + Density Back-Off',
      'Submaximal AMRAP Calibration',
      'Dynamic Effort (Speed Waves)',
      'Intra-Set Cluster (4x[2+2+2])',
      'Strength Cluster',
      'e1RM Grounding AMRAP',
      'Drop Set',
      'Force/Metabolic Interleave',
      'Volume Pyramid',
      'Tapered',
      'Top Set + Back-off',
      'Ascending Triplet + Load Drop',
      'Repeat to RPE Cap',
      'Inverted Juggernaut',
      '5/3/1 + FSL (First Set Last)',
      '5/3/1 5s PRO + SSL (Second Set Last)',
      '5/3/1 Boring But Big (BBB)',
      'Classic Juggernaut Wave',
      'Meadows Ramp + Intensifier'
    ];

    const bpCatalog = (typeof DEFAULT_SCHEME_BLUEPRINTS !== 'undefined' ? DEFAULT_SCHEME_BLUEPRINTS : (state.schemeBlueprints || {}));
    const isCustomScheme = !bpCatalog[cleanScheme] || cleanScheme.startsWith('custom_');

    // Only route custom schemes and basic parametric schemes through the generic blueprint generator.
    // Specialized schemes fall through directly to their dedicated mathematical engines below.
    const hasDedicatedPatternEngine = ['double_progression', 'density_block'].includes(recipe.pattern);
    if ((isCustomScheme || !SPECIALIZED_SCHEMES.includes(cleanScheme)) && !hasDedicatedPatternEngine) {
      const blueprintSets = generateSetsFromBlueprint({
        schemeName: cleanScheme,
        meta,
        e1rm: adj,
        baseWorkingSets,
        minRep,
        maxRep,
        rangeStr,
        weekRpeBump,
        isGrounding,
        phase,
        tier // <-- Passes tier to unlock tier-aware scaling (Main/Secondary/Assistance)
      });
      if (blueprintSets && blueprintSets.length > 0) {
        return blueprintSets;
      }
    }
      // ----------------------------------------------------------------------
      // 1. STRAIGHT SETS
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Straight Sets') {
        const baseRecipeRpe = roundRpe(Number(recipe.targetRpe) || 7.5);
        const topRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseRecipeRpe + weekRpeBump, rpeCap));
        const topLoad = calcLoad(adj, getPct(maxRep, topRpe));
        const backoffLoad = roundLoad(topLoad * 0.90);
        const isPlank = meta.t && !meta.r;
        const targetCount = skipBackoffs ? 1 : baseWorkingSets;

        for (let i = 1; i <= targetCount; i++) {
          const isTop = (i === 1 && isGrounding);
          const load = (i === 1 || !isGrounding) ? topLoad : backoffLoad;
          const rpe = (i === 1 || !isGrounding) ? topRpe : 8.0;
          setArray.push({
            label: isTop ? '🔥 Grounding Top Set (@9.0)' : (isGrounding ? `Back-off ${i - 1} (-10%)` : `Set ${i}`),
            targetLoad: meta.w ? load : 0,
            targetReps: meta.r ? rangeStr : 0,
            targetTime: isPlank ? 60 : 0,
            targetRpe: rpe,
            actualWeight: meta.w ? load : 0,
            actualReps: meta.r ? minRep : 0,
            actualTime: isPlank ? 60 : 0,
            actualRpe: rpe,
            done: false,
            lapRunning: false
          });
        }
        return enforceHardwareConstraints(setArray, exName, mods, adj);
      }

            // -----------------------------------------------------------------
      // DOUBLE PROGRESSION (Full Step-Loading, Rep Carry-Over & Wave Engine)
      // -----------------------------------------------------------------
      if (cleanScheme === 'Double Progression' || recipe.pattern === 'double_progression') {
        const baseRecipeRpe = roundRpe(Number(recipe.targetRpe) || 8.0);
        const targetRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseRecipeRpe + weekRpeBump, rpeCap));
        const fallbackLoad = calcLoad(adj, getPct(maxRep, targetRpe));
        const count = skipBackoffs ? 1 : baseWorkingSets;
        const stepLbs = Number(recipe.stepLbs || bpPool[cleanScheme]?.stepLbs) || 5;
        const dpMode = recipe.dpMode || bpPool[cleanScheme]?.dpMode || 'all';
        const backoffStep = Boolean(recipe.backoffStep || bpPool[cleanScheme]?.backoffStep);
        const deloadPct = Number(recipe.deloadPct || bpPool[cleanScheme]?.deloadPct) || 90;

        let workingLoad = fallbackLoad;
        let lastDoneSets = null;
        let didGraduate = false;
        let didStallReset = false;
        let fromPrevHistory = false;

        if (!opts.isPreview && exName) {
          const hist = getLiftHistory(exName, true, mods, true);
          const validSessions = (hist || []).filter(h => {
            const hSch = typeof normalizeSchemeName === 'function' ? normalizeSchemeName(h.scheme || '') : String(h.scheme || '');
            const isDpHist = !hSch || hSch === cleanScheme || hSch === 'Double Progression' || bpPool[hSch]?.pattern === 'double_progression';
            return isDpHist && Array.isArray(h.sets) && h.sets.some(s => s && s.done && (meta.w ? Number(s.actualWeight) > 0 : Number(s.actualReps) > 0));
          });
          if (validSessions.length > 0) {
            const doneSets = validSessions[0].sets.filter(s => s && s.done);
            lastDoneSets = doneSets;
            if (meta.w) {
              fromPrevHistory = true;
              const prevTopWeight = Math.max(...doneSets.map(s => Number(s.actualWeight) || 0));

              if (dpMode === 'first') {
                didGraduate = (Number(doneSets[0]?.actualReps) || 0) >= maxRep;
              } else {
                didGraduate = doneSets.length > 0 && doneSets.every(s => (Number(s.actualReps) || 0) >= maxRep);
              }

              if (didGraduate) {
                workingLoad = prevTopWeight + stepLbs;
              } else if (deloadPct < 100 && validSessions.length >= 2) {
                const prev2Sets = validSessions[1].sets.filter(s => s && s.done);
                const prev2TopW = Math.max(...prev2Sets.map(s => Number(s.actualWeight) || 0));
                const reps1 = doneSets.reduce((acc, s) => acc + (Number(s.actualReps) || 0), 0);
                const reps2 = prev2Sets.reduce((acc, s) => acc + (Number(s.actualReps) || 0), 0);
                const avgRpe1 = doneSets.reduce((acc, s) => acc + (Number(s.actualRpe) || 8), 0) / Math.max(1, doneSets.length);
                const avgRpe2 = prev2Sets.reduce((acc, s) => acc + (Number(s.actualRpe) || 8), 0) / Math.max(1, prev2Sets.length);
                // Only trigger stall reset on comparable set counts and equal/higher effort (avoids false stalls on trimmed/lighter days)
                if (prevTopWeight === prev2TopW && doneSets.length >= prev2Sets.length && reps1 <= reps2 && avgRpe1 >= (avgRpe2 - 0.25)) {
                  workingLoad = roundLoad(prevTopWeight * (deloadPct / 100));
                  didStallReset = true;
                } else {
                  workingLoad = prevTopWeight;
                }
              } else {
                workingLoad = prevTopWeight;
              }
            }
          }
        }

        return Array.from({ length: count }, (_, idx) => {
          const isTop = (idx === 0 && isGrounding);
          let setLoad = workingLoad;
          let carryRep = minRep;
          let hasBumpedTarget = false;

          if (lastDoneSets && lastDoneSets[idx] && !didGraduate && !didStallReset) {
            const prevSetR = Number(lastDoneSets[idx].actualReps) || 0;
            if (!meta.w) {
              // Bodyweight Double Progression: bump each set +1 rep from previous session without weight reset
              if (prevSetR > 0) {
                carryRep = prevSetR + 1;
                hasBumpedTarget = true;
              }
            } else {
              const prevSetW = Number(lastDoneSets[idx].actualWeight) || workingLoad;
              if (dpMode === 'independent' && prevSetR >= maxRep) {
                setLoad = prevSetW + stepLbs;
                carryRep = minRep;
              } else {
                if (dpMode === 'independent') setLoad = prevSetW;
                if (prevSetR > 0) {
                  carryRep = Math.min(maxRep, Math.max(minRep, prevSetR + 1));
                  hasBumpedTarget = true;
                }
              }
            }
          }

          if (meta.w) {
            if (idx > 0 && backoffStep) {
              setLoad = Math.max(0, setLoad - (idx * stepLbs));
            } else if (idx > 0 && isGrounding) {
              setLoad = roundLoad(setLoad * 0.90);
            }
          }

          const cleanLoad = roundLoad(setLoad);
          const rpe = (idx > 0 && isGrounding) ? 8.0 : targetRpe;

          return {
            label: isTop ? '🔥 Grounding Step (@9.0)' : (isGrounding ? `Back-off ${idx} (-10%)` : (opts.isPreview ? `Set ${idx + 1} (+${stepLbs}lb step)` : `Set ${idx + 1}`)),
            targetLoad: meta.w ? cleanLoad : 0,
            targetReps: hasBumpedTarget ? String(carryRep) : rangeStr,
            targetTime: 0,
            targetRpe: rpe,
            actualWeight: meta.w ? cleanLoad : 0,
            actualReps: meta.r ? carryRep : 0,
            actualTime: 0,
            actualRpe: rpe,
            alreadyPerHand: Boolean(meta.w && fromPrevHistory),
            done: false,
            lapRunning: false
          };
        });
      }

      // ----------------------------------------------------------------------
      // 3. MYO-REPS (Rest-Pause Density Clusters)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Myo-reps') {
        const actReps = isFixedRep ? minRep : maxRep;
        const actRpe = isGrounding ? 9.5 : roundRpe(Number(recipe.actRpe) || 9.0);
        const actLoad = calcLoad(adj, getPct(actReps, actRpe));
        const miniReps = Math.max(3, Math.round(actReps * 0.3));
        const restSec = Number(recipe.intraRestSec) || 15;

        setArray.push({
          label: isGrounding ? '🔥 Grounding Activation (@9.5)' : 'Activation Set',
          targetLoad: meta.w ? actLoad : 0,
          targetReps: actReps,
          targetTime: 0,
          targetRpe: actRpe,
          actualWeight: meta.w ? actLoad : 0,
          actualReps: actReps,
          actualTime: 0,
          actualRpe: actRpe,
          done: false,
          lapRunning: false
        });

        if (!skipBackoffs) {
          const miniCount = phase === 'Deload' ? 2 : (Number(recipe.miniSets) || (lifterType === 'Enhanced' ? 5 : 4));
          const miniRpe = roundRpe(Number(recipe.miniRpe) || 9.5);
          for (let i = 1; i <= miniCount; i++) {
            setArray.push({
              label: `Myo Mini ${i}`,
              targetLoad: meta.w ? actLoad : 0,
              targetReps: miniReps,
              targetTime: restSec,
              targetRpe: miniRpe,
              actualWeight: meta.w ? actLoad : 0,
              actualReps: miniReps,
              actualTime: 0,
              actualRpe: miniRpe,
              done: false,
              lapRunning: false
            });
          }
        }
        return enforceHardwareConstraints(setArray, exName, mods, adj);
      }

      // ----------------------------------------------------------------------
      // 4. REST-PAUSE (Dogcrapp Style)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Rest-Pause (Dogcrapp)') {
        const actReps = isFixedRep ? minRep : Math.max(tier === 'Assistance' ? 10 : 6, baseReps);
        const actRpe = isGrounding ? 10.0 : roundRpe(Number(recipe.actRpe) || 9.5);
        const actLoad = calcLoad(adj, getPct(actReps, actRpe));
        const restSec = Number(recipe.intraRestSec) || 15;

        const rpSets = [
          { label: isGrounding ? '🔥 Grounding Activation (@10.0)' : 'Activation', targetLoad: meta.w ? actLoad : 0, targetReps: actReps, targetTime: 0, targetRpe: actRpe, actualWeight: meta.w ? actLoad : 0, actualReps: actReps, actualTime: 0, actualRpe: actRpe, done: false, lapRunning: false }
        ];

        if (!skipBackoffs) {
          const clusterRpe = roundRpe(Number(recipe.clusterRpe) || 10.0);
          const numClusters = Number(recipe.clusters) || 2;
          for (let c = 1; c <= numClusters; c++) {
            const cReps = Math.max(1, Math.round(actReps / (c + 1)));
            rpSets.push({
              label: `RP Cluster ${c}`,
              targetLoad: meta.w ? actLoad : 0,
              targetReps: cReps,
              targetTime: restSec,
              targetRpe: clusterRpe,
              actualWeight: meta.w ? actLoad : 0,
              actualReps: cReps,
              actualTime: 0,
              actualRpe: clusterRpe,
              done: false,
              lapRunning: false
            });
          }
        }
        return rpSets;
      }

      // ----------------------------------------------------------------------
      // 6. DENSITY BLOCK (EDT Clock Target Sets)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Density Block' || recipe.pattern === 'density_block') {
        const dLoadPct = Number(recipe.targetLoadPct) || 65;
        const penalty = Number(recipe.densityPenalty) || 1.0;
        let dLoad = calcLoad(adj, dLoadPct * penalty);
        const defaultReps = meta.r ? (isFixedRep ? minRep : (Number(recipe.reps) || (tier === 'Assistance' ? 10 : Math.max(4, baseReps)))) : 0;
        let count = skipBackoffs ? 1 : (Number(recipe.baseSets || recipe.setsCount) || 4);
        const intervalRest = Number(recipe.intraSetRest !== undefined ? recipe.intraSetRest : (recipe.restSeconds || 45));
        const baseRpe = roundRpe(Number(recipe.targetRpe) || 8.0);
        const repGoal = Number(recipe.repGoal || bpPool[cleanScheme]?.repGoal) || 35;

        let repList = Array.from({ length: count }, () => defaultReps);
        let prevTotalReps = 0;
        let graduated = false;
        let fromPrevDensityWeight = false;

        if (!opts.isPreview && exName && meta.r) {
          const hist = getLiftHistory(exName, true, mods, true);
          const lastDensity = (hist || []).find(h => {
            const hSch = typeof normalizeSchemeName === 'function' ? normalizeSchemeName(h.scheme || '') : String(h.scheme || '');
            const isDensHist = hSch === cleanScheme || hSch === 'Density Block' || hSch === 'Montana 7-Min Density' || bpPool[hSch]?.pattern === 'density_block';
            return isDensHist && Array.isArray(h.sets) && h.sets.some(s => s && s.done && Number(s.actualReps) > 0);
          });
          if (lastDensity) {
            const doneSets = lastDensity.sets.filter(s => s && s.done && Number(s.actualReps) > 0);
            if (doneSets.length > 0) {
              prevTotalReps = doneSets.reduce((sum, s) => sum + (Number(s.actualReps) || 0), 0);
              const prevWeight = Math.max(...doneSets.map(s => Number(s.actualWeight) || 0));
              const isCableMove = (Array.isArray(mods) && mods.includes('Cable')) || /\b(cable|pushdown|pull down|face pull)\b/i.test(exName);
              const loadStep = isCableMove ? 2.5 : roundingStep;

              if (prevTotalReps >= repGoal && prevWeight > 0) {
                dLoad = roundLoad(prevWeight + loadStep);
                graduated = true;
                fromPrevDensityWeight = true;
                count = skipBackoffs ? 1 : doneSets.length;
                repList = doneSets.map(s => Math.max(4, Math.round((Number(s.actualReps) || defaultReps) * 0.85)));
              } else {
                if (prevWeight > 0) { dLoad = prevWeight; fromPrevDensityWeight = true; }
                count = skipBackoffs ? 1 : doneSets.length;
                repList = doneSets.map((s, i) => (Number(s.actualReps) || defaultReps) + (i === 0 ? 1 : 0));
              }
            }
          }
        }

        return Array.from({ length: count }, (_, idx) => {
          const sRep = meta.r ? (repList[idx] || defaultReps) : 0;
          const sRpe = roundRpe(Math.min(10.0, baseRpe + (idx * 0.5)));
          return {
            label: graduated && idx === 0 ? `Density S1 (+Load)` : `Density S${idx + 1}`,
            targetLoad: meta.w ? dLoad : 0,
            targetReps: sRep,
            targetTime: intervalRest,
            targetRpe: sRpe,
            actualWeight: meta.w ? dLoad : 0,
            actualReps: sRep,
            actualTime: 0,
            actualRpe: sRpe,
            densityPrevReps: prevTotalReps,
            densityGoalReps: repGoal,
            alreadyPerHand: Boolean(meta.w && fromPrevDensityWeight),
            done: false,
            lapRunning: false
          };
        });
      }

      // ----------------------------------------------------------------------
      // 7. REP GOAL SYSTEM (Metabolic 50 - Calves, Core, Isolations)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Rep Goal System (Metabolic 50)') {
        const repLoad = calcLoad(adj, Number(recipe.targetLoadPct) || 58);
        const repTargets = Array.isArray(recipe.repTargets) ? recipe.repTargets : [15, 13, 12, 10];
        const targetsToRender = skipBackoffs ? [repTargets[0]] : repTargets;

        return targetsToRender.map((reps, idx) => ({
          label: (idx === 0 && isGrounding) ? `🔥 Grounding Goal S1 (${reps}r @9.0)` : `Goal S${idx + 1} (Target ~${reps})`,
          targetLoad: meta.w ? repLoad : 0,
          targetReps: reps,
          targetTime: 0,
          targetRpe: isGrounding && idx === 0 ? 9.0 : roundRpe(8.5 + (idx * 0.5)),
          actualWeight: meta.w ? repLoad : 0,
          actualReps: reps,
          actualTime: 0,
          actualRpe: isGrounding && idx === 0 ? 9.0 : roundRpe(8.5 + (idx * 0.5)),
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 8. REVERSE PYRAMID (RPT Curve - Dynamic Percentage Offsets)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Reverse Pyramid') {
        const totalSets = skipBackoffs ? 1 : Math.max(2, baseWorkingSets);
        const repAt = (idx) => (isFixedRep || totalSets === 1)
          ? minRep
          : clampRep(minRep + (idx / (totalSets - 1)) * (maxRep - minRep));
        const topReps = repAt(0);
        const baseRecipeRpe = roundRpe(Number(recipe.topRpe || recipe.targetRpe) || 8.5);
        const topRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseRecipeRpe + weekRpeBump, rpeCap));
        const topLoad = calcLoad(adj, getPct(topReps, topRpe));

        const drop1Pct = Number(recipe.drop1Pct) || 10;
        const drop2Pct = Number(recipe.drop2Pct) || 20;
        const drop3Pct = Number(recipe.drop3Pct) || 30;
        const drops = [0, drop1Pct, drop2Pct, drop3Pct];
        const rpes = [topRpe, 8.0, 8.5, 9.0];

        const sets = [];
        let prevLoad = topLoad;
        for (let i = 0; i < totalSets; i++) {
          const dropPct = drops[i] !== undefined ? drops[i] : (drop3Pct + ((i - 3) * 5));
          let setLoad = i === 0 ? topLoad : roundLoad(topLoad * (1 - (dropPct / 100)));
          if (i > 0 && setLoad >= prevLoad) setLoad = Math.max(0, prevLoad - roundingStep);
          prevLoad = setLoad;
          const setReps = repAt(i);
          const setRpe = roundRpe(rpes[i] !== undefined ? rpes[i] : 9.0);
          const label = i === 0
            ? (isGrounding ? '🔥 Grounding Top Set (@9.0)' : 'Top Effort')
            : (i >= 3 ? `Capacity (-${dropPct}%)` : `Backoff ${i} (-${dropPct}%)`);

          sets.push({
            label,
            targetLoad: meta.w ? setLoad : 0,
            targetReps: setReps,
            targetTime: 0,
            targetRpe: setRpe,
            actualWeight: meta.w ? setLoad : 0,
            actualReps: setReps,
            actualTime: 0,
            actualRpe: setRpe,
            done: false,
            lapRunning: false
          });
        }
        return sets;
      }

      // ----------------------------------------------------------------------
      // 9. TAPERED (Capacity Cascade)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Tapered') {
        const openerReps = minRep;
        const backReps = isFixedRep ? minRep : maxRep;
        const openerRpe = isGrounding ? 9.0 : roundRpe(Math.min((Number(recipe.openerRpe) || 8.5) + weekRpeBump, rpeCap));
        const openerLoad = calcLoad(adj, getPct(openerReps, openerRpe));

        const sets = [
          { label: isGrounding ? '🔥 Grounding Opener (@9.0)' : 'Opener Heavy', targetLoad: meta.w ? openerLoad : 0, targetReps: openerReps, targetTime: 0, targetRpe: openerRpe, actualWeight: meta.w ? openerLoad : 0, actualReps: openerReps, actualTime: 0, actualRpe: openerRpe, done: false, lapRunning: false }
        ];

        if (!skipBackoffs) {
          const backLoadPct = Number(recipe.backoffLoadPct) || 85;
          const backLoad = roundLoad(openerLoad * (backLoadPct / 100));
          const backRpe = roundRpe(Number(recipe.backoffRpe) || 8.0);
          sets.push(
            { label: 'Taper Capacity 1', targetLoad: meta.w ? backLoad : 0, targetReps: backReps, targetTime: 0, targetRpe: backRpe, actualWeight: meta.w ? backLoad : 0, actualReps: backReps, actualTime: 0, actualRpe: backRpe, done: false, lapRunning: false },
            { label: 'Taper Capacity 2', targetLoad: meta.w ? backLoad : 0, targetReps: backReps, targetTime: 0, targetRpe: roundRpe(backRpe + 0.5), actualWeight: meta.w ? backLoad : 0, actualReps: backReps, actualTime: 0, actualRpe: roundRpe(backRpe + 0.5), done: false, lapRunning: false }
          );
        }
        return sets;
      }

      // ----------------------------------------------------------------------
      // 10. ASCENDING PYRAMID
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Ascending Pyramid') {
        const peakReps = minRep;
        const basePeakRpe = Number(recipe.peakRpe || recipe.targetRpe) || 8.5;
        const peakRpe = isGrounding ? 9.0 : roundRpe(Math.min(basePeakRpe + weekRpeBump, rpeCap));
        const peakLoad = calcLoad(adj, getPct(peakReps, peakRpe));
        const rampStep = Number(recipe.rampStepPct) || 9;
        const rpeDelta = recipe.rpeStepDelta !== undefined ? Number(recipe.rpeStepDelta) : 0.5;
        const totalSets = skipBackoffs ? 1 : Math.max(2, baseWorkingSets);

        const pyrSets = [];
        for (let i = 0; i < totalSets; i++) {
          const stepsFromPeak = (totalSets - 1) - i;
          const isPeak = stepsFromPeak === 0;
          const setReps = (isFixedRep || totalSets === 1)
            ? minRep
            : clampRep(maxRep - (i / (totalSets - 1)) * (maxRep - minRep));
          const setRpe = isPeak ? peakRpe : roundRpe(Math.max(5.5, peakRpe - (stepsFromPeak * Math.max(0.5, rpeDelta))));
          let setLoad = isPeak ? peakLoad : roundLoad(peakLoad * (1 - ((rampStep * stepsFromPeak) / 100)));
          if (!isPeak && setLoad >= peakLoad) setLoad = Math.max(0, peakLoad - (roundingStep * stepsFromPeak));

          pyrSets.push({
            label: isPeak ? (isGrounding ? '🔥 Grounding Peak Set (@9.0)' : 'Peak Set') : `Ramp ${i + 1} (-${rampStep * stepsFromPeak}%)`,
            targetLoad: meta.w ? setLoad : 0,
            targetReps: setReps,
            targetTime: 0,
            targetRpe: setRpe,
            actualWeight: meta.w ? setLoad : 0,
            actualReps: setReps,
            actualTime: 0,
            actualRpe: setRpe,
            done: false,
            lapRunning: false
          });
        }
        return pyrSets;
      }

      // ----------------------------------------------------------------------
      // 11. VOLUME PYRAMID
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Volume Pyramid') {
        const apexReps = minRep;
        const basePyramidReps = isFixedRep ? minRep : maxRep;
        const midReps = isFixedRep ? minRep : clampRep((minRep + maxRep) / 2);

        const apexRpe = isGrounding ? 9.0 : roundRpe(Math.min((Number(recipe.apexRpe) || 8.5) + weekRpeBump, rpeCap));
        const midRpe = roundRpe(Number(recipe.midRpe) || 8.0);
        const baseRpe = roundRpe(Number(recipe.baseRpe) || 7.5);

        const apexLoad = calcLoad(adj, getPct(apexReps, apexRpe));
        const midLoad = calcLoad(adj, getPct(midReps, midRpe));
        const baseLoad = calcLoad(adj, getPct(basePyramidReps, baseRpe));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Apex Peak (@9.0)' : 'Apex Peak', targetLoad: meta.w ? apexLoad : 0, targetReps: apexReps, targetTime: 0, targetRpe: apexRpe, actualWeight: meta.w ? apexLoad : 0, actualReps: apexReps, actualTime: 0, actualRpe: apexRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: 'Ascent 1', targetLoad: meta.w ? baseLoad : 0, targetReps: basePyramidReps, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? baseLoad : 0, actualReps: basePyramidReps, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
          { label: 'Ascent 2', targetLoad: meta.w ? midLoad : 0, targetReps: midReps, targetTime: 0, targetRpe: midRpe, actualWeight: meta.w ? midLoad : 0, actualReps: midReps, actualTime: 0, actualRpe: midRpe, done: false, lapRunning: false },
          { label: isGrounding ? '🔥 Grounding Apex Peak (@9.0)' : 'Apex Peak', targetLoad: meta.w ? apexLoad : 0, targetReps: apexReps, targetTime: 0, targetRpe: apexRpe, actualWeight: meta.w ? apexLoad : 0, actualReps: apexReps, actualTime: 0, actualRpe: apexRpe, done: false, lapRunning: false },
          { label: 'Descent 1', targetLoad: meta.w ? midLoad : 0, targetReps: midReps, targetTime: 0, targetRpe: roundRpe(midRpe + 0.5), actualWeight: meta.w ? midLoad : 0, actualReps: midReps, actualTime: 0, actualRpe: roundRpe(midRpe + 0.5), done: false, lapRunning: false },
          { label: 'Descent 2', targetLoad: meta.w ? baseLoad : 0, targetReps: basePyramidReps, targetTime: 0, targetRpe: 9.0, actualWeight: meta.w ? baseLoad : 0, actualReps: basePyramidReps, actualTime: 0, actualRpe: 9.0, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 12. FORCE/METABOLIC INTERLEAVE
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Force/Metabolic Interleave') {
        const forceReps = minRep;
        const forceRpe = isGrounding ? 9.0 : roundRpe(Number(recipe.forceRpe) || 8.5);
        const metaRpe = roundRpe(Number(recipe.metaRpe) || 8.5);
        const metaReps = isFixedRep ? minRep : maxRep;

        const forceLoad = calcLoad(adj, getPct(forceReps, forceRpe));
        const metaLoad = calcLoad(adj, getPct(metaReps, metaRpe));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Force (@9.0)' : `Force (${forceReps}r)`, targetLoad: meta.w ? forceLoad : 0, targetReps: forceReps, targetTime: 0, targetRpe: forceRpe, actualWeight: meta.w ? forceLoad : 0, actualReps: forceReps, actualTime: 0, actualRpe: forceRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: isGrounding ? '🔥 Grounding Force (@9.0)' : `Force (${forceReps}r)`, targetLoad: meta.w ? forceLoad : 0, targetReps: forceReps, targetTime: 0, targetRpe: forceRpe, actualWeight: meta.w ? forceLoad : 0, actualReps: forceReps, actualTime: 0, actualRpe: forceRpe, done: false, lapRunning: false },
          { label: `Metabolic (${metaReps}r)`, targetLoad: meta.w ? metaLoad : 0, targetReps: metaReps, targetTime: 0, targetRpe: metaRpe, actualWeight: meta.w ? metaLoad : 0, actualReps: metaReps, actualTime: 0, actualRpe: metaRpe, done: false, lapRunning: false },
          { label: `Force (${forceReps}r)`, targetLoad: meta.w ? forceLoad : 0, targetReps: forceReps, targetTime: 0, targetRpe: forceRpe, actualWeight: meta.w ? forceLoad : 0, actualReps: forceReps, actualTime: 0, actualRpe: forceRpe, done: false, lapRunning: false },
          { label: `Metabolic (${metaReps}r)`, targetLoad: meta.w ? metaLoad : 0, targetReps: metaReps, targetTime: 0, targetRpe: 9.0, actualWeight: meta.w ? metaLoad : 0, actualReps: metaReps, actualTime: 0, actualRpe: 9.0, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 13. DROP SET
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Drop Set') {
        const topReps = baseReps;
        const baseWorkRpe = Number(resolvedBp.targetRpe || recipe.workRpe || recipe.targetRpe) || 8.0;
        const workRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseWorkRpe + weekRpeBump, rpeCap));
        const topLoad = calcLoad(adj, getPct(topReps, workRpe));

        const drop1Pct = resolveDropPct(20);
        const drop2Pct = Number(resolvedBp.drop2Pct || recipe.drop2Pct) || 40;
        const drop1Load = roundLoad(topLoad * (1 - (drop1Pct / 100)));
        const drop2Load = roundLoad(topLoad * (1 - (drop2Pct / 100)));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Lead (@9.0)' : 'Work Set', targetLoad: meta.w ? topLoad : 0, targetReps: rangeStr, targetTime: 0, targetRpe: workRpe, actualWeight: meta.w ? topLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: workRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: isGrounding ? '🔥 Grounding Lead (@9.0)' : 'Work Set', targetLoad: meta.w ? topLoad : 0, targetReps: rangeStr, targetTime: 0, targetRpe: workRpe, actualWeight: meta.w ? topLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: workRpe, done: false, lapRunning: false },
          { label: 'Drop Lead', targetLoad: meta.w ? topLoad : 0, targetReps: rangeStr, targetTime: 0, targetRpe: roundRpe(Math.min(9.5, rpeCap)), actualWeight: meta.w ? topLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: roundRpe(Math.min(9.5, rpeCap)), done: false, lapRunning: false },
          { label: `Strip 1 (-${drop1Pct}%)`, targetLoad: meta.w ? drop1Load : 0, targetReps: topReps, targetTime: 0, targetRpe: 10.0, actualWeight: meta.w ? drop1Load : 0, actualReps: topReps, actualTime: 0, actualRpe: 10.0, done: false, lapRunning: false },
          { label: `Strip 2 (-${drop2Pct}%)`, targetLoad: meta.w ? drop2Load : 0, targetReps: topReps, targetTime: 0, targetRpe: 10.0, actualWeight: meta.w ? drop2Load : 0, actualReps: topReps, actualTime: 0, actualRpe: 10.0, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 14. HYPERTROPHY CLUSTER
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Hypertrophy Cluster') {
        const clusterReps = isFixedRep ? minRep : (Number(recipe.clusterReps) || 6);
        const clusterLoad = calcLoad(adj, getPct(clusterReps, 8.0));
        const restSec = Number(recipe.intraRestSec) || 20;
        const count = skipBackoffs ? 1 : baseWorkingSets;

        return Array.from({ length: count }, (_, idx) => ({
          label: (idx === 0 && isGrounding) ? '🔥 Grounding Cluster (@9.0)' : `Cluster ${idx + 1}`,
          targetLoad: meta.w ? clusterLoad : 0,
          targetReps: clusterReps,
          targetTime: restSec,
          targetRpe: isGrounding && idx === 0 ? 9.0 : 8.0,
          actualWeight: meta.w ? clusterLoad : 0,
          actualReps: clusterReps,
          actualTime: 0,
          actualRpe: isGrounding && idx === 0 ? 9.0 : 8.0,
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 15. ASCENDING TRIPLET + LOAD DROP
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Ascending Triplet + Load Drop') {
        const tReps = isFixedRep ? minRep : (tier === 'Assistance' ? Math.max(8, baseReps) : Math.max(3, baseReps));
        const l7 = calcLoad(adj, getPct(tReps, 7.0));
        const l8 = calcLoad(adj, getPct(tReps, 8.0));
        const topRpe = isGrounding ? 9.5 : roundRpe(Math.min(Number(recipe.topRpe) || 9.0, rpeCap));
        const l9 = calcLoad(adj, getPct(tReps, topRpe));

        const dropPct = Number(recipe.dropPct) || 7;
        const dropLoad = roundLoad(l9 * (1 - (dropPct / 100)));

        const rtsSets = [
          { label: `${tReps}r @7.0`, targetLoad: meta.w ? l7 : 0, targetReps: tReps, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? l7 : 0, actualReps: tReps, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
          { label: `${tReps}r @8.0`, targetLoad: meta.w ? l8 : 0, targetReps: tReps, targetTime: 0, targetRpe: 8.0, actualWeight: meta.w ? l8 : 0, actualReps: tReps, actualTime: 0, actualRpe: 8.0, done: false, lapRunning: false },
          { label: isGrounding ? `🔥 Grounding Triplet (${tReps}r @9.5)` : `${tReps}r @${topRpe.toFixed(1)}`, targetLoad: meta.w ? l9 : 0, targetReps: tReps, targetTime: 0, targetRpe: topRpe, actualWeight: meta.w ? l9 : 0, actualReps: tReps, actualTime: 0, actualRpe: topRpe, done: false, lapRunning: false }
        ];

        if (!skipBackoffs && phase !== 'Deload') {
          rtsSets.push({ label: `Down Set (-${dropPct}%)`, targetLoad: meta.w ? dropLoad : 0, targetReps: tReps, targetTime: 0, targetRpe: 8.0, actualWeight: meta.w ? dropLoad : 0, actualReps: tReps, actualTime: 0, actualRpe: 8.0, done: false, lapRunning: false });
        }
        return rtsSets;
      }

      // ----------------------------------------------------------------------
      // 16. ASCENDING RPE LADDER (RPE 6.0/7.0/8.0 Ramp with Ramp Step % Support)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Ascending RPE Ladder') {
        const baseTopRpe = Number(resolvedBp.targetRpe || recipe.topRpe || recipe.targetRpe) || 8.0;
        const topRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseTopRpe + weekRpeBump, rpeCap));
        const stepDelta = (recipe.rpeStepDelta !== undefined && Number(recipe.rpeStepDelta) >= 0) ? Number(recipe.rpeStepDelta) : 1.0;
        const rampStepPct = Number(recipe.rampStepPct !== undefined ? recipe.rampStepPct : (recipe.loadRampPct !== undefined ? recipe.loadRampPct : 6));
        const totalSets = skipBackoffs ? 1 : Math.max(2, baseWorkingSets);
        const ladderReps = baseReps;
        const topLoad = calcLoad(adj, getPct(ladderReps, topRpe));

        const ladderSets = [];
        for (let i = 0; i < totalSets; i++) {
          const stepsFromTop = (totalSets - 1) - i;
          const isTop = stepsFromTop === 0;
          const setRpe = isTop ? topRpe : roundRpe(Math.max(5.5, topRpe - (stepsFromTop * stepDelta)));
          let setLoad = isTop
            ? topLoad
            : (rampStepPct > 0
                ? roundLoad(topLoad * Math.max(0.25, 1 - ((stepsFromTop * rampStepPct) / 100)))
                : calcLoad(adj, getPct(ladderReps, setRpe)));
          if (!isTop && rampStepPct > 0 && setLoad >= topLoad) {
            setLoad = Math.max(0, topLoad - (roundingStep * stepsFromTop));
          }
          const rpeLbl = setRpe <= 5.5 ? '<6.0' : setRpe.toFixed(1);

          ladderSets.push({
            label: (isTop && isGrounding)
              ? `🔥 Grounding Ladder (${ladderReps}r @9.0)`
              : (isTop ? `Top Set (${ladderReps}r @${rpeLbl})` : `Ramp ${i + 1} (-${Math.round(stepsFromTop * rampStepPct)}% • @${rpeLbl})`),
            targetLoad: meta.w ? setLoad : 0,
            targetReps: ladderReps,
            targetTime: 0,
            targetRpe: setRpe,
            actualWeight: meta.w ? setLoad : 0,
            actualReps: ladderReps,
            actualTime: 0,
            actualRpe: setRpe,
            done: false,
            lapRunning: false
          });
        }
        return ladderSets;
      }

      // ----------------------------------------------------------------------
      // 17. TOP SET + BACK-OFF
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Top Set + Back-off') {
        const topReps = baseReps;
        const backReps = baseReps;
        const baseRecipeRpe = roundRpe(Number(resolvedBp.targetRpe || recipe.topRpe || recipe.targetRpe) || 8.5);
        const topRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseRecipeRpe + weekRpeBump, rpeCap));
        const backRpe = roundRpe(Math.min((Number(recipe.backoffRpe) || Math.max(6.5, topRpe - 0.5)) + (recipe.backoffRpe ? weekRpeBump : 0), rpeCap));
        
        const top = calcLoad(adj, getPct(topReps, topRpe));
        const dropPct = resolveDropPct(10);
        const back = roundLoad(top * (1 - (dropPct / 100)));
        const topCount = Math.max(1, Math.min(4, Number(resolvedBp.topSetCount || recipe.topSetCount) || 1));

        for (let t = 1; t <= topCount; t++) {
          setArray.push({ 
            label: (t === 1 && isGrounding) ? '🔥 Grounding Top Set (@9.0)' : (topCount > 1 ? `Top Set ${t}` : 'Top Set'), 
            targetLoad: meta.w ? top : 0, 
            targetReps: topReps, 
            targetTime: 0, 
            targetRpe: topRpe, 
            actualWeight: meta.w ? top : 0, 
            actualReps: topReps, 
            actualTime: 0, 
            actualRpe: topRpe, 
            done: false, 
            lapRunning: false 
          });
        }

        if (!skipBackoffs) {
          const numBack = Number(recipe.backoffSets) || Math.max(1, baseWorkingSets - topCount + 1);
          for (let i = 1; i <= numBack; i++) {
            setArray.push({ 
              label: `Backoff ${i} (-${dropPct}%)`, 
              targetLoad: meta.w ? back : 0, 
              targetReps: backReps, 
              targetTime: 0, 
              targetRpe: backRpe, 
              actualWeight: meta.w ? back : 0, 
              actualReps: backReps, 
              actualTime: 0, 
              actualRpe: backRpe, 
              done: false, 
              lapRunning: false 
            });
          }
        }
        return enforceHardwareConstraints(setArray, exName, mods, adj);
      }

      // ----------------------------------------------------------------------
      // 18. PRIMER SINGLE + % BACK-OFFS (1@8.0 + % Sets Across)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Primer Single + % Back-offs') {
        const singleRpe = isGrounding ? 9.0 : roundRpe(Number(resolvedBp.targetRpe || recipe.singleRpe || recipe.targetRpe) || 8.0);
        const singlePct = Number(recipe.singlePct) || getPct(1, singleRpe) || 92;
        const singleLoad = calcLoad(adj, isGrounding ? 95 : singlePct);
        const dropPct = resolveDropPct(12);
        const backoffLoad = roundLoad(singleLoad * (1 - (dropPct / 100)));

        const bbmSingleSets = [
          { 
            label: isGrounding ? '🔥 Grounding Single (1@9.0)' : `1@${singleRpe.toFixed(1)} Single`, 
            targetLoad: meta.w ? singleLoad : 0, 
            targetReps: 1, 
            targetTime: 0, 
            targetRpe: singleRpe, 
            actualWeight: meta.w ? singleLoad : 0, 
            actualReps: 1, 
            actualTime: 0, 
            actualRpe: singleRpe, 
            done: false, 
            lapRunning: false 
          }
        ];

        if (!skipBackoffs) {
          const numBackoffs = phase === 'Deload' ? 2 : (Number(recipe.backoffSets) || baseWorkingSets);
          for (let i = 1; i <= numBackoffs; i++) {
            bbmSingleSets.push({
              label: `Back-off ${i} (-${dropPct}%)`,
              targetLoad: meta.w ? backoffLoad : 0,
              targetReps: rangeStr,
              targetTime: 0,
              targetRpe: 8.0,
              actualWeight: meta.w ? backoffLoad : 0,
              actualReps: minRep,
              actualTime: 0,
              actualRpe: 8.0,
              done: false,
              lapRunning: false
            });
          }
        }
        return bbmSingleSets;
      }

      // ----------------------------------------------------------------------
      // 19. BENCHMARK + DENSITY BACK-OFF (30-60s Rest Waves)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Benchmark + Density Back-Off') {
        const benchReps = isFixedRep ? minRep : baseReps;
        const benchRpe = isGrounding ? 9.0 : roundRpe(Number(recipe.benchRpe) || 8.0);
        const benchLoad = calcLoad(adj, getPct(benchReps, benchRpe));

        const dropPct = Number(recipe.densityDropPct) || 14;
        const densityLoad = roundLoad(benchLoad * (1 - (dropPct / 100)));
        const densityReps = benchReps === 1 ? 2 : (benchReps === 2 ? 3 : 5);
        const restSec = Number(recipe.intraRestSec) || 45;

        const rtsBenchSets = [
          { 
            label: isGrounding ? `🔥 Grounding Benchmark (${benchReps}@9.0)` : `Benchmark (${benchReps}@${benchRpe.toFixed(1)})`, 
            targetLoad: meta.w ? benchLoad : 0, 
            targetReps: benchReps, 
            targetTime: 0, 
            targetRpe: benchRpe, 
            actualWeight: meta.w ? benchLoad : 0, 
            actualReps: benchReps, 
            actualTime: 0, 
            actualRpe: benchRpe, 
            done: false, 
            lapRunning: false 
          }
        ];

        if (!skipBackoffs) {
          const numDensitySets = phase === 'Deload' ? 3 : (Number(recipe.densitySets) || 6);
          for (let i = 1; i <= numDensitySets; i++) {
            rtsBenchSets.push({
              label: `Density ${i} (${restSec}s Rest)`,
              targetLoad: meta.w ? densityLoad : 0,
              targetReps: densityReps,
              targetTime: restSec,
              targetRpe: 7.0,
              actualWeight: meta.w ? densityLoad : 0,
              actualReps: densityReps,
              actualTime: 0,
              actualRpe: 7.0,
              done: false,
              lapRunning: false
            });
          }
        }
        return rtsBenchSets;
      }

      // ----------------------------------------------------------------------
      // 20. SUBMAXIMAL AMRAP CALIBRATION (10@9.0 Probe + 12@62% Volume)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Submaximal AMRAP Calibration') {
        const anchorReps = Number(recipe.anchorReps) || 10;
        const anchorRpe = isGrounding ? 9.5 : roundRpe(Number(recipe.anchorRpe) || 9.0);
        const anchorPct = Number(recipe.anchorPct) || 70;
        const amrapLoad = calcLoad(adj, anchorPct);

        const repeatReps = Number(recipe.repeatReps) || 12;
        const repeatRpe = roundRpe(Number(recipe.repeatRpe) || 7.5);
        const repeatPct = Number(recipe.repeatPct) || 62;
        const backVolumeLoad = calcLoad(adj, repeatPct);

        const amrapSets = [
          { 
            label: isGrounding ? `🔥 Grounding AMRAP Anchor (${anchorReps}r @9.5)` : `Anchor Probe (${anchorReps}r @${anchorRpe.toFixed(1)})`, 
            targetLoad: meta.w ? amrapLoad : 0, 
            targetReps: anchorReps, 
            targetTime: 0, 
            targetRpe: anchorRpe, 
            actualWeight: meta.w ? amrapLoad : 0, 
            actualReps: anchorReps, 
            actualTime: 0, 
            actualRpe: anchorRpe, 
            done: false, 
            lapRunning: false 
          }
        ];

        if (!skipBackoffs) {
          const numBack = phase === 'Deload' ? 2 : (Number(recipe.backoffSets) || (baseWorkingSets >= 4 ? 4 : 3));
          for (let i = 1; i <= numBack; i++) {
            amrapSets.push({
              label: `Repeat ${i} (${repeatReps}r @${repeatRpe.toFixed(1)})`,
              targetLoad: meta.w ? backVolumeLoad : 0,
              targetReps: repeatReps,
              targetTime: 0,
              targetRpe: repeatRpe,
              actualWeight: meta.w ? backVolumeLoad : 0,
              actualReps: repeatReps,
              actualTime: 0,
              actualRpe: repeatRpe,
              done: false,
              lapRunning: false
            });
          }
        }
        return amrapSets;
      }

      // ----------------------------------------------------------------------
      // 21. AUTOREGULATED FATIGUE STOP (Stop at RPE Threshold)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Autoregulated Fatigue Stop') {
        const stopRpe = roundRpe(Number(recipe.stopRpe) || 9.0);
        const targetRpe = roundRpe(Number(recipe.targetRpe) || 8.0);
        const stopLoad = calcLoad(adj, getPct(baseReps, targetRpe));
        const count = skipBackoffs ? 1 : baseWorkingSets;

        return Array.from({ length: count }, (_, idx) => {
          const isTop = (idx === 0 && isGrounding);
          const load = (idx === 0 || !isGrounding) ? stopLoad : roundLoad(stopLoad * 0.90);
          const rpe = (idx === 0 || !isGrounding) ? (isGrounding ? 9.0 : targetRpe) : 8.0;
          return {
            label: isTop ? '🔥 Grounding Stop Set (@9.0)' : (isGrounding ? `Back-off ${idx} (-10%)` : `Set ${idx + 1} (Stop @${stopRpe.toFixed(1)})`),
            targetLoad: meta.w ? load : 0,
            targetReps: rangeStr,
            targetTime: 0,
            targetRpe: rpe,
            actualWeight: meta.w ? load : 0,
            actualReps: minRep,
            actualTime: 0,
            actualRpe: rpe,
            done: false,
            lapRunning: false
          };
        });
      }

      // ----------------------------------------------------------------------
      // 22. DYNAMIC EFFORT (Speed Waves)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Dynamic Effort (Speed Waves)') {
        const baseSpeedPct = Number(recipe.basePct) || 65;
        const stepPct = Number(recipe.speedStepPct) || 2.5;
        const speedPct = baseSpeedPct + ((w - 1) * stepPct);
        const speedLoad = calcLoad(adj, speedPct);
        const speedReps = Number(recipe.reps) || 3;
        const setsCount = skipBackoffs ? 2 : (phase === 'Deload' ? 3 : (Number(recipe.setsCount) || (lifterType === 'Enhanced' ? 8 : 6)));

        return Array.from({ length: setsCount }, (_, idx) => ({
          label: `DE Set ${idx + 1}`,
          targetLoad: meta.w ? speedLoad : 0,
          targetReps: speedReps,
          targetTime: 0,
          targetRpe: 7.0,
          actualWeight: meta.w ? speedLoad : 0,
          actualReps: speedReps,
          actualTime: 0,
          actualRpe: 7.0,
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 23. INTRA-SET CLUSTER (4x[2+2+2])
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Intra-Set Cluster (4x[2+2+2])') {
  const clusterPct = Number(recipe.targetLoadPct !== undefined ? recipe.targetLoadPct : (recipe.loadPct || 75.0));
  const clusterLoad = calcLoad(adj, clusterPct);
        const restSec = Number(recipe.intraRestSec) || 15;
        const numClusters = skipBackoffs ? 1 : (phase === 'Deload' ? 2 : (Number(recipe.setsCount) || baseWorkingSets));

        return Array.from({ length: numClusters }, (_, idx) => ({
          label: (idx === 0 && isGrounding) ? '🔥 Grounding Cluster [2+2+2] (@9.0)' : `Cluster [2+2+2] Set ${idx + 1}`,
          targetLoad: meta.w ? clusterLoad : 0,
          targetReps: 6,
          targetTime: restSec,
          targetRpe: isGrounding && idx === 0 ? 9.0 : roundRpe(Math.min(8.0 + weekRpeBump, rpeCap)),
          actualWeight: meta.w ? clusterLoad : 0,
          actualReps: 6,
          actualTime: 0,
          actualRpe: isGrounding && idx === 0 ? 9.0 : roundRpe(Math.min(8.0 + weekRpeBump, rpeCap)),
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 24. AUTOREGULATED FATIGUE DROP (-5%)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Autoregulated Fatigue Drop (-5%)') {
        const topReps = isFixedRep ? minRep : clampRep(baseReps - 2);
        const topRpe = isGrounding ? 9.0 : roundRpe(Number(recipe.topRpe) || 8.5);
        const topLoad = calcLoad(adj, getPct(topReps, topRpe));
        const dropPct = Number(recipe.dropPct) || 5;
        const dropLoad = roundLoad(topLoad * (1 - (dropPct / 100)));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Top Set (@9.0)' : `Top Set @${topRpe.toFixed(1)}`, targetLoad: meta.w ? topLoad : 0, targetReps: topReps, targetTime: 0, targetRpe: topRpe, actualWeight: meta.w ? topLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: topRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: isGrounding ? '🔥 Grounding Top Set (@9.0)' : `Top Set @${topRpe.toFixed(1)}`, targetLoad: meta.w ? topLoad : 0, targetReps: topReps, targetTime: 0, targetRpe: topRpe, actualWeight: meta.w ? topLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: topRpe, done: false, lapRunning: false },
          { label: `Drop 1 (-${dropPct}%)`, targetLoad: meta.w ? dropLoad : 0, targetReps: topReps, targetTime: 0, targetRpe: 8.0, actualWeight: meta.w ? dropLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: 8.0, done: false, lapRunning: false },
          { label: `Drop 2 (-${dropPct}%)`, targetLoad: meta.w ? dropLoad : 0, targetReps: topReps, targetTime: 0, targetRpe: 8.5, actualWeight: meta.w ? dropLoad : 0, actualReps: topReps, actualTime: 0, actualRpe: 8.5, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 25. PRESCRIPTION TABLE (Velocity Focus)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Prescription Table') {
        const pReps = isFixedRep ? minRep : clampRep(baseReps - 2);
        const pRpe = isGrounding ? 9.0 : roundRpe(Number(recipe.targetRpe) || 7.5);
        const pLoad = calcLoad(adj, getPct(pReps, pRpe));
        const count = skipBackoffs ? 1 : (Number(recipe.setsCount) || baseWorkingSets);

        return Array.from({ length: count }, (_, idx) => {
          const isTop = (idx === 0 && isGrounding);
          const load = (idx === 0 || !isGrounding) ? pLoad : roundLoad(pLoad * 0.90);
          const rpe = (idx === 0 || !isGrounding) ? pRpe : 7.0;
          return {
            label: isTop ? '🔥 Grounding Precision (@9.0)' : (isGrounding ? `Back-off ${idx} (-10%)` : `Precision ${idx + 1}`),
            targetLoad: meta.w ? load : 0,
            targetReps: pReps,
            targetTime: 0,
            targetRpe: rpe,
            actualWeight: meta.w ? load : 0,
            actualReps: pReps,
            actualTime: 0,
            actualRpe: rpe,
            done: false,
            lapRunning: false
          };
        });
      }

      // ----------------------------------------------------------------------
      // 26. WAVE LOADING
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Wave Loading') {
        const wBase = isFixedRep ? minRep : maxRep;
        const wTop = minRep;
        const wMid = isFixedRep ? minRep : clampRep((minRep + maxRep) / 2);

        const w1TopRpe = roundRpe(Number(recipe.wave1TopRpe) || 8.5);
        const w2TopRpe = isGrounding ? 9.5 : roundRpe(Number(recipe.wave2TopRpe) || 9.0);

        const w1_1 = calcLoad(adj, getPct(wBase, 7.5));
        const w1_2 = calcLoad(adj, getPct(wMid, 8.0));
        const w1_3 = calcLoad(adj, getPct(wTop, w1TopRpe));
        const w2_1 = calcLoad(adj, getPct(wBase, 8.0));
        const w2_2 = calcLoad(adj, getPct(wMid, 8.5));
        const w2_3 = calcLoad(adj, getPct(wTop, w2TopRpe));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? `🔥 Grounding Wave Peak (${wTop}r @${w2TopRpe.toFixed(1)})` : `Wave Peak (${wTop}r)`, targetLoad: meta.w ? w2_3 : 0, targetReps: wTop, targetTime: 0, targetRpe: w2TopRpe, actualWeight: meta.w ? w2_3 : 0, actualReps: wTop, actualTime: 0, actualRpe: w2TopRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: `Wave 1 (${wBase}r)`, targetLoad: meta.w ? w1_1 : 0, targetReps: wBase, targetTime: 0, targetRpe: 7.5, actualWeight: meta.w ? w1_1 : 0, actualReps: wBase, actualTime: 0, actualRpe: 7.5, done: false, lapRunning: false },
          { label: `Wave 1 (${wMid}r)`, targetLoad: meta.w ? w1_2 : 0, targetReps: wMid, targetTime: 0, targetRpe: 8.0, actualWeight: meta.w ? w1_2 : 0, actualReps: wMid, actualTime: 0, actualRpe: 8.0, done: false, lapRunning: false },
          { label: `Wave 1 (${wTop}r)`, targetLoad: meta.w ? w1_3 : 0, targetReps: wTop, targetTime: 0, targetRpe: w1TopRpe, actualWeight: meta.w ? w1_3 : 0, actualReps: wTop, actualTime: 0, actualRpe: w1TopRpe, done: false, lapRunning: false },
          { label: `Wave 2 (${wBase}r)`, targetLoad: meta.w ? w2_1 : 0, targetReps: wBase, targetTime: 0, targetRpe: 8.0, actualWeight: meta.w ? w2_1 : 0, actualReps: wBase, actualTime: 0, actualRpe: 8.0, done: false, lapRunning: false },
          { label: `Wave 2 (${wMid}r)`, targetLoad: meta.w ? w2_2 : 0, targetReps: wMid, targetTime: 0, targetRpe: 8.5, actualWeight: meta.w ? w2_2 : 0, actualReps: wMid, actualTime: 0, actualRpe: 8.5, done: false, lapRunning: false },
          { label: isGrounding ? `🔥 Grounding Wave Peak (${wTop}r @${w2TopRpe.toFixed(1)})` : `Wave 2 (${wTop}r)`, targetLoad: meta.w ? w2_3 : 0, targetReps: wTop, targetTime: 0, targetRpe: w2TopRpe, actualWeight: meta.w ? w2_3 : 0, actualReps: wTop, actualTime: 0, actualRpe: w2TopRpe, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 27. DOUBLE PYRAMID
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Double Pyramid') {
        const apexPeakReps = minRep;
        const basePyrReps = isFixedRep ? minRep : maxRep;
        const midPyrReps = isFixedRep ? minRep : clampRep((minRep + maxRep) / 2);
        const peakRpe = isGrounding ? 9.0 : roundRpe(Math.min((Number(recipe.peakRpe) || 8.5) + weekRpeBump, rpeCap));
        const peakLoad = calcLoad(adj, getPct(apexPeakReps, peakRpe));

        const midUpLoad = calcLoad(adj, getPct(midPyrReps, 7.5));
        const baseUpLoad = calcLoad(adj, getPct(basePyrReps, 7.0));
        const midDownLoad = calcLoad(adj, getPct(midPyrReps, 8.5));
        const baseDownLoad = calcLoad(adj, getPct(basePyrReps, 9.0));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Peak (@9.0)' : `Peak (${apexPeakReps}r)`, targetLoad: meta.w ? peakLoad : 0, targetReps: apexPeakReps, targetTime: 0, targetRpe: peakRpe, actualWeight: meta.w ? peakLoad : 0, actualReps: apexPeakReps, actualTime: 0, actualRpe: peakRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: `Base Up (${basePyrReps}r)`, targetLoad: meta.w ? baseUpLoad : 0, targetReps: basePyrReps, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? baseUpLoad : 0, actualReps: basePyrReps, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
          { label: `Mid Up (${midPyrReps}r)`, targetLoad: meta.w ? midUpLoad : 0, targetReps: midPyrReps, targetTime: 0, targetRpe: 7.5, actualWeight: meta.w ? midUpLoad : 0, actualReps: midPyrReps, actualTime: 0, actualRpe: 7.5, done: false, lapRunning: false },
          { label: isGrounding ? '🔥 Grounding Peak (@9.0)' : `Peak (${apexPeakReps}r)`, targetLoad: meta.w ? peakLoad : 0, targetReps: apexPeakReps, targetTime: 0, targetRpe: peakRpe, actualWeight: meta.w ? peakLoad : 0, actualReps: apexPeakReps, actualTime: 0, actualRpe: peakRpe, done: false, lapRunning: false },
          { label: `Mid Down (${midPyrReps}r)`, targetLoad: meta.w ? midDownLoad : 0, targetReps: midPyrReps, targetTime: 0, targetRpe: 8.5, actualWeight: meta.w ? midDownLoad : 0, actualReps: midPyrReps, actualTime: 0, actualRpe: 8.5, done: false, lapRunning: false },
          { label: `Base Down (${basePyrReps}r)`, targetLoad: meta.w ? baseDownLoad : 0, targetReps: basePyrReps, targetTime: 0, targetRpe: 9.0, actualWeight: meta.w ? baseDownLoad : 0, actualReps: basePyrReps, actualTime: 0, actualRpe: 9.0, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 28. SAWTOOTH
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Sawtooth') {
        const heavyReps = minRep;
        const repReps = isFixedRep ? minRep : maxRep;
        const heavyRpe = isGrounding ? 9.0 : roundRpe(Number(recipe.heavyRpe) || 8.5);
        const repRpe = roundRpe(Number(recipe.repRpe) || 8.0);

        const heavyLoad = calcLoad(adj, getPct(heavyReps, heavyRpe));
        const repLoad = calcLoad(adj, getPct(repReps, repRpe));

        if (skipBackoffs) {
          return [
            { label: isGrounding ? '🔥 Grounding Heavy Tooth (@9.0)' : `Sawtooth Heavy (${heavyReps}r)`, targetLoad: meta.w ? heavyLoad : 0, targetReps: heavyReps, targetTime: 0, targetRpe: heavyRpe, actualWeight: meta.w ? heavyLoad : 0, actualReps: heavyReps, actualTime: 0, actualRpe: heavyRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: `Sawtooth 1 (${repReps}r)`, targetLoad: meta.w ? repLoad : 0, targetReps: repReps, targetTime: 0, targetRpe: repRpe, actualWeight: meta.w ? repLoad : 0, actualReps: repReps, actualTime: 0, actualRpe: repRpe, done: false, lapRunning: false },
          { label: isGrounding ? '🔥 Grounding Heavy Tooth (@9.0)' : `Sawtooth 1 (${heavyReps}r)`, targetLoad: meta.w ? heavyLoad : 0, targetReps: heavyReps, targetTime: 0, targetRpe: heavyRpe, actualWeight: meta.w ? heavyLoad : 0, actualReps: heavyReps, actualTime: 0, actualRpe: heavyRpe, done: false, lapRunning: false },
          { label: `Sawtooth 2 (${repReps}r)`, targetLoad: meta.w ? repLoad : 0, targetReps: repReps, targetTime: 0, targetRpe: repRpe, actualWeight: meta.w ? repLoad : 0, actualReps: repReps, actualTime: 0, actualRpe: repRpe, done: false, lapRunning: false },
          { label: `Sawtooth 2 (${heavyReps}r)`, targetLoad: meta.w ? heavyLoad : 0, targetReps: heavyReps, targetTime: 0, targetRpe: heavyRpe, actualWeight: meta.w ? heavyLoad : 0, actualReps: heavyReps, actualTime: 0, actualRpe: heavyRpe, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 29. STRENGTH CLUSTER
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Strength Cluster') {
        const cPct = Number(resolvedBp.targetLoadPct || recipe.targetLoadPct || recipe.loadPct) || 88;
        const cLoad = calcLoad(adj, cPct);
        const restSec = Number(resolvedBp.intraSetRest !== undefined ? resolvedBp.intraSetRest : (recipe.intraSetRest !== undefined ? recipe.intraSetRest : recipe.intraRestSec)) || 30;
        const reps = isFixedRep ? minRep : (Number(recipe.reps) || 2);
        const count = skipBackoffs ? 1 : (Number(resolvedBp.baseSets || recipe.setsCount) || baseWorkingSets || 4);
        const clusterRpe = roundRpe(Math.min((Number(resolvedBp.targetRpe || recipe.targetRpe) || 8.5) + weekRpeBump, rpeCap));

        return Array.from({ length: count }, (_, idx) => ({
          label: (idx === 0 && isGrounding) ? `🔥 Grounding Heavy Cluster (${reps}r @9.0)` : `Heavy Cluster ${idx + 1}`,
          targetLoad: meta.w ? cLoad : 0,
          targetReps: reps,
          targetTime: restSec,
          targetRpe: isGrounding && idx === 0 ? 9.0 : clusterRpe,
          actualWeight: meta.w ? cLoad : 0,
          actualReps: reps,
          actualTime: 0,
          actualRpe: isGrounding && idx === 0 ? 9.0 : clusterRpe,
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 30. e1RM GROUNDING AMRAP
      // ----------------------------------------------------------------------
      if (cleanScheme === 'e1RM Grounding AMRAP') {
        const warmup1 = calcLoad(adj, Number(recipe.primer1Pct) || 65);
        const warmup2 = calcLoad(adj, Number(recipe.primer2Pct) || 75);
        const anchorRpe = roundRpe(Number(recipe.anchorRpe) || 9.5);
        const anchorLoad = calcLoad(adj, getPct(5, anchorRpe));

        if (skipBackoffs) {
          return [
            { label: '🔥 Anchor AMRAP (@9.5)', targetLoad: meta.w ? anchorLoad : 0, targetReps: 5, targetTime: 0, targetRpe: anchorRpe, actualWeight: meta.w ? anchorLoad : 0, actualReps: 5, actualTime: 0, actualRpe: anchorRpe, done: false, lapRunning: false }
          ];
        }

        return [
          { label: 'Primer 1', targetLoad: meta.w ? warmup1 : 0, targetReps: 5, targetTime: 0, targetRpe: 5.5, actualWeight: meta.w ? warmup1 : 0, actualReps: 5, actualTime: 0, actualRpe: 5.5, done: false, lapRunning: false },
          { label: 'Primer 2', targetLoad: meta.w ? warmup2 : 0, targetReps: 3, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? warmup2 : 0, actualReps: 3, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
          { label: '🔥 Anchor AMRAP (@9.5)', targetLoad: meta.w ? anchorLoad : 0, targetReps: 5, targetTime: 0, targetRpe: anchorRpe, actualWeight: meta.w ? anchorLoad : 0, actualReps: 5, actualTime: 0, actualRpe: anchorRpe, done: false, lapRunning: false }
        ];
      }

      // ----------------------------------------------------------------------
      // 30B. REPEAT TO RPE CAP (BBM Hypertrophy: Top Set @9 -> Repeats to @8)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Repeat to RPE Cap') {
        const topRpe = isGrounding ? 9.5 : roundRpe(Math.min(Number(recipe.topRpe) || 9.0, rpeCap));
        const capRpe = roundRpe(Math.min(Number(recipe.capRpe || recipe.fatigueStopRpe) || 8.0, rpeCap));
        const topLoad = calcLoad(adj, getPct(baseReps, topRpe));
        const count = skipBackoffs ? 1 : Math.max(2, baseWorkingSets);
        const repLow = Math.max(1, baseReps - 2);
        const repeatRepStr = isFixedRep ? `${minRep}` : `${repLow}-${baseReps}`;

        return Array.from({ length: count }, (_, idx) => {
          const isTop = idx === 0;
          const rpe = isTop ? topRpe : capRpe;
          return {
            label: isTop ? (isGrounding ? '🔥 Grounding Top (@9.5)' : `Top Set (@${topRpe.toFixed(1)})`) : `Repeat ${idx} (to @${capRpe.toFixed(1)})`,
            targetLoad: meta.w ? topLoad : 0,
            targetReps: isTop ? baseReps : repeatRepStr,
            targetTime: 0,
            targetRpe: rpe,
            actualWeight: meta.w ? topLoad : 0,
            actualReps: isTop ? baseReps : repLow,
            actualTime: 0,
            actualRpe: rpe,
            done: false,
            lapRunning: false
          };
        });
      }

      // ----------------------------------------------------------------------
      // 30C. INVERTED JUGGERNAUT (High-Velocity Submaximal Waves)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Inverted Juggernaut') {
        const isHeavierWave = ['Intensification', 'Strength', 'Realization / Peaking'].includes(phase);
        let ijSets = isHeavierWave ? 8 : 10;
        let ijReps = 5;
        let ijPct = isHeavierWave ? 65 : 60;
        let ijRest = isHeavierWave ? 75 : 60;

        if (w === 2) {
          ijReps = 3;
          ijPct = isHeavierWave ? 72.5 : 67.5;
          ijRest = 90;
        } else if (w >= 3) {
          const amapPct = isHeavierWave ? 80 : 75;
          const amapLoad = calcLoad(adj, amapPct);
          const p1 = calcLoad(adj, 55);
          const p2 = calcLoad(adj, 65);
          if (skipBackoffs) {
            return [{ label: `🔥 Realization AMAP (${amapPct}%)`, targetLoad: meta.w ? amapLoad : 0, targetReps: isHeavierWave ? '8+' : '10+', targetTime: 0, targetRpe: 9.5, actualWeight: meta.w ? amapLoad : 0, actualReps: isHeavierWave ? 8 : 10, actualTime: 0, actualRpe: 9.5, done: false, lapRunning: false }];
          }
          return [
            { label: 'Ramp 1 (55%)', targetLoad: meta.w ? p1 : 0, targetReps: 5, targetTime: 0, targetRpe: 6.0, actualWeight: meta.w ? p1 : 0, actualReps: 5, actualTime: 0, actualRpe: 6.0, done: false, lapRunning: false },
            { label: 'Ramp 2 (65%)', targetLoad: meta.w ? p2 : 0, targetReps: 3, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? p2 : 0, actualReps: 3, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
            { label: `🔥 Realization AMAP (${amapPct}%)`, targetLoad: meta.w ? amapLoad : 0, targetReps: isHeavierWave ? '8+' : '10+', targetTime: 0, targetRpe: 9.5, actualWeight: meta.w ? amapLoad : 0, actualReps: isHeavierWave ? 8 : 10, actualTime: 0, actualRpe: 9.5, done: false, lapRunning: false }
          ];
        }

        const ijLoad = calcLoad(adj, ijPct);
        const totalIjSets = skipBackoffs ? 2 : (phase === 'Deload' ? 4 : ijSets);
        return Array.from({ length: totalIjSets }, (_, idx) => ({
          label: `IJ Set ${idx + 1} (${ijPct}%)`,
          targetLoad: meta.w ? ijLoad : 0,
          targetReps: ijReps,
          targetTime: ijRest,
          targetRpe: 7.0,
          actualWeight: meta.w ? ijLoad : 0,
          actualReps: ijReps,
          actualTime: 0,
          actualRpe: 7.0,
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 30B. 5/3/1 WAVE VARIATIONS (FSL, 5s PRO + SSL, BORING BUT BIG)
      // ----------------------------------------------------------------------
      if (cleanScheme === '5/3/1 + FSL (First Set Last)' || cleanScheme === '5/3/1 5s PRO + SSL (Second Set Last)' || cleanScheme === '5/3/1 Boring But Big (BBB)') {
        const tmPct = Number(resolvedBp.targetLoadPct || recipe.targetLoadPct) || 90;
        const tm = adj * (tmPct / 100);
        const waveIdx = Math.max(0, Math.min(2, ((w - 1) % 3)));
        const is5sPro = cleanScheme === '5/3/1 5s PRO + SSL (Second Set Last)';
        const isBbb = cleanScheme === '5/3/1 Boring But Big (BBB)';

        const weekWaves = [
          { pcts: [65, 75, 85], reps: is5sPro ? [5, 5, 5] : [5, 5, '5+'], numReps: [5, 5, 5], rpes: [6.0, 7.0, is5sPro ? 7.5 : 8.5] },
          { pcts: [70, 80, 90], reps: is5sPro ? [5, 5, 5] : [3, 3, '3+'], numReps: [3, 3, 3], rpes: [6.5, 7.5, is5sPro ? 8.0 : 9.0] },
          { pcts: [75, 85, 95], reps: is5sPro ? [5, 5, 5] : [5, 3, '1+'], numReps: [5, 3, 1], rpes: [7.0, 8.0, is5sPro ? 8.5 : 9.0] }
        ];
        const curWave = weekWaves[waveIdx];
        const out = [];

        for (let i = 0; i < 3; i++) {
          const pct = curWave.pcts[i];
          const load = calcLoad(tm, pct);
          const repLbl = curWave.reps[i];
          const repNum = is5sPro ? 5 : curWave.numReps[i];
          const setRpe = (i === 2 && isGrounding) ? 9.0 : roundRpe(Math.min(curWave.rpes[i], rpeCap));
          out.push({
            label: (i === 2 && !is5sPro) ? `5/3/1 Top AMRAP (${pct}% TM)` : `5/3/1 Set ${i + 1} (${pct}% TM)`,
            targetLoad: meta.w ? load : 0,
            targetReps: repLbl,
            targetTime: 0,
            targetRpe: setRpe,
            actualWeight: meta.w ? load : 0,
            actualReps: repNum,
            actualTime: 0,
            actualRpe: setRpe,
            done: false,
            lapRunning: false
          });
        }

        if (!skipBackoffs && phase !== 'Deload') {
          if (isBbb) {
            const bbbPct = Number(resolvedBp.backoffLoadPct || recipe.backoffLoadPct) || 55;
            const bbbSets = Math.max(3, Math.min(5, Number(resolvedBp.backoffSets || recipe.backoffSets) || 5));
            const bbbLoad = calcLoad(tm, bbbPct);
            for (let b = 1; b <= bbbSets; b++) {
              out.push({
                label: `BBB ${b} (${bbbPct}% TM)`,
                targetLoad: meta.w ? bbbLoad : 0,
                targetReps: 10,
                targetTime: 0,
                targetRpe: 7.5,
                actualWeight: meta.w ? bbbLoad : 0,
                actualReps: 10,
                actualTime: 0,
                actualRpe: 7.5,
                done: false,
                lapRunning: false
              });
            }
          } else {
            const suppPct = is5sPro ? curWave.pcts[1] : curWave.pcts[0];
            const suppTag = is5sPro ? 'SSL' : 'FSL';
            const suppSets = Math.max(2, Math.min(5, Number(resolvedBp.backoffSets || recipe.backoffSets) || 3));
            const suppLoad = calcLoad(tm, suppPct);
            const suppRpe = is5sPro ? 7.5 : 6.5;
            for (let b = 1; b <= suppSets; b++) {
              out.push({
                label: `${suppTag} ${b} (${suppPct}% TM)`,
                targetLoad: meta.w ? suppLoad : 0,
                targetReps: 5,
                targetTime: 0,
                targetRpe: suppRpe,
                actualWeight: meta.w ? suppLoad : 0,
                actualReps: 5,
                actualTime: 0,
                actualRpe: suppRpe,
                done: false,
                lapRunning: false
              });
            }
          }
        }
        return out;
      }

      // ----------------------------------------------------------------------
      // 30C. CLASSIC JUGGERNAUT WAVE (5x10 -> 3x10 -> Ramp + 10+ AMRAP)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Classic Juggernaut Wave') {
        const isHeavierWave = ['Intensification', 'Strength', 'Powerbuilding', 'Realization / Peaking'].includes(phase);
        const waveReps = isHeavierWave ? 8 : 10;
        const weekMod = ((w - 1) % 3) + 1;

        if (weekMod === 3) {
          const amapPct = isHeavierWave ? 80 : 75;
          const p1 = calcLoad(adj, isHeavierWave ? 60 : 55);
          const p2 = calcLoad(adj, isHeavierWave ? 70 : 65);
          const amapLoad = calcLoad(adj, amapPct);
          if (skipBackoffs) {
            return [{
              label: `🔥 Juggernaut AMRAP (${amapPct}%)`,
              targetLoad: meta.w ? amapLoad : 0,
              targetReps: `${waveReps}+`,
              targetTime: 0,
              targetRpe: 9.0,
              actualWeight: meta.w ? amapLoad : 0,
              actualReps: waveReps,
              actualTime: 0,
              actualRpe: 9.0,
              done: false,
              lapRunning: false
            }];
          }
          return [
            { label: `Ramp 1 (${isHeavierWave ? 60 : 55}%)`, targetLoad: meta.w ? p1 : 0, targetReps: 5, targetTime: 0, targetRpe: 6.0, actualWeight: meta.w ? p1 : 0, actualReps: 5, actualTime: 0, actualRpe: 6.0, done: false, lapRunning: false },
            { label: `Ramp 2 (${isHeavierWave ? 70 : 65}%)`, targetLoad: meta.w ? p2 : 0, targetReps: 3, targetTime: 0, targetRpe: 7.0, actualWeight: meta.w ? p2 : 0, actualReps: 3, actualTime: 0, actualRpe: 7.0, done: false, lapRunning: false },
            { label: `🔥 Juggernaut AMRAP (${amapPct}%)`, targetLoad: meta.w ? amapLoad : 0, targetReps: `${waveReps}+`, targetTime: 0, targetRpe: 9.0, actualWeight: meta.w ? amapLoad : 0, actualReps: waveReps, actualTime: 0, actualRpe: 9.0, done: false, lapRunning: false }
          ];
        }

        const cjSets = weekMod === 1 ? 5 : 3;
        const cjPct = weekMod === 1 ? (isHeavierWave ? 65 : 60) : (isHeavierWave ? 72.5 : 67.5);
        const cjLoad = calcLoad(adj, cjPct);
        const totalSets = skipBackoffs ? 2 : (phase === 'Deload' ? 2 : cjSets);
        const cjRpe = weekMod === 1 ? 7.0 : 8.0;
        return Array.from({ length: totalSets }, (_, idx) => ({
          label: `Juggernaut W${weekMod} Set ${idx + 1} (${cjPct}%)`,
          targetLoad: meta.w ? cjLoad : 0,
          targetReps: waveReps,
          targetTime: 0,
          targetRpe: cjRpe,
          actualWeight: meta.w ? cjLoad : 0,
          actualReps: waveReps,
          actualTime: 0,
          actualRpe: cjRpe,
          done: false,
          lapRunning: false
        }));
      }

      // ----------------------------------------------------------------------
      // 30D. MEADOWS RAMP + INTENSIFIER (Mountain Dog)
      // ----------------------------------------------------------------------
      if (cleanScheme === 'Meadows Ramp + Intensifier') {
        const mdReps = baseReps;
        const baseTopRpe = Number(resolvedBp.targetRpe || recipe.topRpe || recipe.targetRpe) || 9.5;
        const topRpe = isGrounding ? 9.5 : roundRpe(Math.min(baseTopRpe + weekRpeBump, rpeCap));
        const rampStepPct = Number(resolvedBp.rampStepPct || recipe.rampStepPct) || 10;
        const dropPct = resolveDropPct(20);
        const topLoad = calcLoad(adj, getPct(mdReps, topRpe));
        const feederCount = skipBackoffs ? 1 : Math.max(2, Math.min(4, (baseWorkingSets || 5) - 2));

        const mdSets = [];
        for (let i = 0; i < feederCount; i++) {
          const stepsBack = feederCount - i;
          const feederLoad = roundLoad(topLoad * Math.max(0.45, 1 - ((stepsBack * rampStepPct) / 100)));
          const feederRpe = roundRpe(Math.max(5.5, topRpe - (stepsBack * 1.0)));
          mdSets.push({
            label: `Feeder ${i + 1} (-${Math.round(stepsBack * rampStepPct)}% • @${feederRpe.toFixed(1)})`,
            targetLoad: meta.w ? feederLoad : 0,
            targetReps: mdReps,
            targetTime: 0,
            targetRpe: feederRpe,
            actualWeight: meta.w ? feederLoad : 0,
            actualReps: mdReps,
            actualTime: 0,
            actualRpe: feederRpe,
            done: false,
            lapRunning: false
          });
        }

        mdSets.push({
          label: `Top Work Set (${mdReps}r @${topRpe.toFixed(1)})`,
          targetLoad: meta.w ? topLoad : 0,
          targetReps: mdReps,
          targetTime: 0,
          targetRpe: topRpe,
          actualWeight: meta.w ? topLoad : 0,
          actualReps: mdReps,
          actualTime: 0,
          actualRpe: topRpe,
          done: false,
          lapRunning: false
        });

        if (!skipBackoffs && phase !== 'Deload') {
          const dropLoad = roundLoad(topLoad * (1 - (dropPct / 100)));
          mdSets.push({
            label: `Intensifier Drop (-${dropPct}% • Stretch/Fail)`,
            targetLoad: meta.w ? dropLoad : 0,
            targetReps: mdReps,
            targetTime: 0,
            targetRpe: 10.0,
            actualWeight: meta.w ? dropLoad : 0,
            actualReps: mdReps,
            actualTime: 0,
            actualRpe: 10.0,
            done: false,
            lapRunning: false
          });
        }
        return mdSets;
      }

      // ----------------------------------------------------------------------
      // 31. INTENSITY MATCHED (Default / Custom Split Fallback)
      // ----------------------------------------------------------------------
      const baseRecipeRpe = roundRpe(Number(resolvedBp.targetRpe || recipe.targetRpe) || 8.0);
      const topRpe = isGrounding ? 9.0 : roundRpe(Math.min(baseRecipeRpe + weekRpeBump, rpeCap));
      const imLoad = calcLoad(adj, getPct(baseReps, topRpe));
      const backoffLoad = roundLoad(imLoad * 0.90);
      const count = skipBackoffs ? 1 : baseWorkingSets;

      return Array.from({ length: count }, (_, idx) => {
        const isTop = (idx === 0 && isGrounding);
        const load = (idx === 0 || !isGrounding) ? imLoad : backoffLoad;
        const rpe = (idx === 0 || !isGrounding) ? topRpe : 7.5;
        return {
          label: isTop ? '🔥 Grounding Match (@9.0)' : (isGrounding ? `Back-off ${idx} (-10%)` : `Match ${idx + 1}`),
          targetLoad: meta.w ? load : 0,
          targetReps: rangeStr,
          targetTime: 0,
          targetRpe: rpe,
          actualWeight: meta.w ? load : 0,
          actualReps: baseReps,
          actualTime: 0,
          actualRpe: rpe,
          done: false,
          lapRunning: false
        };
      });
    }
    function buildSets(scheme, e1rm, factor = 1.0, tier = 'Main', exName = '', mods = [], opts = {}) {
  const rawSets = _rawBuildSets(scheme, e1rm, factor, tier, exName, mods, opts);
  return enforceHardwareConstraints(rawSets, exName, mods, (Number(e1rm) || 135) * (Number(factor) || 1.0));
}


    window.apexCore.buildSets = buildSets;
    window.apexCore.getActiveBlock = getActiveBlock;
    window.buildSets = buildSets;
    window.getActiveBlock = getActiveBlock;
  } catch (err) {
    console.error("APEX Engine Part 2A initialization error:", err);
  }
})();
