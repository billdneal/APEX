// ============================================================================
// APEX TRAINING ENGINE - VIEW MODULE: PROGRAM DESIGN & ACCOUNT MANAGEMENT
// Screens: Progression Protocols, Training Blocks, Exercise Catalog,
//          Athlete Profile, Preferences, Methodology, Templates, Splits, Guide
// ============================================================================

(function() {
  window.renderManageScreen = function(screen, ctx = {}) {
    const state = window.state || {};
    const core = window.apexCore || {};
    const vh = window.apexViewHelpers || {};
    const ic = vh.ic || window.apexIcon || (() => '');
    const {
      dateKeyToEpoch = (k) => 0,
      defaultPhaseRepMatrix = core.defaultPhaseRepMatrix || {},
      exerciseMuscleMap = core.exerciseMuscleMap || {}
    } = vh;
    const {
      fmtTime = (sec) => {
        const s = Math.max(0, Math.floor(Number(sec) || 0));
        return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
      },
      getCurKey = () => '',
      getCurLog = () => ({}),
      getDayFocus = () => 'Rest & Recovery',
      monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
      availableThemes = ['Midnight', 'Onyx', 'Slate', 'Forest', 'Crimson', 'Nordic', 'Amber', 'Cyberpunk'],
      availableFonts = ['JetBrains Mono', 'Inter', 'Roboto', 'Geist', 'Cinzel'],
      availablePhases = ['Accumulation','Hypertrophy','Intensification','Powerbuilding','Strength','Realization / Peaking','Resensitization','DUP','Deload','GPP'],
      hypertrophySchemes = [],
      strengthSchemes = [],
      phaseDescriptions = {},
      schemeDescriptions = {},
      landmarkThresholds = {},
      muscleGroupTaxonomy = [],
      getReadinessScore = () => 80,
      getReadinessBand = () => ({ name: 'Optimal', badge: '', desc: '', factor: 1.0, rpeCap: 10, setReduction: 0 }),
      getLatestBodyweight = () => 196.2,
      getMesocyclePosition = () => ({ blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } }),
      programPresets = [],
      getLiftHistory = () => [],
      getPct = (r, rpe) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
      roundLoad = (v) => Math.round(v / 5) * 5,
      roundRpe = (v) => {
        const num = Number(v);
        if (isNaN(num) || num < 5.0) return 5.5;
        return Math.round(Math.min(10.0, Math.max(5.5, num)) * 2) / 2;
      },
      sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
      formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
      normalizeDateKey = (k) => k,
      normalizeSchemeName = (s) => s,
      normalizeRepBookends = (val, fbMin = 6, fbMax = 8) => ({ min: fbMin, max: fbMax })
    } = core;

    const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};
    const generateSetsFromBlueprint = window.generateSetsFromBlueprint;
    const currentRealTimePos = ctx.currentRealTimePos || getMesocyclePosition(new Date());

    const alphaSort = (arr) => [...(arr || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }));
    let html = '';

      // 2. PROGRAMMING BUILDER SCREEN (Chassis Editor with "Save Changes")
      if (screen === 'programming_builder') {
        const curScheme = normalizeSchemeName(state.activeRecipeScheme || 'Reverse Pyramid');
        const recipe = state.schemeRecipes?.[curScheme] || {};
        const recipeKeys = Object.keys(recipe);

        const fieldLabels = {
          setsCount: 'Default Sets Count',
          enableRpeProgression: 'Weekly RPE Ramp (+0.5/Wk)',
          minReps: 'Minimum Reps (0 = Inherit Matrix)',
          maxReps: 'Maximum Reps (0 = Inherit Matrix)',
          targetRpe: 'Target Working RPE',
          topRpe: 'Top Set RPE',
          backoffRpe: 'Back-off Sets RPE',
          backoffDropPct: 'Back-off Drop (% of Top)',
          backoffSets: 'Back-off Set Count',
          actRpe: 'Activation Set RPE',
          miniRpe: 'Mini-Set RPE',
          miniSets: 'Mini-Set Bursts',
          intraRestSec: 'Intra-Set Rest (Seconds)',
          clusterRpe: 'Cluster RPE',
          clusters: 'Cluster Sets Count',
          dropPct: 'Fatigue Drop (% Load)',
          drop1Pct: 'Drop 1 Offset (%)',
          drop2Pct: 'Drop 2 Offset (%)',
          drop3Pct: 'Drop 3 Offset (%)',
          targetLoadPct: 'Prescribed Intensity (% e1RM)',
          defaultMinutes: 'Countdown Timer (Minutes)',
          singleRpe: 'Top Single RPE',
          singlePct: 'Top Single Intensity (% e1RM)',
          benchRpe: 'Benchmark Set RPE',
          densityDropPct: 'Density Set Drop (%)',
          densitySets: 'Density Waves Count',
          anchorReps: 'Anchor Probe Target Reps',
          anchorRpe: 'Anchor Probe RPE',
          anchorPct: 'Anchor Probe Intensity (% e1RM)',
          repeatReps: 'Volume Repeat Reps',
          repeatRpe: 'Volume Repeat RPE',
          repeatPct: 'Volume Repeat Intensity (% e1RM)',
          stopRpe: 'Fatigue Stop Threshold RPE',
          basePct: 'Base Wave Intensity (% e1RM)',
          speedStepPct: 'Weekly Speed Ramp (%/Wk)',
          reps: 'Prescribed Rep Target',
          loadPct: 'Target Load Intensity (% e1RM)',
          wave1TopRpe: 'Wave 1 Top Set RPE',
          wave2TopRpe: 'Wave 2 Top Set RPE',
          peakRpe: 'Apex Peak RPE',
          rampStepPct: 'Pyramid Ramp Step (%)',
          apexRpe: 'Pyramid Apex Peak RPE',
          midRpe: 'Pyramid Mid-Step RPE',
          baseRpe: 'Pyramid Base Load RPE',
          forceRpe: 'Force Effort RPE',
          metaRpe: 'Metabolic Effort RPE',
          metaReps: 'Metabolic Target Reps',
          workRpe: 'Working Set RPE',
          clusterLoadPct: 'Cluster Target Intensity (% e1RM)',
          clusterReps: 'Reps Per Cluster',
          startRpe: 'Ascending Ladder Start RPE',
          heavyRpe: 'Heavy Sawtooth RPE',
          repRpe: 'Capacity Sawtooth RPE',
          primer1Pct: 'Primer 1 Load (% e1RM)',
          primer2Pct: 'Primer 2 Load (% e1RM)',
          backoffLoadPct: 'Taper Capacity (% of Opener)',
          openerRpe: 'Opener Set Target RPE'
        };

    if (!state.schemeBlueprints) {
      state.schemeBlueprints = JSON.parse(JSON.stringify(state.schemeRecipes || DEFAULT_SCHEME_BLUEPRINTS));
    }
    const activeScope = state.builderPhaseScope || 'Global';
    const simWeek = state.builderSimWeek || 1;
    const simPhase = activeScope === 'Global' ? 'Hypertrophy' : activeScope;

    const rawBp = state.schemeBlueprints[curScheme] || DEFAULT_SCHEME_BLUEPRINTS[curScheme] || DEFAULT_SCHEME_BLUEPRINTS['Straight Sets'];
    const bp = (typeof resolveBlueprintForPhase === 'function') 
      ? resolveBlueprintForPhase(rawBp, activeScope) 
      : rawBp;
    const hasOverride = Boolean(rawBp.phaseOverrides?.[activeScope]);
    const customSchemeKeys = Object.keys(state.schemeBlueprints || {}).filter(k => 
      !hypertrophySchemes.includes(k) && !strengthSchemes.includes(k)
    ).sort((a, b) => String(state.schemeBlueprints[a]?.name || a).localeCompare(String(state.schemeBlueprints[b]?.name || b), undefined, { sensitivity: 'base' }));
    const repDisplayVal = Array.isArray(bp.reps) ? bp.reps.join(', ') : (bp.reps || 8);
    const rpeOpts = [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0];

    // Resolve active execution pattern and Rep Source lock state
    const curPattern = bp.pattern || (curScheme === 'Double Progression' ? 'double_progression' : (curScheme === 'Density Block' ? 'density_block' : 'straight'));
    const isRepLocked = bp.repLockMode === 'locked' || (bp.repLockMode !== 'phase' && Number(recipe?.minReps) > 0 && Number(recipe?.maxReps) > 0);
    const activePhaseBounds = (state.phaseRepMatrix && state.phaseRepMatrix[simPhase]) || defaultPhaseRepMatrix[simPhase] || defaultPhaseRepMatrix['Hypertrophy'];
    const phaseMatrixSummary = `Main: ${activePhaseBounds.Main.min}-${activePhaseBounds.Main.max}r • Sec: ${activePhaseBounds.Secondary.min}-${activePhaseBounds.Secondary.max}r • Asst: ${activePhaseBounds.Assistance.min}-${activePhaseBounds.Assistance.max}r`;

    const targetRpeVal = roundRpe(bp.targetRpe || recipe?.targetRpe || recipe?.topRpe || recipe?.actRpe || 8.0);
    let targetRpeOptionsHtml = '';
    (rpeOpts || [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0]).forEach(r => {
      targetRpeOptionsHtml += `<option value="${r}" ${targetRpeVal === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`;
    });

    let patternFieldsHtml = '';
    if (curPattern === 'double_progression' || curScheme === 'Double Progression') {
      const curStepLbs = Number(bp.stepLbs || recipe?.stepLbs) || 5;
      const curDpMode = bp.dpMode || recipe?.dpMode || 'all';
      const curBackoffStep = Boolean(bp.backoffStep || recipe?.backoffStep);
      const curDeloadPct = Number(bp.deloadPct || recipe?.deloadPct) || 90;

      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Load Step</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'stepLbs', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-accent font-bold text-xs focus:outline-none shrink-0">
            ${[2.5, 5, 10, 15, 20].map(st => `
              <option value="${st}" ${curStepLbs === st ? 'selected' : ''}>+${st} lbs</option>
            `).join('')}
          </select>
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Stall Reset</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'deloadPct', Number(this.value))" class="w-28 bg-card-sub border border-sub rounded-xl px-2 py-1 text-slate-200 font-bold text-xs focus:outline-none shrink-0">
            <option value="100" ${curDeloadPct === 100 ? 'selected' : ''}>Hold (100%)</option>
            <option value="95" ${curDeloadPct === 95 ? 'selected' : ''}>-5% (95%)</option>
            <option value="90" ${curDeloadPct === 90 ? 'selected' : ''}>-10% (90%)</option>
          </select>
        </div>

        <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1 col-span-2 sm:col-span-1">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Graduation Trigger</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'dpMode', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-white font-bold text-xs focus:outline-none">
            <option value="all" ${curDpMode === 'all' ? 'selected' : ''}>All Sets Hit Ceiling (Strict)</option>
            <option value="first" ${curDpMode === 'first' ? 'selected' : ''}>Set 1 Hits Ceiling (Top-Set)</option>
            <option value="independent" ${curDpMode === 'independent' ? 'selected' : ''}>Independent Per-Set</option>
          </select>
        </div>

        <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1 col-span-2 sm:col-span-1">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Set Load Structure</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'backoffStep', this.value === 'true')" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-slate-200 font-bold text-xs focus:outline-none">
            <option value="false" ${!curBackoffStep ? 'selected' : ''}>Uniform Straight Weight</option>
            <option value="true" ${curBackoffStep ? 'selected' : ''}>Reverse Step Wave (-1 Step/Set)</option>
          </select>
        </div>
      `;
    } else if (curPattern === 'density_block' || curScheme === 'Density Block') {
      const dMins = Number(bp.defaultMinutes || recipe?.defaultMinutes) || 8;
      const dPct = Number(bp.targetLoadPct || recipe?.targetLoadPct) || 65;
      const dRest = Number(bp.intraSetRest !== undefined ? bp.intraSetRest : (bp.restSeconds || recipe?.intraRestSec || 45));
      const dGoal = Number(bp.repGoal || recipe?.repGoal) || 35;

      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Block Time</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'defaultMinutes', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-accent font-bold text-xs focus:outline-none shrink-0">
            ${Array.from({ length: 20 }, (_, i) => i + 1).map(m => `
              <option value="${m}" ${dMins === m ? 'selected' : ''}>${m}:00 (${m}m)</option>
            `).join('')}
          </select>
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Load (% e1RM)</label>
          <input type="number" step="1" min="40" max="90" value="${dPct}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'targetLoadPct', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Interval Rest</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'intraSetRest', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-white font-bold text-xs focus:outline-none shrink-0">
            ${[15, 20, 30, 45, 60, 90].map(sec => `
              <option value="${sec}" ${dRest === sec ? 'selected' : ''}>${sec}s</option>
            `).join('')}
          </select>
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Rep Goal</label>
          <input type="number" step="5" min="10" max="150" value="${dGoal}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'repGoal', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-teal-300 font-bold text-center text-xs focus:outline-none shrink-0">
        </div>
      `;
    } else if (curPattern === 'load_drop' || curPattern === 'reverse_pyramid') {
      const rawDropVal = bp.fatigueDropPct !== undefined ? Number(bp.fatigueDropPct) : ((Number(recipe?.backoffDropPct || recipe?.drop1Pct || recipe?.dropPct) || 10) / 100);
      const dropValDec = rawDropVal > 1 ? rawDropVal / 100 : rawDropVal;
      const drop2Val = Number(bp.drop2Pct || recipe?.drop2Pct) || 20;
      const drop3Val = Number(bp.drop3Pct || recipe?.drop3Pct) || 30;

      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Top Sets</label>
          <input type="number" min="1" max="4" value="${bp.topSetCount || 1}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'topSetCount', Number(this.value))" class="w-16 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
        </div>
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Load Drop</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'fatigueDropPct', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-accent font-bold text-xs focus:outline-none shrink-0">
            ${[0.03, 0.05, 0.075, 0.10, 0.12, 0.14, 0.15, 0.20].map(d => `
              <option value="${d}" ${(Math.abs(dropValDec - d) < 0.005) ? 'selected' : ''}>-${Math.round(d * 100)}%</option>
            `).join('')}
          </select>
        </div>
        ${curPattern === 'reverse_pyramid' || curScheme === 'Drop Set' ? `
          <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
            <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Step 2 Drop %</label>
            <input type="number" step="5" min="5" max="50" value="${drop2Val}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'drop2Pct', Number(this.value))" class="w-16 bg-card-sub border border-sub rounded-xl py-1 text-slate-200 font-bold text-center text-xs focus:outline-none shrink-0">
          </div>
          <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
            <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Step 3 Drop %</label>
            <input type="number" step="5" min="10" max="60" value="${drop3Val}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'drop3Pct', Number(this.value))" class="w-16 bg-card-sub border border-sub rounded-xl py-1 text-slate-200 font-bold text-center text-xs focus:outline-none shrink-0">
          </div>
        ` : ''}
      `;
    } else if (curPattern === 'ramp' || curPattern === 'wave') {
      const stepDelta = bp.rpeStepDelta !== undefined ? Number(bp.rpeStepDelta) : 0.5;
      const rampPct = Number(bp.rampStepPct || recipe?.rampStepPct) || 9;
      const w2Rpe = roundRpe(bp.wave2TopRpe || recipe?.wave2TopRpe || 9.0);

      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">RPE Step / Set</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'rpeStepDelta', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-indigo-300 font-bold text-xs focus:outline-none shrink-0">
            ${[0.0, 0.5, 1.0].map(step => `
              <option value="${step}" ${(stepDelta === step) ? 'selected' : ''}>+${step.toFixed(1)} RPE</option>
            `).join('')}
          </select>
        </div>
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">${curPattern === 'wave' ? 'Wave 2 Peak' : 'Ramp Step %'}</label>
          ${curPattern === 'wave' ? `
            <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'wave2TopRpe', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-accent font-bold text-xs focus:outline-none shrink-0">
              ${[8.0, 8.5, 9.0, 9.5, 10.0].map(r => `<option value="${r}" ${w2Rpe === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`).join('')}
            </select>
          ` : `
            <input type="number" step="1" min="2" max="20" value="${rampPct}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'rampStepPct', Number(this.value))" class="w-16 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
          `}
        </div>
      `;
    } else if (curPattern === 'rep_goal') {
      const goalVal = Number(bp.repGoal || recipe?.repGoal) || 50;
      const pctVal = Number(bp.targetLoadPct || recipe?.targetLoadPct) || 58;
      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Rep Goal</label>
          <input type="number" step="5" value="${goalVal}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'repGoal', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-teal-300 font-bold text-center text-xs focus:outline-none shrink-0">
        </div>
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Load (% e1RM)</label>
          <input type="number" step="1" min="40" max="85" value="${pctVal}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'targetLoadPct', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
        </div>
      `;
    } else if (curPattern === 'rest_pause' || curPattern === 'cluster') {
      const clusterPct = bp.targetLoadPct !== undefined ? bp.targetLoadPct : (recipe?.targetLoadPct || recipe?.loadPct || recipe?.clusterLoadPct || 75);
      const clusterIntraRest = Number(bp.intraSetRest !== undefined ? bp.intraSetRest : (bp.intraRestSec || recipe?.intraRestSec || 20));
      const penalty = Number(bp.densityPenalty || 1.0);
      const miniCount = Number(bp.miniSets || bp.clusters || recipe?.miniSets || recipe?.clusters || bp.baseSets || 4);

      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Load (% e1RM)</label>
          <input type="number" step="0.5" min="40" max="95" value="${clusterPct}" 
            onchange="appActions.updateSchemeBlueprint('${curScheme}', 'targetLoadPct', Number(this.value))" 
            class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-blue-300 font-bold text-center text-xs focus:outline-none shrink-0">
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Intra Rest</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'intraSetRest', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl px-2 py-1 text-white font-bold text-xs focus:outline-none shrink-0">
            ${[10, 15, 20, 25, 30, 45].map(sec => `
              <option value="${sec}" ${clusterIntraRest === sec ? 'selected' : ''}>${sec}s</option>
            `).join('')}
          </select>
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">${curPattern === 'rest_pause' ? 'Mini-Sets' : 'Bursts'}</label>
          <input type="number" min="1" max="8" value="${miniCount}" onchange="appActions.updateSchemeBlueprint('${curScheme}', '${curScheme === 'Myo-reps' ? 'miniSets' : (curScheme === 'Rest-Pause (Dogcrapp)' ? 'clusters' : 'baseSets')}', Number(this.value))" class="w-16 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
        </div>

        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Density Mod</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'densityPenalty', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-white font-bold text-xs focus:outline-none shrink-0">
            <option value="1.0" ${penalty === 1.0 ? 'selected' : ''}>1.00x (Std)</option>
            <option value="0.95" ${penalty === 0.95 ? 'selected' : ''}>0.95x (-5%)</option>
            <option value="0.90" ${penalty === 0.90 ? 'selected' : ''}>0.90x (-10%)</option>
            <option value="0.85" ${penalty === 0.85 ? 'selected' : ''}>0.85x (-15%)</option>
          </select>
        </div>
      `;
    } else if (curPattern === 'repeats') {
      const stopCap = Number(bp.fatigueStopRpe || recipe?.stopRpe) || 9.0;
      patternFieldsHtml = `
        <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2 col-span-2">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Fatigue Stop Cap</label>
          <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'fatigueStopRpe', Number(this.value))" class="w-48 bg-card-sub border border-sub rounded-xl px-2.5 py-1 text-rose-300 font-bold text-xs focus:outline-none shrink-0">
            <option value="8.5" ${stopCap === 8.5 ? 'selected' : ''}>Stop Set Ladder at @8.5 RPE</option>
            <option value="9.0" ${stopCap === 9.0 ? 'selected' : ''}>Stop Set Ladder at @9.0 RPE</option>
            <option value="9.5" ${stopCap === 9.5 ? 'selected' : ''}>Stop Set Ladder at @9.5 RPE</option>
            <option value="10.0" ${stopCap === 10.0 ? 'selected' : ''}>Stop at @10.0 (Failure)</option>
          </select>
        </div>
      `;
    }

    const p4Preview = (typeof core.buildPhase4SchemeSets === 'function')
      ? core.buildPhase4SchemeSets(curScheme, 200, 1.0, 'Main', 'Squat', [], {
          dateKey: null,
          phase: simPhase,
          week: simWeek,
          isPreview: true
        })
      : null;
    const previewSets = p4Preview || ((typeof buildSets === 'function')
      ? buildSets(curScheme, 200, 1.0, 'Main', 'Squat', [], { 
          dateKey: null, 
          phase: simPhase, 
          week: simWeek,
          isPreview: true
        })
      : ((typeof generateSetsFromBlueprint === 'function')
          ? generateSetsFromBlueprint({
              schemeName: curScheme,
              meta: { w: true, r: true },
              e1rm: 200,
              baseWorkingSets: Number(bp.baseSets) || 3,
              phase: simPhase,
              weekRpeBump: (simWeek - 1) * 0.5,
              tier: 'Main'
            })
          : []));

    const strainInfo = (typeof calculateSchemeStrain === 'function')
      ? calculateSchemeStrain(previewSets)
      : { score: 180, level: 'Moderate', badge: 'bg-blue-500/20 text-blue-300 border-blue-500' };

    const simulationPreviewHtml = previewSets.map(s => {
      const restNote = s.targetTime ? `⏱ ${s.targetTime}s rest` : '';
      const rpeNum = Number(s.targetRpe || 8.0);
      const rpeLabel = rpeNum <= 5.5 ? '<6.0' : rpeNum.toFixed(1);

      return `
        <div class="bg-input/70 p-2 rounded-xl border border-sub/60 flex items-center justify-between text-[10px] font-mono">
          <div class="flex items-center space-x-1.5 min-w-0">
            <span class="font-bold text-white truncate">${s.label}</span>
            ${restNote ? `<span class="text-[8px] bg-card px-1.5 py-0.5 rounded border border-sub text-slate-300 font-semibold shrink-0">${restNote}</span>` : ''}
          </div>
          <div class="flex items-center space-x-3 shrink-0">
            <span class="text-accent font-bold">${s.targetReps} reps @${rpeLabel}</span>
            <span class="text-slate-300 font-bold bg-card-sub px-1.5 py-0.5 rounded border border-sub/50">${s.targetLoad} lbs</span>
          </div>
        </div>
      `;
    }).join('');

    const enableRpeProg = (bp.enableRpeProgression !== undefined) ? Boolean(bp.enableRpeProgression) : Boolean(recipe?.enableRpeProgression);

    const parametersGridHtml = `
      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1 col-span-2 sm:col-span-1">
        <label class="text-[9px] text-slate-400 font-bold uppercase">Execution Pattern</label>
        <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'pattern', this.value)" class="w-full bg-card-sub border border-sub rounded-xl p-1.5 text-white font-bold text-xs focus:outline-none">
          <option value="straight" ${curPattern === 'straight' ? 'selected' : ''}>Straight Sets (Uniform)</option>
          <option value="double_progression" ${curPattern === 'double_progression' ? 'selected' : ''}>Double Progression (Step Loading)</option>
          <option value="density_block" ${curPattern === 'density_block' ? 'selected' : ''}>Density Block (Timed EDT / Interval)</option>
          <option value="load_drop" ${curPattern === 'load_drop' ? 'selected' : ''}>Top Set + Back-off (Load Drop)</option>
          <option value="reverse_pyramid" ${curPattern === 'reverse_pyramid' ? 'selected' : ''}>Reverse Pyramid (Descending Load)</option>
          <option value="ramp" ${curPattern === 'ramp' ? 'selected' : ''}>Ascending Ramp / RPE Ladder</option>
          <option value="wave" ${curPattern === 'wave' ? 'selected' : ''}>Undulating Wave / Sawtooth</option>
          <option value="rest_pause" ${curPattern === 'rest_pause' ? 'selected' : ''}>Rest-Pause / Myo-reps (Failure Mini-Sets)</option>
          <option value="cluster" ${curPattern === 'cluster' ? 'selected' : ''}>Intra-Set Velocity Cluster</option>
          <option value="rep_goal" ${curPattern === 'rep_goal' ? 'selected' : ''}>Rep-Goal System (Accumulation)</option>
          <option value="repeats" ${curPattern === 'repeats' ? 'selected' : ''}>Repeats (Autoregulated Fatigue Stop)</option>
        </select>
      </div>

      <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2 col-span-2 sm:col-span-1">
        <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Working Sets</label>
        <input type="number" min="1" max="12" value="${bp.baseSets || recipe?.setsCount || 3}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'baseSets', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-white font-bold text-center text-xs focus:outline-none shrink-0">
      </div>

      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5 col-span-2">
        <div class="flex flex-wrap items-center justify-between gap-1">
          <label class="text-[9px] text-slate-400 font-bold uppercase">Prescribed Reps &amp; Source</label>
          <button type="button" onclick="appActions.toggleSchemeRepLock('${curScheme}')" class="px-2 py-0.5 rounded-lg border text-[9px] font-bold transition tactile ${isRepLocked ? 'bg-blue-600/30 border-blue-500 text-blue-300' : 'bg-card-sub border-sub text-slate-300 hover:text-white'}">
            ${isRepLocked ? `${ic('lock','w-3 h-3 mr-1')}Locked to Blueprint` : `${ic('refresh','w-3 h-3 mr-1')}Inheriting Phase Matrix`}
          </button>
        </div>
        <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-0.5">
          <input type="text" value="${repDisplayVal}" placeholder="e.g. 8-12" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'reps', this.value)" class="w-28 bg-card-sub border border-sub rounded-xl px-2 py-1.5 text-white font-bold text-center text-xs focus:outline-none shrink-0">
          <div class="flex-1 min-w-0 text-[9.5px] font-mono px-2.5 py-1.5 rounded-xl bg-card-sub/60 border border-sub/50 text-slate-300 truncate">
            ${isRepLocked
              ? `Locked (<b class="text-accent">${repDisplayVal}r</b>) across all phases`
              : `${simPhase}: <b class="text-accent">${phaseMatrixSummary}</b>`}
          </div>
        </div>
      </div>

      <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
        <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Target RPE</label>
        <select onchange="appActions.updateSchemeBlueprint('${curScheme}', 'targetRpe', Number(this.value))" class="w-24 bg-card-sub border border-sub rounded-xl px-2 py-1 text-accent font-bold text-xs focus:outline-none shrink-0">
          ${targetRpeOptionsHtml}
        </select>
      </div>

      <div class="bg-input px-3 py-2 rounded-2xl border border-sub flex items-center justify-between gap-2">
        <label class="text-[9px] text-slate-400 font-bold uppercase leading-tight">Rest (Sec)</label>
        <input type="number" step="15" value="${bp.restSeconds || 120}" onchange="appActions.updateSchemeBlueprint('${curScheme}', 'restSeconds', Number(this.value))" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-slate-200 font-bold text-center text-xs focus:outline-none shrink-0">
      </div>

      ${patternFieldsHtml}

      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1 col-span-2 flex items-center justify-between">
        <div>
          <label class="text-[10px] text-slate-300 font-bold uppercase">Weekly RPE Ramp (+0.5 RPE / Wk)</label>
          <div class="text-[9px] text-slate-500">Automatically steps up target effort across weeks when block is in Intensity Wave mode</div>
        </div>
        <input type="checkbox" ${enableRpeProg ? 'checked' : ''} 
          onchange="appActions.updateSchemeBlueprint('${curScheme}', 'enableRpeProgression', this.checked)" 
          class="w-4 h-4 accent-blue-600 rounded cursor-pointer">
      </div>
    `;
        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                Progression Protocols
              </span>
              <div class="flex items-center space-x-3">
                <button type="button" onclick="appActions.resetSchemeRecipes()" class="text-[10px] text-slate-400 hover:text-white underline">Restore Defaults</button>
                <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Schedule</button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start font-mono text-xs w-full">
              <div class="md:col-span-4 bg-card-sub p-3 rounded-2xl border border-sub space-y-2">
                <div class="flex items-center justify-between pb-1">
  <span class="text-[10px] text-accent font-bold uppercase">Protocol Library</span>
  <button type="button"
    onclick="appActions.createCustomBlueprint()"
    class="px-2 py-0.5 text-[9px] font-bold rounded bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1 shadow">
    + New Protocol
  </button>
</div>
                <div class="space-y-1 max-h-96 overflow-y-auto pr-1">
                  ${customSchemeKeys.length ? `
                    <div class="text-[9px] text-emerald-400 uppercase font-bold pt-1">Custom Protocols</div>
                    ${customSchemeKeys.map(k => `
                      <button type="button" onclick="appActions.selectRecipeScheme('${k}')" class="w-full text-left p-2 rounded-xl border transition truncate tactile ${curScheme === k ? 'bg-emerald-600 text-white font-bold border-emerald-500 shadow' : 'bg-input text-emerald-300 border-sub hover:bg-slate-800'}">
                        ${state.schemeBlueprints[k]?.name || k}
                      </button>
                    `).join('')}
                  ` : ''}
                  <div class="text-[9px] text-slate-500 uppercase font-bold pt-1">Hypertrophy Schemes</div>
                  ${alphaSort(hypertrophySchemes).map(s => `
                    <button type="button" onclick="appActions.selectRecipeScheme('${s}')" class="w-full text-left p-2 rounded-xl border transition truncate tactile ${curScheme === s ? 'bg-blue-600 text-white font-bold border-blue-500 shadow' : 'bg-input text-slate-300 border-sub hover:bg-slate-800'}">
                      ${s}
                    </button>
                  `).join('')}
                  <div class="text-[9px] text-slate-500 uppercase font-bold pt-2">Strength & Neuromuscular Schemes</div>
                  ${alphaSort(strengthSchemes).map(s => `
                    <button type="button" onclick="appActions.selectRecipeScheme('${s}')" class="w-full text-left p-2 rounded-xl border transition truncate tactile ${curScheme === s ? 'bg-blue-600 text-white font-bold border-blue-500 shadow' : 'bg-input text-slate-300 border-sub hover:bg-slate-800'}">
                      ${s}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="md:col-span-8 bg-card-sub p-4 rounded-3xl border border-sub space-y-3.5 shadow-xl">
  <div class="border-b border-sub pb-2 flex flex-wrap justify-between items-start gap-2">
    <div class="min-w-0">
      <span class="text-[9px] text-accent font-bold uppercase tracking-wider">Protocol Configuration</span>
      <h3 class="text-sm font-bold text-white mt-0.5">${curScheme}</h3>
      <div class="text-[10px] text-slate-400 mt-0.5">${bp.category || 'Dynamic'} • Pattern: <b class="text-slate-200 capitalize">${(bp.pattern || 'straight').replace('_', ' ')}</b></div>
    </div>
    <div class="flex flex-wrap items-center gap-1.5 shrink-0">
      <button type="button" onclick="appActions.duplicateSchemeBlueprint('${curScheme}')" class="px-2.5 py-1.5 bg-input hover:bg-slate-700 border border-sub text-slate-200 rounded-xl text-xs font-bold tactile shadow-md" title="Clone scheme into a new custom blueprint">
        ${ic('copy','w-3.5 h-3.5 mr-1')}Duplicate
      </button>
      ${(curScheme.startsWith('custom_') || !DEFAULT_SCHEME_BLUEPRINTS[curScheme]) ? `
        <button type="button" onclick="appActions.deleteCustomBlueprint('${curScheme}')" class="px-2.5 py-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-700 text-rose-300 font-bold rounded-xl text-xs tactile shadow-md">
          ✕ Delete
        </button>
      ` : ''}
      <button type="button" onclick="appActions.saveSchemeBlueprint('${curScheme}')" class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile shadow-md">
        Save Protocol
      </button>
    </div>
  </div>

 <!-- Phase Scope & Simulation Lens Bar -->
  <div class="p-3 bg-input/70 rounded-2xl border border-sub/80 space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      
      <!-- Phase Scope Selector -->
      <div class="flex items-center space-x-2">
        <span class="text-[9px] font-mono uppercase text-slate-400 font-bold">Scope:</span>
        <select onchange="appActions.setBuilderPhaseScope(this.value)" class="bg-card border border-sub rounded-xl px-2.5 py-1 text-xs font-mono font-bold text-accent focus:outline-none">
          <option value="Global" ${activeScope === 'Global' ? 'selected' : ''}>🌐 Global Default (All Phases)</option>
          <optgroup label="Phase-Specific Overrides">
            ${alphaSort(availablePhases).map(ph => `
              <option value="${ph}" ${activeScope === ph ? 'selected' : ''}>
                ${ph} ${rawBp.phaseOverrides?.[ph] ? '★ (Overridden)' : ''}
              </option>
            `).join('')}
          </optgroup>
        </select>
      </div>

      <!-- Simulation Week Selector -->
      <div class="flex items-center space-x-2">
        <span class="text-[9px] font-mono uppercase text-slate-400 font-bold">Sim Week:</span>
        <div class="flex bg-card p-0.5 rounded-xl border border-sub text-xs font-mono">
          ${[1, 2, 3, 4].map(w => `
            <button type="button" onclick="appActions.setBuilderSimWeek(${w})" class="px-2 py-0.5 rounded-lg font-bold transition tactile ${simWeek === w ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}">
              W${w}
            </button>
          `).join('')}
        </div>
      </div>

    </div>

    <!-- Override Status Indicator -->
    ${activeScope !== 'Global' ? `
      <div class="flex justify-between items-center text-[10px] font-mono pt-1 border-t border-sub/40">
        <span class="${hasOverride ? 'text-accent font-bold' : 'text-slate-400'}">
          ${hasOverride ? `⚡ Customizing ${activeScope} rules` : `🔗 Inheriting Global defaults for ${activeScope}`}
        </span>
        ${hasOverride ? `
          <button type="button" onclick="appActions.clearPhaseOverride('${curScheme}', '${activeScope}')" class="text-rose-400 hover:text-rose-300 underline font-semibold">
            Revert ${activeScope} to Global
          </button>
        ` : ''}
      </div>
    ` : ''}
  </div> 

  <!-- Parameters Grid -->
  <div class="grid grid-cols-2 gap-2">
    ${parametersGridHtml}
  </div>

  <!-- Strain & Overload Directives Header (Clean / Slate & Indigo) -->
  <div class="pt-2 border-t border-sub/50 space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2 bg-input/40 p-2.5 rounded-2xl border border-sub/60">
      <div class="flex items-center space-x-2">
        <span class="text-[9px] font-mono uppercase text-slate-400 font-bold">Session Fatigue:</span>
        <span class="text-[10px] font-mono px-2 py-0.5 rounded-lg border font-bold ${strainInfo.badge}">
          ${strainInfo.score} • ${strainInfo.level}
        </span>
      </div>
      <div class="text-[10px] font-mono text-slate-400">
        SFR: <b class="text-accent">${bp.sfrRating || 'Standard'}</b>
      </div>
    </div>

    <!-- Scheme Instructions (Slate Text / Clean) -->
    <div class="bg-input/70 p-2.5 rounded-2xl border border-sub space-y-1">
      <div class="flex justify-between items-center text-[9px] font-mono uppercase font-bold text-slate-400">
        <span>Instructions</span>
      </div>
      <input type="text" 
        value="${bp.instructions || bp.directive || ''}" 
        placeholder="e.g. Add 5 lbs when all sets hit top rep ceiling at target RPE"
        onchange="appActions.updateSchemeInstructions('${curScheme}', this.value)" 
        class="w-full bg-card border border-sub rounded-xl px-2.5 py-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-accent">
    </div>

    <!-- Live Simulation Preview -->
    <div class="space-y-1 pt-1">
      <div class="flex justify-between items-center text-[9px] text-slate-400 uppercase font-bold px-1">
        <span>Simulation Preview (${previewSets.length} Sets Total)</span>
        <span class="text-accent">200 lbs Anchor Load</span>
      </div>
      <div class="space-y-1">
        ${simulationPreviewHtml}
      </div>
    </div>
  </div>

                <div class="pt-2 border-t border-sub/50 flex justify-between items-center text-[10px] text-slate-400">
                  <span>Rep window locks (e.g. 8-8r) override Global Matrix bookends.</span>
                  <button type="button" onclick="appActions.navigate('settings', event)" class="text-accent underline font-bold">
                    View Phase Matrix &rarr;
                  </button>
                </div>

                <button type="button" onclick="appActions.saveCurrentRecipe('${curScheme}')" class="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl text-xs font-bold text-white transition tactile shadow-lg font-mono">
                  Save Changes
                </button>
              </div>
            </div>
          </main>
        `;
      }

      // 7. MESOCYCLE BLOCKS SCREEN (With On-Demand Wizard Launcher)
      else if (state.screen === 'blocks') {
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const splitOptions = alphaSort(Object.keys(state.customSplitBlueprints || {}));
        
        const splitMatrixHtml = [1, 2, 3, 4, 5, 6, 0].map(dayIdx => `
          <div class="bg-input p-2 rounded-xl border border-sub flex items-center justify-between gap-2 text-xs font-mono w-full">
            <span class="text-slate-300 font-bold w-16 shrink-0">${dayNames[dayIdx].slice(0, 3)}</span>
            <select onchange="appActions.setWeekdaySplit(${dayIdx}, this.value)" class="flex-1 bg-card-sub border border-sub rounded-lg px-2 py-1 text-slate-200 text-[11px] focus:outline-none truncate font-bold">
              ${splitOptions.map(opt => `<option value="${opt}" ${state.weekdaySplit[dayIdx] === opt ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
          </div>
        `).join('');

        const blockCards = (state.mesocycle || []).map((b, idx) => {
          const isActive = idx === state.activeBlockIdx;
          return `
            <div class="p-3 rounded-2xl border transition ${isActive ? 'bg-blue-950/40 border-blue-600 ring-1 ring-blue-500 shadow-accent' : 'bg-card-sub border-sub'} space-y-2 font-mono">
              <div class="flex justify-between items-center">
                <div class="flex items-center space-x-2">
                  <span class="w-5 h-5 rounded-full bg-input border border-sub flex items-center justify-center text-[10px] text-slate-400 font-bold">${idx + 1}</span>
                  <span class="text-xs font-bold ${isActive ? 'text-blue-300' : 'text-white'}">${b.phase}</span>
                </div>
                <div class="flex items-center space-x-1">
                  <button type="button" onclick="appActions.moveMacroBlock(${idx}, -1)" class="w-6 h-6 rounded-lg bg-input border border-sub text-xs text-slate-300 flex items-center justify-center tactile">↑</button>
                  <button type="button" onclick="appActions.moveMacroBlock(${idx}, 1)" class="w-6 h-6 rounded-lg bg-input border border-sub text-xs text-slate-300 flex items-center justify-center tactile">↓</button>
                  <button type="button" onclick="appActions.deleteMacroBlock(${idx})" class="w-6 h-6 rounded-lg bg-input border border-sub text-xs text-slate-400 hover:text-red-400 flex items-center justify-center tactile">✕</button>
                </div>
              </div>
             <div class="flex justify-between items-center text-[11px] flex-wrap gap-2">
                  ${b.openEnded ? `
                    <div class="flex items-center space-x-1.5">
                      <span class="text-[9.5px] px-2 py-0.5 rounded-lg bg-emerald-950/60 border border-emerald-600/60 text-emerald-300 font-bold">∞ Open-Ended (ES)</span>
                      <button type="button" onclick="appActions.toggleBlockOpenEnded(${idx})" class="text-[9px] text-slate-400 hover:text-white underline">Switch to Fixed</button>
                    </div>
                  ` : `
                    <div class="flex items-center space-x-1.5">
                      <span class="text-slate-400">Weeks:</span>
                      <button type="button" onclick="appActions.adjustBlockWeeks(${idx}, -1)" class="w-6 h-6 bg-input hover:bg-slate-800 border border-sub rounded flex items-center justify-center text-slate-300 hover:text-white font-bold tactile" title="Shorten by 1 week">−</button>
                      <input type="number" id="blockWeeksInput_${idx}" min="1" max="16" value="${b.weeks}" onchange="appActions.setBlockWeeksExact(${idx}, this.value)" class="w-10 h-6 bg-input border border-sub rounded text-center text-white font-bold text-[11px] focus:outline-none focus:border-accent" />
                      <button type="button" onclick="appActions.adjustBlockWeeks(${idx}, 1)" class="w-6 h-6 bg-input hover:bg-slate-800 border border-sub rounded flex items-center justify-center text-accent hover:text-white font-bold tactile" title="Extend by 1 week">+</button>
                      <button type="button" id="saveBlockBtn_${idx}" onclick="appActions.saveBlockDuration(${idx})" class="px-2 py-1 bg-accent text-black font-bold rounded text-[9px] uppercase tracking-wider tactile">Save</button>
                      <button type="button" onclick="appActions.toggleBlockOpenEnded(${idx})" class="px-1.5 py-0.5 bg-input hover:bg-slate-800 border border-sub rounded text-[8.5px] text-slate-300 font-bold tactile" title="Run open-ended until peak/stall (Emerging Strategies)">∞ ES</button>
                    </div>
                  `}
                  ${isActive ? `<span class="text-[9px] px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold uppercase tracking-wider">Active</span>` : `<button type="button" onclick="appActions.setActiveMacroBlock(${idx})" class="text-[9px] px-2 py-0.5 rounded-md bg-blue-950/60 text-blue-300 border border-blue-800 hover:bg-blue-900 tactile">Set Active</button>`}
                </div>
              <!-- Per-Block Progression Mode & RPE Cap -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sub/50 text-[10px] font-mono">
                <div class="flex items-center space-x-1 bg-input p-0.5 rounded-lg border border-sub">
                  <button type="button" 
                    onclick="appActions.setBlockProgressionMode(${idx}, 'intensity')" 
                    class="px-2 py-0.5 rounded text-[9px] font-bold transition tactile ${(!b.progressionMode || b.progressionMode === 'intensity') ? 'bg-accent text-white shadow-sm' : 'text-slate-400 hover:text-white'}">
                    ${ic('bolt','w-3 h-3 mr-0.5')}Intensity
                  </button>
                  <button type="button" 
                    onclick="appActions.setBlockProgressionMode(${idx}, 'load')" 
                    class="px-2 py-0.5 rounded text-[9px] font-bold transition tactile ${(b.progressionMode === 'load') ? 'bg-accent text-white shadow-sm' : 'text-slate-400 hover:text-white'}">
                    ${ic('trendUp','w-3 h-3 mr-0.5')}Load
                  </button>
                </div>
                <div class="flex items-center space-x-1">
                  <span class="text-[9px] text-slate-400">RPE Cap:</span>
                  <select onchange="appActions.updateBlockMeta(${idx}, 'rpeCap', this.value)" class="bg-input border border-sub rounded-lg px-1.5 py-0.5 text-[9.5px] font-bold text-accent focus:outline-none">
                    <option value="0" ${!b.rpeCap ? 'selected' : ''}>Auto</option>
                    ${[7.0, 7.5, 8.0, 8.5, 9.0, 9.5].map(r => `<option value="${r}" ${Number(b.rpeCap) === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <!-- Linked Weekly Split Schedule & Goal Note -->
              <div class="space-y-1.5 pt-1">
                ${Object.keys(state.savedSplitSchedules || {}).length > 0 ? `
                  <div class="flex items-center justify-between gap-1.5 text-[9.5px]">
                    <span class="text-slate-400 shrink-0">Linked Split:</span>
                    <select onchange="appActions.updateBlockMeta(${idx}, 'linkedSplitSchedule', this.value)" class="flex-1 bg-input border border-sub rounded-lg px-2 py-0.5 text-[9.5px] font-bold text-slate-200 focus:outline-none truncate">
                      <option value="" ${!b.linkedSplitSchedule ? 'selected' : ''}>Keep Current Week</option>
                      ${alphaSort(Object.keys(state.savedSplitSchedules || {})).map(sName => `<option value="${String(sName).replace(/"/g, '&quot;')}" ${b.linkedSplitSchedule === sName ? 'selected' : ''}>${sName}</option>`).join('')}
                    </select>
                  </div>
                ` : ''}
                <input type="text" placeholder="Block goal / focus note (e.g. push upper back, protect lumbar)..."
                  value="${String(b.notes || '').replace(/"/g, '&quot;')}"
                  onchange="appActions.updateBlockMeta(${idx}, 'notes', this.value)"
                  class="w-full bg-input/70 border border-sub/70 rounded-lg px-2 py-1 text-[9.5px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-accent" />
              </div>

              ${b.phase === 'Specialization' ? `
                <div class="pt-1.5 border-t border-sub/40 space-y-1">
                  <div class="text-[8.5px] text-accent uppercase font-bold">Priority Muscles (Pick up to 2 → +1 Set; Others → MV)</div>
                  <div class="flex flex-wrap gap-1">
                    ${alphaSort(muscleGroupTaxonomy).map(m => {
                      const sel = Array.isArray(b.priorityMuscles) && b.priorityMuscles.includes(m);
                      return `<button type="button" onclick="appActions.toggleBlockPriorityMuscle(${idx}, '${m}')" class="px-1.5 py-0.5 rounded-md border text-[8.5px] font-bold tactile ${sel ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-input text-slate-400 border-sub hover:text-white'}">${m}</button>`;
                    }).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

        const curWeeks = currentRealTimePos.block.weeks || 3;

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 5-10 5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg>
  Training Blocks</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <!-- On-Demand Block Transition Wizard Button -->
            <div class="p-3.5 bg-gradient-to-r from-blue-950/80 to-indigo-950/80 rounded-2xl border border-blue-600/60 flex flex-wrap justify-between items-center gap-2.5 text-xs font-mono shadow-xl">
              <div class="min-w-0 flex-1">
                <span class="text-[10px] text-accent font-bold uppercase">End-of-Block Review</span>
                <div class="text-[9px] text-slate-300 mt-0.5">Analyze completed block volume, e1RM adaptation, and localized fatigue.</div>
              </div>
              <button type="button" onclick="appActions.openBlockWizard()" class="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile shadow-lg shrink-0">
                ${ic('wand','w-3.5 h-3.5 mr-1')}Block Review & Transition &rarr;
              </button>
            </div>

            <!-- Interactive Macrocycle Timeline Strip -->
            ${(() => {
              const blocks = state.mesocycle || [];
              const totalMacroWeeks = Math.max(1, blocks.reduce((sum, b) => sum + (Number(b.weeks) || 1), 0));
              return `
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 font-mono text-xs shadow-md">
                  <div class="flex justify-between items-center">
                    <span class="text-[10px] text-accent font-bold uppercase">Macrocycle Timeline (${totalMacroWeeks} Weeks Total)</span>
                    <span class="text-[9px] text-slate-400">Tap any block to jump</span>
                  </div>
                  <div class="flex gap-1.5 w-full overflow-x-auto pb-0.5">
                    ${blocks.map((b, idx) => {
                      const isAct = idx === state.activeBlockIdx;
                      const isDone = idx < state.activeBlockIdx;
                      const wks = Math.max(1, Number(b.weeks) || 1);
                      const pct = Math.max(12, Math.round((wks / totalMacroWeeks) * 100));
                      const shortPhase = b.phase === 'Realization / Peaking' ? 'Peaking' : (b.phase === 'Pivot / Washout' ? 'Pivot' : (b.phase === 'DUP' ? 'Adaptive DUP' : b.phase));
                      return `
                        <button type="button" onclick="appActions.setActiveMacroBlock(${idx})" style="flex: ${wks} 1 ${pct}%;"
                          class="min-w-[78px] p-2 rounded-xl border text-left transition tactile ${isAct ? 'bg-blue-600 text-white border-blue-400 shadow-md' : (isDone ? 'bg-emerald-950/40 border-emerald-700/60 text-emerald-300' : 'bg-input border-sub text-slate-300 hover:border-slate-500')}">
                          <div class="text-[9.5px] font-bold truncate">${shortPhase}</div>
                          <div class="text-[8.5px] opacity-80 mt-0.5">${isAct ? `W${state.activeWeek}/${wks} ●` : `${wks}w${isDone ? ' ✓' : ''}`}</div>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            })()}

            <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
              <div class="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span class="text-[10px] text-accent font-bold uppercase">Active Block & Week Control</span>
                  <div class="text-[9px] text-slate-400">Advance weeks or transition blocks manually as your schedule adapts</div>
                </div>
                <div class="bg-input px-3 py-1.5 rounded-xl border border-sub text-center shrink-0">
                  <div class="text-[8px] text-slate-400 uppercase">Active State</div>
                  <div class="text-xs font-black text-accent">Block ${(state.activeBlockIdx || 0) + 1}: ${currentRealTimePos.phase === 'DUP' ? 'Adaptive DUP' : currentRealTimePos.phase} • Week ${state.activeWeek}${currentRealTimePos.block?.openEnded ? ' (Open-Ended ES)' : ' of ' + curWeeks}</div>
                </div>
              </div>
              <div class="grid grid-cols-3 gap-2 pt-1">
                <button type="button" onclick="appActions.stepMesocycleWeek(-1)" class="py-2 px-2.5 bg-input hover:bg-slate-800 border border-sub rounded-xl text-[10px] font-bold text-slate-200 tactile">
                  ◀ Prev Week
                </button>
                <button type="button" onclick="appActions.stepMesocycleWeek(1)" class="py-2 px-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold shadow tactile">
                  Next Week ▶
                </button>
                <button type="button" onclick="appActions.openBlockWizard()" class="py-2 px-2.5 bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-500/60 text-emerald-300 rounded-xl text-[10px] font-bold tactile">
                  Complete Block →
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 font-mono text-xs w-full">
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5">
                <div class="text-[10px] text-accent font-bold uppercase border-b border-sub/50 pb-1">Weekday Split Assignments</div>
                <div class="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">${splitMatrixHtml}</div>
                <div class="pt-2 border-t border-sub/50 space-y-1.5">
                  <div class="text-[9px] text-slate-400 uppercase font-bold">Saved Weekly Schedules (Bindable to Blocks)</div>
                  <div class="flex gap-1.5">
                    <input type="text" id="new-split-sched-name" placeholder="e.g. Hypertrophy 3+2 or Pivot Week..." class="flex-1 bg-input border border-sub rounded-xl px-2.5 py-1 text-[10px] text-white focus:outline-none">
                    <button type="button" onclick="appActions.saveCurrentWeekdaySplitSchedule(document.getElementById('new-split-sched-name').value)" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold tactile shrink-0">Save Week</button>
                  </div>
                  ${Object.keys(state.savedSplitSchedules || {}).length > 0 ? `
                    <div class="flex flex-wrap gap-1 pt-0.5">
                      ${alphaSort(Object.keys(state.savedSplitSchedules || {})).map(sName => `
                        <span class="inline-flex items-center bg-input border border-sub rounded-lg px-2 py-0.5 text-[9.5px] text-slate-200 gap-1.5">
                          <button type="button" onclick="appActions.applySavedSplitSchedule('${String(sName).replace(/'/g, "\'")}')" class="hover:text-accent font-bold">${sName}</button>
                          <button type="button" onclick="appActions.deleteSavedSplitSchedule('${String(sName).replace(/'/g, "\'")}')" class="text-slate-500 hover:text-rose-400">×</button>
                        </span>
                      `).join('')}
                    </div>
                  ` : ''}
                </div>
              </div>

              <div class="space-y-3">
                <div class="p-3 bg-card-sub rounded-2xl border border-sub space-y-2">
                  <div class="flex justify-between items-center text-[10px] text-accent font-bold uppercase">
                    <span>Active Block: Week ${state.activeWeek}${currentRealTimePos.block?.openEnded ? ' • Emerging Strategies (Open-Ended)' : ' of ' + curWeeks}</span>
                  </div>
                  <div class="flex gap-1.5 pt-0.5 overflow-x-auto">
                    ${Array.from({ length: currentRealTimePos.block?.openEnded ? Math.max(curWeeks, Number(state.activeWeek) || 1) : curWeeks }, (_, i) => i + 1).map(w => `
                      <button type="button" onclick="appActions.setActiveWeek(${w})" class="flex-1 min-w-[36px] py-1 rounded-xl text-center font-bold text-xs transition tactile ${state.activeWeek === w ? 'bg-blue-600 text-white shadow-lg' : 'bg-input text-slate-400 border border-sub'}">
                        W${w}
                      </button>
                    `).join('')}
                    ${currentRealTimePos.block?.openEnded ? `
                      <button type="button" onclick="appActions.stepMesocycleWeek(1)" class="px-2.5 py-1 rounded-xl bg-emerald-950/60 border border-emerald-600/60 text-emerald-300 font-bold text-xs tactile shrink-0">+W</button>
                    ` : ''}
                  </div>
                  ${(() => {
                    const es = core.computeEmergingStrategiesSummary ? core.computeEmergingStrategiesSummary() : null;
                    const isEsBlock = Boolean(currentRealTimePos.block?.openEnded);
                    if (!es || (!isEsBlock && es.trackedCount === 0)) return '';
                    const isPastPeak = es.verdict.startsWith('Past Peak');
                    return `
                      <div class="p-2.5 rounded-xl border ${isPastPeak ? 'border-rose-500/60' : 'border-sub'} space-y-2 text-[10px]" style="${isPastPeak ? 'background: rgba(76, 5, 25, 0.42);' : 'background: rgba(15, 23, 42, 0.55);'}">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          <div>
                            <span class="text-[9.5px] font-bold uppercase ${isPastPeak ? 'text-rose-200' : 'text-accent'}">Emerging Strategies • Per-Lift Peak</span>
                            <div class="text-[8.5px] text-slate-400">
                              Week ${es.curWeek}${es.avgHistTtp ? ` • Hist Avg TTP: W${es.avgHistTtp}` : ''} • Diagnostic e1RM only (RPE ≥ 7.0)
                            </div>
                          </div>
                          <span class="px-2 py-0.5 rounded-lg border text-[9px] font-bold ${es.verdictBadge}">${es.verdict}</span>
                        </div>

                        ${es.lifts.length ? `
                          <div class="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                            ${es.lifts.slice(0, 6).map(l => `
                              <div class="bg-input/80 px-2 py-1.5 rounded-lg border border-sub/70 flex items-center justify-between gap-2 text-[9.5px]">
                                <div class="min-w-0">
                                  <div class="font-bold text-white truncate">${l.variant}</div>
                                  <div class="text-[8.5px] text-slate-400">
                                    Peak W${l.peakWeek}: <b class="text-slate-200">${l.peakE1}</b> → Cur: <b class="text-accent">${l.latestE1}</b> (${l.deltaFromFirst >= 0 ? '+' : ''}${l.deltaFromFirst} lbs)${l.histTtpWeek ? ` • TTP W${l.histTtpWeek}` : ''}
                                  </div>
                                </div>
                                <span class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold shrink-0 ${l.badge}">${l.status === 'Past Peak' ? `Past Peak (${l.flatOrDownStreak}w)` : l.status}</span>
                              </div>
                            `).join('')}
                          </div>
                        ` : `<div class="text-[9.5px] text-slate-400">${es.detail}</div>`}

                        ${isPastPeak ? `
                          <div class="flex flex-wrap gap-1.5 pt-0.5">
                            <button type="button" onclick="appActions.openBlockWizard()" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[9.5px] tactile">Open Block Wizard</button>
                            <button type="button" onclick="appActions.insertDeloadWeekNow()" class="px-2.5 py-1 bg-input border border-rose-500/60 text-rose-200 rounded-lg font-bold text-[9.5px] tactile">Insert 1w Deload</button>
                          </div>
                        ` : ''}
                      </div>
                    `;
                  })()}
                </div>

                <div class="space-y-2 max-h-72 overflow-y-auto pr-1">${blockCards}</div>

                <div class="p-3 bg-card-sub rounded-2xl border border-sub space-y-2">
                  <div class="text-[10px] text-accent font-bold uppercase">+ Add Phase</div>
                  <div class="grid grid-cols-12 gap-1.5">
                    <select onchange="state.newBlockPhase = this.value" class="col-span-6 bg-input border border-sub rounded-xl p-1.5 text-white text-xs focus:outline-none">
                      ${alphaSort(availablePhases).map(p => `<option value="${p}" ${state.newBlockPhase === p ? 'selected' : ''}>${p === 'DUP' ? 'Adaptive DUP' : p}</option>`).join('')}
                    </select>
                    <select onchange="state.newBlockWeeks = Number(this.value)" class="col-span-4 bg-input border border-sub rounded-xl p-1.5 text-white text-xs focus:outline-none">
                      ${[1, 2, 3, 4, 5, 6].map(w => `<option value="${w}" ${state.newBlockWeeks === w ? 'selected' : ''}>${w} Wks</option>`).join('')}
                    </select>
                    <button type="button" onclick="appActions.addMacroBlock()" class="col-span-2 bg-blue-600 text-white font-bold rounded-xl text-xs flex items-center justify-center tactile">+</button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Completed Block Archive -->
            ${(Array.isArray(state.blockHistory) && state.blockHistory.length > 0) ? `
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 font-mono text-xs shadow-md">
                <div class="flex justify-between items-center border-b border-sub/50 pb-1.5">
                  <span class="text-[10px] text-accent font-bold uppercase">Completed Block Archive (${state.blockHistory.length})</span>
                  <span class="text-[9px] text-slate-400">Saved on Wizard Commit</span>
                </div>
                <div class="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  ${state.blockHistory.map(h => `
                    <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-start gap-2 text-[10px]">
                      <div class="min-w-0 flex-1 space-y-0.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-bold text-white">${h.phase === 'DUP' ? 'Adaptive DUP' : h.phase}</span>
                          ${h.openEnded ? `<span class="text-[8px] px-1.5 py-0.2 rounded bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 font-bold">ES</span>` : ''}
                          <span class="text-[9px] text-slate-400">(${h.weeks}w${h.peakWeek ? ` • Peak W${h.peakWeek}` : ''} • Ended ${h.completedDate})</span>
                        </div>
                        <div class="text-[9px] text-slate-400">
                          Ready: <b class="text-slate-200">${h.avgReadiness}%</b> • Load: <b class="text-pink-300">${h.avgFosterLoad} AU</b>${h.avgAcwr ? ` • ACWR: <b class="text-accent">${h.avgAcwr}x</b>` : ''} • BW: <b class="${h.bwVelocity >= 0 ? 'text-teal-300' : 'text-amber-300'}">${h.bwVelocity > 0 ? '+' : ''}${h.bwVelocity} lbs/wk</b>
                        </div>
                        ${(Array.isArray(h.topGainers) && h.topGainers.length) ? `
                          <div class="flex flex-wrap gap-1 pt-0.5">
                            ${h.topGainers.map(g => `<span class="px-1.5 py-0.2 rounded bg-emerald-950/50 border border-emerald-700/50 text-emerald-300 text-[8.5px] font-bold">+${g.delta} lbs ${g.lift}</span>`).join('')}
                          </div>
                        ` : ''}
                        ${h.notes ? `<div class="text-[9px] text-slate-400 italic truncate">${h.notes}</div>` : ''}
                      </div>
                      <button type="button" onclick="appActions.deleteBlockHistoryEntry('${h.id}')" class="text-slate-500 hover:text-rose-400 px-1 font-bold">✕</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </main>
        `;
      }

      // 8. MOVEMENT & MODIFIER REGISTRY SCREEN
      else if (state.screen === 'resources') {
        const catKeys = alphaSort(Object.keys(state.exercises || {}));
        const activeTab = state.resTab;

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>
  Exercise Catalog</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <div class="grid grid-cols-3 gap-1.5 p-1 bg-input rounded-2xl border border-sub font-mono text-xs w-full">
            <button type="button" onclick="appActions.setResTab('exercises')" class="py-2 rounded-xl font-bold transition tactile ${activeTab === 'exercises' ? 'bg-blue-600 text-white shadow' : 'text-slate-400'}">Movements (${catKeys.length})</button>
            <button type="button" onclick="appActions.setResTab('modifiers')" class="py-2 rounded-xl font-bold transition tactile ${activeTab === 'modifiers' ? 'bg-blue-600 text-white shadow' : 'text-slate-400'}">Modifiers (${(state.modifierCats || []).length})</button>
            <button type="button" onclick="appActions.setResTab('equipment')" class="py-2 rounded-xl font-bold transition tactile ${activeTab === 'equipment' ? 'bg-blue-600 text-white shadow' : 'text-slate-400'}">${ic('sliders','w-3.5 h-3.5 mr-1')}Gym Inventory</button>
          </div>

            ${activeTab === 'exercises' ? `
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 text-xs font-mono shadow-sm w-full">
                <div class="flex justify-between items-center">
                  <div class="text-[10px] text-accent font-bold uppercase">Add Movement with Tracking Schema</div>
                  <button type="button" onclick="appActions.restoreDefaultExercises()" class="px-2 py-0.5 bg-input hover:bg-slate-800 border border-sub rounded-lg text-[9.5px] text-slate-300 hover:text-white font-bold tactile" title="Re-add any missing factory movements without affecting custom lifts or history">↺ Restore Defaults</button>
                </div>
                <div class="grid grid-cols-12 gap-1.5">
                  <select onchange="state.newExCat = this.value" class="col-span-5 bg-input border border-sub rounded-xl p-2 text-white text-xs focus:outline-none">
                    ${catKeys.map(c => `<option value="${c}" ${state.newExCat === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                  <input type="text" placeholder="Movement name..." value="${state.newExName || ''}" oninput="state.newExName = this.value" class="col-span-5 bg-input border border-sub rounded-xl p-2 text-white text-xs focus:outline-none">
                  <button type="button" onclick="appActions.addCustomExercise()" class="col-span-2 bg-blue-600 text-white font-bold rounded-xl text-xs flex items-center justify-center tactile shadow">+</button>
                </div>
                <div class="flex items-center justify-between pt-1 border-t border-sub/50 text-[10px] text-slate-300">
                  <span class="text-slate-400">Schema Fields:</span>
                  <label class="flex items-center space-x-1 cursor-pointer"><input type="checkbox" ${state.newExMeta.w ? 'checked' : ''} onchange="appActions.toggleNewExMeta('w')"><span>Weight</span></label>
                  <label class="flex items-center space-x-1 cursor-pointer"><input type="checkbox" ${state.newExMeta.r ? 'checked' : ''} onchange="appActions.toggleNewExMeta('r')"><span>Reps</span></label>
                  <label class="flex items-center space-x-1 cursor-pointer"><input type="checkbox" ${state.newExMeta.t ? 'checked' : ''} onchange="appActions.toggleNewExMeta('t')"><span>Time</span></label>
                  <label class="flex items-center space-x-1 cursor-pointer"><input type="checkbox" ${state.newExMeta.rpe ? 'checked' : ''} onchange="appActions.toggleNewExMeta('rpe')"><span>RPE</span></label>
                </div>
              </div>

              <div class="space-y-2.5 w-full pb-4">
                ${catKeys.map(cat => `
                  <div class="p-3 bg-card-sub rounded-2xl border border-sub space-y-2">
                    <div class="text-[10px] font-mono font-bold uppercase text-slate-400 border-b border-sub/60 pb-1 flex justify-between">
                      <span>${cat}</span>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-0.5">
                      ${alphaSort(state.exercises[cat] || []).map(ex => {
                        const overrides = state.exerciseRepOverrides?.[ex] || {};
                        const overrideKeys = alphaSort(Object.keys(overrides));
                        const isExpanded = state.activeRepOverrideEx === ex;
                        const isMuscleOpen = state.activeMuscleOverrideEx === ex;
                        const hasCustomMuscle = Boolean(state.settings?.exerciseMuscleOverrides?.[ex]);
                        const activeMuscleMap = core.getMuscleAttribution ? core.getMuscleAttribution(ex, cat) : (exerciseMuscleMap[ex] || {});
                        const muscleEntries = Object.entries(activeMuscleMap).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

                        const badgesHtml = overrideKeys.map(k => {
                          const ov = normalizeRepBookends(overrides[k], 8, 12);
                          const str = (ov.min === ov.max) ? `${ov.min}r` : `${ov.min}-${ov.max}r`;
                          return `
                            <span class="inline-flex items-center space-x-1 bg-card-sub border border-blue-800/80 px-1.5 py-0.2 rounded text-[8px] text-accent font-bold">
                              <span>${k}: ${str}</span>
                              <button type="button" onclick="event.stopPropagation(); appActions.deleteExerciseRepOverride('${ex}', '${k}')" class="text-slate-500 hover:text-red-400 ml-0.5">×</button>
                            </span>
                          `;
                        }).join('');

                        const safeEx = String(ex).replace(/'/g, "\'");

                        return `
                          <div class="bg-input border border-sub p-2.5 rounded-xl space-y-1.5 text-[11px] font-mono">
                            <div class="flex items-center justify-between gap-1">
                              <span class="text-slate-200 font-bold truncate">${ex}</span>
                              <div class="flex items-center space-x-1 shrink-0">
                                <button type="button" onclick="appActions.toggleExMuscleOverride('${safeEx}')" class="px-2 py-0.5 rounded-lg border text-[10px] font-bold tactile ${isMuscleOpen ? 'bg-blue-600 text-white border-blue-500' : (hasCustomMuscle ? 'bg-card-sub text-accent border-accent/60' : 'bg-card-sub text-slate-300 border-sub hover:text-white')}">
                                  Muscles
                                </button>
                                <button type="button" onclick="appActions.toggleExRepOverride('${safeEx}')" class="px-2 py-0.5 rounded-lg border text-[10px] font-bold tactile ${isExpanded ? 'bg-blue-600 text-white border-blue-500' : 'bg-card-sub text-slate-300 border-sub hover:text-white'}">
                                  ${ic('target','w-3 h-3 mr-0.5')}Reps
                                </button>
                                <button type="button" onclick="appActions.deleteExercise('${cat}', '${safeEx}')" class="text-slate-500 hover:text-red-400 text-xs px-1 font-bold tactile">×</button>
                              </div>
                            </div>

                            ${muscleEntries.length ? `
                              <div class="flex flex-wrap gap-1 items-center pt-0.5">
                                ${muscleEntries.map(([mName, w]) => `
                                  <span class="px-1.5 py-0.2 rounded text-[8px] border ${w >= 1.0 ? 'bg-emerald-950/50 border-emerald-700/70 text-emerald-300 font-bold' : 'bg-card-sub border-sub text-slate-400'}">${mName} ${w}×</span>
                                `).join('')}
                              </div>
                            ` : `<div class="text-[8.5px] text-slate-500">No muscles assigned — tap Muscles to map</div>`}

                            ${overrideKeys.length ? `
                              <div class="flex flex-wrap gap-1 items-center pt-0.5">
                                <span class="text-[8px] text-slate-500 uppercase font-bold">Rep Overrides:</span>
                                ${badgesHtml}
                              </div>
                            ` : ''}

                            ${isMuscleOpen ? `
                              <div class="mt-2 pt-2 border-t border-sub/60 space-y-2 bg-card-sub/90 p-2 rounded-xl border border-accent/40">
                                <div class="flex justify-between items-center">
                                  <span class="text-[9px] text-accent font-bold uppercase">Tap Muscle to Cycle (Off → 1.0 → 0.75 → 0.5)</span>
                                  ${hasCustomMuscle ? `<button type="button" onclick="appActions.resetExMuscleOverride('${safeEx}')" class="text-[9px] text-rose-400 hover:text-rose-300 underline font-bold">Reset</button>` : ''}
                                </div>
                                <div class="grid grid-cols-2 sm:grid-cols-3 gap-1">
                                  ${alphaSort(muscleGroupTaxonomy).map(m => {
                                    const w = Number(activeMuscleMap[m]) || 0;
                                    const cls = w >= 1.0
                                      ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200 font-bold'
                                      : (w >= 0.75
                                        ? 'bg-blue-600/30 border-blue-500 text-blue-200 font-bold'
                                        : (w > 0
                                          ? 'bg-indigo-600/25 border-indigo-500/70 text-indigo-200 font-bold'
                                          : 'bg-input border-sub text-slate-500 hover:text-slate-200'));
                                    return `
                                      <button type="button" onclick="appActions.cycleExMuscleWeight('${safeEx}', '${m.replace(/'/g, "\'")}')" class="px-1.5 py-1 rounded-lg border text-[9px] flex justify-between items-center gap-1 transition tactile ${cls}">
                                        <span class="truncate">${m}</span>
                                        <span class="shrink-0">${w > 0 ? w + '×' : '—'}</span>
                                      </button>
                                    `;
                                  }).join('')}
                                </div>
                              </div>
                            ` : ''}

                            ${isExpanded ? `
                              <div class="mt-2 pt-2 border-t border-sub/60 space-y-2 bg-card-sub/90 p-2 rounded-xl border border-blue-900/50">
                                <div class="text-[9px] text-accent font-bold uppercase">Assign Custom Low-High Rep Bookends</div>
                                <div class="grid grid-cols-12 gap-1.5 items-center">
                                  <select onchange="state.overrideDraft.phase = this.value" class="col-span-5 bg-input border border-sub rounded-lg p-1.5 text-white text-[10px] focus:outline-none font-bold">
                                    <option value="All" ${state.overrideDraft.phase === 'All' ? 'selected' : ''}>All Phases / Locked</option>
                                    ${alphaSort(availablePhases).map(ph => `<option value="${ph}" ${state.overrideDraft.phase === ph ? 'selected' : ''}>${ph}</option>`).join('')}
                                  </select>
                                  <div class="col-span-4 flex items-center space-x-1">
                                    <input type="number" min="1" max="30" placeholder="Min" value="${state.overrideDraft.minReps || 8}" oninput="state.overrideDraft.minReps = this.value" class="w-1/2 bg-input border border-sub rounded-lg p-1 text-center text-white text-[10px] focus:outline-none font-bold">
                                    <span class="text-slate-400">-</span>
                                    <input type="number" min="1" max="30" placeholder="Max" value="${state.overrideDraft.maxReps || 12}" oninput="state.overrideDraft.maxReps = this.value" class="w-1/2 bg-input border border-sub rounded-lg p-1 text-center text-white text-[10px] focus:outline-none font-bold">
                                  </div>
                                  <button type="button" onclick="appActions.setExerciseRepOverride('${ex}', state.overrideDraft.phase, state.overrideDraft.minReps, state.overrideDraft.maxReps); state.overrideDraft = { phase: 'All', minReps: 8, maxReps: 12 };" class="col-span-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold tactile shadow">
                                    Save
                                  </button>
                                </div>
                              </div>
                            ` : ''}
                          </div>
                        `;
                      }).join('')}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : activeTab === 'modifiers' ? `
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 text-xs font-mono shadow-sm w-full">
                <div class="text-[10px] text-accent font-bold uppercase">Add New Modifier Tag</div>
                <div class="grid grid-cols-12 gap-1.5">
                  <select onchange="state.newModCat = this.value" class="col-span-5 bg-input border border-sub rounded-xl p-2 text-white text-xs focus:outline-none">
                    ${[...(state.modifierCats || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' })).map(c => `<option value="${c.name}" ${state.newModCat === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
                  </select>
                  <input type="text" placeholder="Tag name (e.g. 2ct Pause)..." value="${state.newModName || ''}" oninput="state.newModName = this.value" class="col-span-5 bg-input border border-sub rounded-xl p-2 text-white text-xs focus:outline-none">
                  <button type="button" onclick="appActions.addCustomModifier()" class="col-span-2 bg-blue-600 text-white font-bold rounded-xl text-xs flex items-center justify-center tactile shadow">+</button>
                </div>
              </div>

              <div class="space-y-2.5 w-full pb-4">
                ${[...(state.modifierCats || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' })).map(cat => `
                  <div class="p-3 bg-card-sub rounded-2xl border border-sub space-y-2">
                    <div class="text-[10px] font-mono font-bold uppercase text-slate-400 border-b border-sub/60 pb-1 flex justify-between">
                      <span>${cat.name}</span>
                      <span class="text-slate-500 text-[9px]">${cat.opts.length} tags</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5 pt-0.5">
                      ${alphaSort(cat.opts).map(opt => `
                        <span class="text-[10px] font-mono bg-input border border-sub px-2.5 py-1 rounded-xl text-slate-200 flex items-center space-x-1.5">
                          <span>${opt}</span>
                          <button type="button" onclick="appActions.deleteModifier('${cat.name}', '${opt}')" class="text-slate-500 hover:text-red-400 text-xs font-bold tactile">×</button>
                        </span>
                      `).join('')}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
        
            ${activeTab === 'equipment' ? (() => {
              const eq = window.apexCore.getEquipmentConfig();
              return `
                <div class="space-y-3 font-mono text-xs pb-6">
                  <!-- 1. Dumbbell & Cable Pulley Constraints -->
                  <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-3 shadow-md">
                    <div>
                      <span class="text-[10px] text-accent font-bold uppercase">Dumbbell & Cable Pulley Constraints</span>
                      <div class="text-[9px] text-slate-400">Drives automatic per-hand load caps, unilateral handle swaps, and 2:1 pin math</div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5">
                        <label class="text-[9px] text-slate-400 font-bold uppercase block">Paired DB Max</label>
                        <div class="flex items-center space-x-1.5">
                          <input type="number" step="5" min="5" max="200" value="${eq.dumbbells?.pairedMax ?? 90}" onchange="appActions.updateEquipmentSetting('dumbbells', 'pairedMax', this.value)" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-center text-white font-bold text-xs">
                          <span class="text-slate-400 text-[10px]">lbs</span>
                        </div>
                        <div class="text-[8.5px] text-slate-500 leading-tight">Per hand (presses, curls)</div>
                      </div>

                      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5">
                        <label class="text-[9px] text-slate-400 font-bold uppercase block">Row Handle Max</label>
                        <div class="flex items-center space-x-1.5">
                          <input type="number" step="5" min="25" max="300" value="${eq.dumbbells?.singleHandleMax ?? 185}" onchange="appActions.updateEquipmentSetting('dumbbells', 'singleHandleMax', this.value)" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-center text-accent font-bold text-xs">
                          <span class="text-slate-400 text-[10px]">lbs</span>
                        </div>
                        <div class="text-[8.5px] text-slate-500 leading-tight">Rows, shrugs &amp; 1-arm</div>
                      </div>

                      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5">
                        <label class="text-[9px] text-slate-400 font-bold uppercase block">Handle Tare</label>
                        <div class="flex items-center space-x-1.5">
                          <input type="number" step="2.5" min="0" max="25" value="${eq.dumbbells?.singleHandleTare ?? 5}" onchange="appActions.updateEquipmentSetting('dumbbells', 'singleHandleTare', this.value)" class="w-20 bg-card-sub border border-sub rounded-xl py-1 text-center text-white font-bold text-xs">
                          <span class="text-slate-400 text-[10px]">lbs</span>
                        </div>
                        <div class="text-[8.5px] text-slate-500 leading-tight">Empty handle + collars</div>
                      </div>

                      <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1.5">
                        <label class="text-[9px] text-slate-400 font-bold uppercase block">Cable Ratio</label>
                        <select onchange="appActions.updateEquipmentSetting('cable', 'ratio', this.value)" class="w-full bg-card-sub border border-sub rounded-xl px-2 py-1 text-white font-bold text-xs">
                          <option value="0.5" ${Number(eq.cable?.ratio) === 0.5 ? 'selected' : ''}>2:1 (50% Felt)</option>
                          <option value="1" ${Number(eq.cable?.ratio) === 1.0 ? 'selected' : ''}>1:1 (True Wt)</option>
                        </select>
                        <div class="text-[8.5px] text-slate-500 leading-tight">Physical pin math</div>
                      </div>
                    </div>
                  </div>



                  <!-- 3. Specialty Bar Tare Weights -->
                  <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-3 shadow-md">
                    <div>
                      <span class="text-[10px] text-accent font-bold uppercase">Barbell & Specialty Bar Tare Weights</span>
                      <div class="text-[9px] text-slate-400">Automatically subtracted before calculating plates per sleeve</div>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      ${Object.entries(eq.bars || {}).sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: 'base' })).map(([barName, bWeight]) => `
                        <div class="bg-input p-2.5 rounded-2xl border border-sub space-y-1 text-center">
                          <div class="text-[9.5px] font-bold text-slate-200 truncate">${barName}</div>
                          <div class="flex items-center justify-center space-x-1">
                            <input type="number" step="2.5" value="${bWeight}" onchange="appActions.updateBarWeight('${barName}', this.value)" class="w-16 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent font-bold text-xs">
                            <span class="text-[9px] text-slate-400">lb</span>
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                </div>
              `;
            })() : ''}
          </main>
        `;
      }

      // 9. PROFILE SCREEN (Live-Synced Athlete Dossier)
      else if (state.screen === 'profile') {
        const skills = ['Beginner', 'Intermediate', 'Advanced', 'Elite'];
        const skillDesc = {
          'Beginner': 'Linear progression (+2.5-5 lbs/wk), lower volume (2-3 sets), 2-3 RIR buffer.',
          'Intermediate': 'Wave periodization, progressive overload, 3-4 working sets, 1.5-2 RIR buffer.',
          'Advanced': 'High density & volume modulation, tight autoregulation, small progression steps.',
          'Elite': 'Undulating (DUP) intensity waves, cluster/myo autoregulation, reactive deloads.'
        };
        const biases = ['Strength', 'Powerbuilding', 'Hypertrophy', 'Recomp / Cut'];

        const curLifter = state.profile?.lifterType || 'Natural';
        const curSex = state.profile?.sex || 'Male';
        const curBias = state.profile?.trainingBias || 'Powerbuilding';
        const curBirthYear = Number(state.profile?.birthYear) || (new Date().getFullYear() - (Number(state.profile?.age) || 40));
        const liveAge = core.getAthleteAge ? core.getAthleteAge() : Math.max(10, new Date().getFullYear() - curBirthYear);
        const curHeightIn = Number(state.profile?.heightIn) || 71;
        const heightFt = Math.floor(curHeightIn / 12);
        const heightRemIn = curHeightIn % 12;

        // Live Bodyweight Telemetry from dayLogs
        const todayKey = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        const bwKeys = Object.keys(state.dayLogs || {})
          .filter(k => state.dayLogs[k] && Number(state.dayLogs[k].weight) > 0)
          .sort();
        const latestBwKey = bwKeys.length ? bwKeys[bwKeys.length - 1] : null;
        const latestBw = latestBwKey ? Number(state.dayLogs[latestBwKey].weight) : Number(getLatestBodyweight() || 196.2);

        let bw7dAvg = latestBw;
        if (latestBwKey) {
          const latestEpoch = dateKeyToEpoch(latestBwKey);
          const recent7 = bwKeys
            .filter(k => {
              const ep = dateKeyToEpoch(k);
              return ep <= latestEpoch && ep >= (latestEpoch - (6 * 86400000));
            })
            .map(k => Number(state.dayLogs[k].weight));
          if (recent7.length) {
            bw7dAvg = Math.round((recent7.reduce((a, b) => a + b, 0) / recent7.length) * 10) / 10;
          }
        }

        // Energy State from 21-day TDEE / BW velocity
        const energyMod = core.getCalorieAwareVolumeMultiplier
          ? core.getCalorieAwareVolumeMultiplier()
          : { state: 'Maintenance', label: 'Maintenance Baseline', badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50' };

        // Live Big 3 e1RM (reads latest non-deload logged session across all variants; falls back to anchors only if unlogged)
        const getCurrentLiftE1 = (matchRegex) => {
          const allDatesDesc = Object.keys(state.dayLogs || {}).sort().reverse();
          for (const dKey of allDatesDesc) {
            const wk = state.dayLogs[dKey]?.workout;
            if (!wk || !Array.isArray(wk.exercises)) continue;
            if (wk.phase === 'Deload' || wk.isDeload || wk.isRecovery) continue;

            let sessionBest = 0;
            let bestVariant = '';
            wk.exercises.forEach(exObj => {
              const exName = exObj?.exercise || exObj?.name || '';
              if (!exName || !matchRegex.test(exName)) return;
              const cleanM = sanitizeModifiers(exObj.modifiers || []);
              const vKey = core.getVariantKey ? core.getVariantKey(exName, cleanM) : exName;
              (exObj.sets || []).forEach(s => {
                if (!s || !s.done) return;
                const w = Number(s.actualWeight) || 0;
                const r = Number(s.actualReps) || 0;
                const rpe = roundRpe(s.actualRpe || s.rpe || 8.0);
                if (w <= 0 || r <= 0) return;
                const est = typeof core.getUnifiedE1RM === 'function'
                  ? core.getUnifiedE1RM(w, r, rpe, exName, dKey)
                  : Math.round(w / (Math.max(30, getPct(r, rpe)) / 100));
                if (est > sessionBest) {
                  sessionBest = est;
                  bestVariant = vKey;
                }
              });
            });
            if (sessionBest > 0) {
              return { e1: Math.round(sessionBest), date: dKey, variant: bestVariant, source: 'logged' };
            }
          }

          // Fallback: highest matching anchor/e1RM across all variants (initial setup or unlogged lift)
          let best = 0;
          let bestKey = '';
          const allMap = { ...(state.anchorE1rms || {}), ...(state.e1rms || {}) };
          Object.entries(allMap).forEach(([k, v]) => {
            if (matchRegex.test(k) && Number(v) > best) {
              best = Number(v);
              bestKey = k;
            }
          });
          return { e1: Math.round(best), date: '', variant: bestKey, source: 'anchor' };
        };

        const sqInfo = getCurrentLiftE1(/^Squat(\s|$|\[)/i);
        const bpInfo = getCurrentLiftE1(/^Bench Press(\s|$|\[)/i);
        const dlInfo = getCurrentLiftE1(/^Deadlift/i);
        const sqE1 = sqInfo.e1;
        const bpE1 = bpInfo.e1;
        const dlE1 = dlInfo.e1;
        const big3Total = sqE1 + bpE1 + dlE1;
        const dotsScore = core.computeDotsScore ? core.computeDotsScore(big3Total, latestBw, curSex) : 0;
        const fmtMult = (e1) => (e1 > 0 && latestBw > 0) ? `${(e1 / latestBw).toFixed(2)}× BW` : '—';
        const fmtLiftMeta = (info) => info.source === 'logged' ? `${info.date.slice(5).replace('-', '/')}` : 'Starter Anchor';

        // Auto-Surfaced 30-Day Orthopedic / Joint Watchlist
        const cutoff30 = Date.now() - (30 * 86400000);
        const jointFlagsMap = {};
        Object.keys(state.dayLogs || {}).sort().forEach(dKey => {
          if (dateKeyToEpoch(dKey) < cutoff30) return;
          const exs = state.dayLogs[dKey]?.workout?.exercises;
          if (!Array.isArray(exs)) return;
          exs.forEach(exObj => {
            const jd = Number(exObj?.jointDiscomfort) || 0;
            if (jd >= 2 && exObj.exercise) {
              const cleanM = sanitizeModifiers(exObj.modifiers || []);
              const vKey = core.getVariantKey ? core.getVariantKey(exObj.exercise, cleanM) : exObj.exercise;
              if (!jointFlagsMap[vKey]) jointFlagsMap[vKey] = { variant: vKey, count: 0, maxScore: 0, lastDate: dKey };
              jointFlagsMap[vKey].count += 1;
              if (jd > jointFlagsMap[vKey].maxScore) jointFlagsMap[vKey].maxScore = jd;
              jointFlagsMap[vKey].lastDate = dKey;
            }
          });
        });
        const jointFlags = Object.values(jointFlagsMap).sort((a, b) => b.maxScore - a.maxScore || b.count - a.count);

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
                Athlete Profile
              </span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <!-- 1. Live Telemetry Snapshot (Auto-Synced) -->
            <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
              <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub/60 pb-2">
                <div>
                  <span class="text-[10px] text-accent font-bold uppercase">Live Telemetry Snapshot</span>
                  <div class="text-[9px] text-slate-400">Auto-synced from weigh-in logs &amp; active e1RM anchors</div>
                </div>
                <span class="text-[9px] px-2 py-0.5 rounded-lg border font-bold ${energyMod.badge}">${energyMod.label}</span>
              </div>

              <!-- Bodyweight + Quick Log Row -->
              <div class="bg-input p-2.5 rounded-2xl border border-sub flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-[9px] text-slate-400 uppercase font-bold">Latest Bodyweight ${latestBwKey ? `(${latestBwKey})` : '(Fallback)'}</div>
                  <div class="flex items-baseline space-x-2 mt-0.5">
                    <span class="text-base font-black text-teal-300">${latestBw.toFixed(1)} lbs</span>
                    <span class="text-[10px] text-slate-400">• 7D Avg: <b class="text-slate-200">${bw7dAvg.toFixed(1)} lbs</b></span>
                  </div>
                </div>
                <div class="flex items-center space-x-1.5">
                  <input type="number" step="0.1" inputmode="decimal" id="profile-quick-bw" placeholder="${latestBw.toFixed(1)}" value="${state.dayLogs?.[todayKey]?.weight || ''}" class="w-20 bg-card-sub border border-sub rounded-xl px-2 py-1 text-center text-white font-bold text-xs focus:outline-none focus:border-accent">
                  <button type="button" onclick="appActions.quickSaveBw('${todayKey}', document.getElementById('profile-quick-bw').value)" class="px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-[10px] tactile shadow">
                    Log Today
                  </button>
                </div>
              </div>

              <!-- Big 3 + DOTS Relative Strength Strip -->
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div class="bg-input p-2 rounded-xl border border-sub" title="${String(sqInfo.variant || 'Squat').replace(/"/g, '&quot;')}">
                  <div class="text-[8.5px] text-slate-400 uppercase font-bold">Squat e1RM</div>
                  <div class="text-xs font-black text-white mt-0.5">${sqE1 > 0 ? sqE1 + ' lbs' : '—'}</div>
                  <div class="text-[8.5px] text-accent">${fmtMult(sqE1)}</div>
                  <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(sqInfo)}</div>
                </div>
                <div class="bg-input p-2 rounded-xl border border-sub" title="${String(bpInfo.variant || 'Bench Press').replace(/"/g, '&quot;')}">
                  <div class="text-[8.5px] text-slate-400 uppercase font-bold">Bench e1RM</div>
                  <div class="text-xs font-black text-white mt-0.5">${bpE1 > 0 ? bpE1 + ' lbs' : '—'}</div>
                  <div class="text-[8.5px] text-accent">${fmtMult(bpE1)}</div>
                  <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(bpInfo)}</div>
                </div>
                <div class="bg-input p-2 rounded-xl border border-sub" title="${String(dlInfo.variant || 'Deadlift').replace(/"/g, '&quot;')}">
                  <div class="text-[8.5px] text-slate-400 uppercase font-bold">Deadlift e1RM</div>
                  <div class="text-xs font-black text-white mt-0.5">${dlE1 > 0 ? dlE1 + ' lbs' : '—'}</div>
                  <div class="text-[8.5px] text-accent">${fmtMult(dlE1)}</div>
                  <div class="text-[7.5px] text-slate-500 truncate mt-0.5">${fmtLiftMeta(dlInfo)}</div>
                </div>
                <div class="bg-input p-2 rounded-xl border border-accent/40">
                  <div class="text-[8.5px] text-slate-400 uppercase font-bold">Total / DOTS</div>
                  <div class="text-xs font-black text-accent mt-0.5">${big3Total > 0 ? big3Total + ' lbs' : '—'}</div>
                  <div class="text-[8.5px] text-emerald-400 font-bold">${dotsScore > 0 ? dotsScore.toFixed(1) + ' DOTS' : '—'}</div>
                </div>
              </div>
            </div>

            <!-- 2. Core Biometrics & Primary Training Bias -->
            <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
              <div class="text-[10px] text-accent font-bold uppercase">Core Biometrics &amp; Focus</div>
              <div class="grid grid-cols-3 gap-2">
                <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
                  <div class="flex justify-between items-center">
                    <label class="text-[8.5px] text-slate-400 uppercase font-bold">Birth Yr</label>
                    <span class="text-[8.5px] text-accent font-bold">${liveAge}y</span>
                  </div>
                  <input type="number" min="1930" max="${new Date().getFullYear() - 10}" value="${curBirthYear}" onchange="appActions.updateProfile('birthYear', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                </div>

                <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
                  <div class="flex justify-between items-center">
                    <label class="text-[8.5px] text-slate-400 uppercase font-bold">Height</label>
                    <span class="text-[8.5px] text-accent font-bold">${heightFt}'${heightRemIn}"</span>
                  </div>
                  <input type="number" min="48" max="90" value="${curHeightIn}" onchange="appActions.updateProfile('heightIn', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none" title="Total height in inches">
                </div>

                <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
                  <label class="text-[8.5px] text-slate-400 uppercase font-bold block">Sex (DOTS)</label>
                  <select onchange="appActions.updateProfile('sex', this.value)" class="w-full bg-card-sub border border-sub rounded-lg py-1 px-1.5 text-center text-white font-bold text-xs focus:outline-none">
                    <option value="Male" ${curSex === 'Male' ? 'selected' : ''}>Male</option>
                    <option value="Female" ${curSex === 'Female' ? 'selected' : ''}>Female</option>
                  </select>
                </div>
              </div>

              <div class="space-y-1.5 pt-1 border-t border-sub/50">
                <div class="text-[9px] text-slate-400 uppercase font-bold">Primary Training Bias (Fed to AI Coach)</div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  ${biases.map(b => `
                    <button type="button" onclick="appActions.updateProfile('trainingBias', '${b}')" class="py-1.5 px-2 rounded-xl text-center font-bold text-[10.5px] transition tactile ${curBias === b ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                      ${b}
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- 3. Engine Calibration (Physiology & Experience Tier) -->
            <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 text-xs font-mono shadow-md w-full">
              <div class="text-[10px] text-accent font-bold uppercase">Engine Calibration</div>

              <div class="space-y-1.5">
                <div class="flex justify-between items-center">
                  <span class="text-[9px] text-slate-400 uppercase font-bold">Volume Landmarks</span>
                  <span class="text-[9px] text-slate-400">${curLifter === 'Natural' ? 'Standard MEV/MAV/MRV' : 'Elevated MAV/MRV'}</span>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <button type="button" onclick="appActions.updateProfile('lifterType', 'Natural')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${curLifter === 'Natural' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                    Natural Lifter
                  </button>
                  <button type="button" onclick="appActions.updateProfile('lifterType', 'Enhanced')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${curLifter === 'Enhanced' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                    Enhanced Lifter
                  </button>
                </div>
              </div>

              <div class="space-y-1.5 pt-2 border-t border-sub/50">
                <div class="text-[9px] text-slate-400 uppercase font-bold">Experience Tier</div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  ${skills.map(sk => `
                    <button type="button" onclick="appActions.updateProfile('skillLevel', '${sk}')" class="py-2 px-2 rounded-xl text-center font-bold text-xs transition tactile ${state.profile?.skillLevel === sk ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                      ${sk}
                    </button>
                  `).join('')}
                </div>
                <div class="p-2.5 bg-input rounded-xl border border-sub text-[10.5px] text-slate-300 leading-relaxed">
                  <span class="font-bold text-accent">Target Rule:</span> ${skillDesc[state.profile?.skillLevel || 'Advanced']}
                </div>
              </div>
            </div>

            <!-- 4. Orthopedic / Joint Watchlist & Persistent Coach Notes -->
            <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-2.5 text-xs font-mono shadow-md w-full">
              <div class="flex justify-between items-center">
                <span class="text-[10px] text-accent font-bold uppercase">Orthopedic &amp; Joint Watchlist (30D)</span>
                <span class="text-[9px] ${jointFlags.length ? 'text-rose-300 font-bold' : 'text-emerald-400 font-bold'}">${jointFlags.length ? `${jointFlags.length} Active Flag${jointFlags.length === 1 ? '' : 's'}` : '✓ All Clear'}</span>
              </div>

              ${jointFlags.length ? `
                <div class="space-y-1">
                  ${jointFlags.map(jf => `
                    <div class="bg-rose-950/30 border border-rose-500/40 px-2.5 py-1.5 rounded-xl flex justify-between items-center text-[10px]">
                      <span class="font-bold text-white truncate pr-2">${jf.variant}</span>
                      <span class="text-rose-300 shrink-0">${jf.count}× logged • peak ${jf.maxScore}/3 (${jf.lastDate.slice(5)})</span>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="text-[10px] text-slate-400 bg-input/70 px-3 py-2 rounded-xl border border-sub/60">
                  No movements logged with Joint Discomfort ≥ 2/3 in the past 30 days.
                </div>
              `}

              <div class="pt-1 space-y-1">
                <label class="text-[9px] text-slate-400 uppercase font-bold block">Persistent Constraints &amp; Preferences (Auto-Sent to AI Coach)</label>
                <textarea rows="2" placeholder="e.g. Protect lumbar on high-rep hinges, prefer neutral-grip pressing, home gym ceiling clearance..."
                  onchange="appActions.updateProfile('constraintsNote', this.value)"
                  class="w-full bg-input border border-sub rounded-xl px-2.5 py-1.5 text-[10.5px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-accent">${String(state.profile?.constraintsNote || '').replace(/</g, '&lt;')}</textarea>
              </div>
            </div>
          </main>
        `;
      }

      // 10. SETTINGS SCREEN
      else if (state.screen === 'settings') {
        const curTheme = state.settings?.theme || 'Midnight';
        const curFont = state.settings?.fontFamily || 'JetBrains Mono';
        const curScale = state.settings?.uiScale || 'm';
        const curBlending = state.settings?.e1rmBlending || 'moderate';

        const matrix = state.phaseRepMatrix || defaultPhaseRepMatrix;

        const phaseMatrixRows = alphaSort(availablePhases).map(ph => {
          const mNorm = normalizeRepBookends(matrix[ph]?.Main, defaultPhaseRepMatrix[ph]?.Main?.min || 4, defaultPhaseRepMatrix[ph]?.Main?.max || 6);
          const sNorm = normalizeRepBookends(matrix[ph]?.Secondary, defaultPhaseRepMatrix[ph]?.Secondary?.min || 6, defaultPhaseRepMatrix[ph]?.Secondary?.max || 8);
          const aNorm = normalizeRepBookends(matrix[ph]?.Assistance, defaultPhaseRepMatrix[ph]?.Assistance?.min || 10, defaultPhaseRepMatrix[ph]?.Assistance?.max || 15);

          return `
            <tr class="border-b border-sub/40 hover:bg-card-sub/50">
              <td class="py-2 px-1 text-slate-200 font-bold truncate max-w-[120px]">${ph}</td>
              <td class="py-1 px-1 text-center">
                <div class="flex items-center justify-center space-x-1">
                  <input type="number" min="1" max="30" value="${mNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Main', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                  <span class="text-slate-500">-</span>
                  <input type="number" min="1" max="30" value="${mNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Main', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                </div>
              </td>
              <td class="py-1 px-1 text-center">
                <div class="flex items-center justify-center space-x-1">
                  <input type="number" min="1" max="30" value="${sNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Secondary', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                  <span class="text-slate-500">-</span>
                  <input type="number" min="1" max="30" value="${sNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Secondary', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                </div>
              </td>
              <td class="py-1 px-1 text-center">
                <div class="flex items-center justify-center space-x-1">
                  <input type="number" min="1" max="30" value="${aNorm.min}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Assistance', 'min', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                  <span class="text-slate-500">-</span>
                  <input type="number" min="1" max="30" value="${aNorm.max}" onchange="appActions.updatePhaseRepMatrix('${ph}', 'Assistance', 'max', this.value)" class="w-8 bg-input border border-sub rounded-lg py-1 text-center text-white font-bold text-xs focus:outline-none">
                </div>
              </td>
            </tr>
          `;
        }).join('');

        const e1rmInputs = alphaSort(Object.keys(state.e1rms || {})).map(k => `
          <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-xs">
            <div>
              <div class="text-slate-300 truncate max-w-[170px] font-mono text-[11px] font-bold">${k}</div>
              <div class="text-[9px] text-slate-500">Anchor: ${state.anchorE1rms?.[k] || state.e1rms[k]}lbs • Best: ${state.e1rms[k]}lbs</div>
            </div>
            <input type="number" value="${state.anchorE1rms?.[k] || state.e1rms[k]}" onchange="appActions.updateE1rm('${k}', this.value)" class="w-16 bg-card-sub border border-sub rounded-lg text-right px-2 py-0.5 text-accent font-bold focus:outline-none font-mono text-xs">
          </div>
        `).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center text-xs font-bold border-b border-sub pb-2 text-slate-200 font-mono w-full">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
  Settings</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white">✕</button>
            </div>

            ${typeof window.renderApexCoachSettingsCard === 'function' ? window.renderApexCoachSettingsCard() : ''}

            <!-- Global Phase Rep Matrix Table -->
            <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-3 shadow-md font-mono text-xs w-full">
              <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                <div class="min-w-0 flex-1">
                  <span class="text-[10px] text-accent font-bold uppercase">Phase Target Rep Ranges</span>
                  <div class="text-[9px] text-slate-400">Default rep targets assigned automatically by training phase and movement tier</div>
                </div>
                <button type="button" onclick="appActions.resetPhaseRepMatrix()" class="px-2.5 py-1 bg-input border border-sub rounded-xl text-[10px] text-slate-300 hover:text-white font-bold tactile shrink-0">
                  ↺ Reset Defaults
                </button>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs">
                  <thead>
                    <tr class="text-[9px] text-slate-400 uppercase border-b border-sub">
                      <th class="py-1 px-1">Phase</th>
                      <th class="py-1 px-1 text-center">Main (T1)</th>
                      <th class="py-1 px-1 text-center">Secondary (T2)</th>
                      <th class="py-1 px-1 text-center">Assistance (T3)</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${phaseMatrixRows}
                  </tbody>
                </table>
              </div>
            </div>

            <!-- e1RM Blending Sensitivity Model -->
            <div class="p-4 bg-card-sub rounded-3xl border border-sub space-y-2.5 shadow-md font-mono text-xs w-full">
              <div class="flex flex-wrap justify-between items-center gap-2">
                <div class="min-w-0 flex-1">
                  <span class="text-[10px] text-accent font-bold uppercase">Strength Anchor Calibration</span>
                  <div class="text-[9px] text-slate-400">Adjusts how strongly recent top sets update your working 1RM baseline</div>
                </div>
                <button type="button" onclick="appActions.reconcileGroundingE1rms()" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold tactile shadow shrink-0">
                  ${ic('bolt','w-3 h-3 mr-1')}Re-blend Anchors Now
                </button>
              </div>
              <div class="grid grid-cols-3 gap-2 pt-1">
                <button type="button" onclick="appActions.setE1rmBlending('conservative')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'conservative' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
                  <div>Conservative</div>
                  <div class="text-[8px] opacity-80 mt-0.5">20% New / 80% Prior</div>
                </button>
                <button type="button" onclick="appActions.setE1rmBlending('moderate')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'moderate' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
                  <div>Moderate</div>
                  <div class="text-[8px] opacity-80 mt-0.5">40% New / 60% Prior</div>
                </button>
                <button type="button" onclick="appActions.setE1rmBlending('aggressive')" class="py-2 px-1 rounded-xl text-center font-bold text-[10px] border transition tactile ${curBlending === 'aggressive' ? 'bg-blue-600 text-white border-blue-400 shadow-md' : 'bg-input text-slate-400 border-sub'}">
                  <div>Aggressive</div>
                  <div class="text-[8px] opacity-80 mt-0.5">60% New / 40% Prior</div>
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start font-mono text-xs w-full">
              <div class="space-y-3">
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Base Surface Canvas Theme</div>
                  <div class="grid grid-cols-4 gap-1.5">
                    ${alphaSort(availableThemes).map(th => `
                      <button type="button" onclick="appActions.setTheme('${th}')" class="py-2 rounded-xl text-center font-bold text-[10px] transition tactile ${curTheme === th ? 'bg-blue-600 text-white shadow-lg' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                        ${th}
                      </button>
                    `).join('')}
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Typography Pairing</div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div class="space-y-1">
                      <label class="text-[8.5px] text-slate-400 uppercase font-bold">UI &amp; Headings Font</label>
                      <select onchange="appActions.setFontFamily(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-white font-bold focus:outline-none">
                        ${alphaSort(['Inter', 'Space Grotesk', 'Chakra Petch', 'Rajdhani', 'Geist', 'Roboto', 'Cinzel', 'JetBrains Mono']).map(fn => `
                          <option value="${fn}" ${curFont === fn ? 'selected' : ''}>${fn}</option>
                        `).join('')}
                      </select>
                    </div>
                    <div class="space-y-1">
                      <label class="text-[8.5px] text-slate-400 uppercase font-bold">Numbers &amp; Telemetry Font</label>
                      ${(() => {
                        const curMono = state.settings?.monoFontFamily || (state.settings?.splitTypography ? 'JetBrains Mono' : 'Match UI');
                        return `
                          <select onchange="appActions.setMonoFontFamily(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-accent font-bold focus:outline-none">
                            ${['Match UI', ...alphaSort(['JetBrains Mono', 'Fira Code', 'Space Mono', 'IBM Plex Mono', 'Share Tech Mono'])].map(mf => `
                              <option value="${mf}" ${curMono === mf ? 'selected' : ''}>${mf}</option>
                            `).join('')}
                          </select>
                        `;
                      })()}
                    </div>
                  </div>
                  <div class="p-2.5 bg-input/80 rounded-xl border border-sub/70 flex items-center justify-between">
                    <span class="text-xs font-bold text-white tracking-wide">Squat • Top Set</span>
                    <span class="apex-num text-xs font-black"><span class="text-accent">315x5r</span> <span class="text-accent-secondary">@8.0</span></span>
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Global UI & Font Scaling</div>
                  <div class="grid grid-cols-4 gap-1.5">
                    ${['xs', 's', 'm', 'l'].map(sc => `
                      <button type="button" onclick="appActions.setUiScale('${sc}')" class="py-2 rounded-xl text-center font-bold text-[10px] uppercase transition tactile ${curScale === sc ? 'bg-blue-600 text-white shadow-lg' : 'bg-input text-slate-400 border border-sub hover:text-white'}">
                        ${sc}
                      </button>
                    `).join('')}
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Visual Style &amp; Background</div>
                  <select onchange="appActions.setUiStyle(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-xs font-mono text-white focus:outline-none">
                    <option value="glass" ${state.settings?.uiStyle === 'glass' ? 'selected' : ''}>Acrylic Glass (Depth & Blur)</option>
                    <option value="tactical" ${state.settings?.uiStyle === 'tactical' ? 'selected' : ''}>Tactical Matte (Crisp / Contrast)</option>
                    <option value="minimal" ${state.settings?.uiStyle === 'minimal' ? 'selected' : ''}>Neo-Onyx (Flush / Minimal)</option>
                    <option value="neon" ${state.settings?.uiStyle === 'neon' ? 'selected' : ''}>Neon HUD (Accent Edge Glow)</option>
                  </select>
                  <div class="grid grid-cols-3 gap-1.5 pt-0.5">
                    ${[
                      { k: 'solid', lbl: 'Solid' },
                      { k: 'radial', lbl: 'Ambient Glow' },
                      { k: 'dots', lbl: 'Dot Grid' }
                    ].map(bg => {
                      const active = (state.settings?.bgStyle || 'solid') === bg.k;
                      return `<button type="button" onclick="appActions.setBgStyle('${bg.k}')" class="py-1.5 rounded-xl font-bold text-[10px] transition tactile ${active ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">${bg.lbl}</button>`;
                    }).join('')}
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 shadow-md">
                  <div class="flex justify-between items-center text-[10px] text-accent font-bold uppercase">
                    <span>Primary &amp; Secondary Accents</span>
                    <button type="button" onclick="appActions.swapAccentColors()" class="px-2 py-0.5 bg-input hover:bg-slate-800 border border-sub rounded-lg text-[9.5px] text-slate-300 hover:text-white font-bold tactile" title="Swap Primary & Secondary">⇄ Swap</button>
                  </div>

                  <!-- Curated Neon Duo Presets -->
                  <div class="grid grid-cols-3 gap-1.5">
                    ${[
                      { name: 'Cyberpunk', p: '#00f0ff', s: '#f43f5e' },
                      { name: 'Synthwave', p: '#a855f7', s: '#00f0ff' },
                      { name: 'Biohazard', p: '#a3e635', s: '#00f0ff' },
                      { name: 'Solar Flare', p: '#ff5e00', s: '#f43f5e' },
                      { name: 'Apex Ice', p: '#38bdf8', s: '#818cf8' },
                      { name: 'Plasma Gold', p: '#facc15', s: '#ff5e00' }
                    ].map(duo => {
                      const curP = (state.settings?.customAccent || '#38bdf8').toLowerCase();
                      const curS = (state.settings?.secondaryAccent || '#a855f7').toLowerCase();
                      const active = curP === duo.p && curS === duo.s;
                      return `
                        <button type="button" onclick="appActions.setAccentDuo('${duo.p}', '${duo.s}')" class="px-2 py-1.5 rounded-xl border text-[9.5px] font-bold flex items-center space-x-1.5 transition tactile ${active ? 'bg-input border-white text-white shadow' : 'bg-input/70 border-sub text-slate-300 hover:border-slate-500'}">
                          <span class="w-4 h-4 rounded-full shrink-0 border border-white/20" style="background: linear-gradient(135deg, ${duo.p} 50%, ${duo.s} 50%);"></span>
                          <span class="truncate">${duo.name}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>

                  <!-- Independent Custom Pickers -->
                  <div class="grid grid-cols-2 gap-2 pt-1 border-t border-sub/50">
                    <div class="flex items-center space-x-2 bg-input p-1.5 rounded-xl border border-sub">
                      <input type="color" value="${state.settings?.customAccent || '#38bdf8'}" onchange="appActions.setCustomAccent(this.value)" class="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer shrink-0">
                      <div class="min-w-0">
                        <div class="text-[8.5px] text-slate-400 uppercase font-bold">Primary</div>
                        <div class="apex-num text-[10px] text-accent font-bold truncate">${state.settings?.customAccent || '#38bdf8'}</div>
                      </div>
                    </div>
                    <div class="flex items-center space-x-2 bg-input p-1.5 rounded-xl border border-sub">
                      <input type="color" value="${state.settings?.secondaryAccent || '#a855f7'}" onchange="appActions.setSecondaryAccent(this.value)" class="w-7 h-7 rounded-lg bg-transparent border-0 cursor-pointer shrink-0">
                      <div class="min-w-0">
                        <div class="text-[8.5px] text-slate-400 uppercase font-bold">Secondary</div>
                        <div class="apex-num text-[10px] text-accent-secondary font-bold truncate">${state.settings?.secondaryAccent || '#a855f7'}</div>
                      </div>
                    </div>
                  </div>
                  <div class="h-1.5 w-full rounded-full bg-accent-gradient"></div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Rest &amp; Alert Audio Cue</div>
                  <div class="grid grid-cols-3 gap-1.5">
                    ${[
                      { k: 'chime', lbl: 'Chime' },
                      { k: 'beep', lbl: 'Beep' },
                      { k: 'off', lbl: 'Muted' }
                    ].map(au => {
                      const active = (state.settings?.audioCue || 'chime') === au.k;
                      return `<button type="button" onclick="appActions.setAudioCue('${au.k}')" class="py-1.5 rounded-xl font-bold text-[10px] transition tactile ${active ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub hover:text-white'}">${au.lbl}</button>`;
                    }).join('')}
                  </div>
                </div>

                <!-- Complete Data Management Engine -->
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Data & Protocol Backup</div>
                  <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button type="button" onclick="appActions.exportBackup()" class="py-2 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-200 font-bold text-[10px] tactile">
                      ⬇ Export JSON
                    </button>
                    <label class="py-2 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-200 font-bold text-[10px] text-center cursor-pointer tactile">
                      ⬆ Restore JSON
                      <input type="file" accept=".json" onchange="appActions.importBackup(event)" class="hidden">
                    </label>
                  </div>
                  <button type="button" onclick="appActions.exportCsvSummary()" class="w-full py-2 bg-input border border-sub text-slate-300 hover:text-white rounded-xl font-bold text-[10px] tactile">
                    ${ic('chart','w-3.5 h-3.5 mr-1')}Export Summary CSV
                  </button>
                  <div class="grid grid-cols-2 gap-1.5 pt-1 border-t border-sub/40">
                    <button type="button" onclick="appActions.exportProgrammingBuilderJson()" class="py-1.5 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-300 font-bold text-[9.5px] tactile">
                      ⬇ Export Protocols
                    </button>
                    <label class="py-1.5 bg-input border border-sub hover:border-blue-500 rounded-xl text-slate-300 font-bold text-[9.5px] text-center cursor-pointer tactile">
                      ⬆ Import Protocols
                      <input type="file" accept=".json" onchange="appActions.importProgrammingBuilderJson(event)" class="hidden">
                    </label>
                  </div>
                </div>

                <!-- 1-Click Data Health Check -->
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="flex justify-between items-center">
                    <div class="text-[10px] text-accent font-bold uppercase">Data Health Check</div>
                    ${state.dataHealthReport ? `
                      <span class="text-[9px] font-bold ${state.dataHealthReport.totalIssues === 0 ? 'text-emerald-400' : 'text-rose-300'}">
                        ${state.dataHealthReport.totalIssues === 0 ? '✓ Clean' : `${state.dataHealthReport.totalIssues} Issue${state.dataHealthReport.totalIssues === 1 ? '' : 's'}`} (${state.dataHealthReport.scannedAt})
                      </span>
                    ` : ''}
                  </div>
                  <p class="text-[10px] text-slate-400">Scans for non-ISO/duplicate date keys, malformed sets, stuck timers, invalid anchors, and duplicate PR rows.</p>
                  ${state.dataHealthReport && state.dataHealthReport.totalIssues > 0 ? `
                    <div class="p-2 bg-rose-950/40 border border-rose-500/50 rounded-xl space-y-0.5 text-[9.5px] text-rose-200">
                      ${(state.dataHealthReport.details || []).map(line => `<div>• ${line}</div>`).join('')}
                    </div>
                  ` : ''}
                  <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" onclick="appActions.runDataHealthCheck()" class="py-2 bg-input hover:bg-slate-800 border border-sub rounded-xl text-slate-200 font-bold text-[10px] tactile">
                      Run Scan
                    </button>
                    <button type="button" onclick="appActions.repairDataHealth()" class="py-2 ${state.dataHealthReport?.totalIssues > 0 ? 'bg-blue-600 hover:bg-blue-500 text-white shadow' : 'bg-input hover:bg-slate-800 border border-sub text-slate-300'} rounded-xl font-bold text-[10px] tactile">
                      Auto-Repair &amp; Sync
                    </button>
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-red-400 font-bold uppercase">Session Reset</div>
                  <p class="text-[10px] text-slate-400">Clear background workouts or stuck resume banners freezing the interface.</p>
                  <button type="button" onclick="appActions.forceClearActiveWorkout(event)" class="w-full py-2.5 bg-input hover:bg-red-950/60 text-red-400 border border-sub rounded-xl font-bold tactile">
                    Reset Active Workout
                  </button>
                </div>
              </div>

              <div class="space-y-3">
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Load Rounding Precision</div>
                  <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" onclick="appActions.setSetting('rounding', 2.5)" class="py-2 rounded-xl font-bold tactile ${Number(state.settings.rounding) === 2.5 ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">2.5 lbs (Precision)</button>
                    <button type="button" onclick="appActions.setSetting('rounding', 5.0)" class="py-2 rounded-xl font-bold tactile ${Number(state.settings.rounding) === 5.0 ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">5.0 lbs (Standard)</button>
                  </div>
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Weekly Overload Progression Model</div>
                  <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" onclick="appActions.setSetting('progressionType', 'percent')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'percent' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">% (+1.5%/wk)</button>
                    <button type="button" onclick="appActions.setSetting('progressionType', 'absolute')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'absolute' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">Load (+5/wk)</button>
                    <button type="button" onclick="appActions.setSetting('progressionType', 'reactive')" class="py-2 px-1 rounded-xl font-bold text-[10px] tactile ${state.settings.progressionType === 'reactive' ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">Reactive (0%)</button>
                  </div>
                </div>

                <!-- Merge Lift Variants History Cleanup Tool -->
                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2 shadow-md">
                  <div>
                    <div class="text-[10px] text-accent font-bold uppercase">Merge Lift Variants (History Cleanup)</div>
                    <div class="text-[9px] text-slate-400">Combine split modifier tags (e.g. Barbell + Touch &amp; Go → Touch &amp; Go) across all logs, PRs &amp; anchors.</div>
                  </div>
                  ${(() => {
                    const counts = {};
                    const addKey = (k, inc = 0) => {
                      if (!k) return;
                      counts[k] = (counts[k] || 0) + inc;
                    };
                    const toRawKey = (name, mods) => {
                      const cleanName = String(name || '').trim();
                      if (!cleanName) return '';
                      const arr = Array.isArray(mods) ? mods : (typeof mods === 'string' ? mods.split(',') : []);
                      const cleanMods = arr.map(s => String(s || '').trim()).filter(Boolean).sort();
                      return cleanMods.length ? `${cleanName} [${cleanMods.join(', ')}]` : cleanName;
                    };
                    const scanExList = (list) => {
                      if (!Array.isArray(list)) return;
                      list.forEach(ex => {
                        if (!ex) return;
                        const k = toRawKey(ex.exercise || ex.name, ex.modifiers);
                        if (k) addKey(k, 1);
                      });
                    };

                    Object.keys(state.dayLogs || {}).forEach(dKey => {
                      const log = state.dayLogs[dKey];
                      if (!log) return;
                      scanExList(log.workout?.exercises);
                      scanExList(log.exercises);
                    });
                    Object.keys(state.savedStaged || {}).forEach(dKey => scanExList(state.savedStaged[dKey]));
                    if (Array.isArray(state.history)) {
                      state.history.forEach(h => {
                        if (!h) return;
                        scanExList(h.workout?.exercises);
                        scanExList(h.exercises);
                      });
                    }
                    const prKeys = new Set();
                    if (Array.isArray(state.prLedger)) {
                      state.prLedger.forEach(pr => {
                        if (pr && pr.lift) {
                          const pk = String(pr.lift).trim();
                          if (pk) {
                            prKeys.add(pk);
                            addKey(pk, 0);
                          }
                        }
                      });
                    }
                    [state.e1rms, state.anchorE1rms].forEach(m => {
                      if (m) Object.keys(m).forEach(k => addKey(String(k).trim(), 0));
                    });
                    Object.values(state.exercises || {}).forEach(list => {
                      if (Array.isArray(list)) list.forEach(n => addKey(String(n || '').trim(), 0));
                    });

                    const allVariants = Object.keys(counts).sort();
                    const fromVariants = allVariants.filter(v => (counts[v] || 0) > 0 || prKeys.has(v));
                    const fmtOpt = (v, isFrom = false) => {
                      const c = counts[v] || 0;
                      const label = c > 0
                        ? `${v} (${c} log${c === 1 ? '' : 's'})`
                        : (isFrom && prKeys.has(v) ? `${v} (PR only)` : v);
                      return `<option value="${String(v).replace(/"/g, '&quot;')}">${label}</option>`;
                    };
                    const fromOpts = fromVariants.length
                      ? fromVariants.map(v => fmtOpt(v, true)).join('')
                      : '<option value="">No logged variants found</option>';
                    const toOpts = allVariants.map(v => fmtOpt(v, false)).join('');
                    return `
                      <div class="space-y-1.5 pt-0.5">
                        <div>
                          <label class="text-[8.5px] text-slate-400 uppercase font-bold">From (Merge &amp; Remove)</label>
                          <select id="merge-variant-from" class="w-full bg-input border border-sub rounded-xl p-1.5 text-white text-[11px] font-bold mt-0.5 focus:outline-none">
                            ${fromOpts}
                          </select>
                        </div>
                        <div>
                          <label class="text-[8.5px] text-slate-400 uppercase font-bold">Into (Keep Target)</label>
                          <select id="merge-variant-to" class="w-full bg-input border border-sub rounded-xl p-1.5 text-accent text-[11px] font-bold mt-0.5 focus:outline-none">
                            ${toOpts}
                          </select>
                        </div>
                        <button type="button" onclick="appActions.mergeLiftVariants(document.getElementById('merge-variant-from').value, document.getElementById('merge-variant-to').value)" class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[10px] tactile shadow">
                          Merge Variant History &amp; Sync
                        </button>
                      </div>
                    `;
                  })()}
                </div>

                <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-1.5 shadow-md">
                  <div class="text-[10px] text-accent font-bold uppercase">Movement Anchors & Best (${Object.keys(state.e1rms || {}).length} Variants)</div>
                  <div class="max-h-56 overflow-y-auto space-y-1.5 pr-1">${e1rmInputs}</div>
                </div>
              </div>
            </div>

            <button type="button" onclick="appActions.saveSettings()" class="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-2xl text-xs font-bold text-white transition tactile shadow-lg font-mono">
              Save System Settings & Sync &rarr;
            </button>
          </main>
        `;
      }

      // 12. PROGRAM LIBRARY SCREEN
      else if (state.screen === 'library') {
        const selectedProg = programPresets.find(p => p.id === state.selectedProgramId) || programPresets[0] || { splits: { 4: {} }, macro: [] };
        const availableDays = Object.keys(selectedProg.splits || {}).map(Number);
        const selectedDays = availableDays.includes(state.selectedProgramDays) ? state.selectedProgramDays : (availableDays[0] || 4);
        const assignedSplit = selectedProg.splits?.[selectedDays] || selectedProg.splits?.[availableDays[0]] || {};
        const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        const scheduleCards = [1, 2, 3, 4, 5, 6, 0].map(dIdx => `
          <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-center text-xs font-mono">
            <span class="font-bold text-slate-400 w-12">${dayLabels[dIdx]}</span>
            <span class="text-slate-200 font-bold text-right truncate max-w-[200px]">${assignedSplit[dIdx] || 'Rest & Recovery'}</span>
          </div>
        `).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
  Program Templates</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <div class="grid grid-cols-2 md:grid-cols-4 gap-1.5 font-mono text-xs">
              ${[...programPresets].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' })).map(p => `
                <button type="button" onclick="appActions.selectProgramPreset('${p.id}')" class="p-2 rounded-xl border transition text-left tactile ${state.selectedProgramId === p.id ? 'bg-blue-600 text-white font-bold border-blue-500 shadow-lg' : 'bg-card-sub text-slate-300 border-sub hover:bg-slate-800'}">
                  <div class="truncate text-[11px] font-bold">${p.name}</div>
                  <div class="text-[9px] text-slate-400">${p.author}</div>
                </button>
              `).join('')}
            </div>

            <div class="bg-card-sub p-4 rounded-3xl border border-sub space-y-3 text-xs font-mono shadow-xl w-full">
              <div class="flex justify-between items-start border-b border-sub pb-2">
                <div>
                  <h2 class="text-sm md:text-base font-bold text-white">${selectedProg.name}</h2>
                  <p class="text-[10px] text-slate-400">${selectedProg.author} • ${selectedProg.desc}</p>
                </div>
                <div class="flex items-center space-x-1 bg-input p-1 rounded-xl border border-sub">
                  ${availableDays.map(d => `
                    <button type="button" onclick="appActions.setProgramPresetDays(${d})" class="px-2.5 py-1 rounded-lg text-xs font-bold transition tactile ${selectedDays === d ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}">
                      ${d}D
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                <div class="space-y-2">
                  <div class="text-[10px] text-accent font-bold uppercase">Mesocycle Periodization Sequence</div>
                  <div class="space-y-1.5">
                    ${(selectedProg.macro || []).map((m, idx) => `
                      <div class="bg-input p-2 rounded-xl border border-sub flex justify-between items-center text-xs">
                        <span class="text-slate-300 font-bold">${idx + 1}. ${m.phase}</span>
                        <span class="text-slate-400">${m.weeks} Weeks</span>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <div class="space-y-2">
                  <div class="text-[10px] text-accent font-bold uppercase">${selectedDays}-Day Weekly Split Schedule</div>
                  <div class="space-y-1.5">${scheduleCards}</div>
                </div>
              </div>

              <button type="button" onclick="appActions.launchProgramPreset('${selectedProg.id}', ${selectedDays})" class="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-2xl text-xs font-bold text-white shadow-xl tactile">
                ${ic('bolt','w-3.5 h-3.5 mr-1')}Apply ${selectedDays}-Day Blueprint to Calendar &rarr;
              </button>
            </div>
          </main>
        `;
      }

      // 13. SPLIT BLUEPRINT BUILDER SCREEN
      else if (state.screen === 'splits') {
        const blueprintNames = alphaSort(Object.keys(state.customSplitBlueprints || {}));
        const activeBlueprintName = state.editingBlueprintName || blueprintNames[0];
        const activeSlots = state.customSplitBlueprints?.[activeBlueprintName] || [];

        const slotsHtml = activeSlots.map((slot, idx) => {
          const cleanMods = sanitizeModifiers(slot.modifiers);
          return `
            <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5 shadow-sm">
              <div class="flex justify-between items-start">
                <div>
                  <div class="flex items-center space-x-1.5 font-mono mb-0.5">
  <span class="text-[9px] text-accent uppercase font-bold mr-1">${slot.category}</span>${['Main', 'Secondary', 'Assistance'].map(t => `
    <button type="button" 
      onclick="appActions.updateSplitSlotTier('${activeBlueprintName}', ${idx}, '${t}')" 
      class="px-1.5 py-0.5 rounded text-[8.5px] border font-bold transition tactile ${slot.tier === t ? 'bg-accent/20 text-accent border-accent' : 'bg-input text-slate-400 border-sub hover:text-white'}">
      ${t}
    </button>
  `).join('')}
</div>
                  <h4 class="text-xs font-bold text-white mt-0.5">${slot.exercise}</h4>
                </div>
                <button type="button" onclick="appActions.deleteBlueprintSlot('${activeBlueprintName}', ${idx})" class="text-slate-400 hover:text-red-400 text-xs font-bold px-2 py-1 bg-card-sub rounded-lg border border-sub tactile">✕</button>
              </div>
              ${cleanMods.length ? `
                <div class="flex flex-wrap gap-1">
                  ${cleanMods.map(m => `<span class="text-[8px] bg-card-sub text-accent px-1.5 py-0.2 rounded-md border border-sub">${m}</span>`).join('')}
                </div>
              ` : ''}
              <div class="text-[10px] text-slate-400 pt-1 border-t border-sub/50 flex justify-between">
                <span>Prescription: <b class="text-slate-200">${slot.scheme}</b></span>
              </div>
            </div>
          `;
        }).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono">
              <span class="flex items-center gap-1.5">
  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
  Weekly Splits</span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start w-full">
              <div class="md:col-span-4 bg-card-sub p-3 rounded-2xl border border-sub space-y-2 font-mono text-xs">
                <div class="text-[10px] text-accent font-bold uppercase">Workout Split Templates</div>
                <div class="space-y-1 max-h-56 overflow-y-auto pr-1">
                  ${blueprintNames.map(bName => `
                    <button type="button" onclick="appActions.selectEditingBlueprint('${bName}')" class="w-full text-left p-2 rounded-xl border transition truncate tactile ${activeBlueprintName === bName ? 'bg-blue-600 text-white font-bold border-blue-500 shadow' : 'bg-input text-slate-300 border-sub hover:bg-slate-800'}">
                      ${bName}
                    </button>
                  `).join('')}
                </div>
                
                <div class="pt-2 border-t border-sub/50 space-y-1.5">
                  <input type="text" placeholder="New template name..." value="${state.newBlueprintName || ''}" oninput="state.newBlueprintName = this.value" class="w-full bg-input border border-sub rounded-xl p-2 text-xs text-white focus:outline-none">
                  <button type="button" onclick="appActions.createNewBlueprint()" class="w-full py-2 bg-blue-600 text-white rounded-xl font-bold tactile">+ Create Template</button>
                </div>
              </div>

              <div class="md:col-span-8 bg-card-sub p-4 rounded-3xl border border-sub space-y-3 font-mono text-xs shadow-xl">
                <div class="flex flex-wrap justify-between items-center gap-2 border-b border-sub pb-2">
                  <div class="min-w-0">
                    <span class="text-[9px] text-accent font-bold uppercase">Active Split</span>
                    <h3 class="text-sm font-bold text-white truncate">${activeBlueprintName}</h3>
                  </div>
                  <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button type="button" 
  onclick="appActions.toggleSplitGppMode('${activeBlueprintName}')" 
  class="px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition tactile ${activeSlots.every(s => s.tier === 'Assistance') && activeSlots.length > 0 ? 'bg-accent/20 text-accent border-accent' : 'bg-input text-slate-400 border-sub hover:text-white'}">
  ${ic('activity','w-3.5 h-3.5 mr-1')}GPP Mode
</button>
<button type="button" onclick="appActions.addSlotToBlueprint('${state.editingBlueprintName}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-bold text-xs tactile">
  + Add Slot
</button>
                  <button type="button" onclick="appActions.deleteBlueprint('${activeBlueprintName}')" class="px-2.5 py-1.5 bg-input text-slate-400 hover:text-red-400 border border-sub rounded-xl tactile">Delete</button>
                  </div>
                </div>

                <div class="space-y-2">
                  ${slotsHtml.length ? slotsHtml : `<div class="text-center py-8 text-slate-500">No movement slots in this blueprint. Tap "+ Slot" to add.</div>`}
                </div>
              </div>
            </div>
          </main>
        `;
      }

      // 15. UNIFIED SYSTEM & GUIDE HUB (How to Use | FAQ | System & Math)
      else if (state.screen === 'guide' || state.screen === 'about') {
        const activeGuideTab = state.systemGuideTab || (state.screen === 'about' ? 'system' : 'howto');

        const phasesList = alphaSort(availablePhases).map(ph => `
          <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
            <div class="text-xs font-bold text-white flex justify-between items-center">
              <span>${ph === 'DUP' ? 'Adaptive DUP' : ph}</span>
              ${currentRealTimePos.phase === ph ? `<span class="text-[8px] bg-blue-600 text-white px-2 py-0.5 rounded-md font-black">CURRENT</span>` : ''}
            </div>
            <p class="text-[10px] text-slate-400 leading-relaxed">${phaseDescriptions[ph] || 'Mesocycle training block'}</p>
          </div>
        `).join('');

        const hSchemesList = alphaSort(hypertrophySchemes).map(s => `
          <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
            <span class="text-xs font-bold text-accent">${s}</span>
            <p class="text-[10px] text-slate-400 leading-tight">${schemeDescriptions[s] || 'Autoregulated training prescription'}</p>
          </div>
        `).join('');

        const sSchemesList = alphaSort(strengthSchemes).map(s => `
          <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
            <span class="text-xs font-bold text-indigo-400">${s}</span>
            <p class="text-[10px] text-slate-400 leading-tight">${schemeDescriptions[s] || 'Autoregulated training prescription'}</p>
          </div>
        `).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3.5 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 text-xs font-bold text-white font-mono w-full">
              <span class="flex items-center gap-1.5">
                <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="16" y2="12"/><line x1="12" x2="12.01" y1="8" y2="8"/></svg>
                System &amp; Guide
              </span>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            <!-- 3-Tab Segmented Switcher -->
            <div class="grid grid-cols-3 gap-1.5 p-1 bg-input rounded-2xl border border-sub font-mono text-xs w-full">
              <button type="button" onclick="appActions.setSystemGuideTab('howto')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'howto' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
                How to Use
              </button>
              <button type="button" onclick="appActions.setSystemGuideTab('faq')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'faq' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
                FAQ
              </button>
              <button type="button" onclick="appActions.setSystemGuideTab('system')" class="py-2 rounded-xl font-bold transition tactile ${activeGuideTab === 'system' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">
                System &amp; Math
              </button>
            </div>

            ${activeGuideTab === 'howto' ? `
              <!-- TAB 1: HOW TO USE -->
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
                <div class="flex justify-between items-center">
                  <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Daily &amp; Weekly Workflow</span>
                  <span class="text-[9px] text-slate-400">${window.apexCore?.APP_VERSION || ''}</span>
                </div>
                <div class="space-y-2 text-[10.5px] text-slate-300 leading-relaxed">
                  <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
                    <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <div><b class="text-white">Morning Weigh-In &amp; Readiness:</b> Tap today on the Calendar (or the top quick-launch bar) to log morning bodyweight and complete the 7-point Readiness intake. Optional muscle-specific soreness pinpoints refine Adaptive DUP and Block Review.</div>
                  </div>
                  <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
                    <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <div><b class="text-white">Stage Your Session:</b> Review your split, check Planned Workout Fatigue vs. your recovery ceiling, and adjust schemes or 1@8 primers. In <b>Adaptive DUP</b>, tap any card's <span class="text-accent font-bold">✦</span> pill to cycle <code class="text-white">Auto → Force → Hyp → Speed</code> for that lift alone.</div>
                  </div>
                  <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
                    <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <div><b class="text-white">Execute on the Floor:</b> Log weight, reps, and discrete 0.5 RPE, then tap <b>Log</b>. Rest countdowns auto-fire (30s for BFR, 15s for Superset transitions). Use <b>Ghost Pacer</b> to track 90-day and All-Time rep-zone benchmarks live.</div>
                  </div>
                  <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
                    <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">4</span>
                    <div><b class="text-white">Finish &amp; Sync:</b> Tap <b>Finish Session</b>, confirm duration and session RPE (sRPE) to feed ACWR &amp; Foster Load, and save. Edits batch-sync automatically to Supabase across devices.</div>
                  </div>
                  <div class="bg-input/80 p-2.5 rounded-xl border border-sub flex gap-2.5 items-start">
                    <span class="w-5 h-5 rounded-lg bg-blue-600/30 border border-blue-500/50 text-accent font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">5</span>
                    <div><b class="text-white">Review Blocks &amp; Emerging Strategies:</b> Track per-lift Peak Week vs. Current e1RM in <b>Training Blocks</b>. When 2+ lifts stall past peak (or a fixed block ends), run the <b>Block Review &amp; Transition Wizard</b> to blend anchors, apply volume deltas, and archive what worked.</div>
                  </div>
                </div>
              </div>

              <!-- Floor Controls Legend -->
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
                <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Active Logger Controls Legend</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">⚡ Bolt Icon (Inline Load Calc)</div>
                    <div class="text-slate-400">Reverse-calculate e1RM, switch RPE vs. direct %, inspect last 10 sessions, and apply targets directly to open sets.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">Tap Target Prescription</div>
                    <div class="text-slate-400">Tap any set's <code class="text-accent">Load×Reps @RPE</code> target to tweak that set or scale all remaining open sets inline.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">🔥 Calibration Set (@9.0) &amp; ⚡ Skip Back-offs</div>
                    <div class="text-slate-400">Main-lift toggles to push a top grounding set to @9.0 or trim remaining down-sets when short on time or recovery.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">Joint Discomfort (0–3) &amp; 1-Tap BFR</div>
                    <div class="text-slate-400">Flagging <code class="text-rose-300">2 Nag</code> or <code class="text-rose-300">3 Sharp</code> unlocks <b>⚡ Switch to BFR (30-15-15-15)</b> or same-muscle <b>Quick Swap</b>.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">Superset Link ↑ &amp; Awake Toggle</div>
                    <div class="text-slate-400">Link adjacent movements via the ⋮ menu (15s transition timer) and tap <b>Awake</b> in the sticky header to keep your screen on.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-white">Desktop Shortcuts</div>
                    <div class="text-slate-400">Press <code class="text-accent">Ctrl/Cmd + K</code> anywhere for Quick Jump, or <code class="text-accent">Enter</code> on the Logger to log the next open set.</div>
                  </div>
                </div>
              </div>

              <!-- Key Modules Quick Overview -->
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-sm">
                <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Integrated Engine Modules</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px]">
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-accent">Emerging Strategies (∞ ES) &amp; Adaptive DUP</div>
                    <div class="text-slate-400">Run blocks open-ended until diagnostic e1RMs peak, while Adaptive DUP rotates Force, Hypertrophy, and Speed schemes using readiness, ACWR, and prior-session memory.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-emerald-300">Nutrition &amp; Adaptive TDEE</div>
                    <div class="text-slate-400">Log meals and weigh-ins to estimate real-world TDEE; calorie surplus/deficit velocity automatically scales your MAV/MRV volume landmarks.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-indigo-300">✦ AI Performance Coach</div>
                    <div class="text-slate-400">Reads your active block, ACWR, joint watchlist, recent logs, and profile constraints to give grounded training and programming feedback.</div>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-0.5">
                    <div class="font-bold text-slate-200">Exercise Catalog &amp; Gym Inventory</div>
                    <div class="text-slate-400">Customize movements, per-exercise muscle weights, rep overrides, DB caps, 2:1 cable pulley ratios, and specialty bar tare weights.</div>
                  </div>
                </div>
              </div>
            ` : activeGuideTab === 'faq' ? `
              <!-- TAB 2: FAQ -->
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-1 font-mono text-xs shadow-sm">
                <span class="text-[10px] text-accent font-bold uppercase tracking-wider">Frequently Asked Questions</span>
                <p class="text-[10px] text-slate-400">Plain-English answers to how APEX handles telemetry, autoregulation, sync, and data cleanup.</p>
              </div>

              <div class="space-y-2 font-mono text-xs">
                <details open class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>Why are Dynamic Effort, BFR, Density, or Deload sets excluded from e1RM charts?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Low-RPE speed work (e.g. 60–70% Dynamic Effort), BFR occlusion, Density Blocks, and Deloads do not reflect true maximal strength. APEX applies a <b>Diagnostic e1RM Gate (RPE ≥ 7.0)</b> so those sessions still count toward tonnage, volume landmarks, and ACWR without causing fake drops on your e1RM chart or Emerging Strategies stall detector.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>When should I end an open-ended Emerging Strategies (ES) block?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Toggle <b>∞ ES</b> on your active block in <b>Training Blocks</b>. APEX tracks each lift's diagnostic e1RM week over week alongside your historical <b>Time-to-Peak (TTP)</b>. Keep rolling while lifts are <b>Climbing</b> or <b>At Peak</b>; once 2+ lifts (or half your Main lifts) log 2 consecutive flat/down diagnostic weeks (<b>Past Peak</b>), use the <b>Block Wizard</b> or insert a 1-week Deload/Pivot.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>How does Adaptive DUP pick schemes—and can I override a single lift?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    In <b>Adaptive DUP</b> phase, APEX inspects your 3-day rolling readiness, ACWR workload ratio, localized soreness, and joint flags to route each movement into <b>Force</b>, <b>Hypertrophy</b>, or <b>Speed/High-SFR</b>—and uses <b>Sticky Rotation Memory</b> to avoid repeating the exact same bucket back-to-back unless fatigue forces a pullback. To override one lift on Staging, tap its <b class="text-accent">✦</b> pill to cycle <code class="text-white">Auto → Force → Hyp → Speed</code>.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>What should I do if a joint starts nagging mid-workout?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Tap <b>2 Nag</b> or <b>3 Sharp</b> on the card's Joint Discomfort bar. APEX immediately surfaces <b>⚡ Switch to BFR (30-15-15-15)</b> (drops open sets to 27.5% e1RM with a 30s countdown timer) plus same-muscle <b>Quick Swap</b> alternatives scaled to their own anchors. Any lift flagged ≥ 2/3 also appears on your 30-day <b>Athlete Profile</b> watchlist and triggers a BFR shortcut the next time you stage it.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>How do I merge split lift variants or clean up 0-log entries?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Go to <b>Preferences → Merge Lift Variants</b>, pick the old variant in <b>From</b> and your canonical lift in <b>Into</b>, and tap <b>Merge Variant History &amp; Sync</b>. It rewrites all logs, templates, PRs, and anchors and overwrites Supabase cleanly. Then run <b>Data Health Check → Auto-Repair &amp; Sync</b> to prune any leftover 0-log orphan anchors without touching your Exercise Catalog.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>What if I mis-log a set or trigger an accidental PR?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Just edit the weight, reps, or RPE right on the logged row—APEX automatically recalculates your session peak e1RM and rolls back the PR badge and PR Ledger if the corrected value falls below your previous record. Deleting a set also pops a 5-second <b>Undo</b> toast.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>How do Offline Mode and Supabase Cloud Sync work?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    APEX saves every tap locally first so it works with zero reception in a basement gym. When signed into Supabase, edits batch-sync after a short debounce and push immediately when you background the app or finish a session. Tap the top-right <b>Synced</b> pill anytime to inspect pending edits or force a manual push/pull.
                  </div>
                </details>

                <details class="bg-card-sub rounded-2xl border border-sub p-3 cursor-pointer group shadow-sm">
                  <summary class="font-bold text-white text-xs flex justify-between items-center select-none">
                    <span>How can I customize my RPE chart or progression protocols?</span>
                    <span class="text-accent group-open:rotate-90 transition-transform ml-2 shrink-0">▸</span>
                  </summary>
                  <div class="pt-2 text-slate-300 text-[10.5px] leading-relaxed border-t border-sub/50 mt-2">
                    Open <b>Analytics → Tools</b> to edit or auto-fit a personal RPE curve from your logged 6–20 rep sets. Open <b>Progression Protocols</b> to tune set counts, load drops, rest timers, or create custom protocols—either globally or scoped to a single training phase.
                  </div>
                </details>
              </div>
            ` : `
              <!-- TAB 3: SYSTEM & MATH -->
              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Technical Integrity Heuristic (80% Execution Rule)</span>
                <p class="text-[10px] text-slate-300 leading-relaxed">
                  Rate perceived exertion based on the hardest positional deviation rather than mere bar completion. If lumbar flexion occurs, bar velocity abruptly stalls, or knees collapse inward, the repetition has reached technical failure. Grade sets based on technical integrity to safeguard connective tissue and preserve accurate e1RM metrics.
                </p>
              </div>

              <!-- 1RM Mathematical Prediction Models -->
              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">1RM Prediction Mathematical Models</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                  <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-accent">APEX RPE Engine</div>
                    <div class="text-[9px] text-slate-300 font-mono">Formula: % = 100 - (Reps - 1 + RIR) &times; 2.15</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Multi-point autoregulated table correlating Reps In Reserve (10.0 - RPE) directly with neurological motor unit recruitment. Most accurate across all rep ranges.
                    </p>
                  </div>
                  <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-blue-400">Epley Formula (1985)</div>
                    <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; (1 + Reps / 30)</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Competitive standard for powerlifting. Assumes a linear 3.33% strength drop per repetition; optimal between 1 and 10 reps.
                    </p>
                  </div>
                  <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-indigo-400">Brzycki Formula (1993)</div>
                    <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; (36 / (37 - Reps))</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Slightly more conservative than Epley on intermediate rep ranges. Highly reliable between 3 and 8 reps; caps asymptote at 36 reps.
                    </p>
                  </div>
                  <div class="bg-input p-3 rounded-2xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-emerald-400">Wathan Formula (1994)</div>
                    <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = (100 &times; W) / (48.8 + 53.8 &times; e^(-0.075 &times; Reps))</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Exponential decay function preventing 1RM overestimation during high-repetition metabolic endurance efforts (&gt;10 reps).
                    </p>
                  </div>
                  <div class="bg-input p-3 rounded-2xl border border-sub space-y-1 md:col-span-2">
                    <div class="text-xs font-bold text-accent">Lombardi Power Law (1989)</div>
                    <div class="text-[9px] text-slate-300 font-mono">Formula: 1RM = Weight &times; Reps^0.10</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Non-linear geometric power function. Provides a gentle decay curve that models fatigue resistance on high mechanical tension efforts.
                    </p>
                  </div>
                </div>
              </div>

              <!-- Telemetry Guardrails: Diagnostic e1RM, ACWR, Landmarks & TDEE -->
              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Telemetry Guardrails, Workload &amp; Energy Scaling</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-emerald-300">Diagnostic e1RM Gate</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Charts, TTP, and Emerging Strategies peak tracking require completed sets at <b>RPE ≥ 7.0</b> and automatically exclude Deload, Recovery, Dynamic Effort, BFR, Density, and 3/7 Ladder sessions.
                    </p>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-pink-300">ACWR (Foster Load = Duration &times; sRPE)</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Compares 7-day Acute Load to 28-day Chronic Load. <b>0.80–1.30x</b> is the productive sweet spot; <b>&gt;1.35x</b> trips the Systemic Fatigue Alert and biases Adaptive DUP toward Speed / High-SFR work.
                    </p>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-accent">Volume Landmarks (MV / MEV / MAV / MRV)</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Tracks weekly fractional sets per muscle group (primary 1.0&times;, synergist 0.5–0.75&times;). Supports both Raw Sets and RPE-weighted Effective Sets in Analytics → Volume.
                    </p>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-teal-300">Adaptive TDEE &amp; Calorie-Aware Volume</div>
                    <p class="text-[10px] text-slate-400 leading-relaxed">
                      Blends 21-day caloric intake with bodyweight trend (3,500 kcal/lb) to estimate live TDEE and automatically trims upper MAV/MRV ceilings during sustained deficits.
                    </p>
                  </div>
                </div>
              </div>

              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Tension Continuum &amp; Rep Range Architecture</span>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2 pt-1">
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-indigo-300">1 - 5 Reps (High Tension / Neural)</div>
                    <p class="text-[9px] text-slate-400 leading-tight">
                      &gt;85% 1RM. High-threshold motor unit recruitment and maximal rate coding. Pure strength and myofibrillar force development with minimal intra-set metabolic waste.
                    </p>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-accent">6 - 12 Reps (Hypertrophic Optimal)</div>
                    <p class="text-[9px] text-slate-400 leading-tight">
                      70-82% 1RM. Optimal balance between mechanical tension, effective repetition volume, and manageable joint shear. High stimulus-to-fatigue ratio across compound lifts.
                    </p>
                  </div>
                  <div class="bg-input p-2.5 rounded-xl border border-sub space-y-1">
                    <div class="text-xs font-bold text-emerald-300">12 - 20+ Reps (Metabolic Accumulation)</div>
                    <p class="text-[9px] text-slate-400 leading-tight">
                      50-68% 1RM. Traps metabolic byproducts (lactate, H+), causing cellular swelling and sarcoplasmic expansion. Ideal for calves, arms, and trunk without axial fatigue.
                    </p>
                  </div>
                </div>
              </div>

              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Autoregulated Overload &amp; Fatigue Stop Architecture</span>
                <ul class="text-[10px] text-slate-400 space-y-1 list-disc pl-4 pt-1">
                  <li><b>Double Progression</b>: Work within phase rep range at a fixed load. Step up weight and reset reps when the ceiling is reached (supports independent per-set progression and back-off wave loading).</li>
                  <li><b>Autoregulated Load Drops &amp; RPE Stops</b>: Ramp to top intensity (e.g. 4@8.0 or 6@9.0). Calculate down sets as a strict percentage reduction (-5% to -14%) or repeat until RPE 9.0 is hit.</li>
                  <li><b>Non-Specific GPP Work Capacity</b>: Dedicated 20-30 minute circuits (loaded carries, sled medleys, core, arms) 1-2 times weekly to promote systemic recovery and work capacity without competing with axial spinal recovery.</li>
                </ul>
              </div>

              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Mesocycle Periodization Blocks</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${phasesList}</div>
              </div>

              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-accent font-bold uppercase">Hypertrophy &amp; Metabolic Density Schemes (${hypertrophySchemes.length})</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${hSchemesList}</div>
              </div>

              <div class="p-3.5 bg-card-sub rounded-3xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <span class="text-[10px] text-indigo-400 font-bold uppercase">Strength, Force &amp; Neuromuscular Schemes (${strengthSchemes.length})</span>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${sSchemesList}</div>
              </div>
            `}
          </main>
        `;
      }

    return html;
  };
})();
