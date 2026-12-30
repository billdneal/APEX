// ============================================================================
// APEX TRAINING ENGINE - MODULE 5: NUTRITION TRACKER & ADAPTIVE TDEE ENGINE
// Features: Meal-Grouped Diary, Serving Size × Qty Multiplier (Manual, USDA,
//           Saved Meals), Gemini AI Quick-Log, Open Food Facts Barcode Lookup,
//           Goal-Aware Auto-Macro Engine, & 21-Day Adaptive TDEE Calculator
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};

  const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

  function getTodayKey() {
    if (typeof core.getTodayDateString === 'function') return core.getTodayDateString();
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getSelectedDateKey() {
    if (state.nutritionDateKey) return state.nutritionDateKey;
    if (typeof core.formatIsoDate === 'function' && state.year && state.selectedDay) {
      return core.formatIsoDate(state.year, state.month, state.selectedDay);
    }
    return getTodayKey();
  }

  function toast(msg) {
    if (typeof core.showToast === 'function') core.showToast(msg);
    else if (typeof window.showToast === 'function') window.showToast(msg);
    else console.log('[APEX Nutrition]:', msg);
  }

  function saveAndSync() {
    if (typeof window.persist === 'function') window.persist();
    if (typeof window.queueCloudSync === 'function') window.queueCloudSync(1500);
    if (typeof window.render === 'function') window.render();
  }

  const NUTRITION_GOALS = {
    cut:      { label: 'Cut',       sub: '-400 kcal (~0.8 lb/wk)', kcalDelta: -400, pPerLb: 1.05, fPerLb: 0.32 },
    recomp:   { label: 'Recomp',    sub: '-150 kcal (Body Recomp)', kcalDelta: -150, pPerLb: 1.00, fPerLb: 0.35 },
    maintain: { label: 'Maintain',  sub: '0 kcal (Maintenance)',    kcalDelta: 0,    pPerLb: 0.95, fPerLb: 0.35 },
    bulk:     { label: 'Lean Bulk', sub: '+250 kcal (~0.5 lb/wk)',  kcalDelta: 250,  pPerLb: 0.90, fPerLb: 0.35 }
  };

  function getLatestBwForNutrition() {
    if (typeof core.getLatestBodyweight === 'function') {
      const bw = Number(core.getLatestBodyweight());
      if (bw > 0) return bw;
    }
    return Number(state.profile?.bodyweight) || 195;
  }

  // Unknown-is-not-zero numeric helpers
  function parseOptionalNum(val) {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'string' && val.trim() === '') return null;
    const n = Number(val);
    return isNaN(n) ? null : Math.max(0, n);
  }

  function parseOptionalInt(val) {
    const n = parseOptionalNum(val);
    return n === null ? null : Math.round(n);
  }

  function fmtMacro(val, suffix = '') {
    return (val === null || val === undefined || isNaN(Number(val))) ? `—${suffix}` : `${Math.round(Number(val))}${suffix}`;
  }

  function daysBetweenKeys(fromKey, toKey) {
    if (!fromKey || !toKey) return Infinity;
    const [y1, m1, d1] = String(fromKey).split('-').map(Number);
    const [y2, m2, d2] = String(toKey).split('-').map(Number);
    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return Infinity;
    const ms1 = new Date(y1, m1 - 1, d1, 12, 0, 0).getTime();
    const ms2 = new Date(y2, m2 - 1, d2, 12, 0, 0).getTime();
    return Math.floor((ms2 - ms1) / 86400000);
  }

  function computeBodyFatGuidance(bfPct, sex = null) {
    if (bfPct === null || bfPct === undefined || bfPct === '') return null;
    const bf = Number(bfPct);
    if (isNaN(bf) || bf <= 0 || bf > 60) return null;
    const isFemale = String(sex || state.profile?.sex || 'Male').toLowerCase().startsWith('f');
    const lowCut = isFemale ? 20 : 12;
    const highCut = isFemale ? 28 : 20;

    if (bf < lowCut) {
      return {
        bf,
        tertile: 'low',
        tertileLabel: `Lean (<${lowCut}%)`,
        recommendedMode: 'bulk',
        badgeClass: 'sem-warn',
        summary: 'Low endogenous energy — a modest surplus (+150–300 kcal) best supports hypertrophy.'
      };
    }
    if (bf <= highCut) {
      return {
        bf,
        tertile: 'adequate',
        tertileLabel: `Adequate (${lowCut}–${highCut}%)`,
        recommendedMode: 'maintain',
        badgeClass: 'sem-ok',
        summary: 'Sufficient endogenous energy — maintenance supports muscle growth without excess fat gain.'
      };
    }
    return {
      bf,
      tertile: 'high',
      tertileLabel: `Elevated (>${highCut}%)`,
      recommendedMode: 'recomp',
      badgeClass: 'sem-warn',
      summary: 'High endogenous energy — recomp or a modest deficit (-150 to -400 kcal) still supports lean mass.'
    };
  }

  function resolveEvidenceProteinGPerKg(mode, bfGuide) {
    const tertile = bfGuide?.tertile || null;
    if (mode === 'bulk' || mode === 'maintain') {
      return tertile === 'low' ? 1.8 : 1.65;
    }
    if (tertile === 'low') return mode === 'cut' ? 2.4 : 2.2;
    if (tertile === 'adequate') return mode === 'cut' ? 2.0 : 1.9;
    if (tertile === 'high') return 1.8;
    return mode === 'cut' ? 2.1 : 1.95;
  }

  function buildMacrosForKcal(kcalVal, goalMode = null) {
    const mode = goalMode || state.settings?.nutritionGoal?.mode || 'maintain';
    const proteinMode = state.settings?.nutritionGoal?.proteinMode === 'evidence' ? 'evidence' : 'standard';
    const g = NUTRITION_GOALS[mode] || NUTRITION_GOALS.maintain;
    const bw = getLatestBwForNutrition();
    const bwKg = Math.max(30, bw / 2.20462);
    const kcal = Math.max(1400, Math.round(Number(kcalVal) / 25) * 25);

    let p;
    if (proteinMode === 'evidence') {
      const bfGuide = computeBodyFatGuidance(state.profile?.bodyFatPct, state.profile?.sex);
      const targetGPerKg = resolveEvidenceProteinGPerKg(mode, bfGuide);
      p = Math.round((bwKg * targetGPerKg) / 5) * 5;
    } else {
      p = Math.round((bw * g.pPerLb) / 5) * 5;
    }

    const f = Math.max(45, Math.round((bw * g.fPerLb) / 5) * 5);
    const remKcal = Math.max(0, kcal - (p * 4) - (f * 9));
    const c = Math.max(50, Math.round((remKcal / 4) / 5) * 5);
    const pPerKg = Math.round((p / bwKg) * 10) / 10;
    return { kcal, p, c, f, mode, bw, proteinMode, pPerKg };
  }

  function calculateAutoMacroTargets(goalMode = null) {
    const mode = goalMode || state.settings?.nutritionGoal?.mode || 'maintain';
    const g = NUTRITION_GOALS[mode] || NUTRITION_GOALS.maintain;
    const bw = getLatestBwForNutrition();
    const tdee = computeAdaptiveTdee(21);

    const baseTdee = tdee.ready ? tdee.estimatedTdee : Math.round(bw * 14.5);
    const sourceLabel = tdee.ready
      ? `Adaptive TDEE (${tdee.estimatedTdee} kcal • ${tdee.confidence})`
      : `Initial Estimate (${bw} lbs × 14.5 = ${baseTdee} kcal)`;

    const macros = buildMacrosForKcal(baseTdee + g.kcalDelta, mode);
    return { ...macros, sourceLabel, baseTdee };
  }

  function getNutritionTargets() {
    const goalCfg = state.settings?.nutritionGoal || { mode: 'maintain', autoSync: true };
    const proteinMode = goalCfg.proteinMode === 'evidence' ? 'evidence' : 'standard';
    const checkinCfg = state.settings?.nutritionCheckin || {};
    const stored = state.settings?.nutritionTargets || {};
    const autoFb = calculateAutoMacroTargets(goalCfg.mode);
    const bwKg = Math.max(30, (autoFb.bw || 195) / 2.20462);

    if (goalCfg.autoSync !== false) {
      // Keep approved weekly targets stable between check-ins instead of jumping silently every day
      if (Number(stored.kcal) > 0 && Number(stored.p) > 0) {
        const lbl = checkinCfg.lastApprovedDate
          ? `Approved Check-In (${checkinCfg.lastApprovedDate})`
          : autoFb.sourceLabel;
        const pVal = Number(stored.p);
        return {
          kcal: Number(stored.kcal),
          p: pVal,
          c: Number(stored.c) || autoFb.c,
          f: Number(stored.f) || autoFb.f,
          mode: goalCfg.mode || 'maintain',
          proteinMode,
          pPerKg: Math.round((pVal / bwKg) * 10) / 10,
          sourceLabel: lbl,
          baseTdee: autoFb.baseTdee,
          bw: autoFb.bw
        };
      }
      return autoFb;
    }

    const pVal = Number(stored.p) || autoFb.p;
    return {
      kcal: Number(stored.kcal) || autoFb.kcal,
      p: pVal,
      c: Number(stored.c) || autoFb.c,
      f: Number(stored.f) || autoFb.f,
      mode: goalCfg.mode || 'maintain',
      proteinMode,
      pPerKg: Math.round((pVal / bwKg) * 10) / 10,
      sourceLabel: 'Manual Override',
      baseTdee: autoFb.baseTdee,
      bw: autoFb.bw
    };
  }

  // Damped Weekly TDEE Check-In: moves halfway toward newly measured expenditure with explicit approval
  function computeWeeklyTdeeCheckin() {
    const tdee = computeAdaptiveTdee(21);
    if (!tdee.ready) return { available: false, due: false, reason: 'calibrating', tdee };

    const cur = getNutritionTargets();
    const mode = cur.mode || 'maintain';
    const g = NUTRITION_GOALS[mode] || NUTRITION_GOALS.maintain;
    const rawTargetKcal = Math.max(1400, Math.round((tdee.estimatedTdee + g.kcalDelta) / 25) * 25);
    const curKcal = Number(cur.kcal) || rawTargetKcal;
    const halfStepKcal = Math.max(1400, Math.round((curKcal + ((rawTargetKcal - curKcal) * 0.5)) / 25) * 25);
    const deltaKcal = halfStepKcal - curKcal;

    const cfg = state.settings?.nutritionCheckin || {};
    const todayKey = getTodayKey();
    const lastActionDate = [cfg.lastApprovedDate, cfg.lastDismissedDate].filter(Boolean).sort().pop() || null;
    const daysSinceLast = lastActionDate ? daysBetweenKeys(lastActionDate, todayKey) : Infinity;
    const autoSyncOn = state.settings?.nutritionGoal?.autoSync !== false;
    const due = autoSyncOn && daysSinceLast >= 7 && Math.abs(deltaKcal) >= 25;
    const nextInDays = lastActionDate ? Math.max(0, 7 - daysSinceLast) : 0;

    return {
      available: true,
      due,
      daysSinceLast,
      nextInDays,
      lastActionDate,
      tdee,
      mode,
      curKcal,
      rawTargetKcal,
      proposedKcal: halfStepKcal,
      deltaKcal,
      proposedMacros: buildMacrosForKcal(halfStepKcal, mode)
    };
  }

  function getSavedMeals() {
    if (!state.settings) state.settings = {};
    if (!Array.isArray(state.settings.savedMeals)) {
      state.settings.savedMeals = [];
    }
    return state.settings.savedMeals;
  }

  function normalizeMealSlot(meal) {
    if (!meal) return 'Snacks';
    const m = String(meal).toLowerCase();
    if (m.includes('break')) return 'Breakfast';
    if (m.includes('lunch')) return 'Lunch';
    if (m.includes('din')) return 'Dinner';
    return 'Snacks';
  }

  function getDayNutrition(dateKey) {
    const k = core.normalizeDateKey ? core.normalizeDateKey(dateKey) : dateKey;
    if (!state.dayLogs) state.dayLogs = {};
    if (!state.dayLogs[k]) state.dayLogs[k] = {};
    if (!state.dayLogs[k].nutrition) {
      state.dayLogs[k].nutrition = {
        entries: [],
        totals: { kcal: 0, p: 0, c: 0, f: 0 },
        unknownFields: { p: false, c: false, f: false },
        incomplete: false
      };
    }
    if (state.dayLogs[k].nutrition.incomplete === undefined) {
      state.dayLogs[k].nutrition.incomplete = false;
    }
    recalcDayTotals(k);
    return state.dayLogs[k].nutrition;
  }

  function recalcDayTotals(dateKey) {
    const nut = state.dayLogs?.[dateKey]?.nutrition;
    if (!nut) return;
    const entries = Array.isArray(nut.entries) ? nut.entries : [];
    const unknownFields = { p: false, c: false, f: false };
    const totals = entries.reduce((acc, item) => {
      acc.kcal += Number(item.kcal) || 0;
      if (item.p === null || item.p === undefined) unknownFields.p = true;
      else acc.p += Number(item.p) || 0;
      if (item.c === null || item.c === undefined) unknownFields.c = true;
      else acc.c += Number(item.c) || 0;
      if (item.f === null || item.f === undefined) unknownFields.f = true;
      else acc.f += Number(item.f) || 0;
      return acc;
    }, { kcal: 0, p: 0, c: 0, f: 0 });
    nut.totals = {
      kcal: Math.round(totals.kcal),
      p: Math.round(totals.p),
      c: Math.round(totals.c),
      f: Math.round(totals.f)
    };
    nut.unknownFields = unknownFields;
  }

  function formatServingInfo(qty, servingUnit) {
    const cleanQty = Math.round(Math.max(0.05, Number(qty) || 1) * 100) / 100;
    const unit = String(servingUnit || '').trim();
    if (unit) return `${cleanQty} × ${unit}`;
    return cleanQty !== 1 ? `${cleanQty}×` : '';
  }

  function getEntryServingMeta(entry) {
    let qty = Number(entry?.qty);
    let servingUnit = entry?.servingUnit !== undefined ? String(entry.servingUnit).trim() : null;

    if (!(qty > 0)) {
      const rawInfo = String(entry?.servingInfo || '').trim();
      const m = rawInfo.match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(.*)$/i);
      if (m) {
        qty = Math.max(0.05, Number(m[1]) || 1);
        if (servingUnit === null) servingUnit = m[2].trim();
      } else {
        qty = 1;
        if (servingUnit === null) servingUnit = rawInfo;
      }
    } else if (servingUnit === null) {
      const rawInfo = String(entry?.servingInfo || '').trim();
      const m = rawInfo.match(/^\d+(?:\.\d+)?\s*[×x]\s*(.*)$/i);
      servingUnit = m ? m[1].trim() : rawInfo;
    }

    const srcPer = (entry?.perServing && typeof entry.perServing === 'object')
      ? entry.perServing
      : (entry?.snapshot?.perServing && typeof entry.snapshot.perServing === 'object' ? entry.snapshot.perServing : null);

    const divOrNull = (v) => (v === null || v === undefined || isNaN(Number(v))) ? null : (Number(v) / qty);
    const keepOrNull = (v) => (v === null || v === undefined || isNaN(Number(v))) ? null : Number(v);

    const per = srcPer
      ? {
          kcal: Number(srcPer.kcal) || 0,
          p: keepOrNull(srcPer.p),
          c: keepOrNull(srcPer.c),
          f: keepOrNull(srcPer.f)
        }
      : {
          kcal: (Number(entry?.kcal) || 0) / qty,
          p: divOrNull(entry?.p),
          c: divOrNull(entry?.c),
          f: divOrNull(entry?.f)
        };

    return { qty, servingUnit: servingUnit || '', perServing: per };
  }

  // Adaptive TDEE Engine (MacroFactor-Style with Noise, Incomplete-Day & Minimum-Day Guardrails)
  function computeAdaptiveTdee(windowDays = 21) {
    const nowMs = Date.now();
    const todayKey = getTodayKey();
    const toMs = (k) => {
      const [y, m, d] = k.split('-').map(Number);
      return (y && m && d) ? new Date(y, m - 1, d, 12, 0, 0).getTime() : 0;
    };

    const dates = Object.keys(state.dayLogs || {}).sort().filter(k => {
      const ms = toMs(k);
      return ms > 0 && (nowMs - ms) <= (windowDays * 86400000);
    });

    const bwPts = dates
      .filter(k => Number(state.dayLogs[k]?.weight) > 0)
      .map(k => ({ date: k, ms: toMs(k), w: Number(state.dayLogs[k].weight) }));

    let excludedIncompleteDays = 0;
    // Exclude today (in-progress), days explicitly flagged Incomplete ("At Least"), and partial logs (<800 kcal)
    const kcalPts = dates
      .filter(k => {
        if (k >= todayKey) return false;
        const nut = state.dayLogs[k]?.nutrition;
        if (!nut) return false;
        if (nut.incomplete) {
          excludedIncompleteDays += 1;
          return false;
        }
        return Number(nut.totals?.kcal) >= 800;
      })
      .map(k => ({ date: k, ms: toMs(k), kcal: Number(state.dayLogs[k].nutrition.totals.kcal) }));

    const minKcalDays = 10;
    const minBwDays = 6;
    const minSpanDays = 14;
    const spanDays = (bwPts.length >= 2)
      ? Math.round((bwPts[bwPts.length - 1].ms - bwPts[0].ms) / 86400000)
      : 0;

    if (bwPts.length < minBwDays || kcalPts.length < minKcalDays || spanDays < minSpanDays) {
      return {
        ready: false,
        bwDays: bwPts.length,
        kcalDays: kcalPts.length,
        spanDays,
        excludedIncompleteDays,
        message: `Calibrating: Need ${minKcalDays} completed calorie days (${kcalPts.length}/${minKcalDays}) and ${minBwDays} weigh-ins (${bwPts.length}/${minBwDays}) across ≥${minSpanDays} days (${spanDays}/${minSpanDays}d) to unlock Adaptive TDEE.${excludedIncompleteDays > 0 ? ` (${excludedIncompleteDays} incomplete day${excludedIncompleteDays === 1 ? '' : 's'} excluded.)` : ''}`
      };
    }

    const avgKcal = Math.round(kcalPts.reduce((s, x) => s + x.kcal, 0) / kcalPts.length);

    // Smooth weight trend by comparing first-half vs. second-half averages (eliminates single-day water spikes)
    const splitIdx = Math.floor(bwPts.length / 2);
    const earlySlice = bwPts.slice(0, splitIdx);
    const lateSlice = bwPts.slice(splitIdx);
    const earlyAvgW = earlySlice.reduce((s, x) => s + x.w, 0) / earlySlice.length;
    const lateAvgW = lateSlice.reduce((s, x) => s + x.w, 0) / lateSlice.length;
    const earlyMidMs = earlySlice.reduce((s, x) => s + x.ms, 0) / earlySlice.length;
    const lateMidMs = lateSlice.reduce((s, x) => s + x.ms, 0) / lateSlice.length;

    const weeksSpan = Math.max(1.0, (lateMidMs - earlyMidMs) / (7 * 86400000));
    const weeklyBwDelta = Math.round(((lateAvgW - earlyAvgW) / weeksSpan) * 100) / 100;

    // Physiological sanity guardrail around current bodyweight (11–19 kcal/lb)
    const refBw = lateAvgW || getLatestBwForNutrition();
    const minSaneTdee = Math.round(refBw * 11);
    const maxSaneTdee = Math.round(refBw * 19);
    const rawTdee = Math.round(avgKcal - (weeklyBwDelta * 500));
    const estimatedTdee = Math.min(maxSaneTdee, Math.max(minSaneTdee, rawTdee));
    const confidence = (kcalPts.length >= 16 && bwPts.length >= 10) ? 'High' : 'Moderate';

    return {
      ready: true,
      estimatedTdee,
      avgKcal,
      weeklyBwDelta,
      bwDays: bwPts.length,
      kcalDays: kcalPts.length,
      excludedIncompleteDays,
      confidence
    };
  }

  function isMealInFavorites(name, upc = '') {
    const meals = getSavedMeals();
    const normName = String(name || '').trim().toLowerCase();
    const cleanUpc = String(upc || '').replace(/\D/g, '');
    return meals.some(m =>
      (cleanUpc && m.upc && String(m.upc).replace(/\D/g, '') === cleanUpc) ||
      (normName && String(m.name || '').trim().toLowerCase() === normName)
    );
  }

  function upsertFavoriteMeal(item, silent = false) {
    const meals = getSavedMeals();
    const cleanName = String(item.name || '').trim();
    if (!cleanName) return false;
    const cleanUpc = String(item.upc || '').replace(/\D/g, '');
    const normName = cleanName.toLowerCase();

    const existingIdx = meals.findIndex(m =>
      (cleanUpc && m.upc && String(m.upc).replace(/\D/g, '') === cleanUpc) ||
      String(m.name || '').trim().toLowerCase() === normName
    );

    const record = {
      id: existingIdx >= 0 ? meals[existingIdx].id : ('meal_' + Date.now() + '_' + Math.floor(Math.random() * 1000)),
      name: cleanName,
      serving: String(item.serving || '1 serving').trim() || '1 serving',
      kcal: Math.max(0, Math.round(Number(item.kcal) || 0)),
      p: parseOptionalInt(item.p),
      c: parseOptionalInt(item.c),
      f: parseOptionalInt(item.f),
      upc: cleanUpc || (existingIdx >= 0 ? (meals[existingIdx].upc || '') : ''),
      source: item.source || (existingIdx >= 0 ? meals[existingIdx].source : 'manual')
    };

    if (existingIdx >= 0) {
      meals.splice(existingIdx, 1);
    }
    meals.unshift(record);
    if (!silent) toast(`Saved "${cleanName}" to Favorites`);
    return true;
  }

  function getRecentLoggedFoods(limit = 40) {
    const seen = new Map();
    const dates = Object.keys(state.dayLogs || {}).sort().reverse().slice(0, 45);
    dates.forEach(dKey => {
      const entries = state.dayLogs[dKey]?.nutrition?.entries;
      if (!Array.isArray(entries)) return;
      for (let i = entries.length - 1; i >= 0; i--) {
        const e = entries[i];
        if (!e || !e.name) continue;
        const cleanUpc = String(e.upc || '').replace(/\D/g, '');
        const key = cleanUpc ? `upc:${cleanUpc}` : `name:${String(e.name).trim().toLowerCase()}`;
        const meta = getEntryServingMeta(e);
        if (!seen.has(key)) {
          seen.set(key, {
            key,
            name: String(e.name).trim(),
            serving: meta.servingUnit || '1 serving',
            kcal: Math.max(0, Math.round(meta.perServing.kcal)),
            p: parseOptionalInt(meta.perServing.p),
            c: parseOptionalInt(meta.perServing.c),
            f: parseOptionalInt(meta.perServing.f),
            upc: cleanUpc,
            source: e.source || 'manual',
            lastDate: dKey,
            count: 1
          });
        } else {
          seen.get(key).count += 1;
        }
      }
    });
    return Array.from(seen.values()).slice(0, limit);
  }

  function getLoggedNutritionDays(excludeDateKey = '', limit = 21) {
    return Object.keys(state.dayLogs || {})
      .filter(k => k !== excludeDateKey && Array.isArray(state.dayLogs[k]?.nutrition?.entries) && state.dayLogs[k].nutrition.entries.length > 0)
      .sort()
      .reverse()
      .slice(0, limit)
      .map(k => {
        const nut = state.dayLogs[k].nutrition;
        const kcal = Math.round(Number(nut.totals?.kcal) || nut.entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0));
        return { dateKey: k, count: nut.entries.length, kcal };
      });
  }

  function renderRecentFoodRowsHtml(recentList) {
    if (!recentList.length) {
      return `<div class="text-center py-6 text-slate-500 text-[10px]">No matching recent foods yet. Scan a barcode or log a food to build your instant history.</div>`;
    }
    return recentList.map((r, idx) => {
      const isFav = isMealInFavorites(r.name, r.upc);
      return `
        <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center gap-2 text-[10px]">
          <div class="min-w-0 flex-1">
            <div class="font-bold text-white truncate flex items-center gap-1.5">
              <span class="truncate">${r.name}</span>
              ${r.source === 'barcode' ? `<span class="text-[10px] px-1 py-0.5 rounded bg-card-sub border border-sub text-accent shrink-0">UPC</span>` : ''}
            </div>
            <div class="text-[9px] text-slate-400">${r.serving} • ${r.kcal} kcal • ${fmtMacro(r.p, 'P')} / ${fmtMacro(r.c, 'C')} / ${fmtMacro(r.f, 'F')}</div>
          </div>
          <div class="flex items-center space-x-1 shrink-0">
            <button type="button" onclick="appActions.favoriteRecentFood(${idx})" title="${isFav ? 'In Favorites' : 'Save to Favorites'}" class="p-1 ${isFav ? 'text-accent' : 'text-slate-500 hover:text-accent'} tactile">${window.apexIcon ? window.apexIcon('star','w-3.5 h-3.5') : '★'}</button>
            <input type="number" id="nut-recent-qty-${idx}" step="0.25" min="0.25" value="1" class="w-11 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent font-bold text-[10px]">
            <button type="button" onclick="appActions.stageRecentFood(${idx})" title="Queue into Multi-Add Tray" class="px-2 py-1 bg-card-sub hover:bg-blue-600 hover:text-white border border-accent/50 text-accent rounded-lg font-bold text-[10px] tactile">+ Tray</button>
            <button type="button" onclick="appActions.logRecentFood(${idx})" class="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[10px] tactile">Log</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSavedMealRowsHtml(filtered) {
    if (!filtered.length) {
      return `<div class="text-center py-4 text-slate-500 text-[10px]">No matching favorites yet. Scan a barcode or tap ★ on any food to save it here.</div>`;
    }
    return filtered.map(m => `
      <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center gap-2 text-[10.5px]">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-white truncate flex items-center gap-1.5">
            <span class="truncate">${m.name}</span>
            ${m.upc ? `<span class="text-[10px] px-1 py-0.5 rounded bg-card-sub border border-sub text-accent shrink-0">UPC</span>` : ''}
          </div>
          <div class="text-[9px] text-slate-400">${m.serving ? m.serving + ' • ' : ''}${m.kcal} kcal • ${fmtMacro(m.p, 'P')} / ${fmtMacro(m.c, 'C')} / ${fmtMacro(m.f, 'F')}</div>
        </div>
        <div class="flex items-center space-x-1 shrink-0">
          <input type="number" id="nut-saved-qty-${m.id}" step="0.25" min="0.25" value="1" class="w-11 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent font-bold text-[10px]">
          <button type="button" onclick="appActions.stageSavedMeal('${m.id}')" title="Queue into Multi-Add Tray" class="px-2 py-1 bg-card-sub hover:bg-blue-600 hover:text-white border border-accent/50 text-accent rounded-lg font-bold text-[10px] tactile">+ Tray</button>
          <button type="button" onclick="appActions.logSavedMeal('${m.id}')" class="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[10px] tactile">Log</button>
          <button type="button" onclick="appActions.deleteSavedMeal('${m.id}')" class="text-slate-500 hover:text-rose-400 px-1 font-bold">✕</button>
        </div>
      </div>
    `).join('');
  }

  // Fuzzy token matcher for Gemini Meal-to-Database Resolution ("The Model Suggests, the Database Counts")
  function tokenizeFoodName(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(t => t.length >= 2 && !['with', 'and', 'the', 'for', 'cooked', 'raw', 'plain', 'fresh', 'of'].includes(t));
  }

  function findBestLocalFoodMatch(queryText, list) {
    const qNorm = String(queryText || '').trim().toLowerCase();
    const qTokens = tokenizeFoodName(qNorm);
    if (!qTokens.length || !Array.isArray(list) || !list.length) return null;

    let bestItem = null;
    let bestScore = 0;

    list.forEach(item => {
      const nameNorm = String(item?.name || '').trim().toLowerCase();
      if (!nameNorm) return;
      if (nameNorm === qNorm) {
        bestItem = item;
        bestScore = 1.0;
        return;
      }
      const iTokens = tokenizeFoodName(nameNorm);
      if (!iTokens.length) return;
      let hits = 0;
      qTokens.forEach(qt => {
        if (iTokens.some(it => it === qt || it.includes(qt) || qt.includes(it))) hits += 1;
      });
      const score = hits / Math.max(qTokens.length, Math.min(iTokens.length, qTokens.length + 2));
      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    });

    return bestScore >= 0.65 ? bestItem : null;
  }

  async function resolveParsedMealItemToDb(parsedItem) {
    const query = String(parsedItem.searchQuery || parsedItem.name || '').trim();
    const qty = Math.max(0.1, Math.round((Number(parsedItem.qty) || 1) * 100) / 100);
    const unit = String(parsedItem.unit || parsedItem.serving || '1 serving').trim();

    // 1. Check user's Favorites (Saved Meals) first
    const favMatch = findBestLocalFoodMatch(query, getSavedMeals());
    if (favMatch) {
      return {
        name: favMatch.name,
        serving: favMatch.serving || unit,
        qty,
        kcal: Number(favMatch.kcal) || 0,
        p: parseOptionalInt(favMatch.p),
        c: parseOptionalInt(favMatch.c),
        f: parseOptionalInt(favMatch.f),
        upc: favMatch.upc || '',
        source: 'ai_db',
        sourceBadge: 'Favorites'
      };
    }

    // 2. Check user's Recent Logged Foods (last 45 days)
    const recentMatch = findBestLocalFoodMatch(query, getRecentLoggedFoods(50));
    if (recentMatch) {
      return {
        name: recentMatch.name,
        serving: recentMatch.serving || unit,
        qty,
        kcal: Number(recentMatch.kcal) || 0,
        p: parseOptionalInt(recentMatch.p),
        c: parseOptionalInt(recentMatch.c),
        f: parseOptionalInt(recentMatch.f),
        upc: recentMatch.upc || '',
        source: 'ai_db',
        sourceBadge: 'Recent'
      };
    }

    // 3. Query USDA FoodData Central authoritative records
    const usdaKey = localStorage.getItem('apex_usda_key') || 'DEMO_KEY';
    try {
      const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(usdaKey)}&query=${encodeURIComponent(query)}&pageSize=3`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const food = (data.foods || [])[0];
        if (food) {
          const getNOpt = (num) => {
            const found = (food.foodNutrients || []).find(n => String(n.nutrientNumber) === String(num));
            return (found && found.value !== undefined && found.value !== null && !isNaN(Number(found.value)))
              ? Math.max(0, Math.round(Number(found.value)))
              : null;
          };
          const p = getNOpt('203');
          const c = getNOpt('205');
          const f = getNOpt('204');
          let kcal = getNOpt('208') ?? getNOpt('957');
          if (kcal === null && (p !== null || c !== null || f !== null)) {
            kcal = Math.round(((p || 0) * 4) + ((c || 0) * 4) + ((f || 0) * 9));
          }
          if (kcal !== null && kcal > 0) {
            const brand = food.brandOwner ? ` (${food.brandOwner})` : '';
            const dbServing = food.servingSize ? `${food.servingSize} ${food.servingSizeUnit || 'g'}` : '100g';
            return {
              name: `${food.description}${brand}`.slice(0, 65),
              serving: dbServing,
              qty,
              kcal,
              p, c, f,
              upc: '',
              source: 'usda',
              sourceBadge: 'USDA'
            };
          }
        }
      }
    } catch (e) {
      console.warn('USDA resolve fallback for', query, e);
    }

    // 4. Explicit AI Estimate fallback (only when no database match exists)
    const pEst = parseOptionalInt(parsedItem.estP);
    const cEst = parseOptionalInt(parsedItem.estC);
    const fEst = parseOptionalInt(parsedItem.estF);
    const kcalEst = Math.max(0, Math.round(Number(parsedItem.estKcal) || (((pEst || 0) * 4) + ((cEst || 0) * 4) + ((fEst || 0) * 9))));
    return {
      name: String(parsedItem.name || query || 'Food Item').trim(),
      serving: unit,
      qty: 1,
      kcal: kcalEst,
      p: pEst,
      c: cEst,
      f: fEst,
      upc: '',
      source: 'ai',
      sourceBadge: 'AI Est'
    };
  }

  function renderMultiAddTrayHtml() {
    const ui = state.nutritionUi;
    const tray = Array.isArray(ui.tray) ? ui.tray : [];
    if (!tray.length) return '';

    const sum = tray.reduce((acc, it) => {
      const q = Math.max(0.05, Number(it.qty) || 1);
      acc.kcal += (Number(it.kcal) || 0) * q;
      if (it.p !== null && it.p !== undefined) acc.p += Number(it.p) * q; else acc.unkP = true;
      if (it.c !== null && it.c !== undefined) acc.c += Number(it.c) * q; else acc.unkC = true;
      if (it.f !== null && it.f !== undefined) acc.f += Number(it.f) * q; else acc.unkF = true;
      return acc;
    }, { kcal: 0, p: 0, c: 0, f: 0, unkP: false, unkC: false, unkF: false });

    const badgeStyle = (b) => {
      if (b === 'Favorites') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
      if (b === 'Recent') return 'bg-teal-500/20 text-teal-300 border-teal-500/50';
      if (b === 'USDA') return 'bg-blue-500/20 text-blue-300 border-blue-500/50';
      if (b === 'Barcode') return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50';
      return 'bg-amber-500/15 text-slate-300 border-sub';
    };

    return `
      <div class="bg-card-sub p-3.5 rounded-3xl border border-accent/60 space-y-2.5 font-mono text-xs shadow-xl">
        <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub/60 pb-2">
          <div>
            <span class="text-[10px] text-accent font-bold uppercase">Multi-Add Staging Tray (${tray.length})</span>
            <div class="text-[9.5px] text-slate-300 mt-0.5">
              <b class="text-white">${Math.round(sum.kcal)} kcal</b> • <span class="text-blue-300">${sum.unkP ? '≥' : ''}${Math.round(sum.p)}P</span> / <span class="text-emerald-300">${sum.unkC ? '≥' : ''}${Math.round(sum.c)}C</span> / <span class="text-amber-300">${sum.unkF ? '≥' : ''}${Math.round(sum.f)}F</span>
            </div>
          </div>
          <div class="flex items-center space-x-1.5">
            <select onchange="appActions.setNutritionMealSlot(this.value)" class="bg-input border border-sub rounded-lg px-2 py-1 text-[10px] text-accent font-bold">
              ${MEAL_SLOTS.map(m => `<option value="${m}" ${ui.mealSlot === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
            <button type="button" onclick="appActions.clearFoodTray()" class="px-2 py-1 bg-input border border-sub rounded-lg text-[9.5px] text-slate-400 hover:text-rose-400 font-bold tactile">Clear</button>
          </div>
        </div>

        <div class="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
          ${tray.map(it => {
            const q = Math.max(0.05, Number(it.qty) || 1);
            const tKcal = Math.round((Number(it.kcal) || 0) * q);
            const tP = (it.p === null || it.p === undefined) ? null : Math.round(Number(it.p) * q);
            const tC = (it.c === null || it.c === undefined) ? null : Math.round(Number(it.c) * q);
            const tF = (it.f === null || it.f === undefined) ? null : Math.round(Number(it.f) * q);
            return `
              <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center gap-2 text-[10px]">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <span class="font-bold text-white truncate">${it.name}</span>
                    ${it.sourceBadge ? `<span class="text-[10px] px-1.5 py-0.5 rounded border font-bold shrink-0 ${badgeStyle(it.sourceBadge)}">${it.sourceBadge}</span>` : ''}
                  </div>
                  <div class="text-[9px] text-slate-400 mt-0.5">
                    ${it.serving ? it.serving + ' • ' : ''}<b class="text-slate-200">${tKcal} kcal</b> • ${fmtMacro(tP, 'P')} / ${fmtMacro(tC, 'C')} / ${fmtMacro(tF, 'F')}
                  </div>
                </div>
                <div class="flex items-center space-x-1 shrink-0">
                  <button type="button" onclick="appActions.stepTrayItemQty('${it.trayId}', -0.25)" class="w-5 h-6 bg-card-sub border border-sub rounded text-slate-300 hover:text-white font-bold tactile">−</button>
                  <input type="number" step="0.25" min="0.25" value="${q}" onchange="appActions.updateTrayItemQty('${it.trayId}', this.value)" class="w-11 h-6 bg-card-sub border border-sub rounded text-center text-accent font-bold text-[10px]">
                  <button type="button" onclick="appActions.stepTrayItemQty('${it.trayId}', 0.25)" class="w-5 h-6 bg-card-sub border border-sub rounded text-accent hover:text-white font-bold tactile">+</button>
                  <button type="button" onclick="appActions.removeTrayItem('${it.trayId}')" class="text-slate-500 hover:text-rose-400 px-1 font-bold">✕</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <button type="button" onclick="appActions.commitFoodTray()" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg tactile">
          ✓ Commit All (${tray.length}) to ${ui.mealSlot} (${Math.round(sum.kcal)} kcal)
        </button>
      </div>
    `;
  }

  function renderWeeklyCheckinCardHtml(forceShow = false) {
    const ck = computeWeeklyTdeeCheckin();
    if (!ck.available) return '';
    if (!ck.due && !forceShow) return '';

    const sign = ck.deltaKcal > 0 ? '+' : '';
    const hasShift = Math.abs(ck.deltaKcal) >= 25;

    return `
      <div class="bg-card-sub p-3.5 rounded-3xl border ${ck.due ? 'border-accent/70' : 'border-sub'} space-y-2.5 font-mono text-xs shadow-xl">
        <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub/60 pb-2">
          <div>
            <span class="text-[10px] text-accent font-bold uppercase">Weekly TDEE Check-In (Half-Step Damped)</span>
            <div class="text-[9px] text-slate-400 mt-0.5">
              Measured from ${ck.tdee.kcalDays} full days (${ck.tdee.avgKcal} kcal avg) &amp; ${ck.tdee.bwDays} weigh-ins (${ck.tdee.weeklyBwDelta > 0 ? '+' : ''}${ck.tdee.weeklyBwDelta} lb/wk)
            </div>
          </div>
          <span class="text-[9px] px-2 py-0.5 rounded-lg border font-bold ${ck.due ? 'bg-accent/20 text-accent border-accent/60' : 'bg-input text-slate-400 border-sub'}">
            ${ck.due ? 'Review Ready' : (ck.nextInDays > 0 ? `Next in ${ck.nextInDays}d` : 'On Target')}
          </span>
        </div>

        <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div class="bg-input p-2 rounded-xl border border-sub">
            <div class="text-[8px] text-slate-400 uppercase">Current</div>
            <div class="text-xs font-bold text-slate-200 mt-0.5">${ck.curKcal} kcal</div>
          </div>
          <div class="bg-input p-2 rounded-xl border border-sub">
            <div class="text-[8px] text-slate-400 uppercase">Measured (${NUTRITION_GOALS[ck.mode]?.label || ck.mode})</div>
            <div class="text-xs font-bold text-slate-300 mt-0.5">${ck.rawTargetKcal} kcal</div>
          </div>
          <div class="bg-input p-2 rounded-xl border border-accent/50">
            <div class="text-[8px] text-accent uppercase font-bold">Half-Step</div>
            <div class="text-xs font-black text-white mt-0.5">${ck.proposedKcal} kcal</div>
            <div class="text-[8.5px] ${ck.deltaKcal > 0 ? 'text-emerald-400' : (ck.deltaKcal < 0 ? 'text-amber-300' : 'text-slate-400')} font-bold">${sign}${ck.deltaKcal} kcal</div>
          </div>
        </div>

        ${hasShift ? `
          <div class="text-[9.5px] text-slate-300 bg-input/70 px-2.5 py-1.5 rounded-xl border border-sub/60">
            Proposed: <b class="text-white">${ck.proposedMacros.kcal} kcal</b> • <span class="text-blue-300">${ck.proposedMacros.p}P</span> / <span class="text-emerald-300">${ck.proposedMacros.c}C</span> / <span class="text-amber-300">${ck.proposedMacros.f}F</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick="appActions.approveWeeklyCheckin()" class="py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-[10.5px] tactile shadow">
              ✓ Approve (${sign}${ck.deltaKcal} kcal)
            </button>
            <button type="button" onclick="appActions.dismissWeeklyCheckin()" class="py-2 bg-input hover:bg-slate-800 border border-sub text-slate-300 font-bold rounded-xl text-[10.5px] tactile">
              Hold Current (7d)
            </button>
          </div>
        ` : `
          <div class="text-[9.5px] text-emerald-300 text-center py-0.5">
            ✓ Active target (${ck.curKcal} kcal) is already aligned within 25 kcal of measured expenditure (${ck.tdee.estimatedTdee} kcal TDEE).
          </div>
        `}
      </div>
    `;
  }

  // Ephemeral UI state for Nutrition screen
  state.nutritionUi = state.nutritionUi || {
    view: 'diary',     // 'diary' | 'add' | 'targets'
    addTab: 'recents', // 'recents' | 'saved' | 'search' | 'manual'
    aiLoading: false,
    searchLoading: false,
    searchQuery: '',
    searchResults: [],
    recentFilter: '',
    savedFilter: '',
    barcodeLoading: false,
    scannerActive: false,
    autoSaveBarcode: true,
    copyPanelOpen: false,
    copySourceDate: '',
    mealSlot: 'Lunch',
    editingId: null,
    recipeBuilderOpen: false,
    recipeLoading: false,
    tray: []
  };
  if (state.nutritionUi.autoSaveBarcode === undefined) state.nutritionUi.autoSaveBarcode = true;
  if (!Array.isArray(state.nutritionUi.tray)) state.nutritionUi.tray = [];

  let qrScannerInstance = null;

  function stopBarcodeScanner() {
    if (qrScannerInstance) {
      try {
        qrScannerInstance.stop().then(() => qrScannerInstance.clear()).catch(() => {});
      } catch (e) {}
      qrScannerInstance = null;
    }
    state.nutritionUi.scannerActive = false;
  }

  function readManualForm() {
    const name = document.getElementById('nut-manual-name')?.value?.trim() || '';
    const serving = document.getElementById('nut-manual-serving')?.value?.trim() || '1 serving';
    const qty = Math.max(0.1, Number(document.getElementById('nut-manual-qty')?.value) || 1);
    const rawKcal = parseOptionalNum(document.getElementById('nut-manual-kcal')?.value);
    const pPer = parseOptionalNum(document.getElementById('nut-manual-p')?.value);
    const cPer = parseOptionalNum(document.getElementById('nut-manual-c')?.value);
    const fPer = parseOptionalNum(document.getElementById('nut-manual-f')?.value);
    const anyMacro = (pPer !== null || cPer !== null || fPer !== null);
    const kcalPer = (rawKcal !== null && rawKcal > 0)
      ? rawKcal
      : (anyMacro ? Math.round(((pPer || 0) * 4) + ((cPer || 0) * 4) + ((fPer || 0) * 9)) : 0);

    return {
      name,
      serving,
      qty,
      kcalPer,
      pPer,
      cPer,
      fPer,
      kcalTotal: Math.round(kcalPer * qty),
      pTotal: pPer === null ? null : Math.round(pPer * qty),
      cTotal: cPer === null ? null : Math.round(cPer * qty),
      fTotal: fPer === null ? null : Math.round(fPer * qty)
    };
  }

  // Controller Actions
  window.appActions = window.appActions || {};
  Object.assign(window.appActions, {
    openNutritionForDate(dateKey) {
      state.nutritionDateKey = core.normalizeDateKey ? core.normalizeDateKey(dateKey) : dateKey;
      state.nutritionUi.view = 'diary';
      state.dateActionModal.open = false;
      state.drawerOpen = false;
      state.screen = 'nutrition';
      if (typeof window.render === 'function') window.render();
    },

    setNutritionDate(dateKey) {
      state.nutritionDateKey = core.normalizeDateKey ? core.normalizeDateKey(dateKey) : dateKey;
      if (typeof window.render === 'function') window.render();
    },

    stepNutritionDate(deltaDays) {
      const cur = getSelectedDateKey();
      const [y, m, d] = cur.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, (d || 1) + Number(deltaDays));
      const nextKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      state.nutritionDateKey = nextKey;
      if (typeof window.render === 'function') window.render();
    },

    copyYesterdayMeal(slot) {
      const curKey = getSelectedDateKey();
      const [y, m, d] = curKey.split('-').map(Number);
      let foundKey = null;
      let prevEntries = [];

      // Smart lookback: checks yesterday first, then up to 14 days back for the most recent logged meal in this slot
      for (let offset = 1; offset <= 14; offset++) {
        const dt = new Date(y, (m || 1) - 1, (d || 1) - offset);
        const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const matches = (state.dayLogs?.[k]?.nutrition?.entries || [])
          .filter(e => normalizeMealSlot(e.meal) === slot);
        if (matches.length > 0) {
          foundKey = k;
          prevEntries = matches;
          break;
        }
      }

      if (!prevEntries.length) {
        toast(`No ${slot.toLowerCase()} entries found in the last 14 days.`);
        return;
      }

      const curNut = getDayNutrition(curKey);
      prevEntries.forEach((e, idx) => {
        curNut.entries.push({
          ...e,
          id: 'copy_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000),
          ts: Date.now()
        });
      });
      recalcDayTotals(curKey);
      toast(`Copied ${prevEntries.length} ${slot.toLowerCase()} item(s) from ${foundKey}`);
      saveAndSync();
    },

    toggleNutritionCopyPanel() {
      state.nutritionUi.copyPanelOpen = !state.nutritionUi.copyPanelOpen;
      if (state.nutritionUi.copyPanelOpen && !state.nutritionUi.copySourceDate) {
        const days = getLoggedNutritionDays(getSelectedDateKey(), 1);
        if (days.length) state.nutritionUi.copySourceDate = days[0].dateKey;
      }
      if (typeof window.render === 'function') window.render();
    },

    setNutritionCopySourceDate(dateKey) {
      state.nutritionUi.copySourceDate = dateKey;
      if (typeof window.render === 'function') window.render();
    },

    copyFromPriorDate(sourceDateKey, sourceSlot = 'ALL', targetSlotOverride = null) {
      const curKey = getSelectedDateKey();
      const srcKey = sourceDateKey || state.nutritionUi.copySourceDate;
      if (!srcKey || srcKey === curKey) {
        toast('Select a prior logged date to copy from.');
        return;
      }
      const allSrc = state.dayLogs?.[srcKey]?.nutrition?.entries || [];
      const toCopy = sourceSlot === 'ALL'
        ? allSrc
        : allSrc.filter(e => normalizeMealSlot(e.meal) === sourceSlot);

      if (!toCopy.length) {
        toast(`No ${sourceSlot === 'ALL' ? '' : sourceSlot.toLowerCase() + ' '}entries found on ${srcKey}.`);
        return;
      }

      const curNut = getDayNutrition(curKey);
      toCopy.forEach((e, idx) => {
        curNut.entries.push({
          ...e,
          id: 'copy_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000),
          meal: targetSlotOverride ? normalizeMealSlot(targetSlotOverride) : normalizeMealSlot(e.meal),
          ts: Date.now()
        });
      });
      recalcDayTotals(curKey);
      state.nutritionUi.copyPanelOpen = false;
      toast(`Copied ${toCopy.length} item(s) from ${srcKey}`);
      saveAndSync();
    },

    favoriteDiaryEntry(entryId) {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      const item = (nut.entries || []).find(e => e.id === entryId);
      if (!item) return;
      const meta = getEntryServingMeta(item);
      upsertFavoriteMeal({
        name: item.name,
        serving: meta.servingUnit || '1 serving',
        kcal: meta.perServing.kcal,
        p: meta.perServing.p,
        c: meta.perServing.c,
        f: meta.perServing.f,
        upc: item.upc || '',
        source: item.source || 'manual'
      });
      saveAndSync();
    },

    favoriteUsdaResult(idx) {
      const item = state.nutritionUi.searchResults?.[idx];
      if (!item) return;
      upsertFavoriteMeal({ ...item, source: 'usda' });
      saveAndSync();
    },

    logRecentFood(idx) {
      const filter = String(state.nutritionUi.recentFilter || '').trim().toLowerCase();
      const list = getRecentLoggedFoods(50).filter(r => !filter || r.name.toLowerCase().includes(filter));
      const item = list[idx];
      if (!item) return;
      const qty = Math.max(0.1, Number(document.getElementById(`nut-recent-qty-${idx}`)?.value) || 1);
      window.appActions.addNutritionEntry(item, qty);
      state.nutritionUi.view = 'diary';
      if (typeof window.render === 'function') window.render();
    },

    favoriteRecentFood(idx) {
      const filter = String(state.nutritionUi.recentFilter || '').trim().toLowerCase();
      const list = getRecentLoggedFoods(50).filter(r => !filter || r.name.toLowerCase().includes(filter));
      const item = list[idx];
      if (!item) return;
      upsertFavoriteMeal(item);
      saveAndSync();
    },

    setNutritionRecentFilter(val) {
      state.nutritionUi.recentFilter = String(val || '');
      const listEl = document.getElementById('nut-recent-list');
      if (listEl) {
        const rf = state.nutritionUi.recentFilter.trim().toLowerCase();
        const recentList = getRecentLoggedFoods(50).filter(r => !rf || r.name.toLowerCase().includes(rf));
        listEl.innerHTML = renderRecentFoodRowsHtml(recentList);
        const cntEl = document.getElementById('nut-recent-count');
        if (cntEl) cntEl.textContent = String(recentList.length);
        return;
      }
      if (typeof window.render === 'function') window.render();
    },

    setNutritionSavedFilter(val) {
      state.nutritionUi.savedFilter = String(val || '');
      const listEl = document.getElementById('nut-saved-list');
      if (listEl) {
        const sf = state.nutritionUi.savedFilter.trim().toLowerCase();
        const filtered = getSavedMeals().filter(m => !sf || String(m.name || '').toLowerCase().includes(sf) || String(m.upc || '').includes(sf));
        listEl.innerHTML = renderSavedMealRowsHtml(filtered);
        return;
      }
      if (typeof window.render === 'function') window.render();
    },

    toggleAutoSaveBarcode() {
      state.nutritionUi.autoSaveBarcode = !state.nutritionUi.autoSaveBarcode;
      if (typeof window.render === 'function') window.render();
    },

    setNutritionView(viewName, mealSlot = null) {
      stopBarcodeScanner();
      state.nutritionUi.view = viewName;
      if (mealSlot) state.nutritionUi.mealSlot = mealSlot;
      if (typeof window.render === 'function') window.render();
    },

    setNutritionAddTab(tab) {
      stopBarcodeScanner();
      state.nutritionUi.addTab = tab;
      if (typeof window.render === 'function') window.render();
    },

    setNutritionMealSlot(slot) {
      state.nutritionUi.mealSlot = slot;
      if (typeof window.render === 'function') window.render();
    },

    updateManualMacroPreview() {
      const el = document.getElementById('nut-manual-preview');
      if (!el) return;
      const f = readManualForm();
      el.innerHTML = `<span class="text-slate-400">${f.qty} × ${f.serving} =</span> <b class="text-white">${f.kcalTotal} kcal</b> • <span class="text-blue-300">${fmtMacro(f.pTotal, 'P')}</span> / <span class="text-emerald-300">${fmtMacro(f.cTotal, 'C')}</span> / <span class="text-amber-300">${fmtMacro(f.fTotal, 'F')}</span>`;
    },

    toggleDayIncomplete() {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      nut.incomplete = !nut.incomplete;
      toast(nut.incomplete ? `${k} marked Incomplete ("At Least") — excluded from TDEE` : `${k} marked Complete`);
      saveAndSync();
    },

    approveWeeklyCheckin() {
      const ck = computeWeeklyTdeeCheckin();
      if (!ck.available) {
        toast('Adaptive TDEE is still calibrating.');
        return;
      }
      if (!state.settings) state.settings = {};
      if (!state.settings.nutritionGoal) state.settings.nutritionGoal = { mode: ck.mode, autoSync: true };
      state.settings.nutritionGoal.autoSync = true;
      state.settings.nutritionTargets = {
        kcal: ck.proposedMacros.kcal,
        p: ck.proposedMacros.p,
        c: ck.proposedMacros.c,
        f: ck.proposedMacros.f
      };
      state.settings.nutritionCheckin = {
        ...(state.settings.nutritionCheckin || {}),
        lastApprovedDate: getTodayKey(),
        approvedKcal: ck.proposedMacros.kcal,
        approvedTdee: ck.tdee.estimatedTdee
      };
      const sign = ck.deltaKcal > 0 ? '+' : '';
      toast(`Weekly Check-In approved (${sign}${ck.deltaKcal} kcal → ${ck.proposedMacros.kcal} kcal)`);
      saveAndSync();
    },

    dismissWeeklyCheckin() {
      if (!state.settings) state.settings = {};
      state.settings.nutritionCheckin = {
        ...(state.settings.nutritionCheckin || {}),
        lastDismissedDate: getTodayKey()
      };
      toast('Holding current targets for 7 days.');
      saveAndSync();
    },

    stageFoodToTray(item, qtyOverride = null) {
      if (!Array.isArray(state.nutritionUi.tray)) state.nutritionUi.tray = [];
      const qty = Math.max(0.05, Math.round((Number(qtyOverride !== null ? qtyOverride : (item.qty || 1)) || 1) * 100) / 100);
      const sourceBadge = item.sourceBadge || (item.source === 'barcode' ? 'Barcode' : (item.source === 'usda' ? 'USDA' : (item.source === 'ai' ? 'AI Est' : '')));
      state.nutritionUi.tray.push({
        trayId: 'tray_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        name: String(item.name || 'Food Item').trim(),
        serving: String(item.serving || '1 serving').trim(),
        qty,
        kcal: Math.max(0, Number(item.kcal) || 0),
        p: parseOptionalNum(item.p),
        c: parseOptionalNum(item.c),
        f: parseOptionalNum(item.f),
        upc: String(item.upc || '').replace(/\D/g, ''),
        source: item.source || 'manual',
        sourceBadge
      });
      toast(`Queued "${item.name}" (${state.nutritionUi.tray.length} in tray)`);
      if (typeof window.render === 'function') window.render();
    },

    stageRecentFood(idx) {
      const filter = String(state.nutritionUi.recentFilter || '').trim().toLowerCase();
      const list = getRecentLoggedFoods(50).filter(r => !filter || r.name.toLowerCase().includes(filter));
      const item = list[idx];
      if (!item) return;
      const qty = Math.max(0.1, Number(document.getElementById(`nut-recent-qty-${idx}`)?.value) || 1);
      window.appActions.stageFoodToTray({ ...item, sourceBadge: 'Recent' }, qty);
    },

    stageSavedMeal(mealIdOrIdx) {
      const meals = getSavedMeals();
      const item = typeof mealIdOrIdx === 'number' ? meals[mealIdOrIdx] : meals.find(m => m.id === mealIdOrIdx);
      if (!item) return;
      const qtyEl = document.getElementById(`nut-saved-qty-${item.id}`) || document.getElementById(`nut-saved-qty-${mealIdOrIdx}`);
      const qty = Math.max(0.1, Number(qtyEl?.value) || 1);
      window.appActions.stageFoodToTray({ ...item, sourceBadge: 'Favorites' }, qty);
    },

    stageUsdaResult(idx) {
      const item = state.nutritionUi.searchResults?.[idx];
      if (!item) return;
      const qty = Math.max(0.1, Number(document.getElementById(`nut-usda-qty-${idx}`)?.value) || 1);
      window.appActions.stageFoodToTray({ ...item, source: 'usda', sourceBadge: 'USDA' }, qty);
    },

    stageManualFoodFromForm(saveToLibrary = false) {
      const f = readManualForm();
      if (!f.name) { toast('Enter a food or meal name.'); return; }
      if (saveToLibrary) {
        upsertFavoriteMeal({
          name: f.name,
          serving: f.serving,
          kcal: Math.round(f.kcalPer),
          p: f.pPer === null ? null : Math.round(f.pPer),
          c: f.cPer === null ? null : Math.round(f.cPer),
          f: f.fPer === null ? null : Math.round(f.fPer),
          source: 'manual'
        }, true);
      }
      window.appActions.stageFoodToTray({
        name: f.name,
        serving: f.serving,
        kcal: f.kcalPer,
        p: f.pPer,
        c: f.cPer,
        f: f.fPer,
        source: 'manual',
        sourceBadge: saveToLibrary ? 'Favorites' : 'Manual'
      }, f.qty);
    },

    updateTrayItemQty(trayId, newQty) {
      const it = (state.nutritionUi.tray || []).find(t => t.trayId === trayId);
      if (!it) return;
      it.qty = Math.max(0.05, Math.round((Number(newQty) || 1) * 100) / 100);
      if (typeof window.render === 'function') window.render();
    },

    stepTrayItemQty(trayId, delta) {
      const it = (state.nutritionUi.tray || []).find(t => t.trayId === trayId);
      if (!it) return;
      it.qty = Math.max(0.25, Math.round(((Number(it.qty) || 1) + Number(delta)) * 100) / 100);
      if (typeof window.render === 'function') window.render();
    },

    removeTrayItem(trayId) {
      state.nutritionUi.tray = (state.nutritionUi.tray || []).filter(t => t.trayId !== trayId);
      if (typeof window.render === 'function') window.render();
    },

    clearFoodTray() {
      state.nutritionUi.tray = [];
      if (typeof window.render === 'function') window.render();
    },

    commitFoodTray() {
      const tray = Array.isArray(state.nutritionUi.tray) ? state.nutritionUi.tray : [];
      if (!tray.length) return;
      const k = getSelectedDateKey();
      const targetMeal = normalizeMealSlot(state.nutritionUi.mealSlot || 'Lunch');
      let totalKcal = 0;

      tray.forEach(it => {
        const q = Math.max(0.05, Number(it.qty) || 1);
        totalKcal += Math.round((Number(it.kcal) || 0) * q);
        window.appActions.addNutritionEntry({ ...it, meal: targetMeal }, q, { silent: true });
      });

      const count = tray.length;
      state.nutritionUi.tray = [];
      state.nutritionUi.view = 'diary';
      recalcDayTotals(k);
      toast(`Logged ${count} item${count === 1 ? '' : 's'} to ${targetMeal} (${totalKcal} kcal)`);
      saveAndSync();
    },

    addNutritionEntry(entry, qtyOverride = null, opts = {}) {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      const qty = Math.max(0.05, Math.round((Number(qtyOverride !== null ? qtyOverride : (entry.qty || 1)) || 1) * 100) / 100);
      const servingUnit = String(entry.serving || entry.servingUnit || '').trim();
      const servingText = formatServingInfo(qty, servingUnit);
      const cleanName = String(entry.name || 'Food Item').trim();
      const cleanUpc = String(entry.upc || '').replace(/\D/g, '');

      const baseKcal = Number(entry.kcal) || 0;
      const baseP = parseOptionalNum(entry.p);
      const baseC = parseOptionalNum(entry.c);
      const baseF = parseOptionalNum(entry.f);

      // If qtyOverride is passed, base values are per-serving; otherwise they are already totals for qty
      const mult = qtyOverride !== null ? qty : 1;
      const perServing = qtyOverride !== null
        ? { kcal: baseKcal, p: baseP, c: baseC, f: baseF }
        : {
            kcal: baseKcal / qty,
            p: baseP === null ? null : (baseP / qty),
            c: baseC === null ? null : (baseC / qty),
            f: baseF === null ? null : (baseF / qty)
          };

      // Immutable value snapshot frozen at log time (edits to Favorites never rewrite historical logs)
      const snapshot = {
        name: cleanName,
        servingUnit,
        perServing: { kcal: perServing.kcal, p: perServing.p, c: perServing.c, f: perServing.f },
        upc: cleanUpc,
        source: entry.source || 'manual',
        sourceBadge: entry.sourceBadge || '',
        capturedAt: new Date().toISOString()
      };

      nut.entries.push({
        id: 'food_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
        name: cleanName,
        qty,
        servingUnit,
        servingInfo: servingText,
        perServing: { ...perServing },
        snapshot,
        meal: normalizeMealSlot(entry.meal || state.nutritionUi.mealSlot || 'Lunch'),
        kcal: Math.max(0, Math.round(baseKcal * mult)),
        p: baseP === null ? null : Math.max(0, Math.round(baseP * mult)),
        c: baseC === null ? null : Math.max(0, Math.round(baseC * mult)),
        f: baseF === null ? null : Math.max(0, Math.round(baseF * mult)),
        upc: cleanUpc,
        source: entry.source || 'manual',
        sourceBadge: entry.sourceBadge || '',
        ts: Date.now()
      });

      if (!opts.silent) {
        recalcDayTotals(k);
        toast(`Logged ${cleanName} (${Math.round(baseKcal * mult)} kcal)`);
        saveAndSync();
      }
    },

    deleteNutritionEntry(entryId) {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      const target = (nut.entries || []).find(e => e.id === entryId);
      const doDelete = () => {
        nut.entries = nut.entries.filter(e => e.id !== entryId);
        if (state.nutritionUi.editingId === entryId) state.nutritionUi.editingId = null;
        recalcDayTotals(k);
        saveAndSync();
      };
      if (typeof window.apexConfirm === 'function') {
        window.apexConfirm('Delete Food Entry', `Delete "${target?.name || 'this food entry'}" from ${k}?`, doDelete);
      } else if (confirm(`Delete "${target?.name || 'this food entry'}" from ${k}?`)) {
        doDelete();
      }
    },

    editNutritionEntry(entryId) {
      state.nutritionUi.editingId = (state.nutritionUi.editingId === entryId) ? null : entryId;
      if (typeof window.render === 'function') window.render();
    },

    cancelEditNutritionEntry() {
      state.nutritionUi.editingId = null;
      if (typeof window.render === 'function') window.render();
    },

    scaleEditedNutritionQty(entryId, newQtyVal) {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      const item = (nut.entries || []).find(e => e.id === entryId);
      if (!item) return;

      const q = Math.max(0.05, Number(newQtyVal) || 0);
      if (!(q > 0)) return;
      const meta = getEntryServingMeta(item);
      const per = meta.perServing;

      const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.value = Math.max(0, Math.round(v));
      };
      setVal(`nut-edit-kcal-${entryId}`, per.kcal * q);
      if (per.p !== null) setVal(`nut-edit-p-${entryId}`, per.p * q);
      if (per.c !== null) setVal(`nut-edit-c-${entryId}`, per.c * q);
      if (per.f !== null) setVal(`nut-edit-f-${entryId}`, per.f * q);
    },

    stepEditedNutritionQty(entryId, delta) {
      const qtyEl = document.getElementById(`nut-edit-qty-${entryId}`);
      if (!qtyEl) return;
      const cur = Number(qtyEl.value) || 1;
      const next = Math.max(0.25, Math.round((cur + Number(delta)) * 100) / 100);
      qtyEl.value = next;
      window.appActions.scaleEditedNutritionQty(entryId, next);
    },

    saveEditedNutritionEntry(entryId) {
      const k = getSelectedDateKey();
      const nut = getDayNutrition(k);
      const item = (nut.entries || []).find(e => e.id === entryId);
      if (!item) return;

      const meta = getEntryServingMeta(item);
      const name = document.getElementById(`nut-edit-name-${entryId}`)?.value?.trim();
      const meal = document.getElementById(`nut-edit-meal-${entryId}`)?.value || item.meal;
      const qtyInput = Number(document.getElementById(`nut-edit-qty-${entryId}`)?.value);
      const newQty = (qtyInput > 0) ? Math.round(qtyInput * 100) / 100 : meta.qty;
      const kcalRaw = parseOptionalNum(document.getElementById(`nut-edit-kcal-${entryId}`)?.value);
      const pRaw = parseOptionalInt(document.getElementById(`nut-edit-p-${entryId}`)?.value);
      const cRaw = parseOptionalInt(document.getElementById(`nut-edit-c-${entryId}`)?.value);
      const fRaw = parseOptionalInt(document.getElementById(`nut-edit-f-${entryId}`)?.value);

      if (name) item.name = name;
      item.meal = normalizeMealSlot(meal);
      item.p = pRaw;
      item.c = cRaw;
      item.f = fRaw;
      item.kcal = Math.max(0, Math.round(kcalRaw !== null && kcalRaw > 0 ? kcalRaw : (((item.p || 0) * 4) + ((item.c || 0) * 4) + ((item.f || 0) * 9))));

      const expectedKcal = Math.round(meta.perServing.kcal * newQty);
      const expectedP = meta.perServing.p === null ? null : Math.round(meta.perServing.p * newQty);
      const expectedC = meta.perServing.c === null ? null : Math.round(meta.perServing.c * newQty);
      const expectedF = meta.perServing.f === null ? null : Math.round(meta.perServing.f * newQty);
      const macrosManuallyEdited = (item.kcal !== expectedKcal || item.p !== expectedP || item.c !== expectedC || item.f !== expectedF);

      item.qty = newQty;
      item.servingUnit = meta.servingUnit;
      item.servingInfo = formatServingInfo(newQty, meta.servingUnit);
      item.perServing = macrosManuallyEdited
        ? {
            kcal: item.kcal / newQty,
            p: item.p === null ? null : (item.p / newQty),
            c: item.c === null ? null : (item.c / newQty),
            f: item.f === null ? null : (item.f / newQty)
          }
        : meta.perServing;

      state.nutritionUi.editingId = null;
      recalcDayTotals(k);
      toast(`Updated ${item.name} (${item.qty}× • ${item.kcal} kcal)`);
      saveAndSync();
    },

    toggleRecipeBuilder() {
      state.nutritionUi.recipeBuilderOpen = !state.nutritionUi.recipeBuilderOpen;
      if (typeof window.render === 'function') window.render();
    },

    async aiParseBatchRecipe() {
      const name = document.getElementById('nut-batch-name')?.value?.trim();
      const servings = Math.max(1, Number(document.getElementById('nut-batch-servings')?.value) || 4);
      const ingText = document.getElementById('nut-batch-ingredients')?.value?.trim();
      if (!ingText || state.nutritionUi.recipeLoading) {
        toast('Paste your batch ingredients first.');
        return;
      }

      const apiKey = localStorage.getItem('apex_gemini_key') || state.profile?.geminiApiKey || '';
      const model = localStorage.getItem('apex_gemini_model') || 'gemini-3.5-flash-lite';
      if (!apiKey) {
        toast('Add your Gemini API Key in Preferences first.');
        return;
      }

      state.nutritionUi.recipeLoading = true;
      if (typeof window.render === 'function') window.render();

      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [{
                text: `Calculate the TOTAL combined USDA-aligned nutrition macros for this entire batch recipe, then divide by ${servings} servings.
Recipe Name: ${name || 'Batch Meal'}
Servings: ${servings}
Ingredients:
${ingText}`
              }]
            }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 500,
              responseMimeType: 'application/json',
              responseSchema: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  kcalPerServing: { type: 'NUMBER' },
                  pPerServing: { type: 'NUMBER' },
                  cPerServing: { type: 'NUMBER' },
                  fPerServing: { type: 'NUMBER' }
                },
                required: ['name', 'kcalPerServing', 'pPerServing', 'cPerServing', 'fPerServing']
              }
            }
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);

        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);

        const meals = getSavedMeals();
        const finalName = name || parsed.name || 'Batch Recipe';
        const p = Math.max(0, Math.round(Number(parsed.pPerServing) || 0));
        const c = Math.max(0, Math.round(Number(parsed.cPerServing) || 0));
        const f = Math.max(0, Math.round(Number(parsed.fPerServing) || 0));
        const kcal = Math.max(0, Math.round(Number(parsed.kcalPerServing) || ((p * 4) + (c * 4) + (f * 9))));

        meals.unshift({
          id: 'meal_' + Date.now(),
          name: finalName,
          serving: `1/${servings} batch`,
          kcal, p, c, f
        });
        state.nutritionUi.recipeBuilderOpen = false;
        toast(`Saved "${finalName}" (${kcal} kcal • ${p}P/${c}C/${f}F per serving)`);
      } catch (err) {
        toast(`Recipe Parse Error: ${err.message}`);
      } finally {
        state.nutritionUi.recipeLoading = false;
        saveAndSync();
      }
    },

    saveBatchRecipeManual() {
      const name = document.getElementById('nut-batch-name')?.value?.trim();
      const servings = Math.max(1, Number(document.getElementById('nut-batch-servings')?.value) || 4);
      const totKcal = Number(document.getElementById('nut-batch-kcal')?.value) || 0;
      const totP = Number(document.getElementById('nut-batch-p')?.value) || 0;
      const totC = Number(document.getElementById('nut-batch-c')?.value) || 0;
      const totF = Number(document.getElementById('nut-batch-f')?.value) || 0;
      if (!name) { toast('Enter a recipe name.'); return; }

      const p = Math.round(totP / servings);
      const c = Math.round(totC / servings);
      const f = Math.round(totF / servings);
      const kcal = totKcal > 0 ? Math.round(totKcal / servings) : Math.round((p * 4) + (c * 4) + (f * 9));

      const meals = getSavedMeals();
      meals.unshift({ id: 'meal_' + Date.now(), name, serving: `1/${servings} batch`, kcal, p, c, f });
      state.nutritionUi.recipeBuilderOpen = false;
      toast(`Saved "${name}" (${kcal} kcal per serving)`);
      saveAndSync();
    },

    addManualFoodFromForm(saveToLibrary = false) {
      const f = readManualForm();
      if (!f.name) { toast('Enter a food or meal name.'); return; }

      if (saveToLibrary) {
        const meals = getSavedMeals();
        meals.unshift({
          id: 'meal_' + Date.now(),
          name: f.name,
          serving: f.serving,
          kcal: Math.round(f.kcalPer),
          p: Math.round(f.pPer),
          c: Math.round(f.cPer),
          f: Math.round(f.fPer)
        });
      }

      window.appActions.addNutritionEntry({
        name: f.name,
        serving: f.serving,
        qty: f.qty,
        kcal: f.kcalTotal,
        p: f.pTotal,
        c: f.cTotal,
        f: f.fTotal,
        source: 'manual'
      });
      state.nutritionUi.view = 'diary';
      if (typeof window.render === 'function') window.render();
    },

    logUsdaResult(idx) {
      const item = state.nutritionUi.searchResults?.[idx];
      if (!item) return;
      const qty = Math.max(0.1, Number(document.getElementById(`nut-usda-qty-${idx}`)?.value) || 1);
      window.appActions.addNutritionEntry(item, qty);
      state.nutritionUi.view = 'diary';
      if (typeof window.render === 'function') window.render();
    },

    logSavedMeal(mealIdOrIdx) {
      const meals = getSavedMeals();
      const item = typeof mealIdOrIdx === 'number'
        ? meals[mealIdOrIdx]
        : meals.find(m => m.id === mealIdOrIdx);
      if (!item) return;
      const qtyEl = document.getElementById(`nut-saved-qty-${item.id}`) || document.getElementById(`nut-saved-qty-${mealIdOrIdx}`);
      const qty = Math.max(0.1, Number(qtyEl?.value) || 1);
      window.appActions.addNutritionEntry(item, qty);
      state.nutritionUi.view = 'diary';
      if (typeof window.render === 'function') window.render();
    },

    saveMealToLibraryFromForm() {
      const name = document.getElementById('nut-saved-name')?.value?.trim();
      const serving = document.getElementById('nut-saved-serving')?.value?.trim() || '1 serving';
      const kcal = Number(document.getElementById('nut-saved-kcal')?.value) || 0;
      const p = Number(document.getElementById('nut-saved-p')?.value) || 0;
      const c = Number(document.getElementById('nut-saved-c')?.value) || 0;
      const f = Number(document.getElementById('nut-saved-f')?.value) || 0;
      if (!name) { toast('Enter a meal name to save.'); return; }
      const calcKcal = kcal > 0 ? kcal : Math.round((p * 4) + (c * 4) + (f * 9));
      const meals = getSavedMeals();
      meals.unshift({ id: 'meal_' + Date.now(), name, serving, kcal: calcKcal, p: Math.round(p), c: Math.round(c), f: Math.round(f) });
      toast(`Saved "${name}" to Meal Library`);
      saveAndSync();
    },

    deleteSavedMeal(mealId) {
      const target = getSavedMeals().find(m => m.id === mealId);
      const doDelete = () => {
        state.settings.savedMeals = getSavedMeals().filter(m => m.id !== mealId);
        saveAndSync();
      };
      if (typeof window.apexConfirm === 'function') {
        window.apexConfirm('Delete Saved Meal', `Delete saved meal "${target?.name || 'this meal'}" from your library?`, doDelete);
      } else if (confirm(`Delete saved meal "${target?.name || 'this meal'}"?`)) {
        doDelete();
      }
    },

    setNutritionGoalMode(modeKey) {
      if (!state.settings) state.settings = {};
      if (!state.settings.nutritionGoal) state.settings.nutritionGoal = { mode: 'maintain', autoSync: true };
      state.settings.nutritionGoal.mode = modeKey;
      state.settings.nutritionGoal.autoSync = true;
      const auto = calculateAutoMacroTargets(modeKey);
      state.settings.nutritionTargets = { kcal: auto.kcal, p: auto.p, c: auto.c, f: auto.f };
      toast(`Goal set to ${NUTRITION_GOALS[modeKey]?.label || modeKey}: ${auto.kcal} kcal (${auto.p}P/${auto.c}C/${auto.f}F)`);
      saveAndSync();
    },

    enableAutoMacroTargets() {
      if (!state.settings) state.settings = {};
      const prev = state.settings.nutritionGoal || {};
      const mode = prev.mode || 'maintain';
      state.settings.nutritionGoal = { ...prev, mode, autoSync: true };
      const auto = calculateAutoMacroTargets(mode);
      state.settings.nutritionTargets = { kcal: auto.kcal, p: auto.p, c: auto.c, f: auto.f };
      toast(`Auto-calculated macros: ${auto.kcal} kcal`);
      saveAndSync();
    },

    setNutritionBodyFat(val) {
      if (!state.profile) state.profile = {};
      const raw = String(val ?? '').trim();
      if (!raw) {
        delete state.profile.bodyFatPct;
        toast('Cleared estimated body fat %');
      } else {
        const num = parseFloat(raw);
        if (isNaN(num) || num < 3 || num > 60) {
          toast('Enter a body fat % between 3 and 60');
          return;
        }
        state.profile.bodyFatPct = Math.round(num * 10) / 10;
        const guide = computeBodyFatGuidance(state.profile.bodyFatPct, state.profile.sex);
        toast(`Est. BF set to ${state.profile.bodyFatPct}% (${guide?.tertileLabel || ''})`);
      }
      if (state.settings?.nutritionGoal?.autoSync !== false && state.settings?.nutritionGoal?.proteinMode === 'evidence') {
        const auto = calculateAutoMacroTargets(state.settings?.nutritionGoal?.mode || 'maintain');
        state.settings.nutritionTargets = { kcal: auto.kcal, p: auto.p, c: auto.c, f: auto.f };
      }
      saveAndSync();
    },

    setNutritionProteinMode(pMode) {
      if (!state.settings) state.settings = {};
      const prev = state.settings.nutritionGoal || { mode: 'maintain', autoSync: true };
      const normalized = pMode === 'evidence' ? 'evidence' : 'standard';
      state.settings.nutritionGoal = { ...prev, proteinMode: normalized };
      if (state.settings.nutritionGoal.autoSync !== false) {
        const auto = calculateAutoMacroTargets(state.settings.nutritionGoal.mode || 'maintain');
        state.settings.nutritionTargets = { kcal: auto.kcal, p: auto.p, c: auto.c, f: auto.f };
        toast(`Protein mode: ${normalized === 'evidence' ? `Evidence (${auto.pPerKg} g/kg)` : 'Standard (~1 g/lb)'} → ${auto.p}g P`);
      } else {
        toast(`Protein mode set to ${normalized === 'evidence' ? 'Evidence (1.6–2.5 g/kg)' : 'Standard (~1 g/lb)'}`);
      }
      saveAndSync();
    },

    updateNutritionTarget(field, val) {
      if (!state.settings) state.settings = {};
      const cur = getNutritionTargets();
      const prev = state.settings.nutritionGoal || {};
      state.settings.nutritionGoal = { ...prev, mode: cur.mode || 'maintain', autoSync: false };
      state.settings.nutritionTargets = { kcal: cur.kcal, p: cur.p, c: cur.c, f: cur.f };
      state.settings.nutritionTargets[field] = Math.max(0, Math.round(Number(val) || 0));
      saveAndSync();
    },

    saveUsdaApiKey(val) {
      localStorage.setItem('apex_usda_key', String(val || '').trim());
      toast('USDA FoodData API Key saved');
    },

    async aiQuickLogFood(imagePayload = null) {
      const inputEl = document.getElementById('nut-ai-input');
      const text = inputEl?.value?.trim() || '';
      if ((!text && !imagePayload) || state.nutritionUi.aiLoading) return;

      const apiKey = localStorage.getItem('apex_gemini_key') || state.profile?.geminiApiKey || '';
      const model = localStorage.getItem('apex_gemini_model') || 'gemini-3.5-flash-lite';
      if (!apiKey) {
        toast('Add your Gemini API Key in Preferences first.');
        return;
      }

      state.nutritionUi.aiLoading = true;
      if (typeof window.render === 'function') window.render();

      try {
        const parts = [{
          text: `Identify each distinct food item and portion in this meal so our app can look up authoritative macros in Favorites/USDA.
Return clean search terms (searchQuery) for database matching, numeric serving multiplier (qty), unit description (unit), and fallback macro estimates ONLY for cases where no database match exists.
${text ? 'Meal description: ' + text : 'Analyze the attached meal photo.'}`
        }];
        if (imagePayload && imagePayload.base64) {
          parts.push({
            inlineData: {
              mimeType: imagePayload.mimeType || 'image/jpeg',
              data: imagePayload.base64
            }
          });
        }

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 900,
              responseMimeType: 'application/json',
              responseSchema: {
                type: 'OBJECT',
                properties: {
                  items: {
                    type: 'ARRAY',
                    items: {
                      type: 'OBJECT',
                      properties: {
                        name: { type: 'STRING' },
                        searchQuery: { type: 'STRING' },
                        qty: { type: 'NUMBER' },
                        unit: { type: 'STRING' },
                        estKcal: { type: 'NUMBER' },
                        estP: { type: 'NUMBER' },
                        estC: { type: 'NUMBER' },
                        estF: { type: 'NUMBER' }
                      },
                      required: ['name', 'searchQuery', 'qty', 'unit', 'estKcal', 'estP', 'estC', 'estF']
                    }
                  }
                },
                required: ['items']
              }
            }
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || `HTTP ${res.status}`);

        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        const items = Array.isArray(parsed.items) ? parsed.items : [];
        if (!items.length) throw new Error('No food items identified.');

        // Model Suggests, Database Counts: resolve each item against Favorites -> Recents -> USDA -> AI Est fallback
        const resolved = await Promise.all(items.map(it => resolveParsedMealItemToDb(it)));
        if (!Array.isArray(state.nutritionUi.tray)) state.nutritionUi.tray = [];
        resolved.forEach(r => {
          state.nutritionUi.tray.push({
            trayId: 'tray_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            ...r
          });
        });
        if (inputEl) inputEl.value = '';
        const dbHits = resolved.filter(r => r.sourceBadge !== 'AI Est').length;
        toast(`Staged ${resolved.length} item(s) in tray (${dbHits} DB matched) — review & commit`);
      } catch (err) {
        console.error('AI Quick-Log Error:', err);
        toast(`AI Parse Error: ${err.message}`);
      } finally {
        state.nutritionUi.aiLoading = false;
        if (typeof window.render === 'function') window.render();
      }
    },

    aiQuickLogPhoto(event) {
      const file = event?.target?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const resStr = String(reader.result || '');
        const commaIdx = resStr.indexOf(',');
        const base64 = commaIdx >= 0 ? resStr.slice(commaIdx + 1) : resStr;
        window.appActions.aiQuickLogFood({ base64, mimeType: file.type || 'image/jpeg' });
      };
      reader.readAsDataURL(file);
      if (event.target) event.target.value = '';
    },

    async searchUsdaFoods() {
      const q = document.getElementById('nut-usda-query')?.value?.trim();
      if (!q || state.nutritionUi.searchLoading) return;
      state.nutritionUi.searchQuery = q;
      state.nutritionUi.searchLoading = true;
      if (typeof window.render === 'function') window.render();

      const usdaKey = localStorage.getItem('apex_usda_key') || 'DEMO_KEY';
      try {
        const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(usdaKey)}&query=${encodeURIComponent(q)}&pageSize=12`;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message || `USDA HTTP ${res.status}`);

        state.nutritionUi.searchResults = (data.foods || []).map(food => {
          const getN = (num) => {
            const found = (food.foodNutrients || []).find(n => String(n.nutrientNumber) === String(num));
            return (found && found.value !== undefined && found.value !== null && !isNaN(Number(found.value)))
              ? Math.max(0, Math.round(Number(found.value)))
              : null;
          };
          const p = getN('203');
          const c = getN('205');
          const f = getN('204');
          const rawKcal = getN('208') ?? getN('957');
          const kcal = rawKcal !== null ? rawKcal : Math.round(((p || 0) * 4) + ((c || 0) * 4) + ((f || 0) * 9));
          const brand = food.brandOwner ? ` (${food.brandOwner})` : '';
          return {
            name: `${food.description}${brand}`.slice(0, 65),
            serving: food.servingSize ? `${food.servingSize} ${food.servingSizeUnit || 'g'}` : '100g',
            kcal,
            p, c, f,
            source: 'usda',
            sourceBadge: 'USDA'
          };
        });
      } catch (err) {
        toast(`USDA Search Error: ${err.message}`);
        state.nutritionUi.searchResults = [];
      } finally {
        state.nutritionUi.searchLoading = false;
        if (typeof window.render === 'function') window.render();
      }
    },

    async lookupBarcode(upcOverride = null) {
      const upc = (upcOverride || document.getElementById('nut-barcode-input')?.value || '').replace(/\D/g, '');
      if (!upc) { toast('Enter or scan a UPC barcode.'); return; }
      const qty = Math.max(0.1, Number(document.getElementById('nut-barcode-qty')?.value) || 1);

      // Fast-path: if this UPC is already in Favorites, log immediately with your saved macros
      const cachedFav = getSavedMeals().find(m => m.upc && String(m.upc).replace(/\D/g, '') === upc);
      if (cachedFav) {
        window.appActions.addNutritionEntry({ ...cachedFav, sourceBadge: 'Favorites' }, qty);
        state.nutritionUi.view = 'diary';
        if (typeof window.render === 'function') window.render();
        return;
      }

      state.nutritionUi.barcodeLoading = true;
      if (typeof window.render === 'function') window.render();

      try {
        const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${upc}.json`);
        const data = await res.json();
        if (!res.ok || data.status !== 1 || !data.product) {
          throw new Error('Barcode not found in Open Food Facts.');
        }
        const prod = data.product;
        const n = prod.nutriments || {};
        const name = prod.product_name || `UPC ${upc}`;
        const serving = prod.serving_size || '100g';
        const rawKcal = parseOptionalInt(n['energy-kcal_serving'] ?? n['energy-kcal_100g']);
        const p = parseOptionalInt(n.proteins_serving ?? n.proteins_100g);
        const c = parseOptionalInt(n.carbohydrates_serving ?? n.carbohydrates_100g);
        const f = parseOptionalInt(n.fat_serving ?? n.fat_100g);
        const kcal = rawKcal !== null ? rawKcal : Math.round(((p || 0) * 4) + ((c || 0) * 4) + ((f || 0) * 9));
        const finalItem = {
          name,
          serving,
          kcal,
          p, c, f,
          upc,
          source: 'barcode',
          sourceBadge: 'Barcode'
        };
        if (state.nutritionUi.autoSaveBarcode !== false) {
          upsertFavoriteMeal(finalItem, true);
        }
        window.appActions.addNutritionEntry(finalItem, qty);
        if (state.nutritionUi.autoSaveBarcode !== false) {
          toast(`Logged & saved "${name}" to Favorites`);
        }
        state.nutritionUi.view = 'diary';
      } catch (err) {
        toast(err.message || 'Barcode lookup failed.');
      } finally {
        state.nutritionUi.barcodeLoading = false;
        if (typeof window.render === 'function') window.render();
      }
    },

    toggleBarcodeScanner() {
      if (state.nutritionUi.scannerActive) {
        stopBarcodeScanner();
        if (typeof window.render === 'function') window.render();
        return;
      }
      if (typeof window.Html5Qrcode === 'undefined') {
        toast('Camera scanner library not loaded — use manual UPC input.');
        return;
      }
      state.nutritionUi.scannerActive = true;
      if (typeof window.render === 'function') window.render();

      setTimeout(() => {
        const el = document.getElementById('apex-barcode-reader');
        if (!el) return;
        qrScannerInstance = new window.Html5Qrcode('apex-barcode-reader');
        qrScannerInstance.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 120 } },
          (decodedText) => {
            stopBarcodeScanner();
            window.appActions.lookupBarcode(decodedText);
          },
          () => {}
        ).catch(err => {
          toast(`Camera error: ${err.message || err}`);
          stopBarcodeScanner();
          if (typeof window.render === 'function') window.render();
        });
      }, 100);
    }
  });

  // Adaptive TDEE Card Renderer (Mounted inside Analytics -> BW & Nutrition -> Targets)
  window.renderAdaptiveTdeeCard = function() {
    const tdee = computeAdaptiveTdee(21);
    if (!tdee.ready) {
      return `
        <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-xl">
          <div class="flex justify-between items-center border-b border-sub pb-2">
            <span class="text-[10px] text-accent font-bold uppercase">Adaptive TDEE Engine</span>
            <span class="text-[9px] text-slate-400">Calibrating</span>
          </div>
          <div class="text-[10px] text-slate-400 leading-relaxed">${tdee.message}</div>
        </div>
      `;
    }

    const bw = getLatestBwForNutrition();
    const avgDeficit = Math.round((Number(tdee.estimatedTdee) || 0) - (Number(tdee.avgKcal) || 0));
    const weeklyLossPct = (bw > 0 && Number(tdee.weeklyBwDelta) < 0)
      ? (Math.abs(Number(tdee.weeklyBwDelta)) / bw) * 100
      : 0;
    const showDeficitGuardrail = avgDeficit >= 450 || weeklyLossPct >= 1.0;

    return `
      <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
        <div class="flex justify-between items-center border-b border-sub pb-2">
          <div>
            <span class="text-[10px] text-accent font-bold uppercase">Adaptive TDEE Engine (21-Day)</span>
            <div class="text-[9px] text-slate-400">Dynamic expenditure from ${tdee.kcalDays} calorie logs & ${tdee.bwDays} weigh-ins</div>
          </div>
          <span class="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[9px] font-bold">${tdee.confidence} Confidence</span>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center">
          <div class="bg-input p-2.5 rounded-2xl border border-sub">
            <div class="text-[8.5px] text-slate-400 uppercase">Est. TDEE</div>
            <div class="text-base font-black text-accent mt-0.5">${tdee.estimatedTdee}</div>
            <div class="text-[8px] text-slate-500">kcal / day</div>
          </div>
          <div class="bg-input p-2.5 rounded-2xl border border-sub">
            <div class="text-[8.5px] text-slate-400 uppercase">Avg Intake</div>
            <div class="text-sm font-bold text-white mt-0.5">${tdee.avgKcal}</div>
            <div class="text-[8px] text-slate-500">kcal / day</div>
          </div>
          <div class="bg-input p-2.5 rounded-2xl border border-sub">
            <div class="text-[8.5px] text-slate-400 uppercase">BW Trend</div>
            <div class="text-sm font-bold ${tdee.weeklyBwDelta <= 0 ? 'text-teal-300' : 'text-amber-300'} mt-0.5">${tdee.weeklyBwDelta > 0 ? '+' : ''}${tdee.weeklyBwDelta}</div>
            <div class="text-[8px] text-slate-500">lbs / week</div>
          </div>
        </div>
        ${showDeficitGuardrail ? `
          <div class="p-2.5 rounded-2xl border sem-warn text-[10px] leading-relaxed">
            <div class="font-bold uppercase tracking-wider text-[9px]">⚠ Deficit Guardrail (${avgDeficit > 0 ? `-${avgDeficit} kcal/d` : ''}${avgDeficit > 0 && weeklyLossPct > 0 ? ' • ' : ''}${weeklyLossPct > 0 ? `-${weeklyLossPct.toFixed(1)}% BW/wk` : ''})</div>
            <div class="mt-0.5 opacity-90">Strength can still climb, but hypertrophy &amp; recomp are typically blunted above ~450–500 kcal/day. Consider keeping protein at 2.2–2.5 g/kg or easing the deficit toward 200–400 kcal/day.</div>
          </div>
        ` : ''}
      </div>
    `;
  };

  // Full Nutrition Screen Renderer (Meal-Grouped Diary + Add Food Panel + Targets)
  window.renderNutritionScreen = function() {
    const dKey = getSelectedDateKey();
    const nut = getDayNutrition(dKey);
    const targets = getNutritionTargets();
    const ui = state.nutritionUi;
    const savedMeals = getSavedMeals();
    const usdaKey = localStorage.getItem('apex_usda_key') || '';

    const pct = (val, max) => Math.min(100, Math.round(((Number(val) || 0) / Math.max(1, Number(max) || 1)) * 100));
    const remKcal = targets.kcal - nut.totals.kcal;

    // Group entries by Meal Slot
    const mealCardsHtml = MEAL_SLOTS.map(slot => {
      const items = (nut.entries || []).filter(e => normalizeMealSlot(e.meal) === slot);
      const sub = items.reduce((acc, it) => {
        acc.kcal += Number(it.kcal) || 0;
        acc.p += Number(it.p) || 0;
        acc.c += Number(it.c) || 0;
        acc.f += Number(it.f) || 0;
        return acc;
      }, { kcal: 0, p: 0, c: 0, f: 0 });

      return `
        <div class="bg-card-sub p-3.5 rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
          <div class="flex justify-between items-center border-b border-sub/60 pb-2">
            <div>
              <div class="font-bold text-white text-xs">${slot}</div>
              <div class="text-[9px] text-slate-400 mt-0.5">
                <b class="text-accent">${Math.round(sub.kcal)} kcal</b> • <span class="text-blue-300">${Math.round(sub.p)}P</span> / <span class="text-emerald-300">${Math.round(sub.c)}C</span> / <span class="text-amber-300">${Math.round(sub.f)}F</span>
              </div>
            </div>
            <div class="flex items-center space-x-1.5">
              <button type="button" onclick="appActions.copyYesterdayMeal('${slot}')" title="Copy most recent ${slot} (up to 14 days back)" class="px-2 py-1 bg-input hover:bg-slate-800 border border-sub text-slate-300 hover:text-white font-bold rounded-xl text-[9.5px] tactile">
                ↺ Last
              </button>
              <button type="button" onclick="appActions.setNutritionView('add', '${slot}')" class="px-3 py-1 bg-input hover:bg-blue-600 hover:text-white border border-sub text-accent font-bold rounded-xl text-[10px] tactile">
                + Add
              </button>
            </div>
          </div>
          ${items.length ? `
            <div class="space-y-1.5">
              ${items.map(e => {
                if (ui.editingId === e.id) {
                  const sMeta = getEntryServingMeta(e);
                  return `
                    <div class="bg-input p-2.5 rounded-xl border border-accent/60 space-y-2 text-[10.5px]">
                      <div class="grid grid-cols-12 gap-1.5">
                        <input type="text" id="nut-edit-name-${e.id}" value="${String(e.name || '').replace(/"/g, '&quot;')}" class="col-span-8 bg-card-sub border border-sub rounded-lg px-2 py-1 text-white text-[10.5px] font-bold">
                        <select id="nut-edit-meal-${e.id}" class="col-span-4 bg-card-sub border border-sub rounded-lg px-1.5 py-1 text-accent text-[10px] font-bold">
                          ${MEAL_SLOTS.map(m => `<option value="${m}" ${normalizeMealSlot(e.meal) === m ? 'selected' : ''}>${m}</option>`).join('')}
                        </select>
                      </div>
                      <div class="flex items-center justify-between gap-1.5 bg-card-sub/60 p-1.5 rounded-lg border border-sub/70">
                        <div class="text-[9px] text-slate-400 uppercase font-bold truncate pl-0.5">
                          Servings${sMeta.servingUnit ? ` <span class="text-slate-300 normal-case">(${sMeta.servingUnit})</span>` : ''}
                        </div>
                        <div class="flex items-center space-x-1 shrink-0">
                          <button type="button" onclick="appActions.stepEditedNutritionQty('${e.id}', -0.5)" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded text-[9.5px] font-bold text-slate-300 hover:text-white tactile">-0.5</button>
                          <button type="button" onclick="appActions.stepEditedNutritionQty('${e.id}', -0.25)" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded text-[9.5px] font-bold text-slate-300 hover:text-white tactile">-.25</button>
                          <input type="number" id="nut-edit-qty-${e.id}" step="0.25" min="0.05" value="${sMeta.qty}" oninput="appActions.scaleEditedNutritionQty('${e.id}', this.value)" class="w-12 bg-input border border-accent/50 rounded py-0.5 text-center text-accent font-black text-[10.5px]">
                          <button type="button" onclick="appActions.stepEditedNutritionQty('${e.id}', 0.25)" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded text-[9.5px] font-bold text-accent hover:text-white tactile">+.25</button>
                          <button type="button" onclick="appActions.stepEditedNutritionQty('${e.id}', 0.5)" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded text-[9.5px] font-bold text-accent hover:text-white tactile">+0.5</button>
                        </div>
                      </div>
                      <div class="grid grid-cols-4 gap-1.5">
                        <div class="space-y-0.5">
                          <div class="text-[8px] text-slate-400 text-center uppercase">Kcal</div>
                          <input type="number" id="nut-edit-kcal-${e.id}" value="${e.kcal}" placeholder="kcal" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-white text-[10px] font-bold">
                        </div>
                        <div class="space-y-0.5">
                          <div class="text-[8px] text-blue-300 text-center uppercase">P (g)</div>
                          <input type="number" id="nut-edit-p-${e.id}" value="${e.p !== null && e.p !== undefined ? e.p : ''}" placeholder="—" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-blue-300 text-[10px] font-bold">
                        </div>
                        <div class="space-y-0.5">
                          <div class="text-[8px] text-emerald-300 text-center uppercase">C (g)</div>
                          <input type="number" id="nut-edit-c-${e.id}" value="${e.c !== null && e.c !== undefined ? e.c : ''}" placeholder="—" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-emerald-300 text-[10px] font-bold">
                        </div>
                        <div class="space-y-0.5">
                          <div class="text-[8px] text-amber-300 text-center uppercase">F (g)</div>
                          <input type="number" id="nut-edit-f-${e.id}" value="${e.f !== null && e.f !== undefined ? e.f : ''}" placeholder="—" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-amber-300 text-[10px] font-bold">
                        </div>
                      </div>
                      <div class="flex justify-end space-x-1.5">
                        <button type="button" onclick="appActions.cancelEditNutritionEntry()" class="px-2.5 py-1 bg-card-sub border border-sub rounded-lg text-[9.5px] text-slate-300">Cancel</button>
                        <button type="button" onclick="appActions.saveEditedNutritionEntry('${e.id}')" class="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg text-[9.5px] text-white font-bold">Save</button>
                      </div>
                    </div>
                  `;
                }
                return `
                  <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center text-[10.5px]">
                    <div class="min-w-0 pr-2">
                      <div class="font-bold text-white truncate">${e.name}</div>
                      <div class="text-[9px] text-slate-400 mt-0.5">
                        ${e.servingInfo ? `<span class="text-slate-300">${e.servingInfo}</span> • ` : ''}<span class="text-blue-300">${fmtMacro(e.p, 'P')}</span> / <span class="text-emerald-300">${fmtMacro(e.c, 'C')}</span> / <span class="text-amber-300">${fmtMacro(e.f, 'F')}</span>${e.sourceBadge ? ` • <span class="text-slate-500">${e.sourceBadge}</span>` : ''}
                      </div>
                    </div>
                    <div class="flex items-center space-x-1 shrink-0">
                      <span class="font-black text-accent mr-0.5">${e.kcal}</span>
                      <button type="button" onclick="appActions.favoriteDiaryEntry('${e.id}')" title="${isMealInFavorites(e.name, e.upc) ? 'Saved in Favorites (tap to update)' : 'Save to Favorites'}" class="p-1 inline-flex items-center justify-center transition tactile ${isMealInFavorites(e.name, e.upc) ? 'text-accent' : 'text-slate-500 hover:text-accent'}">${window.apexIcon ? window.apexIcon('star','w-3 h-3') : '★'}</button>
                      <button type="button" onclick="appActions.editNutritionEntry('${e.id}')" title="Edit entry" class="text-slate-400 hover:text-white p-1 inline-flex items-center justify-center">${window.apexIcon ? window.apexIcon('edit','w-3 h-3') : 'Edit'}</button>
                      <button type="button" onclick="appActions.deleteNutritionEntry('${e.id}')" title="Delete entry" class="text-slate-500 hover:text-rose-400 px-1 font-bold">✕</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="text-[9.5px] text-slate-500 py-1 px-1">Nothing logged for ${slot.toLowerCase()} yet.</div>`}
        </div>
      `;
    }).join('');

    return `
      <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
        <!-- Header Bar (Responsive 2-Row on Mobile so Date Never Clips) -->
        <div class="border-b border-sub pb-2.5 text-xs font-bold text-white font-mono w-full space-y-2 sm:space-y-0 sm:flex sm:justify-between sm:items-center sm:gap-2">
          <div class="flex justify-between items-center gap-2">
            <span class="flex items-center gap-1.5 shrink-0">
              <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>
              <span>Nutrition</span>
            </span>
            <div class="flex items-center space-x-1.5 sm:hidden">
              ${ui.view === 'diary' ? `
                <button type="button" onclick="appActions.toggleNutritionCopyPanel()" class="px-2.5 py-1 rounded-xl border text-[10px] font-bold tactile whitespace-nowrap ${ui.copyPanelOpen ? 'bg-blue-600 text-white border-blue-500' : 'bg-input border-sub text-slate-300 hover:text-white'}" title="Copy meals or a full day from any prior date">
                  ↺ Copy
                </button>
              ` : ''}
              <button type="button" onclick="appActions.setNutritionView('${ui.view === 'targets' ? 'diary' : 'targets'}')" class="px-2.5 py-1 rounded-xl border text-[10px] font-bold tactile whitespace-nowrap ${ui.view === 'targets' ? 'bg-accent text-black border-accent' : 'bg-input border-sub text-slate-200 hover:border-accent'}">
                ${ui.view === 'targets' ? '← Diary' : 'Targets'}
              </button>
            </div>
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-1.5">
            <div class="flex items-center space-x-1.5 flex-1 sm:flex-initial justify-center">
              <button type="button" onclick="appActions.stepNutritionDate(-1)" class="w-7 h-7 sm:w-6 sm:h-6 bg-input border border-sub rounded-lg text-slate-300 hover:text-white flex items-center justify-center text-xs tactile shrink-0">&lsaquo;</button>
              <input type="date" value="${dKey}" onchange="appActions.setNutritionDate(this.value)" class="flex-1 sm:flex-initial min-w-[140px] max-w-[180px] bg-input border border-sub rounded-xl px-2.5 py-1 text-[11px] sm:text-[10px] text-white font-mono text-center">
              <button type="button" onclick="appActions.stepNutritionDate(1)" class="w-7 h-7 sm:w-6 sm:h-6 bg-input border border-sub rounded-lg text-slate-300 hover:text-white flex items-center justify-center text-xs tactile shrink-0">&rsaquo;</button>
            </div>
            <div class="hidden sm:flex items-center space-x-1.5 shrink-0">
              ${ui.view === 'diary' ? `
                <button type="button" onclick="appActions.toggleNutritionCopyPanel()" class="px-2 py-1 rounded-xl border text-[10px] font-bold tactile whitespace-nowrap ${ui.copyPanelOpen ? 'bg-blue-600 text-white border-blue-500' : 'bg-input border-sub text-slate-300 hover:text-white'}" title="Copy meals or a full day from any prior date">
                  ↺ Copy
                </button>
              ` : ''}
              <button type="button" onclick="appActions.setNutritionView('${ui.view === 'targets' ? 'diary' : 'targets'}')" class="px-2.5 py-1 rounded-xl border text-[10px] font-bold tactile whitespace-nowrap ${ui.view === 'targets' ? 'bg-accent text-black border-accent' : 'bg-input border-sub text-slate-200 hover:border-accent'}">
                ${ui.view === 'targets' ? '← Diary' : 'Targets'}
              </button>
            </div>
          </div>
        </div>

        <!-- Compact Daily Macro Summary Card with SVG Progress Ring -->
        ${(() => {
          const kcalPct = pct(nut.totals.kcal, targets.kcal);
          const ringR = 36;
          const ringC = Math.round(2 * Math.PI * ringR * 10) / 10;
          const ringOff = Math.round(ringC * (1 - (kcalPct / 100)) * 10) / 10;
          const ringStroke = remKcal < 0 ? '#f43f5e' : 'var(--accent-primary, #38bdf8)';
          return `
            <div class="bg-card-sub p-3.5 rounded-3xl border border-sub font-mono text-xs shadow-xl">
              <div class="flex items-center gap-3.5">
                <!-- SVG Calorie Ring -->
                <div class="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg class="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                    <circle cx="44" cy="44" r="${ringR}" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="7" />
                    <circle cx="44" cy="44" r="${ringR}" fill="none" stroke="${ringStroke}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${ringC}" stroke-dashoffset="${ringOff}" />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
                    <span class="text-sm font-black ${remKcal >= 0 ? 'text-white' : 'text-rose-400'}">${Math.abs(remKcal)}</span>
                    <span class="text-[8px] uppercase text-slate-400 font-bold">${remKcal >= 0 ? 'kcal left' : 'over'}</span>
                  </div>
                </div>

                <!-- Right Side: Totals + P/C/F Bars -->
                <div class="flex-1 min-w-0 space-y-2">
                  <div class="flex justify-between items-center gap-1.5">
                    <span class="text-[9px] text-slate-400 uppercase font-bold truncate">${NUTRITION_GOALS[targets.mode]?.label || 'Maintain'}</span>
                    <span class="text-[11px] font-bold text-white shrink-0">${nut.incomplete ? '≥ ' : ''}${nut.totals.kcal} <span class="text-slate-400 font-normal">/ ${targets.kcal}</span></span>
                  </div>
                  <div class="space-y-1.5">
                    <div class="space-y-0.5">
                      <div class="flex justify-between text-[9px]"><span class="text-blue-300 font-bold">Protein</span><span class="text-slate-200">${(nut.incomplete || nut.unknownFields?.p) ? '≥ ' : ''}${nut.totals.p} / ${targets.p}g</span></div>
                      <div class="w-full h-1.5 bg-input rounded-full overflow-hidden"><div class="h-full bg-blue-500 rounded-full" style="width: ${pct(nut.totals.p, targets.p)}%"></div></div>
                    </div>
                    <div class="space-y-0.5">
                      <div class="flex justify-between text-[9px]"><span class="text-emerald-300 font-bold">Carbs</span><span class="text-slate-200">${(nut.incomplete || nut.unknownFields?.c) ? '≥ ' : ''}${nut.totals.c} / ${targets.c}g</span></div>
                      <div class="w-full h-1.5 bg-input rounded-full overflow-hidden"><div class="h-full bg-emerald-500 rounded-full" style="width: ${pct(nut.totals.c, targets.c)}%"></div></div>
                    </div>
                    <div class="space-y-0.5">
                      <div class="flex justify-between text-[9px]"><span class="text-amber-300 font-bold">Fat</span><span class="text-slate-200">${(nut.incomplete || nut.unknownFields?.f) ? '≥ ' : ''}${nut.totals.f} / ${targets.f}g</span></div>
                      <div class="w-full h-1.5 bg-input rounded-full overflow-hidden"><div class="h-full bg-amber-500 rounded-full" style="width: ${pct(nut.totals.f, targets.f)}%"></div></div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="mt-2.5 pt-2 border-t border-sub/50 flex flex-wrap justify-between items-center gap-2 text-[9px]">
                <span class="${nut.incomplete ? 'text-amber-300 font-bold' : 'text-slate-400'}">
                  ${nut.incomplete ? 'At Least (Incomplete Day — Excluded from Adaptive TDEE)' : 'Complete Day (Included in Adaptive TDEE)'}
                </span>
                <button type="button" onclick="appActions.toggleDayIncomplete()" class="px-2 py-0.5 rounded-lg border font-bold tactile ${nut.incomplete ? 'bg-amber-500/20 border-amber-500/60 text-amber-200' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                  ${nut.incomplete ? '✓ Mark Complete' : 'Mark Incomplete'}
                </button>
              </div>
            </div>
          `;
        })()}

        ${ui.view === 'diary' ? `
          ${ui.copyPanelOpen ? (() => {
            const priorDays = getLoggedNutritionDays(dKey, 21);
            const srcDate = ui.copySourceDate && priorDays.some(d => d.dateKey === ui.copySourceDate)
              ? ui.copySourceDate
              : (priorDays[0]?.dateKey || '');
            const srcEntries = srcDate ? (state.dayLogs?.[srcDate]?.nutrition?.entries || []) : [];
            return `
              <div class="bg-card-sub p-3.5 rounded-3xl border border-accent/40 space-y-2.5 font-mono text-xs shadow-lg">
                <div class="flex justify-between items-center">
                  <span class="text-[10px] text-accent font-bold uppercase">↺ Copy From Any Prior Day</span>
                  <button type="button" onclick="appActions.toggleNutritionCopyPanel()" class="text-slate-400 hover:text-white text-xs">✕</button>
                </div>
                ${priorDays.length ? `
                  <div class="flex gap-2">
                    <select onchange="appActions.setNutritionCopySourceDate(this.value)" class="flex-1 bg-input border border-sub rounded-xl px-2.5 py-1.5 text-white font-bold text-[11px]">
                      ${priorDays.map(d => `<option value="${d.dateKey}" ${d.dateKey === srcDate ? 'selected' : ''}>${d.dateKey} • ${d.kcal} kcal (${d.count} items)</option>`).join('')}
                    </select>
                    <button type="button" onclick="appActions.copyFromPriorDate('${srcDate}', 'ALL')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[10px] tactile shrink-0">
                      Copy Full Day
                    </button>
                  </div>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    ${MEAL_SLOTS.map(ms => {
                      const cnt = srcEntries.filter(e => normalizeMealSlot(e.meal) === ms).length;
                      return `
                        <button type="button" ${cnt === 0 ? 'disabled' : ''} onclick="appActions.copyFromPriorDate('${srcDate}', '${ms}')" class="py-1.5 px-2 rounded-xl border text-[9.5px] font-bold tactile ${cnt > 0 ? 'bg-input border-sub text-slate-200 hover:border-accent' : 'bg-input/40 border-sub/40 text-slate-600 cursor-not-allowed'}">
                          ${ms} (${cnt})
                        </button>
                      `;
                    }).join('')}
                  </div>
                ` : `<div class="text-[10px] text-slate-400">No prior logged days found yet.</div>`}
              </div>
            `;
          })() : ''}

          ${renderWeeklyCheckinCardHtml(false)}
          ${renderMultiAddTrayHtml()}

          <!-- Gemini Meal-to-Database Quick Logger (Model Suggests, Database Counts) -->
          <div class="bg-card-sub p-3 rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
            <div class="flex justify-between items-center gap-2">
              <div>
                <span class="text-[9.5px] text-accent font-bold uppercase">✦ AI Meal-to-Database</span>
                <span class="text-[8.5px] text-slate-400 ml-1.5 hidden sm:inline">Extracts foods → matches Favorites / USDA → Tray</span>
              </div>
              <select onchange="appActions.setNutritionMealSlot(this.value)" class="bg-input border border-sub rounded-lg px-2 py-0.5 text-[10px] text-white font-bold shrink-0">
                ${MEAL_SLOTS.map(m => `<option value="${m}" ${ui.mealSlot === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <div class="flex gap-1.5">
              <input type="text" id="nut-ai-input" placeholder="Describe meal (e.g. 8 oz ground turkey, 1 cup rice)..." class="flex-1 bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-accent" onkeydown="if(event.key==='Enter') appActions.aiQuickLogFood()">
              <label title="Parse meal from photo" class="px-2.5 py-2 bg-input hover:bg-slate-800 border border-sub text-slate-200 rounded-xl flex items-center justify-center cursor-pointer tactile shrink-0">
                ${window.apexIcon ? window.apexIcon('camera','w-3.5 h-3.5') : '📷'}
                <input type="file" accept="image/*" capture="environment" onchange="appActions.aiQuickLogPhoto(event)" class="hidden">
              </label>
              <button type="button" onclick="appActions.aiQuickLogFood()" ${ui.aiLoading ? 'disabled' : ''} class="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile shrink-0">
                ${ui.aiLoading ? '...' : 'Parse'}
              </button>
            </div>
          </div>

          <!-- Meal-Grouped Diary Cards -->
          <div class="space-y-2.5">${mealCardsHtml}</div>
        ` : ''}

        ${ui.view === 'add' ? `
          <!-- Add Food Panel Header -->
          <div class="flex justify-between items-center bg-card-sub px-3.5 py-2.5 rounded-2xl border border-sub font-mono text-xs">
            <div class="flex items-center space-x-2">
              <span class="text-[10px] text-slate-400 uppercase font-bold">Adding to:</span>
              <select onchange="appActions.setNutritionMealSlot(this.value)" class="bg-input border border-sub rounded-xl px-2.5 py-1 text-accent font-bold text-xs">
                ${MEAL_SLOTS.map(m => `<option value="${m}" ${ui.mealSlot === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
            <button type="button" onclick="appActions.setNutritionView('diary')" class="text-[10.5px] text-slate-300 hover:text-white font-bold underline">
              ← Back to Diary
            </button>
          </div>

          ${renderMultiAddTrayHtml()}

          <!-- 4-Tab Add Food Switcher -->
          <div class="grid grid-cols-4 gap-1 p-1 bg-input rounded-2xl border border-sub font-mono text-[10px]">
            <button type="button" onclick="appActions.setNutritionAddTab('recents')" class="py-1.5 rounded-xl font-bold transition ${ui.addTab === 'recents' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Recents</button>
            <button type="button" onclick="appActions.setNutritionAddTab('saved')" class="py-1.5 rounded-xl font-bold transition ${ui.addTab === 'saved' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Favorites</button>
            <button type="button" onclick="appActions.setNutritionAddTab('search')" class="py-1.5 rounded-xl font-bold transition ${ui.addTab === 'search' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Scan / USDA</button>
            <button type="button" onclick="appActions.setNutritionAddTab('manual')" class="py-1.5 rounded-xl font-bold transition ${ui.addTab === 'manual' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Manual</button>
          </div>

          ${ui.addTab === 'recents' ? (() => {
            const rf = String(ui.recentFilter || '').trim().toLowerCase();
            const recentList = getRecentLoggedFoods(50).filter(r => !rf || r.name.toLowerCase().includes(rf));
            return `
              <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <div class="flex justify-between items-center">
                  <span class="text-[10px] text-accent font-bold uppercase">Recent &amp; Scanned Foods (<span id="nut-recent-count">${recentList.length}</span>)</span>
                  <span class="text-[9px] text-slate-400">Last 45 days</span>
                </div>
                <input type="text" id="nut-recent-filter" value="${String(ui.recentFilter || '').replace(/"/g, '&quot;')}" oninput="appActions.setNutritionRecentFilter(this.value)" placeholder="Filter your previously logged or scanned foods..." class="w-full bg-input border border-sub rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-accent">
                <div id="nut-recent-list" class="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  ${renderRecentFoodRowsHtml(recentList)}
                </div>
              </div>
            `;
          })() : ''}

          ${ui.addTab === 'manual' ? `
            <!-- Manual Entry with Serving Size × Qty Multiplier -->
            <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-md">
              <span class="text-[10px] text-accent font-bold uppercase">Label Entry (Per Serving × Quantity)</span>
              <div class="grid grid-cols-12 gap-2">
                <div class="col-span-12 space-y-1">
                  <label class="text-[8.5px] text-slate-400 uppercase font-bold">Food / Meal Name</label>
                  <input type="text" id="nut-manual-name" placeholder="e.g. 93/7 Ground Turkey" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs">
                </div>
                <div class="col-span-8 space-y-1">
                  <label class="text-[8.5px] text-slate-400 uppercase font-bold">Serving Size</label>
                  <input type="text" id="nut-manual-serving" placeholder="e.g. 4 oz, 1 scoop, 1 cup" value="1 serving" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl px-3 py-1.5 text-white text-xs">
                </div>
                <div class="col-span-4 space-y-1">
                  <label class="text-[8.5px] text-accent uppercase font-bold">Servings (Qty)</label>
                  <input type="number" id="nut-manual-qty" step="0.25" min="0.25" value="1" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl px-2 py-1.5 text-center text-accent font-bold text-xs">
                </div>
              </div>

              <div class="grid grid-cols-4 gap-1.5 pt-1">
                <div class="space-y-1">
                  <label class="text-[8.5px] text-slate-400 uppercase font-bold block text-center">Kcal / Srv</label>
                  <input type="number" id="nut-manual-kcal" placeholder="auto" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-white text-xs">
                </div>
                <div class="space-y-1">
                  <label class="text-[8.5px] text-blue-300 uppercase font-bold block text-center">P (g) / Srv</label>
                  <input type="number" id="nut-manual-p" placeholder="0" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-blue-300 text-xs">
                </div>
                <div class="space-y-1">
                  <label class="text-[8.5px] text-emerald-300 uppercase font-bold block text-center">C (g) / Srv</label>
                  <input type="number" id="nut-manual-c" placeholder="0" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-emerald-300 text-xs">
                </div>
                <div class="space-y-1">
                  <label class="text-[8.5px] text-amber-300 uppercase font-bold block text-center">F (g) / Srv</label>
                  <input type="number" id="nut-manual-f" placeholder="0" oninput="appActions.updateManualMacroPreview()" class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-amber-300 text-xs">
                </div>
              </div>

              <div id="nut-manual-preview" class="p-2.5 bg-input/80 rounded-xl border border-sub/70 text-center text-[10.5px]">
                <span class="text-slate-400">1 × 1 serving =</span> <b class="text-white">0 kcal</b> • <span class="text-blue-300">0P</span> / <span class="text-emerald-300">0C</span> / <span class="text-amber-300">0F</span>
              </div>

              <div class="grid grid-cols-3 gap-1.5">
                <button type="button" onclick="appActions.stageManualFoodFromForm(false)" class="py-2.5 bg-card-sub hover:bg-blue-600 hover:text-white border border-accent/60 text-accent font-bold rounded-xl text-[11px] tactile">+ Tray</button>
                <button type="button" onclick="appActions.addManualFoodFromForm(false)" class="py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-[11px] tactile shadow">Log Now</button>
                <button type="button" onclick="appActions.addManualFoodFromForm(true)" class="py-2.5 bg-input hover:bg-slate-800 border border-sub text-emerald-300 font-bold rounded-xl text-[11px] tactile"><span class="inline-flex items-center justify-center gap-1">${window.apexIcon ? window.apexIcon('star','w-3.5 h-3.5') : ''}<span>Save & Log</span></span></button>
              </div>
            </div>
          ` : ''}

          ${ui.addTab === 'search' ? `
            <!-- Barcode / UPC Lookup -->
            <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
              <div class="flex justify-between items-center">
                <span class="text-[10px] text-accent font-bold uppercase">Barcode Lookup (Open Food Facts)</span>
                <button type="button" onclick="appActions.toggleBarcodeScanner()" class="px-2.5 py-1 bg-input border border-sub rounded-xl text-[10px] text-white font-bold tactile">
                  ${ui.scannerActive ? '✕ Close Camera' : `<span class="inline-flex items-center gap-1">${window.apexIcon ? window.apexIcon('camera','w-3.5 h-3.5') : ''}<span>Scan</span></span>`}
                </button>
              </div>
              ${ui.scannerActive ? `<div id="apex-barcode-reader" class="w-full rounded-2xl overflow-hidden border border-sub"></div>` : ''}
              <div class="flex gap-1.5">
                <input type="text" id="nut-barcode-input" inputmode="numeric" placeholder="UPC barcode..." class="flex-1 bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs" onkeydown="if(event.key==='Enter') appActions.lookupBarcode()">
                <input type="number" id="nut-barcode-qty" step="0.25" min="0.25" value="1" title="Servings" class="w-14 bg-input border border-sub rounded-xl px-1.5 py-2 text-center text-accent font-bold text-xs">
                <button type="button" onclick="appActions.lookupBarcode()" ${ui.barcodeLoading ? 'disabled' : ''} class="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs tactile">
                  ${ui.barcodeLoading ? '...' : 'Log'}
                </button>
              </div>
              <label class="flex items-center justify-between pt-1 border-t border-sub/50 text-[10px] text-slate-300 cursor-pointer">
                <span>Auto-save scanned barcodes to Favorites</span>
                <input type="checkbox" ${ui.autoSaveBarcode !== false ? 'checked' : ''} onchange="appActions.toggleAutoSaveBarcode()" class="w-4 h-4 accent-blue-600 rounded cursor-pointer">
              </label>
            </div>

            <!-- USDA FoodData Central Search -->
            <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
              <span class="text-[10px] text-accent font-bold uppercase">USDA FoodData Central (400,000+ Foods)</span>
              <div class="flex gap-2">
                <input type="text" id="nut-usda-query" value="${ui.searchQuery || ''}" placeholder="Search whole foods or US brands..." class="flex-1 bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs" onkeydown="if(event.key==='Enter') appActions.searchUsdaFoods()">
                <button type="button" onclick="appActions.searchUsdaFoods()" ${ui.searchLoading ? 'disabled' : ''} class="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile">
                  ${ui.searchLoading ? '...' : 'Search'}
                </button>
              </div>
              <div class="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                ${(ui.searchResults || []).map((r, idx) => `
                  <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center gap-2 text-[10px]">
                    <div class="min-w-0 flex-1">
                      <div class="font-bold text-white truncate">${r.name}</div>
                      <div class="text-[9px] text-slate-400">${r.serving} • ${r.kcal} kcal • ${fmtMacro(r.p, 'P')} / ${fmtMacro(r.c, 'C')} / ${fmtMacro(r.f, 'F')}</div>
                    </div>
                    <div class="flex items-center space-x-1 shrink-0">
                      <button type="button" onclick="appActions.favoriteUsdaResult(${idx})" title="Save to Favorites" class="p-1 ${isMealInFavorites(r.name) ? 'text-accent' : 'text-slate-500 hover:text-accent'} tactile">${window.apexIcon ? window.apexIcon('star','w-3.5 h-3.5') : '★'}</button>
                      <input type="number" id="nut-usda-qty-${idx}" step="0.25" min="0.25" value="1" class="w-11 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent font-bold text-[10px]">
                      <button type="button" onclick="appActions.stageUsdaResult(${idx})" title="Queue into Multi-Add Tray" class="px-2 py-1 bg-card-sub hover:bg-blue-600 hover:text-white border border-accent/50 text-accent rounded-lg font-bold text-[10px] tactile">+ Tray</button>
                      <button type="button" onclick="appActions.logUsdaResult(${idx})" class="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[10px] tactile">Log</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          ${ui.addTab === 'saved' ? `
            <!-- Saved Meals & Batch-Cook Library -->
            <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-md">
              <div class="flex justify-between items-center">
                <span class="text-[10px] text-accent font-bold uppercase">Saved Meals & Batch-Cook Portions</span>
                <button type="button" onclick="appActions.toggleRecipeBuilder()" class="px-2.5 py-1 bg-input hover:bg-slate-800 border border-sub rounded-xl text-[9.5px] text-accent font-bold tactile">
                  ${ui.recipeBuilderOpen ? '✕ Close Builder' : '+ Batch Recipe'}
                </button>
              </div>

              ${ui.recipeBuilderOpen ? `
                <div class="p-3 bg-input/90 rounded-2xl border border-accent/40 space-y-2.5">
                  <div class="text-[9.5px] text-white font-bold uppercase">Multi-Serving Batch-Cook Recipe Builder</div>
                  <div class="grid grid-cols-12 gap-1.5">
                    <input type="text" id="nut-batch-name" placeholder="Recipe name (e.g. Turkey Taco Base)" class="col-span-8 bg-card-sub border border-sub rounded-xl px-2.5 py-1.5 text-white text-xs">
                    <input type="number" id="nut-batch-servings" min="1" step="1" value="6" title="Total Batch Servings" placeholder="Srv" class="col-span-4 bg-card-sub border border-sub rounded-xl px-2 py-1.5 text-center text-accent font-bold text-xs">
                  </div>
                  <textarea id="nut-batch-ingredients" rows="3" placeholder="Paste full batch ingredients for AI auto-split (e.g. 2 lbs 93/7 ground turkey, 2 cups dry rice, 2 tbsp olive oil)..." class="w-full bg-card-sub border border-sub rounded-xl p-2 text-white text-[11px] focus:outline-none focus:border-accent"></textarea>
                  <button type="button" onclick="appActions.aiParseBatchRecipe()" ${ui.recipeLoading ? 'disabled' : ''} class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile">
                    ${ui.recipeLoading ? 'Calculating per-serving macros...' : '✦ AI Split & Save Per-Serving'}
                  </button>
                  <div class="text-[8.5px] text-slate-400 text-center uppercase">— OR Enter Whole-Batch Totals Manually —</div>
                  <div class="grid grid-cols-4 gap-1.5">
                    <input type="number" id="nut-batch-kcal" placeholder="Tot kcal" class="bg-card-sub border border-sub rounded-lg py-1 text-center text-white text-[10px]">
                    <input type="number" id="nut-batch-p" placeholder="Tot P" class="bg-card-sub border border-sub rounded-lg py-1 text-center text-blue-300 text-[10px]">
                    <input type="number" id="nut-batch-c" placeholder="Tot C" class="bg-card-sub border border-sub rounded-lg py-1 text-center text-emerald-300 text-[10px]">
                    <input type="number" id="nut-batch-f" placeholder="Tot F" class="bg-card-sub border border-sub rounded-lg py-1 text-center text-amber-300 text-[10px]">
                  </div>
                  <button type="button" onclick="appActions.saveBatchRecipeManual()" class="w-full py-1.5 bg-card-sub hover:bg-slate-800 border border-sub text-slate-200 font-bold rounded-xl text-[10px] tactile">
                    Save Manual Batch Split
                  </button>
                </div>
              ` : ''}
              <input type="text" id="nut-saved-filter" value="${String(ui.savedFilter || '').replace(/"/g, '&quot;')}" oninput="appActions.setNutritionSavedFilter(this.value)" placeholder="Filter favorites & saved scans..." class="w-full bg-input border border-sub rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:border-accent">
              <div id="nut-saved-list" class="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                ${(() => {
                  const sf = String(ui.savedFilter || '').trim().toLowerCase();
                  const filtered = savedMeals.filter(m => !sf || String(m.name || '').toLowerCase().includes(sf) || String(m.upc || '').includes(sf));
                  return renderSavedMealRowsHtml(filtered);
                })()}
              </div>
            </div>
          ` : ''}
        ` : ''}

        ${ui.view === 'targets' ? `
          <!-- Goal Mode & Auto-Macro Engine -->
          <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-md">
            <div class="flex justify-between items-center border-b border-sub pb-2">
              <div>
                <span class="text-[10px] text-accent font-bold uppercase">Auto-Macro Goal Engine</span>
                <div class="text-[9px] text-slate-400 mt-0.5">${targets.sourceLabel}</div>
              </div>
              ${state.settings?.nutritionGoal?.autoSync === false ? `
                <button type="button" onclick="appActions.enableAutoMacroTargets()" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[9.5px] font-bold tactile shadow">
                  ↻ Re-Sync Auto
                </button>
              ` : `
                <span class="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[9px] font-bold">● AUTO-SYNCED</span>
              `}
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              ${Object.entries(NUTRITION_GOALS).map(([gKey, gObj]) => {
                const isActive = (targets.mode || 'maintain') === gKey && state.settings?.nutritionGoal?.autoSync !== false;
                return `
                  <button type="button" onclick="appActions.setNutritionGoalMode('${gKey}')"
                    class="text-left p-2.5 rounded-2xl border transition tactile ${isActive ? 'bg-accent/15 border-accent text-white shadow-sm' : 'bg-input border-sub text-slate-300 hover:border-slate-500'}">
                    <div class="font-bold text-xs flex justify-between items-center">
                      <span>${gObj.label}</span>${isActive ? '<span class="text-accent text-[9px]">✓</span>' : ''}
                    </div>
                    <div class="text-[8.5px] text-slate-400 mt-0.5">${gObj.sub}</div>
                  </button>
                `;
              }).join('')}
            </div>

            ${(() => {
              const bfVal = state.profile?.bodyFatPct ?? '';
              const bfGuide = computeBodyFatGuidance(bfVal, state.profile?.sex);
              const pMode = targets.proteinMode === 'evidence' ? 'evidence' : 'standard';
              const recGoal = bfGuide ? NUTRITION_GOALS[bfGuide.recommendedMode] : null;
              const recDiffers = bfGuide && ((targets.mode || 'maintain') !== bfGuide.recommendedMode || state.settings?.nutritionGoal?.autoSync === false);
              return `
                <div class="bg-input p-3 rounded-2xl border border-sub space-y-2.5">
                  <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div class="sm:col-span-5 flex items-center justify-between sm:justify-start gap-2">
                      <div>
                        <div class="text-[9px] text-slate-300 font-bold uppercase">Est. Body Fat %</div>
                        <div class="text-[8px] text-slate-500">Optional goal &amp; protein guide</div>
                      </div>
                      <div class="flex items-center gap-1">
                        <input type="number" step="0.5" min="3" max="60" inputmode="decimal" value="${bfVal}" placeholder="Opt."
                          onchange="appActions.setNutritionBodyFat(this.value)"
                          class="w-16 bg-card-sub border border-sub rounded-xl px-2 py-1 text-center text-white font-bold text-xs focus:outline-none focus:border-accent">
                        <span class="text-[10px] text-slate-400 font-bold">%</span>
                      </div>
                    </div>
                    <div class="sm:col-span-7 flex flex-col sm:items-end gap-1">
                      <div class="flex items-center justify-between sm:justify-end gap-2 w-full">
                        <span class="text-[9px] text-slate-300 font-bold uppercase">Protein Model</span>
                        <span class="text-[9px] text-accent font-bold">${targets.pPerKg ? targets.pPerKg + ' g/kg' : ''}</span>
                      </div>
                      <div class="grid grid-cols-2 gap-1 w-full sm:w-auto">
                        <button type="button" onclick="appActions.setNutritionProteinMode('standard')"
                          class="px-2.5 py-1 rounded-xl text-[9px] font-bold border transition tactile ${pMode === 'standard' ? 'bg-accent/20 border-accent text-white' : 'bg-card-sub border-sub text-slate-400 hover:text-white'}">
                          Standard (~1g/lb)
                        </button>
                        <button type="button" onclick="appActions.setNutritionProteinMode('evidence')"
                          class="px-2.5 py-1 rounded-xl text-[9px] font-bold border transition tactile ${pMode === 'evidence' ? 'bg-accent/20 border-accent text-white' : 'bg-card-sub border-sub text-slate-400 hover:text-white'}">
                          Evidence (1.6–2.5)
                        </button>
                      </div>
                    </div>
                  </div>
                  ${bfGuide ? `
                    <div class="p-2.5 rounded-xl border ${bfGuide.badgeClass} flex flex-wrap items-center justify-between gap-2 text-[9.5px] leading-snug">
                      <div class="flex-1 min-w-[180px]">
                        <span class="font-bold uppercase">${bfGuide.tertileLabel}</span>
                        <span class="opacity-90"> — ${bfGuide.summary}</span>
                      </div>
                      ${recDiffers && recGoal ? `
                        <button type="button" onclick="appActions.setNutritionGoalMode('${bfGuide.recommendedMode}')"
                          class="px-2.5 py-1 rounded-lg bg-card-sub/80 border border-current text-[9px] font-bold uppercase tactile whitespace-nowrap">
                          Apply ${recGoal.label}
                        </button>
                      ` : `<span class="text-[8.5px] font-bold uppercase opacity-80">✓ Aligned</span>`}
                    </div>
                  ` : ''}
                </div>
              `;
            })()}

            <div class="flex justify-between items-center pt-1">
              <span class="text-[9.5px] text-slate-400 font-bold uppercase">Daily Targets (Edit any box to override)</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1">
                <label class="text-[9px] text-slate-400 uppercase font-bold">Calories</label>
                <input type="number" step="50" value="${targets.kcal}" onchange="appActions.updateNutritionTarget('kcal', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-center text-white font-bold">
              </div>
              <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1">
                <label class="text-[9px] text-blue-300 uppercase font-bold">Protein (g)</label>
                <input type="number" step="5" value="${targets.p}" onchange="appActions.updateNutritionTarget('p', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-center text-white font-bold">
              </div>
              <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1">
                <label class="text-[9px] text-emerald-300 uppercase font-bold">Carbs (g)</label>
                <input type="number" step="5" value="${targets.c}" onchange="appActions.updateNutritionTarget('c', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-center text-white font-bold">
              </div>
              <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1">
                <label class="text-[9px] text-amber-300 uppercase font-bold">Fat (g)</label>
                <input type="number" step="5" value="${targets.f}" onchange="appActions.updateNutritionTarget('f', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-center text-white font-bold">
              </div>
            </div>

            <div class="pt-2 border-t border-sub/50 space-y-1">
              <label class="text-[9px] text-slate-400 uppercase font-bold">USDA FoodData Central API Key (Free at api.data.gov)</label>
              <input type="password" value="${usdaKey}" placeholder="Paste your api.data.gov key..." onchange="appActions.saveUsdaApiKey(this.value)" class="w-full bg-input border border-sub rounded-xl px-3 py-2 text-white text-xs">
            </div>
          </div>

          ${renderWeeklyCheckinCardHtml(true)}
          ${window.renderAdaptiveTdeeCard()}
        ` : ''}
      </main>
    `;
  };

  window.apexCore = window.apexCore || {};
  window.apexCore.computeAdaptiveTdee = computeAdaptiveTdee;
  window.apexCore.computeWeeklyTdeeCheckin = computeWeeklyTdeeCheckin;
})();
