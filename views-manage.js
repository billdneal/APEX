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
            ${typeof window.renderPlanHubBar === 'function' ? window.renderPlanHubBar('programming_builder') : ''}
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
          ${hasOverride ? `${ic('bolt', 'w-3 h-3')} Customizing ${activeScope} rules` : `${ic('link', 'w-3 h-3')} Inheriting Global defaults for ${activeScope}`}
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
            ${typeof window.renderPlanHubBar === 'function' ? window.renderPlanHubBar('blocks') : ''}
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
                  <div class="flex flex-wrap justify-between items-center gap-1.5 text-[10px] text-accent font-bold uppercase">
                    <span>Active Block: Week ${state.activeWeek}${currentRealTimePos.block?.openEnded ? ' • ES (Open-Ended)' : ' of ' + curWeeks}${currentRealTimePos.block?.blockStartDate ? ` • Start ${currentRealTimePos.block.blockStartDate.slice(5)}` : ''}</span>
                    <div class="flex items-center gap-1">
                      <button type="button" onclick="appActions.toggleAutoMondayWeek()" class="px-1.5 py-0.5 rounded-lg border text-[8.5px] font-bold tactile ${state.settings?.autoMondayWeek !== false ? 'bg-blue-600/30 border-blue-500 text-blue-300' : 'bg-input border-sub text-slate-400'}">
                        ${state.settings?.autoMondayWeek !== false ? 'Auto-Mon: ON' : 'Auto-Mon: OFF'}
                      </button>
                      ${(currentRealTimePos.phase === 'Pivot / Washout' || state.prePivotSplitBackup) ? `
                        <button type="button" onclick="appActions.togglePivotVariationSwaps()" class="px-1.5 py-0.5 rounded-lg border text-[8.5px] font-bold tactile ${state.prePivotSplitBackup ? 'bg-amber-600/30 border-amber-500 text-amber-200' : 'bg-input border-accent/60 text-accent'}">
                          ${state.prePivotSplitBackup ? '↺ Restore Mains' : '⇄ Swap Pivot Mains'}
                        </button>
                      ` : ''}
                    </div>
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
                                    Peak W${l.peakWeek}${l.peakExposure ? `/E${l.peakExposure}` : ''}: <b class="text-slate-200">${l.peakE1}</b> → Cur${l.exposures ? ` (E${l.exposures})` : ''}: <b class="text-accent">${l.latestE1}</b> (${l.deltaFromFirst >= 0 ? '+' : ''}${l.deltaFromFirst} lbs)${l.histTtpWeek ? ` • TTP W${l.histTtpWeek}` : ''}
                                  </div>
                                </div>
                                <span class="px-1.5 py-0.5 rounded border text-[8.5px] font-bold shrink-0 ${l.badge}">${l.nonDiagThisWeek && l.status !== 'Non-Diag (Skipped)' ? `${l.status} • Non-Diag` : (l.status === 'Past Peak' ? `Past Peak (${l.flatOrDownStreak}w)` : l.status)}</span>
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

            <!-- Completed Block Archive & ES "What Worked" Comparison -->
            ${(Array.isArray(state.blockHistory) && state.blockHistory.length > 0) ? `
              <div class="p-3.5 bg-card-sub rounded-2xl border border-sub space-y-2.5 font-mono text-xs shadow-md">
                <div class="flex justify-between items-center border-b border-sub/50 pb-1.5">
                  <span class="text-[10px] text-accent font-bold uppercase">ES "What Worked" &amp; Block Archive (${state.blockHistory.length})</span>
                  <span class="text-[9px] text-slate-400">Ranked by e1RM Gain/Wk</span>
                </div>
                ${state.blockHistory.length >= 2 ? (() => {
                  const ranked = [...state.blockHistory].map(h => {
                    const totGain = (Array.isArray(h.topGainers) ? h.topGainers : []).reduce((s, g) => s + (Number(g.delta) || 0), 0);
                    const gainPerWk = Math.round((totGain / Math.max(1, Number(h.weeks) || 1)) * 10) / 10;
                    return { ...h, totGain, gainPerWk };
                  }).sort((a, b) => b.gainPerWk - a.gainPerWk);
                  return `
                    <div class="overflow-x-auto rounded-xl border border-sub bg-input/60">
                      <table class="w-full text-left text-[9.5px]">
                        <thead>
                          <tr class="text-[8.5px] text-slate-400 uppercase border-b border-sub/70">
                            <th class="py-1.5 px-2">Block</th>
                            <th class="py-1.5 px-1.5 text-center">TTP</th>
                            <th class="py-1.5 px-1.5 text-center">ACWR</th>
                            <th class="py-1.5 px-2 text-right">Gain/Wk</th>
                          </tr>
                        </thead>
                        <tbody class="divide-y divide-sub/30">
                          ${ranked.slice(0, 5).map(r => `
                            <tr>
                              <td class="py-1.5 px-2 font-bold text-white truncate max-w-[130px]">${r.phase === 'DUP' ? 'Adaptive DUP' : r.phase} <span class="text-slate-500 font-normal">(${r.weeks}w)</span></td>
                              <td class="py-1.5 px-1.5 text-center text-slate-300">W${r.peakWeek || r.weeks}</td>
                              <td class="py-1.5 px-1.5 text-center text-accent">${r.avgAcwr ? r.avgAcwr + 'x' : '—'}</td>
                              <td class="py-1.5 px-2 text-right font-bold ${r.gainPerWk > 0 ? 'text-emerald-400' : 'text-slate-400'}">${r.gainPerWk > 0 ? '+' : ''}${r.gainPerWk} lb</td>
                            </tr>
                          `).join('')}
                        </tbody>
                      </table>
                    </div>
                  `;
                })() : ''}
                <div class="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  ${state.blockHistory.map(h => `
                    <div class="bg-input p-2.5 rounded-xl border border-sub flex justify-between items-start gap-2 text-[10px]">
                      <div class="min-w-0 flex-1 space-y-0.5">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <span class="font-bold text-white">${h.phase === 'DUP' ? 'Adaptive DUP' : h.phase}</span>
                          ${h.openEnded ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/60 text-emerald-300 font-bold">ES</span>` : ''}
                          <span class="text-[9px] text-slate-400">(${h.weeks}w${h.peakWeek ? ` • Peak W${h.peakWeek}` : ''} • Ended ${h.completedDate})</span>
                        </div>
                        <div class="text-[9px] text-slate-400">
                          Ready: <b class="text-slate-200">${h.avgReadiness}%</b> • Load: <b class="text-pink-300">${h.avgFosterLoad} AU</b>${h.avgAcwr ? ` • ACWR: <b class="text-accent">${h.avgAcwr}x</b>` : ''} • BW: <b class="${h.bwVelocity >= 0 ? 'text-teal-300' : 'text-amber-300'}">${h.bwVelocity > 0 ? '+' : ''}${h.bwVelocity} lbs/wk</b>
                        </div>
                        ${(Array.isArray(h.topGainers) && h.topGainers.length) ? `
                          <div class="flex flex-wrap gap-1 pt-0.5">
                            ${h.topGainers.map(g => `<span class="px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-700/50 text-emerald-300 text-[10px] font-bold">+${g.delta} lbs ${g.lift}</span>`).join('')}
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
            ${typeof window.renderProfileHubBar === 'function' ? window.renderProfileHubBar('resources') : ''}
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
                            <span class="inline-flex items-center space-x-1 bg-card-sub border border-blue-800/80 px-1.5 py-0.5 rounded text-[10px] text-accent font-bold">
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
                                  <span class="px-1.5 py-0.5 rounded text-[10px] border ${w >= 1.0 ? 'bg-emerald-950/50 border-emerald-700/70 text-emerald-300 font-bold' : 'bg-card-sub border-sub text-slate-400'}">${mName} ${w}×</span>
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

      // Delegate Profile, Preferences, Library, Splits & Guide to views-settings.js
      else if (typeof window.renderSettingsScreen === 'function') {
        return window.renderSettingsScreen(screen, ctx);
      } else {
        html += `<main class="flex-1 p-6 text-center font-mono text-xs text-slate-400">Settings view module (views-settings.js) not loaded in index.html.</main>`;
      }

    return html;
  };
})();
