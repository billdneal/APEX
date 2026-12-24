// ============================================================================
// APEX TRAINING ENGINE - RTS & HANLEY (HNFM / MONTANA METHOD) MODULE
// Load in index.html right after views.js: <script src="rts-hanley.js"></script>
// Features:
//   1. RTS Central vs. Peripheral Stress Index + Daily Stress Budget Tag
//   2. Hanley's Normalized Fatigue Metric (HNFM) + Target Zone Bands
//   3. RTS Fatigue Percents (Dynamic Back-Off Cap) Scheme & Auto-Cap Controller
//   4. Montana Method (H/P/S) 2-Week Rotation + 7-Min Density (+1 Rep) & Preset
//   5. Exposure-Based Emerging Strategies (ES) Tracking (E1, E2, E3...)
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  if (!window.apexCore || window._apexRtsHanleyLoaded) return;
  window._apexRtsHanleyLoaded = true;

  const roundRpe = (v) => {
    const num = Number(v);
    if (isNaN(num) || num < 5.0) return 5.5;
    return Math.round(Math.min(10.0, Math.max(5.0, num)) * 2) / 2;
  };
  const roundLoad = (v) => (typeof core.roundLoad === 'function' ? core.roundLoad(v) : Math.round(Number(v) / 5) * 5);
  const getPct = (r, rpe) => (typeof core.getPct === 'function' ? core.getPct(r, rpe) : Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10));
  const sanitizeModifiers = (m) => (typeof core.sanitizeModifiers === 'function' ? core.sanitizeModifiers(m) : (Array.isArray(m) ? m : []));
  const getVariantKey = (ex, m) => (typeof core.getVariantKey === 'function' ? core.getVariantKey(ex, m) : ex);
  const normalizeDateKey = (k) => (typeof core.normalizeDateKey === 'function' ? core.normalizeDateKey(k) : String(k || ''));
  const normalizeSchemeName = (s) => (typeof core.normalizeSchemeName === 'function' ? core.normalizeSchemeName(s) : String(s || ''));
  const persist = () => (typeof window.persist === 'function' ? window.persist() : null);
  const showToast = (msg) => (typeof core.showToast === 'function' ? core.showToast(msg) : console.log(msg));

  function parseNumericReps(val) {
    if (typeof val === 'number' && !isNaN(val)) return Math.max(1, val);
    const str = String(val || '').trim();
    if (!str) return 5;
    const nums = str.split(/[-–—+]/).map(s => Number(s.replace(/[^0-9.]/g, ''))).filter(n => !isNaN(n) && n > 0);
    if (!nums.length) return 5;
    if (str.includes('+')) return nums.reduce((a, b) => a + b, 0);
    return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
  }

  // ==========================================================================
  // 1. RTS CENTRAL vs. PERIPHERAL STRESS INDEX + DAILY STRESS BUDGET
  // ==========================================================================
  function computeSetRtsStress(reps, rpe, tier = 'Main', exName = '') {
    const r = Math.max(1, Math.min(30, parseNumericReps(reps)));
    const e = Math.max(5.0, Math.min(10.0, Number(rpe) || 7.5));
    // Effort multiplier anchored to RTS Stress Index table (RPE 5 -> 0.32, 7 -> 0.70, 8 -> 1.00, 9 -> 1.36, 10 -> 1.78)
    const effort = 0.32 + Math.pow(Math.max(0, (e - 5.0) / 5.0), 1.65) * 1.46;
    // Slight rep-duration modifier (higher reps accumulate slightly more peripheral disruption)
    const repMod = r <= 3 ? 0.94 : (r <= 6 ? 1.00 : (r <= 10 ? 1.04 : 1.08));
    const total = effort * repMod;

    // Central vs. Peripheral split driven by rep range + axial/tier loading
    const lower = String(exName || '').toLowerCase();
    const isHeavyAxial = tier === 'Main' || /\b(squat|deadlift|rdl|sldl|good morning|bench|military|press)\b/i.test(lower);
    const isIso = tier === 'Assistance' && !isHeavyAxial;

    let centralShare = 0.48;
    if (r <= 3) centralShare = 0.68;
    else if (r <= 5) centralShare = 0.58;
    else if (r <= 8) centralShare = 0.44;
    else if (r <= 12) centralShare = 0.32;
    else centralShare = 0.24;

    if (e >= 9.0) centralShare += 0.06;
    if (isHeavyAxial) centralShare += 0.08;
    if (isIso) centralShare -= 0.14;
    centralShare = Math.max(0.15, Math.min(0.82, centralShare));

    const central = total * centralShare;
    const peripheral = total * (1 - centralShare);
    return {
      total: Math.round(total * 100) / 100,
      central: Math.round(central * 100) / 100,
      peripheral: Math.round(peripheral * 100) / 100
    };
  }

  function computeExerciseRtsStress(exObj, useActualOnly = false) {
    if (!exObj || !Array.isArray(exObj.sets)) return { total: 0, central: 0, peripheral: 0, setCount: 0 };
    let total = 0, central = 0, peripheral = 0, setCount = 0;
    exObj.sets.forEach(s => {
      if (!s) return;
      if (useActualOnly && !s.done) return;
      const reps = s.done ? (s.actualReps || s.targetReps) : s.targetReps;
      const rpe = s.done ? (s.actualRpe || s.targetRpe || 7.5) : (s.targetRpe || 7.5);
      const st = computeSetRtsStress(reps, rpe, exObj.tier || 'Main', exObj.exercise || '');
      total += st.total;
      central += st.central;
      peripheral += st.peripheral;
      setCount++;
    });
    return {
      total: Math.round(total * 10) / 10,
      central: Math.round(central * 10) / 10,
      peripheral: Math.round(peripheral * 10) / 10,
      setCount
    };
  }

  function computeSessionRtsStress(exercises, useActualOnly = false) {
    let total = 0, central = 0, peripheral = 0;
    const perExercise = [];
    (exercises || []).forEach(ex => {
      const st = computeExerciseRtsStress(ex, useActualOnly);
      total += st.total;
      central += st.central;
      peripheral += st.peripheral;
      perExercise.push({ exercise: ex?.exercise || 'Lift', tier: ex?.tier || 'Main', ...st });
    });
    total = Math.round(total * 10) / 10;
    central = Math.round(central * 10) / 10;
    peripheral = Math.round(peripheral * 10) / 10;

    let budgetLabel = 'Moderate Stress';
    let budgetBadge = 'bg-blue-500/20 text-blue-300 border-blue-500/50';
    if (central >= 5.5 || total >= 12.0) {
      budgetLabel = 'High CNS Stress';
      budgetBadge = 'bg-rose-500/20 text-rose-300 border-rose-500/50';
    } else if (peripheral >= 7.5) {
      budgetLabel = 'High Peripheral';
      budgetBadge = 'bg-amber-500/20 text-amber-300 border-amber-500/50';
    } else if (central < 2.8 && total < 6.0) {
      budgetLabel = 'Low Stress';
      budgetBadge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
    }
    return { total, central, peripheral, budgetLabel, budgetBadge, perExercise };
  }

  // ==========================================================================
  // 2. HANLEY'S NORMALIZED FATIGUE METRIC (HNFM) + TARGET ZONES
  //    HNFM = sum( reps / (1 - %1RM)^2 )
  // ==========================================================================
  function getHnfmZone(score) {
    const val = Math.round(Number(score) || 0);
    if (val <= 0) return { label: 'N/A', badge: 'bg-slate-700/50 text-slate-400 border-slate-600/50', color: 'text-slate-400' };
    if (val < 350) return { label: 'Light / Power', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50', color: 'text-emerald-300' };
    if (val <= 550) return { label: 'Productive', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50', color: 'text-blue-300' };
    if (val <= 600) return { label: 'Heavy', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/50', color: 'text-amber-300' };
    return { label: 'High Fatigue', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/50', color: 'text-rose-300' };
  }

  function computeExerciseHnfm(exObj, dateKey = null, useActualOnly = false) {
    if (!exObj || !Array.isArray(exObj.sets) || !exObj.sets.length) {
      return { score: 0, zone: getHnfmZone(0) };
    }
    const cleanMods = sanitizeModifiers(exObj.modifiers || []);
    const baseAnchor = typeof core.getBaseAnchorE1rm === 'function'
      ? core.getBaseAnchorE1rm(exObj.exercise, cleanMods)
      : (state.anchorE1rms?.[getVariantKey(exObj.exercise, cleanMods)] || state.e1rms?.[exObj.exercise] || 135);
    const e1rm = Number(exObj.e1rm || baseAnchor) || 135;

    let sum = 0;
    exObj.sets.forEach(s => {
      if (!s) return;
      if (useActualOnly && !s.done) return;
      const reps = parseNumericReps(s.done ? (s.actualReps || s.targetReps) : s.targetReps);
      const rawW = Number(s.done ? (s.actualWeight || s.targetLoad) : s.targetLoad) || 0;
      const effW = (typeof core.getExerciseLoad === 'function' && rawW > 0)
        ? core.getExerciseLoad(exObj.exercise, rawW, dateKey, cleanMods)
        : rawW;

      let pctDec = 0;
      if (effW > 0 && e1rm > 0) {
        pctDec = effW / e1rm;
      } else {
        const rpe = Number(s.done ? (s.actualRpe || s.targetRpe || 7.5) : (s.targetRpe || 7.5));
        pctDec = getPct(reps, rpe) / 100;
      }
      // Clamp safely to [0.45, 0.94] so extreme singles don't blow up denominator
      pctDec = Math.max(0.45, Math.min(0.94, pctDec));
      sum += reps / Math.pow(1 - pctDec, 2);
    });
    const score = Math.round(sum);
    return { score, zone: getHnfmZone(score) };
  }

  function computeSessionHnfm(exercises, dateKey = null, useActualOnly = false) {
    const items = (exercises || []).map(ex => {
      const h = computeExerciseHnfm(ex, dateKey, useActualOnly);
      return {
        exercise: ex?.exercise || 'Lift',
        tier: ex?.tier || 'Main',
        score: h.score,
        zone: h.zone
      };
    }).filter(x => x.score > 0);

    const mains = items.filter(x => x.tier === 'Main');
    const focusList = mains.length ? mains : items;
    const peak = focusList.length ? Math.max(...focusList.map(x => x.score)) : 0;
    const avg = focusList.length ? Math.round(focusList.reduce((a, b) => a + b.score, 0) / focusList.length) : 0;
    return { peak, avg, zone: getHnfmZone(peak), items };
  }

  core.computeSetRtsStress = computeSetRtsStress;
  core.computeExerciseRtsStress = computeExerciseRtsStress;
  core.computeSessionRtsStress = computeSessionRtsStress;
  core.computeExerciseHnfm = computeExerciseHnfm;
  core.computeSessionHnfm = computeSessionHnfm;
  core.getHnfmZone = getHnfmZone;

  // ==========================================================================
  // 3. REGISTER SCHEMES: RTS Fatigue Percents, Montana Method (H/P/S),
  //    and Montana 7-Min Density (+1 Rep Auto-Progression)
  // ==========================================================================
  function ensureSchemeRegistered(list, name) {
    if (Array.isArray(list) && !list.includes(name)) list.push(name);
  }
  ensureSchemeRegistered(core.strengthSchemes, 'RTS Fatigue Percents');
  ensureSchemeRegistered(core.strengthSchemes, 'Montana Method (H/P/S)');
  ensureSchemeRegistered(core.hypertrophySchemes, 'Montana 7-Min Density');

  if (core.schemeDescriptions) {
    core.schemeDescriptions['RTS Fatigue Percents'] = 'Work up to a Top Set (e.g. @8.0–8.5), then drop load by your Fatigue % budget (4–9%) and repeat sets until RPE climbs back to the Top Set RPE.';
    core.schemeDescriptions['Montana Method (H/P/S)'] = 'Hanley 2-week rotation: Hypertrophy (7×5 @70% / 6×4 @75%), Power (crisp singles/doubles @80–85%), and Strength (5×3 @80% / 6×2 @82.5%) targeting optimal HNFM zones.';
    core.schemeDescriptions['Montana 7-Min Density'] = 'Hanley 7-minute timed density block at 65% e1RM with automatic +1 total rep progression from your last logged session.';
  }

  const newBlueprints = {
    'RTS Fatigue Percents': {
      name: 'RTS Fatigue Percents',
      category: 'Strength',
      pattern: 'load_drop',
      baseSets: 4,
      topSetCount: 1,
      reps: 5,
      targetRpe: 8.0,
      fatigueDropPct: 0.05,
      fatiguePct: 5,
      restSeconds: 180,
      sfrRating: 'Autoregulated Cap',
      instructions: 'Hit Top Set @8.0–8.5, drop by 4–9% Fatigue Budget, and repeat until RPE matches Top Set RPE.'
    },
    'Montana Method (H/P/S)': {
      name: 'Montana Method (H/P/S)',
      category: 'Strength',
      pattern: 'wave',
      baseSets: 5,
      reps: 5,
      targetRpe: 7.5,
      restSeconds: 120,
      sfrRating: 'High HNFM Efficiency',
      instructions: 'Auto-rotates Hypertrophy (70–75%), Power (80–85% crisp), and Strength (80–82.5%) across a 2-week wave.'
    },
    'Montana 7-Min Density': {
      name: 'Montana 7-Min Density',
      category: 'Hypertrophy',
      pattern: 'density_block',
      baseSets: 1,
      reps: 35,
      repGoal: 35,
      defaultMinutes: 7,
      targetLoadPct: 65,
      targetRpe: 8.0,
      intraSetRest: 30,
      restSeconds: 30,
      sfrRating: 'High Density',
      instructions: '7-minute timed density block at 65% e1RM. Automatically targets +1 total rep over last session.'
    }
  };

  if (window.DEFAULT_SCHEME_BLUEPRINTS) {
    Object.entries(newBlueprints).forEach(([k, v]) => {
      if (!window.DEFAULT_SCHEME_BLUEPRINTS[k]) window.DEFAULT_SCHEME_BLUEPRINTS[k] = v;
    });
  }
  if (state.schemeBlueprints) {
    Object.entries(newBlueprints).forEach(([k, v]) => {
      if (!state.schemeBlueprints[k]) state.schemeBlueprints[k] = JSON.parse(JSON.stringify(v));
    });
  }
  if (state.schemeRecipes) {
    if (!state.schemeRecipes['RTS Fatigue Percents']) {
      state.schemeRecipes['RTS Fatigue Percents'] = { setsCount: 4, topRpe: 8.0, backoffDropPct: 5, fatiguePct: 5 };
    }
    if (!state.schemeRecipes['Montana Method (H/P/S)']) {
      state.schemeRecipes['Montana Method (H/P/S)'] = { setsCount: 5, targetRpe: 7.5 };
    }
    if (!state.schemeRecipes['Montana 7-Min Density']) {
      state.schemeRecipes['Montana 7-Min Density'] = { defaultMinutes: 7, targetLoadPct: 65, repGoal: 35, intraRestSec: 30 };
    }
  }

  // Add Montana Method (H/P/S) to Program Presets
  if (Array.isArray(core.programPresets) && !core.programPresets.some(p => p && p.id === 'montana_hps')) {
    core.programPresets.push({
      id: 'montana_hps',
      name: 'Montana Method (H/P/S)',
      author: 'John Hanley',
      tagline: 'Hanley 2-Week Hypertrophy / Power / Strength Rotation + 7-Min Density',
      desc: 'Alternates low-fatigue Hypertrophy clusters (70–75%), crisp Power singles/doubles (80–85%), and Strength work (80–82.5%) paired with 7-minute density accessories.',
      macro: [
        { id: 9101, phase: 'DUP', weeks: 4, openEnded: true, progressionMode: 'load', rpeCap: 8.5, notes: 'Montana Method H/P/S 2-Week Wave (Open-Ended ES)' },
        { id: 9102, phase: 'Deload', weeks: 1, progressionMode: 'load', rpeCap: 6.5, notes: '1-Week Washout / Deload' }
      ],
      splits: {
        3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Deadlift & Pull Focus', 4: 'Rest & Recovery', 5: 'Bench & Upper Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
        4: { 1: 'Squat & Push Focus', 2: 'Bench & Upper Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Pull Focus', 5: 'Bench & Upper Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
      }
    });
  }

  // Helper: count prior exposures for a lift in dayLogs (for Montana H/P/S rotation & 7-Min Density +1 rep)
  function getLiftRecentExposureInfo(exName, mods = [], excludeDateKey = null) {
    const vKey = getVariantKey(exName, sanitizeModifiers(mods));
    const normExcl = excludeDateKey ? normalizeDateKey(excludeDateKey) : '';
    const dates = Object.keys(state.dayLogs || {}).sort();
    let count = 0;
    let lastDensityReps = 0;
    dates.forEach(dKey => {
      const nk = normalizeDateKey(dKey);
      if (normExcl && nk === normExcl) return;
      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !wk.done || !Array.isArray(wk.exercises)) return;
      wk.exercises.forEach(ex => {
        if (!ex) return;
        const k = getVariantKey(ex.exercise, sanitizeModifiers(ex.modifiers || []));
        if (k === vKey || ex.exercise === exName) {
          count++;
          if (Number(ex.densityReps) > 0) lastDensityReps = Number(ex.densityReps);
        }
      });
    });
    return { count, lastDensityReps };
  }

  // Wrap core.buildPhase4SchemeSets to handle the 3 new schemes cleanly
  const prevP4Builder = core.buildPhase4SchemeSets;
  core.buildPhase4SchemeSets = function(schemeName, e1rmVal, readyFactor = 1.0, tier = 'Main', exercise = 'Squat', mods = [], opts = {}) {
    const cleanScheme = normalizeSchemeName(schemeName);
    const e1 = Math.max(45, Number(e1rmVal) || 135) * (Number(readyFactor) || 1.0);
    const isBilat = typeof core.isBilateralDumbbell === 'function' ? core.isBilateralDumbbell(exercise, sanitizeModifiers(mods)) : false;
    const toDisplayLoad = (totalLbs) => roundLoad(isBilat ? (totalLbs / 2) : totalLbs);

    if (cleanScheme === 'RTS Fatigue Percents') {
      const bp = state.schemeBlueprints?.['RTS Fatigue Percents'] || newBlueprints['RTS Fatigue Percents'];
      const rec = state.schemeRecipes?.['RTS Fatigue Percents'] || {};
      const fatiguePct = Number(opts.fatiguePct || rec.fatiguePct || rec.backoffDropPct || Math.round((bp.fatigueDropPct || 0.05) * 100)) || 5;
      const topRpe = opts.isGrounding ? 9.0 : roundRpe(bp.targetRpe || rec.topRpe || 8.0);
      const reps = parseNumericReps(bp.reps || 5);
      const topPct = getPct(reps, topRpe);
      const topLoad = toDisplayLoad(e1 * (topPct / 100));
      const dropLoad = toDisplayLoad(e1 * (topPct / 100) * (1 - fatiguePct / 100));
      const numBackoffs = opts.skipBackoffs ? 0 : Math.max(1, (Number(bp.baseSets || rec.setsCount) || 4) - 1);

      const sets = [{
        label: `Top Set (@${topRpe.toFixed(1)})`,
        targetReps: reps,
        targetRpe: topRpe,
        targetLoad: topLoad,
        actualWeight: topLoad,
        actualReps: reps,
        actualRpe: topRpe,
        done: false
      }];
      for (let i = 1; i <= numBackoffs; i++) {
        const estRpe = roundRpe(Math.min(topRpe, Math.max(6.0, topRpe - 1.5 + (i - 1) * 0.5)));
        sets.push({
          label: `Fatigue -${fatiguePct}% #${i}`,
          targetReps: reps,
          targetRpe: estRpe,
          targetLoad: dropLoad,
          actualWeight: dropLoad,
          actualReps: reps,
          actualRpe: estRpe,
          done: false
        });
      }
      return sets;
    }

    if (cleanScheme === 'Montana Method (H/P/S)') {
      const exp = getLiftRecentExposureInfo(exercise, mods, opts.dateKey);
      const cyclePos = opts.isPreview ? ((Number(opts.week) || 1) - 1) % 3 : (exp.count % 3); // 0=H, 1=P, 2=S
      const isWeek2 = opts.isPreview ? ((Number(opts.week) || 1) % 2 === 0) : (Math.floor(exp.count / 3) % 2 === 1);

      if (cyclePos === 0) {
        // Hypertrophy Day: W1 7x5 @70% (90s) | W2 6x4 @75% (120s)
        const setCnt = isWeek2 ? 6 : 7;
        const repCnt = isWeek2 ? 4 : 5;
        const pct = isWeek2 ? 75 : 70;
        const load = toDisplayLoad(e1 * (pct / 100));
        return Array.from({ length: setCnt }, (_, i) => ({
          label: `Montana H (${pct}%) S${i + 1}`,
          targetReps: repCnt,
          targetRpe: isWeek2 ? 7.0 : 6.5,
          targetLoad: load,
          targetTime: isWeek2 ? 120 : 90,
          actualWeight: load,
          actualReps: repCnt,
          actualRpe: isWeek2 ? 7.0 : 6.5,
          done: false
        }));
      } else if (cyclePos === 1) {
        // Power Day: Crisp Singles + Doubles @ 80-85%
        const p1 = isWeek2 ? 82.5 : 80;
        const p2 = isWeek2 ? 85 : 82.5;
        const l1 = toDisplayLoad(e1 * (p1 / 100));
        const l2 = toDisplayLoad(e1 * (p2 / 100));
        return [
          { label: `Montana P Single (${p1}%)`, targetReps: 1, targetRpe: 6.5, targetLoad: l1, actualWeight: l1, actualReps: 1, actualRpe: 6.5, done: false },
          { label: `Montana P Single (${p2}%)`, targetReps: 1, targetRpe: 7.5, targetLoad: l2, actualWeight: l2, actualReps: 1, actualRpe: 7.5, done: false },
          ...[1, 2, 3].map(i => ({
            label: `Montana P Double (${p1}%) #${i}`,
            targetReps: 2,
            targetRpe: 7.0,
            targetLoad: l1,
            actualWeight: l1,
            actualReps: 2,
            actualRpe: 7.0,
            done: false
          }))
        ];
      } else {
        // Strength Day: W1 5x3 @80% | W2 6x2 @82.5%
        const setCnt = isWeek2 ? 6 : 5;
        const repCnt = isWeek2 ? 2 : 3;
        const pct = isWeek2 ? 82.5 : 80;
        const load = toDisplayLoad(e1 * (pct / 100));
        return Array.from({ length: setCnt }, (_, i) => ({
          label: `Montana S (${pct}%) S${i + 1}`,
          targetReps: repCnt,
          targetRpe: 7.5,
          targetLoad: load,
          actualWeight: load,
          actualReps: repCnt,
          actualRpe: 7.5,
          done: false
        }));
      }
    }

    if (cleanScheme === 'Montana 7-Min Density') {
      const bp = state.schemeBlueprints?.['Montana 7-Min Density'] || newBlueprints['Montana 7-Min Density'];
      const rec = state.schemeRecipes?.['Montana 7-Min Density'] || {};
      const pct = Number(bp.targetLoadPct || rec.targetLoadPct) || 65;
      const load = toDisplayLoad(e1 * (pct / 100));
      const exp = getLiftRecentExposureInfo(exercise, mods, opts.dateKey);
      const targetGoal = exp.lastDensityReps > 0 ? (exp.lastDensityReps + 1) : (Number(bp.repGoal || rec.repGoal) || 35);
      return [{
        label: `7-Min Density (Goal: ${targetGoal}r)`,
        targetReps: targetGoal,
        targetRpe: 8.0,
        targetLoad: load,
        targetTime: 420,
        actualWeight: load,
        actualReps: targetGoal,
        actualRpe: 8.0,
        done: false
      }];
    }

    if (typeof prevP4Builder === 'function') {
      return prevP4Builder.apply(this, arguments);
    }
    return null;
  };
  window.apexCore.buildPhase4SchemeSets = core.buildPhase4SchemeSets;

  // ==========================================================================
  // 3B. RECENCY-CAPPED WORKING ANCHORS (90-DAY CAP + 60-DAY DECAY)
  //     Decouples All-Time PRs from live working prescriptions
  // ==========================================================================
  function get90DayDiagnosticPeak(exName, cleanMods = []) {
    const vKey = getVariantKey(exName, sanitizeModifiers(cleanMods));
    const nonDiagSchemes = core.NON_DIAGNOSTIC_E1RM_SCHEMES || {};
    const now = Date.now();
    const cutoff90 = now - (90 * 86400000);
    let peak90 = 0;
    let latestEp = 0;

    Object.keys(state.dayLogs || {}).forEach(dKey => {
      const nk = normalizeDateKey(dKey);
      const parts = nk.split('-').map(Number);
      if (parts.length < 3) return;
      const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
      if (ep < cutoff90) return;

      const wk = state.dayLogs[dKey]?.workout;
      if (!wk || !wk.done || wk.isDeload || wk.isRecovery || wk.phase === 'Deload' || !Array.isArray(wk.exercises)) return;
      wk.exercises.forEach(exObj => {
        if (!exObj || !exObj.exercise) return;
        const k = getVariantKey(exObj.exercise, sanitizeModifiers(exObj.modifiers || []));
        if (k !== vKey) return;
        const sch = normalizeSchemeName(exObj.scheme || 'Straight Sets');
        if (nonDiagSchemes[sch] && sch !== 'Inverted Juggernaut') return;
        const minRpe = sch === 'Inverted Juggernaut' ? 8.5 : 7.0;

        (exObj.sets || []).forEach(s => {
          if (!s || !s.done || !s.actualReps || !s.actualRpe) return;
          const r = Number(s.actualReps) || 0;
          const rpe = roundRpe(s.actualRpe);
          if (r < 1 || r > 10 || rpe < minRpe) return;
          const e1 = typeof core.getUnifiedE1RM === 'function'
            ? core.getUnifiedE1RM(s.actualWeight, r, rpe, exObj.exercise, nk, sanitizeModifiers(exObj.modifiers || []))
            : 0;
          if (e1 > 0) {
            if (e1 > peak90) peak90 = e1;
            if (ep > latestEp) latestEp = ep;
          }
        });
      });
    });

    const daysSinceLast = latestEp > 0 ? Math.floor((now - latestEp) / 86400000) : 999;
    return { peak90, daysSinceLast };
  }

  core.getRecencyCappedAnchor = function(exName, cleanMods = []) {
    if (state.settings?.recencyCapAnchors === false) return 0;
    const { peak90, daysSinceLast } = get90DayDiagnosticPeak(exName, cleanMods);
    if (peak90 <= 0) return 0;
    // Gentle detraining buffer if unlogged for 60-90 days
    let decay = 1.0;
    if (daysSinceLast >= 75) decay = 0.95;
    else if (daysSinceLast >= 60) decay = 0.975;
    return roundLoad(peak90 * decay);
  };
  window.apexCore.getRecencyCappedAnchor = core.getRecencyCappedAnchor;

  // ==========================================================================
  // 4. RTS FATIGUE PERCENTS DYNAMIC BACK-OFF CAP CONTROLLER
  // ==========================================================================
  if (window.appActions) {
    window.appActions.setRtsFatiguePct = function(exIdx, pct) {
      const ex = state.activeWorkout?.[exIdx];
      if (!ex) return;
      const cleanPct = Math.max(3, Math.min(12, Number(pct) || 5));
      ex.rtsFatiguePct = cleanPct;
      const s0 = ex.sets?.[0];
      const baseLoad = Number(s0?.actualWeight || s0?.targetLoad) || 0;
      if (baseLoad > 0) {
        const dropLoad = roundLoad(baseLoad * (1 - cleanPct / 100));
        (ex.sets || []).forEach((s, idx) => {
          if (idx > 0 && s && !s.done) {
            s.targetLoad = dropLoad;
            s.actualWeight = dropLoad;
            s.label = `Fatigue -${cleanPct}% #${idx}`;
          }
        });
      }
      persist();
      showToast(`RTS Fatigue Budget set to -${cleanPct}%`);
      if (typeof window.render === 'function') window.render();
    };

    if (typeof window.appActions.logSet === 'function' && !window.appActions._rtsLogSetWrapped) {
      window.appActions._rtsLogSetWrapped = true;
      const origLogSet = window.appActions.logSet;
      window.appActions.logSet = function(exIdx, sIdx) {
        const res = origLogSet.apply(this, arguments);
        const ex = state.activeWorkout?.[exIdx];
        if (!ex) return res;

        // Priority #4: Data Schema Sanity Check (>12% jump over 90-day e1RM -> New PR or missing modifier?)
        const loggedSet = ex.sets?.[sIdx];
        if (loggedSet && loggedSet.done && Number(loggedSet.actualWeight) > 0 && Number(loggedSet.actualReps) >= 1 && Number(loggedSet.actualReps) <= 10) {
          const rpeVal = roundRpe(loggedSet.actualRpe || loggedSet.targetRpe || 7.5);
          if (rpeVal >= 7.0) {
            const cleanMods = sanitizeModifiers(ex.modifiers || []);
            const { peak90 } = get90DayDiagnosticPeak(ex.exercise, cleanMods);
            if (peak90 >= 45) {
              const nk = state.activeWorkoutDateKey || '';
              const impliedE1 = typeof core.getUnifiedE1RM === 'function'
                ? core.getUnifiedE1RM(loggedSet.actualWeight, Number(loggedSet.actualReps), rpeVal, ex.exercise, nk, cleanMods)
                : 0;
              const pctJump = ((impliedE1 - peak90) / peak90) * 100;
              if (pctJump > 12) {
                showToast(`⚠️ +${Math.round(pctJump)}% vs 90d e1RM (${impliedE1} vs ${peak90}) — New PR or missing modifier?`);
              }
            }
          }
        }

        if (normalizeSchemeName(ex.scheme) !== 'RTS Fatigue Percents') return res;

        const s0 = ex.sets?.[0];
        const curSet = ex.sets?.[sIdx];
        if (!s0 || !curSet || !curSet.done) return res;

        // If Set 1 was just logged, calibrate back-off loads off actual Set 1 weight
        if (sIdx === 0 && Number(s0.actualWeight) > 0) {
          const fPct = Number(ex.rtsFatiguePct || state.schemeRecipes?.['RTS Fatigue Percents']?.fatiguePct) || 5;
          const dropLoad = roundLoad(Number(s0.actualWeight) * (1 - fPct / 100));
          ex.sets.forEach((st, idx) => {
            if (idx > 0 && st && !st.done) {
              st.targetLoad = dropLoad;
              st.actualWeight = dropLoad;
            }
          });
          persist();
          if (typeof window.render === 'function') window.render();
          return res;
        }

        // For Back-off sets: compare logged RPE against Top Set RPE
        if (sIdx > 0) {
          const topRpe = roundRpe(s0.actualRpe || s0.targetRpe || 8.0);
          const curRpe = roundRpe(curSet.actualRpe || curSet.targetRpe || 7.0);
          if (curRpe >= topRpe) {
            ex.rtsCapReached = true;
            const beforeLen = ex.sets.length;
            ex.sets = ex.sets.filter((st, idx) => idx <= sIdx || (st && st.done));
            const trimmed = beforeLen - ex.sets.length;
            showToast(trimmed > 0
              ? `✓ RTS Fatigue Cap Hit (@${curRpe.toFixed(1)} ≥ @${topRpe.toFixed(1)}) — trimmed ${trimmed} open back-off${trimmed === 1 ? '' : 's'}`
              : `✓ RTS Fatigue Cap Hit (@${curRpe.toFixed(1)}) — stop here!`);
            persist();
            if (typeof window.render === 'function') window.render();
          } else {
            ex.rtsCapReached = false;
            const hasMoreOpen = ex.sets.some((st, idx) => idx > sIdx && st && !st.done);
            if (!hasMoreOpen && ex.sets.length < 8) {
              const fPct = Number(ex.rtsFatiguePct || 5);
              ex.sets.push({
                label: `Fatigue -${fPct}% #${ex.sets.length}`,
                targetReps: curSet.targetReps,
                targetRpe: roundRpe(Math.min(topRpe, curRpe + 0.5)),
                targetLoad: curSet.actualWeight || curSet.targetLoad,
                actualWeight: curSet.actualWeight || curSet.targetLoad,
                actualReps: curSet.actualReps || curSet.targetReps,
                actualRpe: roundRpe(Math.min(topRpe, curRpe + 0.5)),
                done: false
              });
              showToast(`Below RPE cap (@${curRpe.toFixed(1)} < @${topRpe.toFixed(1)}) — added Repeat #${ex.sets.length - 1}`);
              persist();
              if (typeof window.render === 'function') window.render();
            }
          }
        }
        return res;
      };
    }
  }

  // ==========================================================================
  // 5. EXPOSURE-BASED EMERGING STRATEGIES (ES) TRACKING (E1, E2, E3...)
  // ==========================================================================
  if (typeof core.computeEmergingStrategiesSummary === 'function' && !core._rtsExposureWrapped) {
    core._rtsExposureWrapped = true;
    const prevEs = core.computeEmergingStrategiesSummary;
    const wrappedEs = function() {
      const res = prevEs.apply(this, arguments);
      if (!res || !Array.isArray(res.lifts)) return res;

      const curBlk = state.mesocycle?.[state.activeBlockIdx];
      const startCutoff = curBlk?.blockStartDate || '';
      const nonDiagSchemes = core.NON_DIAGNOSTIC_E1RM_SCHEMES || {};
      const expMap = {}; // variant -> [{ date, peakE1 }]

      Object.keys(state.dayLogs || {}).sort().forEach(dKey => {
        const nk = normalizeDateKey(dKey);
        if (startCutoff && nk < startCutoff) return;
        const wk = state.dayLogs[dKey]?.workout;
        if (!wk || !wk.done || wk.isDeload || wk.isRecovery || !Array.isArray(wk.exercises)) return;
        wk.exercises.forEach(exObj => {
          if (!exObj || !exObj.exercise) return;
          const sch = normalizeSchemeName(exObj.scheme || 'Straight Sets');
          if (nonDiagSchemes[sch] && sch !== 'Inverted Juggernaut') return;
          const cleanMods = sanitizeModifiers(exObj.modifiers || []);
          const vKey = getVariantKey(exObj.exercise, cleanMods);
          let best = 0;
          (exObj.sets || []).forEach(s => {
            if (!s || !s.done) return;
            const r = Number(s.actualReps) || 0;
            const rpe = roundRpe(s.actualRpe);
            if (r < 1 || r > 10 || rpe < 7.0) return;
            const e1 = typeof core.getUnifiedE1RM === 'function'
              ? core.getUnifiedE1RM(s.actualWeight, r, rpe, exObj.exercise, nk, cleanMods)
              : 0;
            if (e1 > best) best = e1;
          });
          if (best > 0) {
            if (!expMap[vKey]) expMap[vKey] = [];
            expMap[vKey].push({ date: nk, e1: best });
          }
        });
      });

      res.lifts.forEach(l => {
        const list = expMap[l.variant] || [];
        if (list.length) {
          l.exposures = list.length;
          let pIdx = 0;
          list.forEach((pt, idx) => { if (pt.e1 >= list[pIdx].e1) pIdx = idx; });
          l.peakExposure = pIdx + 1;
        }
      });
      return res;
    };
    core.computeEmergingStrategiesSummary = wrappedEs;
    window.apexCore.computeEmergingStrategiesSummary = wrappedEs;
  }

  // ==========================================================================
  // 6. NON-INVASIVE HUD INJECTOR FOR STAGING, ACTIVE LOGGER & ANALYTICS
  // ==========================================================================
  function injectRtsHanleyHud() {
    try {
      const screen = state.screen;
      if (!['staging', 'logger', 'analytics'].includes(screen)) return;
      const mainEl = document.querySelector('#app main');
      if (!mainEl) return;

      const existing = document.getElementById('apex-rts-hanley-hud');
      if (existing) existing.remove();

      let exercises = null;
      let dateKey = null;
      let labelPrefix = 'Projected';
      let useActualOnly = false;

      if (screen === 'staging' && Array.isArray(state.stagedSlots) && state.stagedSlots.length) {
        exercises = state.stagedSlots;
        dateKey = typeof core.formatIsoDate === 'function' ? core.formatIsoDate(state.year, state.month, state.selectedDay) : null;
      } else if (screen === 'logger' && Array.isArray(state.activeWorkout) && state.activeWorkout.length) {
        exercises = state.activeWorkout;
        dateKey = state.activeWorkoutDateKey || null;
        const anyDone = exercises.some(e => (e.sets || []).some(s => s && s.done));
        labelPrefix = anyDone ? 'Live' : 'Projected';
        useActualOnly = false;
      } else if (screen === 'analytics') {
        // Compute rolling 7-day average session stress & HNFM from completed dayLogs
        const dates = Object.keys(state.dayLogs || {}).sort().reverse().slice(0, 14);
        const recentSessions = [];
        dates.forEach(dk => {
          const wk = state.dayLogs[dk]?.workout;
          if (wk && wk.done && Array.isArray(wk.exercises) && wk.exercises.length) {
            recentSessions.push({ dk, exs: wk.exercises });
          }
        });
        if (!recentSessions.length) return;
        const latest = recentSessions[0];
        const rts = computeSessionRtsStress(latest.exs, true);
        const hnfm = computeSessionHnfm(latest.exs, latest.dk, true);
        const card = document.createElement('div');
        card.id = 'apex-rts-hanley-hud';
        card.className = 'p-3 bg-card-sub rounded-2xl border border-sub font-mono text-[10px] space-y-1.5 shadow-sm';
        card.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <span class="text-accent font-bold uppercase">RTS Stress &amp; Hanley HNFM (Last Session: ${latest.dk})</span>
            <span class="px-2 py-0.5 rounded-lg border text-[9px] font-bold ${rts.budgetBadge}">${rts.budgetLabel}</span>
          </div>
          <div class="grid grid-cols-3 gap-2 pt-0.5">
            <div class="bg-input p-2 rounded-xl border border-sub/70 text-center">
              <div class="text-[8.5px] text-slate-400 uppercase">Central (CNS)</div>
              <div class="text-xs font-black text-rose-300">${rts.central}</div>
            </div>
            <div class="bg-input p-2 rounded-xl border border-sub/70 text-center">
              <div class="text-[8.5px] text-slate-400 uppercase">Peripheral</div>
              <div class="text-xs font-black text-blue-300">${rts.peripheral}</div>
            </div>
            <div class="bg-input p-2 rounded-xl border border-sub/70 text-center">
              <div class="text-[8.5px] text-slate-400 uppercase">Peak HNFM</div>
              <div class="text-xs font-black ${hnfm.zone.color}">${hnfm.peak} <span class="text-[8.5px] font-normal">(${hnfm.zone.label})</span></div>
            </div>
          </div>
        `;
        mainEl.insertBefore(card, mainEl.children[1] || mainEl.firstChild);
        return;
      }

      if (!exercises || !exercises.length) return;
      const rts = computeSessionRtsStress(exercises, useActualOnly);
      const hnfm = computeSessionHnfm(exercises, dateKey, useActualOnly);

      const rtsFatigueIndices = [];
      if (screen === 'logger') {
        exercises.forEach((ex, idx) => {
          if (normalizeSchemeName(ex?.scheme) === 'RTS Fatigue Percents') rtsFatigueIndices.push({ idx, ex });
        });
      }

      const isLoggerCollapsed = (screen === 'logger' && !state._loggerTelemetryOpen && rtsFatigueIndices.length === 0);
      const hud = document.createElement('div');
      hud.id = 'apex-rts-hanley-hud';
      hud.className = isLoggerCollapsed
        ? 'px-3 py-1.5 bg-card-sub rounded-xl border border-sub font-mono text-[10px] shadow-sm cursor-pointer'
        : 'p-2.5 bg-card-sub rounded-2xl border border-sub font-mono text-[10px] space-y-1.5 shadow-sm';
      if (isLoggerCollapsed) {
        hud.setAttribute('onclick', 'state._loggerTelemetryOpen = true; if (window.render) window.render();');
        hud.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="text-[9px] text-slate-400 font-bold uppercase">Telemetry</span>
              <span class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold ${rts.budgetBadge}">${rts.budgetLabel}</span>
              <span class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold ${hnfm.zone.badge}">HNFM ${hnfm.peak}</span>
            </div>
            <span class="text-[9px] text-slate-400 shrink-0">Expand ▾</span>
          </div>
        `;
      } else {
        hud.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5">
              <span class="text-[9.5px] text-accent font-bold uppercase">${labelPrefix} Stress &amp; HNFM</span>
              <span class="px-1.5 py-0.5 rounded-lg border text-[8.5px] font-bold ${rts.budgetBadge}">${rts.budgetLabel}</span>
            </div>
            <div class="flex items-center gap-2 text-[9.5px]">
              <span class="text-slate-400">CNS <b class="text-rose-300">${rts.central}</b></span>
              <span class="text-slate-400">Perip <b class="text-blue-300">${rts.peripheral}</b></span>
              <span class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold ${hnfm.zone.badge}">HNFM ${hnfm.peak} • ${hnfm.zone.label}</span>
              ${screen === 'logger' ? `<button type="button" onclick="state._loggerTelemetryOpen = false; if (window.render) window.render();" class="text-[9px] text-slate-400 hover:text-white ml-1">Hide ▴</button>` : ''}
            </div>
          </div>
          ${hnfm.items.length ? `
            <div class="flex flex-wrap gap-1 pt-0.5">
              ${hnfm.items.slice(0, 6).map(it => `
                <span class="px-1.5 py-0.5 rounded bg-input border border-sub/70 text-[8.5px] text-slate-300">
                  ${it.exercise}: <b class="${it.zone.color}">${it.score}</b>
                </span>
              `).join('')}
            </div>
          ` : ''}
          ${rtsFatigueIndices.length ? `
            <div class="pt-1 border-t border-sub/50 space-y-1">
              ${rtsFatigueIndices.map(({ idx, ex }) => {
                const curPct = Number(ex.rtsFatiguePct || 5);
                return `
                  <div class="flex flex-wrap items-center justify-between gap-1.5 text-[9px]">
                    <span class="text-slate-300 font-bold truncate">${ex.exercise} Fatigue % Budget:${ex.rtsCapReached ? ' <span class="text-emerald-400">✓ CAP HIT</span>' : ''}</span>
                    <div class="flex gap-1">
                      ${[4, 5, 6, 7, 8, 9].map(p => `
                        <button type="button" onclick="appActions.setRtsFatiguePct(${idx}, ${p})" class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold tactile ${curPct === p ? 'bg-blue-600 text-white border-blue-400' : 'bg-input text-slate-400 border-sub'}">-${p}%</button>
                      `).join('')}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        `;
      }
      mainEl.insertBefore(hud, mainEl.children[1] || mainEl.firstChild);
    } catch (e) {}
  }

  if (typeof window.render === 'function' && !window._rtsRenderWrapped) {
    window._rtsRenderWrapped = true;
    const origRender = window.render;
    window.render = function() {
      const out = origRender.apply(this, arguments);
      injectRtsHanleyHud();
      return out;
    };
    setTimeout(injectRtsHanleyHud, 80);
  }
})();
