// ============================================================================
// APEX TRAINING ENGINE - PART 4 OF 4: VIEW LAYER, RENDER PIPELINE & BOOTSTRAP
// Complete Unabridged Production Release v4.6.5-PWA (Full View Architecture)
// Includes: On-Demand Block Transition Wizard (Tier Routing & Telemetry Analysis),
//           Multi-Engine 1RM Selection UI (APEX, Epley, Brzycki, Wathan, Lombardi),
//           1RM Mathematical Breakdown in System Codex Screen,
//           Neutral Scheme Nomenclature Display Engine with Backward Aliasing,
//           Dedicated Programming Builder (Chassis Editor & "Save Changes" Controls),
//           Anticipated Target Date Staging (Dynamic Phase & Week Resolution),
//           Discrete 0.5 RPE Increment Dropdowns & Input Formatting,
//           Full-Width Mobile Calendar Grid, 3 Compact Micro-Square Badges,
//           Decoupled Readiness Screen (Discrete Pills, Zero Bodyweight Stamping),
//           Live In-Session Lift Metrics (e1RM, Reps, Fatigue Decay % next to Add Set),
//           Multi-Attempt Resilient DOM Bootstrapper & Mobile Blank-Screen Guard
// ============================================================================

(function() {
  const state = window.state || {};
  const APEX_SVGS = {
    bolt:      '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    flame:     '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    cloud:     '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    more:      '<circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/>',
    edit:      '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    arrowUp:   '<path d="m18 15-6-6-6 6"/>',
    arrowDown: '<path d="m6 9 6 6 6-6"/>',
    chart:     '<line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/>',
    trash:     '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    copy:      '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    save:      '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>',
    alert:     '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/>',
    flag:      '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
    wand:      '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/>',
    camera:    '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    star:      '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    lock:      '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    refresh:   '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    activity:  '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    dumbbell:  '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>',
    download:  '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    target:    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers:    '<path d="m12 2 10 5-10 5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
    trendUp:   '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    sliders:   '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
    bell:      '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    undo:      '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
    link:      '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    trophy:    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    user:      '<circle cx="12" cy="8" r="4.5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    heartPulse:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    shieldAlert:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    sparkles:  '<path d="M12 3l1.9 5.7L20 10.6l-6.1 1.9L12 18.2l-1.9-5.7L4 10.6l6.1-1.9L12 3z"/><path d="M5 3v3"/><path d="M19 17v3"/>',
    calendar:  '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    utensils:  '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    compass:   '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'
  };
  function ic(name, cls = 'w-3.5 h-3.5') {
    const inner = APEX_SVGS[name] || '';
    return `<svg class="${cls} inline-block shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }
  window.apexIcon = ic;
  const alphaSort = (arr) => [...(arr || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }));

  const core = window.apexCore || {};
  const renderCustomRpeTool = window.renderCustomRpeTool || function() { return ''; };
const extendRpeMatrix = window.extendRpeMatrix;
  const generateSetsFromBlueprint = window.generateSetsFromBlueprint;
const getE1RM = window.getE1RM || function() { return 0; };
const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};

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
    metricDescs = {},
    programPresets = [],
    getLiftHistory = () => [],
    getPct = (r, rpe, f) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
    roundLoad = (v) => Math.round(v / 5) * 5,
    roundRpe = (v) => {
      const num = Number(v);
      if (isNaN(num) || num < 5.0) return 5.5;
      const clamped = Math.min(10.0, Math.max(5.5, num));
      return Math.round(clamped * 2) / 2;
    },
    sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
    formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
    normalizeDateKey = (k) => k,
    normalizeSchemeName = (s) => s,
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
    getExerciseLoad = (exName, w, dKey) => {
      const num = Number(w) || 0;
      const bw = getLatestBodyweight(dKey);
      if (exName === 'BW Pull Up' || exName === 'Pull Up' || exName === 'BW Chin Up') return Math.round(bw * 1.0) + num;
      if (exName === 'BW Dips' || exName === 'Dips') return Math.round(bw * 0.90) + num;
      if (exName === 'Push Up') return Math.round(bw * 0.65) + num;
      if (exName === 'Ab Wheel' || exName === 'Hanging Leg Raise') return Math.round(bw * 0.50) + num;
      return num;
    },
    calculate1RmEquivalent = (w, r, f) => Math.round(w * (1 + (r / 30)))
  } = core;

  const defaultPhaseRepMatrix = core.defaultPhaseRepMatrix || {
    'Strength':              { Main: { min: 2, max: 4 },  Secondary: { min: 4, max: 6 },  Assistance: { min: 8, max: 12 } },
    'Realization / Peaking': { Main: { min: 1, max: 3 },  Secondary: { min: 3, max: 5 },  Assistance: { min: 8, max: 10 } },
    'Intensification':       { Main: { min: 3, max: 5 },  Secondary: { min: 5, max: 7 },  Assistance: { min: 8, max: 12 } },
    'Powerbuilding':         { Main: { min: 3, max: 5 },  Secondary: { min: 6, max: 8 },  Assistance: { min: 10, max: 12 } },
    'Hypertrophy':           { Main: { min: 6, max: 8 },  Secondary: { min: 8, max: 10 }, Assistance: { min: 10, max: 15 } },
    'Accumulation':          { Main: { min: 8, max: 10 }, Secondary: { min: 10, max: 12 }, Assistance: { min: 12, max: 15 } },
    'Resensitization':       { Main: { min: 5, max: 7 },  Secondary: { min: 7, max: 9 },  Assistance: { min: 10, max: 12 } },
    'Deload':                { Main: { min: 4, max: 6 },  Secondary: { min: 6, max: 8 },  Assistance: { min: 8, max: 10 } },
    'DUP':                   { Main: { min: 3, max: 6 },  Secondary: { min: 6, max: 10 }, Assistance: { min: 10, max: 12 } },
    'GPP':                   { Main: { min: 8, max: 12 }, Secondary: { min: 10, max: 14 }, Assistance: { min: 12, max: 20 } }
  };

  const defaultMuscleMap = {
    'Squat': { 'Quads': 1.0, 'Glutes': 0.75 },
    'Belt Squat': { 'Quads': 1.0, 'Glutes': 0.5 },
    'Front Squat': { 'Quads': 1.0, 'Core': 0.5 },
    'Bulgarian Split Squat': { 'Quads': 1.0, 'Glutes': 0.75 },
    'Leg Extensions': { 'Quads': 1.0 },
    'Hack Squat': { 'Quads': 1.0, 'Glutes': 0.5 },
    'Lunges': { 'Quads': 1.0, 'Glutes': 0.75 },
    'Deadlift (conv)': { 'Hamstrings': 1.0, 'Glutes': 1.0, 'Back / Lats': 0.5, 'Traps': 0.5 },
    'Deadlift (sumo)': { 'Hamstrings': 0.75, 'Glutes': 1.0, 'Quads': 0.5 },
    'RDL': { 'Hamstrings': 1.0, 'Glutes': 1.0 },
    'SLDL': { 'Hamstrings': 1.0, 'Glutes': 0.75 },
    'Hip Thrust': { 'Glutes': 1.0, 'Hamstrings': 0.5 },
    'Leg Curls': { 'Hamstrings': 1.0 },
    'Bench Press': { 'Chest': 1.0, 'Triceps': 0.5, 'Front Delts': 0.5 },
    'Incline Bench': { 'Chest': 1.0, 'Front Delts': 0.75, 'Triceps': 0.5 },
    'Floor Press': { 'Chest': 0.75, 'Triceps': 1.0 },
    'Spoto Press': { 'Chest': 1.0, 'Triceps': 0.5 },
    'Larsen Bench': { 'Chest': 1.0, 'Triceps': 0.5 },
    'Push Up': { 'Chest': 1.0, 'Triceps': 0.5, 'Core': 0.5 },
    'Dips': { 'Chest': 0.75, 'Triceps': 1.0, 'Front Delts': 0.5 },
    'BW Dips': { 'Chest': 0.75, 'Triceps': 1.0 },
    'Standing Military': { 'Front Delts': 1.0, 'Triceps': 0.75, 'Side/Rear Delts': 0.5 },
    'Seated Military': { 'Front Delts': 1.0, 'Triceps': 0.75 },
    'Row': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
    'Chest Supported Row': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
    'Cable Row': { 'Back / Lats': 1.0, 'Biceps': 0.5 },
    'Pendlay Row': { 'Back / Lats': 1.0, 'Traps': 0.75, 'Hamstrings': 0.5 },
    'T-Bar Row': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
    'Face Pull': { 'Side/Rear Delts': 1.0, 'Traps': 0.75 },
    'Pull Down': { 'Back / Lats': 1.0, 'Biceps': 0.5 },
    'Pull Up': { 'Back / Lats': 1.0, 'Biceps': 0.75 },
    'BW Pull Up': { 'Back / Lats': 1.0, 'Biceps': 0.75 },
    'Shrugs': { 'Traps': 1.0 },
    'Upright Row': { 'Side/Rear Delts': 1.0, 'Traps': 0.75, 'Biceps': 0.5 },
    'Ab Wheel': { 'Core': 1.0 },
    'Hanging Leg Raise': { 'Core': 1.0 },
    'Plank': { 'Core': 1.0 },
    'Suitcase Carry': { 'Core': 1.0, 'Traps': 0.5 },
    'Curls': { 'Biceps': 1.0 },
    'Hammer Curl': { 'Biceps': 1.0 },
    'Incline Curl': { 'Biceps': 1.0 },
    'Lateral Raise': { 'Side/Rear Delts': 1.0 },
    'Lu Raise': { 'Side/Rear Delts': 1.0, 'Traps': 0.5 },
    'Tricep Extension': { 'Triceps': 1.0 },
    'Tricep Pushdowns': { 'Triceps': 1.0 },
    'Calf Raise': { 'Calves': 1.0 }
  };

  const exerciseMuscleMap = core.exerciseMuscleMap || defaultMuscleMap;

  if (!state.analyticsTimeframe) state.analyticsTimeframe = '3M';
  if (!state.analyticsTab) state.analyticsTab = 'lifts';
  if (!state.analyticsBwView) state.analyticsBwView = 'graph';
  if (!state.analyticsVolumeMicrocycle) state.analyticsVolumeMicrocycle = 'cur_cal_week';
  if (!state.activeRepOverrideEx) state.activeRepOverrideEx = null;
  if (!state.overrideDraft) state.overrideDraft = { phase: 'All', minReps: 8, maxReps: 12 };
  if (!state.activeRecipeScheme) state.activeRecipeScheme = 'Reverse Pyramid';
  if (!state.wizardModal) state.wizardModal = { open: false, data: null };
if (!state.rpeMatrixModal) {
  state.rpeMatrixModal = { open: false, exName: '', sets: [{ weight: 225, reps: 5, rpe: 8 }] };
}
window.appActions.openRpeMatrixModal = function(exName) {
  let initialSets = [{ weight: 225, reps: 5, rpe: 8 }];
  if (exName && typeof getLiftHistory === 'function') {
    const history = getLiftHistory(exName, false, []) || [];
    const latest = history[0];
    if (latest && latest.sets && latest.sets.length > 0) {
      initialSets = latest.sets
        .filter(s => s && s.done && s.actualWeight)
        .slice(0, 3)
        .map(s => ({
          weight: parseFloat(s.actualWeight) || 0,
          reps: parseFloat(s.actualReps) || 0,
          rpe: parseFloat(s.actualRpe || s.rpe) || 8
        }));
    }
  }
  state.rpeMatrixModal = { open: true, exName: exName || 'Custom Matrix', sets: initialSets };
  window.render();
};

window.appActions.closeRpeMatrixModal = function() {
  state.rpeMatrixModal.open = false;
  window.render();
};

window.appActions.updateRpeMatrixSet = function(idx, field, val) {
  if (state.rpeMatrixModal.sets[idx]) {
    state.rpeMatrixModal.sets[idx][field] = parseFloat(val) || 0;
    window.render();
  }
};

window.appActions.addRpeMatrixSet = function() {
  state.rpeMatrixModal.sets.push({ weight: 225, reps: 5, rpe: 8 });
  window.render();
};

window.appActions.removeRpeMatrixSet = function(idx) {
  if (state.rpeMatrixModal.sets.length > 1) {
    state.rpeMatrixModal.sets.splice(idx, 1);
    window.render();
  }
};
  if (!window.appActions) window.appActions = {};

  window.appActions.setAnalyticsTimeframe = function(tf) { 
    state.analyticsTimeframe = tf; 
    window.render(); 
  };
  window.appActions.setAnalyticsTab = function(tab) { 
    state.analyticsTab = tab; 
    window.render(); 
  };
  window.appActions.toggleBwView = function() { 
    state.analyticsBwView = (state.analyticsBwView === 'table') ? 'graph' : 'table'; 
    window.render(); 
  };
  window.appActions.setVolumeMicrocycle = function(val) { 
    state.analyticsVolumeMicrocycle = val; 
    window.render(); 
  };
  window.appActions.toggleExRepOverride = function(exName) {
    state.activeRepOverrideEx = (state.activeRepOverrideEx === exName) ? null : exName;
    state.overrideDraft = { phase: 'All', minReps: 8, maxReps: 12 };
    window.render();
  };

  function applyGlobalThemeAndFont() {
    const activeTheme = (state.settings?.theme || 'Midnight').toLowerCase();
    const activeStyle = state.settings?.uiStyle || 'glass';
    const activeBg = state.settings?.bgStyle || 'solid';
    const themeSig = [
      activeTheme, activeStyle, activeBg,
      state.settings?.fontFamily || 'JetBrains Mono',
      state.settings?.monoFontFamily || '',
      state.settings?.splitTypography ? '1' : '0',
      state.settings?.uiScale || 'm',
      state.settings?.customAccent || '#38bdf8',
      state.settings?.secondaryAccent || '#a855f7'
    ].join('|');
    if (applyGlobalThemeAndFont._lastSig === themeSig && document.getElementById('apex-font-override') && document.getElementById('apex-style-override')) {
      return;
    }
    applyGlobalThemeAndFont._lastSig = themeSig;
    document.body.className = `theme-${activeTheme} style-${activeStyle} bg-${activeBg}`;
    
    const themeColors = {
      onyx: { bg: '#000000', card: '#0f0f10', input: '#19191b', border: '#2b2b2f' },
      carbon: { bg: '#050506', card: '#101013', input: '#18181d', border: '#272730' },
      graphite: { bg: '#0d0e11', card: '#16181d', input: '#22252c', border: '#31353f' },
      midnight: { bg: '#070b12', card: '#0e1524', input: '#162238', border: '#263756' },
      abyss: { bg: '#04090e', card: '#0b141e', input: '#132130', border: '#1f354c' },
      slate: { bg: '#0f172a', card: '#1e293b', input: '#334155', border: '#475569' },
      nordic: { bg: '#0a1017', card: '#121b26', input: '#1a2636', border: '#2b3d54' },
      pine: { bg: '#060c09', card: '#0d1712', input: '#13221b', border: '#22382d' },
      oxblood: { bg: '#0d0607', card: '#170d0f', input: '#221417', border: '#3a2227' },
      vapor: { bg: '#0a0a0c', card: '#141418', input: '#1d1d24', border: '#2e2e38' },
      espresso: { bg: '#0d0a09', card: '#191412', input: '#271f1d', border: '#3d322f' }
    };

    const curThemeObj = themeColors[activeTheme] || themeColors.midnight;
    document.documentElement.style.setProperty('--bg-main', curThemeObj.bg);
    document.documentElement.style.setProperty('--card-bg', curThemeObj.card);
    document.documentElement.style.setProperty('--input-bg', curThemeObj.input);
    document.documentElement.style.setProperty('--border-sub', curThemeObj.border);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && themeMeta.getAttribute('content') !== curThemeObj.bg) {
      themeMeta.setAttribute('content', curThemeObj.bg);
    }

    const font = state.settings?.fontFamily || 'JetBrains Mono';
    const rawMonoFont = state.settings?.monoFontFamily || (state.settings?.splitTypography ? 'JetBrains Mono' : 'Match UI');
    const useSplitFonts = rawMonoFont && rawMonoFont !== 'Match UI';
    const dataFont = useSplitFonts ? rawMonoFont : font;

    const fontSpecs = {
      'Inter': 'Inter:wght@400;500;600;700;800',
      'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
      'Outfit': 'Outfit:wght@400;500;600;700;800',
      'Sora': 'Sora:wght@400;500;600;700;800',
      'Space Grotesk': 'Space+Grotesk:wght@400;500;600;700',
      'Barlow Condensed': 'Barlow+Condensed:wght@500;600;700;800',
      'Chakra Petch': 'Chakra+Petch:wght@500;600;700',
      'Oxanium': 'Oxanium:wght@500;600;700;800',
      'Rajdhani': 'Rajdhani:wght@500;600;700',
      'Geist': 'Geist:wght@400;500;600;700',
      'Roboto': 'Roboto:wght@400;500;700',
      'Cinzel': 'Cinzel:wght@400;600;700;900',
      'JetBrains Mono': 'JetBrains+Mono:wght@400;500;600;700;800',
      'Geist Mono': 'Geist+Mono:wght@400;500;600;700',
      'Fira Code': 'Fira+Code:wght@400;500;600;700',
      'Azeret Mono': 'Azeret+Mono:wght@400;500;600;700',
      'Space Mono': 'Space+Mono:wght@400;700',
      'IBM Plex Mono': 'IBM+Plex+Mono:wght@400;500;600;700',
      'Roboto Mono': 'Roboto+Mono:wght@400;500;600;700',
      'Share Tech Mono': 'Share+Tech+Mono'
    };
    const neededFamilies = [...new Set([font, dataFont].map(f => fontSpecs[f]).filter(Boolean))];
    const desiredHref = `https://fonts.googleapis.com/css2?${neededFamilies.map(fam => 'family=' + fam).join('&')}&display=swap`;
    let fontLink = document.getElementById('apex-webfonts-link');
    if (neededFamilies.length) {
      if (!fontLink) {
        fontLink = document.createElement('link');
        fontLink.id = 'apex-webfonts-link';
        fontLink.rel = 'stylesheet';
        fontLink.href = desiredHref;
        document.head.appendChild(fontLink);
      } else if (fontLink.href !== desiredHref) {
        fontLink.href = desiredHref;
      }
    }

    let fontStyle = document.getElementById('apex-font-override');
    if (!fontStyle) {
      fontStyle = document.createElement('style');
      fontStyle.id = 'apex-font-override';
      document.head.appendChild(fontStyle);
    }
    fontStyle.textContent = `
      ${useSplitFonts ? `
        html, body, #app, #app * {
          font-family: '${font}', -apple-system, BlinkMacSystemFont, sans-serif !important;
        }
        #app h1, #app h2, #app h3, #app h4, #app button, #app label, #app p {
          font-family: '${font}', -apple-system, BlinkMacSystemFont, sans-serif !important;
        }
        #app input[type="number"], #app select, #app code, #workout-elapsed-time, #workout-rest-display, #workout-rest-countdown, #app .apex-num {
          font-family: '${dataFont}', monospace !important;
        }
      ` : `
        html, body, #app, #app *, .font-mono {
          font-family: '${font}', monospace, sans-serif !important;
        }
      `}
      .font-mono, input[type="number"], table, td, th, time, [id*="timer"], [id*="clock"], #workout-elapsed-time, #workout-rest-display, #workout-rest-countdown, .apex-num {
        font-variant-numeric: tabular-nums;
      }
      #app main::after {
        content: '';
        display: block;
        height: 6.5rem;
        width: 100%;
        flex-shrink: 0;
      }
      @media (min-width: 768px) {
        #app main::after {
          height: 1.5rem !important;
        }
      }
    `;
    document.documentElement.style.fontFamily = `'${font}', monospace, sans-serif`;

    let styleOverride = document.getElementById('apex-style-override');
    if (!styleOverride) {
      styleOverride = document.createElement('style');
      styleOverride.id = 'apex-style-override';
      document.head.appendChild(styleOverride);
    }
    if (!styleOverride.textContent) {
      styleOverride.textContent = `
      /* Spring micro-physics & Native-Feel Motion */
      .tactile {
        transition: transform 0.12s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.12s ease !important;
      }
      .tactile:active {
        transform: scale(0.96) !important;
        filter: brightness(1.1) !important;
      }
      @keyframes apexFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes apexSlideUp {
        from { opacity: 0; transform: translateY(24px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes apexScaleIn {
        from { opacity: 0; transform: scale(0.96) translateY(6px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      @keyframes apexPrPulse {
        0%, 100% { box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent-primary, #38bdf8) 55%, #10b981), 0 0 18px -4px rgba(16, 185, 129, 0.42); }
        50% { box-shadow: 0 0 0 1.5px #10b981, 0 0 26px -2px color-mix(in srgb, var(--accent-primary, #38bdf8) 65%, #10b981); }
      }
      .apex-backdrop {
        animation: apexFadeIn 0.16s ease-out both;
      }
      .apex-sheet {
        animation: apexSlideUp 0.22s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .apex-modal {
        animation: apexScaleIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .apex-pr-card {
        border-color: rgba(16, 185, 129, 0.72) !important;
        animation: apexPrPulse 2.4s ease-in-out infinite;
      }

      /* 1. Acrylic Glass: Layered blur, soft depth, specular edge light */
      body.style-glass .bg-card,
      body.style-glass .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1px solid rgba(255, 255, 255, 0.08) !important;
        box-shadow: 0 8px 24px -4px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.08) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
      }
      body.style-glass .bg-input,
      body.style-glass input[type="number"],
      body.style-glass input[type="text"] {
        box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.35) !important;
      }

      /* 2. Tactical Matte: Solid high contrast, sharp technical borders */
      body.style-tactical .bg-card,
      body.style-tactical .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1px solid rgba(255, 255, 255, 0.18) !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      body.style-tactical .bg-input,
      body.style-tactical input[type="number"],
      body.style-tactical input[type="text"] {
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5) !important;
      }

      /* 3. Neo-Onyx: Minimalist flush panels */
      body.style-minimal .bg-card,
      body.style-minimal .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1px solid rgba(255, 255, 255, 0.04) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6) !important;
      }
      body.style-minimal .bg-input,
      body.style-minimal input[type="number"],
      body.style-minimal input[type="text"] {
        border: 1px solid transparent !important;
        background-color: rgba(0, 0, 0, 0.35) !important;
      }

      /* Dual-Accent Utility Helpers & Global Theme Integration */
      .text-accent-secondary {
        color: var(--accent-secondary, #a855f7) !important;
      }
      .border-accent-secondary {
        border-color: color-mix(in srgb, var(--accent-secondary, #a855f7) 55%, transparent) !important;
      }
      .bg-accent-gradient {
        background-image: var(--accent-gradient, linear-gradient(135deg, #38bdf8 0%, #a855f7 100%)) !important;
      }

      /* Bind active buttons, toggles & CTAs to Dual-Accent Gradient with auto-contrast text */
      #app .bg-blue-600 {
        background-image: var(--accent-gradient) !important;
        background-color: var(--accent-primary) !important;
        color: var(--accent-on-primary, #ffffff) !important;
        border-color: color-mix(in srgb, var(--accent-secondary) 60%, transparent) !important;
      }
      #app .bg-blue-600:hover {
        filter: brightness(1.1);
      }
      #app .from-blue-600.to-indigo-600 {
        background-image: var(--accent-gradient) !important;
        color: var(--accent-on-primary, #ffffff) !important;
      }
      #app .ring-blue-500 {
        --tw-ring-color: var(--accent-secondary, #a855f7) !important;
      }
      #app .border-blue-500,
      #app .border-blue-600,
      #app .border-blue-700,
      #app .border-blue-800 {
        border-color: color-mix(in srgb, var(--accent-secondary, #a855f7) 55%, transparent) !important;
      }
      #app .text-blue-300,
      #app .text-blue-400,
      #app .text-indigo-300,
      #app .text-indigo-400 {
        color: var(--accent-secondary, #a855f7) !important;
      }

      /* 4. Neon HUD: High-contrast dual-tone edge glow & telemetry bloom */
      body.style-neon .bg-card,
      body.style-neon .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1px solid color-mix(in srgb, var(--accent-primary, #38bdf8) 28%, rgba(255, 255, 255, 0.08)) !important;
        box-shadow: 0 0 18px -6px color-mix(in srgb, var(--accent-primary, #38bdf8) 38%, transparent), 0 8px 22px -12px color-mix(in srgb, var(--accent-secondary, #a855f7) 32%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.09) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
      }
      body.style-neon .bg-input,
      body.style-neon input[type="number"],
      body.style-neon input[type="text"] {
        border: 1px solid rgba(255, 255, 255, 0.10) !important;
        box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.45) !important;
      }
      body.style-neon .text-accent,
      body.style-neon #workout-rest-countdown {
        text-shadow: 0 0 10px color-mix(in srgb, var(--accent-primary, #38bdf8) 55%, transparent);
      }
      body.style-neon .text-accent-secondary,
      body.style-neon #workout-rest-display {
        text-shadow: 0 0 10px color-mix(in srgb, var(--accent-secondary, #a855f7) 55%, transparent);
      }

      /* 5. Brutalist Iron: Sharp industrial corners, crisp borders, zero blur */
      body.style-brutalist .bg-card,
      body.style-brutalist .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1.5px solid rgba(255, 255, 255, 0.20) !important;
        border-radius: 6px !important;
        box-shadow: 0 3px 0 rgba(0, 0, 0, 0.75) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      body.style-brutalist .bg-input,
      body.style-brutalist input[type="number"],
      body.style-brutalist input[type="text"],
      body.style-brutalist select {
        border-radius: 4px !important;
        border: 1px solid rgba(255, 255, 255, 0.16) !important;
      }

      /* 6. Soft Elevated: Deep layered shadows & subtle top rim highlight */
      body.style-elevated .bg-card,
      body.style-elevated .bg-card-sub {
        background-color: var(--card-bg) !important;
        border: 1px solid rgba(255, 255, 255, 0.06) !important;
        box-shadow: 0 14px 32px -10px rgba(0, 0, 0, 0.72), 0 3px 10px -2px rgba(0, 0, 0, 0.5), inset 0 1px 0 0 rgba(255, 255, 255, 0.10) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      /* Background Surface Textures */
      body.bg-radial {
        background-color: var(--bg-main) !important;
        background-image:
          radial-gradient(circle at 20% -10%, color-mix(in srgb, var(--accent-primary, #38bdf8) 17%, transparent) 0%, transparent 52%),
          radial-gradient(circle at 88% 108%, color-mix(in srgb, var(--accent-secondary, #a855f7) 14%, transparent) 0%, transparent 50%) !important;
        background-attachment: fixed !important;
      }
      body.bg-horizon {
        background-color: var(--bg-main) !important;
        background-image:
          radial-gradient(ellipse 85% 42% at 50% -8%, color-mix(in srgb, var(--accent-primary, #38bdf8) 22%, transparent) 0%, transparent 70%) !important;
        background-attachment: fixed !important;
      }
      body.bg-dots {
        background-color: var(--bg-main) !important;
        background-image: radial-gradient(color-mix(in srgb, var(--accent-primary, #38bdf8) 18%, rgba(255, 255, 255, 0.09)) 1px, transparent 1px) !important;
        background-size: 20px 20px !important;
      }
      body.bg-grid {
        background-color: var(--bg-main) !important;
        background-image:
          linear-gradient(to right, color-mix(in srgb, var(--accent-primary, #38bdf8) 9%, rgba(255, 255, 255, 0.04)) 1px, transparent 1px),
          linear-gradient(to bottom, color-mix(in srgb, var(--accent-primary, #38bdf8) 9%, rgba(255, 255, 255, 0.04)) 1px, transparent 1px) !important;
        background-size: 24px 24px !important;
      }
      body.bg-weave {
        background-color: var(--bg-main) !important;
        background-image:
          repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.025) 0px, rgba(255, 255, 255, 0.025) 1px, transparent 1px, transparent 7px) !important;
      }

      /* Global Amber Neutralization: Converts amber highlights to clean slate & chosen accent */
      [class*="text-amber-300"],
      [class*="text-amber-400"] {
        color: #cbd5e1 !important;
      }
      select [class*="text-amber"],
      input[class*="text-amber"] {
        color: var(--accent-primary) !important;
      }
      [class*="border-amber"] {
        border-color: rgba(255, 255, 255, 0.08) !important;
      }
    `;
    }

    const scaleMap = { xs: '13px', s: '14.5px', m: '16px', l: '18px' };
    const activeScale = scaleMap[state.settings?.uiScale] || '16px';
    document.documentElement.style.setProperty('--ui-scale', activeScale);
    document.documentElement.style.fontSize = activeScale;

    const priAccent = state.settings?.customAccent || '#38bdf8';
    const secAccent = state.settings?.secondaryAccent || '#a855f7';
    const getHexLum = (hex) => {
      const h = String(hex || '#38bdf8').replace('#', '');
      const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
      const r = parseInt(full.slice(0, 2), 16) || 0;
      const g = parseInt(full.slice(2, 4), 16) || 0;
      const b = parseInt(full.slice(4, 6), 16) || 0;
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    };
    const avgLum = (getHexLum(priAccent) + getHexLum(secAccent)) / 2;
    const onAccentText = avgLum > 0.62 ? '#05070a' : '#ffffff';

    document.documentElement.style.setProperty('--accent-primary', priAccent);
    document.documentElement.style.setProperty('--accent-secondary', secAccent);
    document.documentElement.style.setProperty('--accent-on-primary', onAccentText);
    document.documentElement.style.setProperty('--accent-glow', priAccent + '55');
    document.documentElement.style.setProperty('--accent-secondary-glow', secAccent + '55');
    document.documentElement.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${priAccent} 0%, ${secAccent} 100%)`);
  }

  function dateKeyToEpoch(dKey) {
    if (!dKey || typeof dKey !== 'string') return 0;
    const parts = dKey.split('-').map(Number);
    if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) return 0;
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
  }

  function getTimeframeCutoff(tf) {
  const now = Date.now();
  const dayMs = 86400000; // 24 hours in milliseconds
  const key = String(tf || '3M').toUpperCase();

  if (key === '1M') return now - (30 * dayMs);
  if (key === '3M') return now - (90 * dayMs);
  if (key === '6M') return now - (180 * dayMs);
  if (key === '1Y') return now - (365 * dayMs);
  if (key === '3Y') return now - (1095 * dayMs);
  if (key === '5Y') return now - (1825 * dayMs);
  if (key === 'ALL') return 0;

  // Default fallback (3 months)
  return now - (90 * dayMs);
}

  function getEverUsedLiftVariants() {
    const variants = new Set();
    const buildVKey = (name, mods) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return '';
      const cleanMods = sanitizeModifiers(mods || []);
      if (core.getVariantKey) return core.getVariantKey(cleanName, cleanMods);
      return cleanMods.length ? `${cleanName} [${[...cleanMods].sort().join(', ')}]` : cleanName;
    };
    const scanList = (list) => {
      if (!Array.isArray(list)) return;
      list.forEach(exObj => {
        if (!exObj) return;
        const name = exObj.exercise || exObj.name;
        if (!name) return;
        const vKey = buildVKey(name, exObj.modifiers);
        if (vKey) variants.add(vKey);
      });
    };

    Object.keys(state.dayLogs || {}).forEach(dKey => {
      const log = state.dayLogs[dKey];
      if (!log) return;
      scanList(log.workout?.exercises);
      scanList(log.exercises);
    });

    if (Array.isArray(state.history)) {
      state.history.forEach(h => {
        if (!h) return;
        scanList(h.workout?.exercises);
        scanList(h.exercises);
      });
    }

    if (Array.isArray(state.prLedger)) {
      state.prLedger.forEach(item => {
        if (item && item.lift) variants.add(item.lift);
      });
    }

    const list = Array.from(variants).sort();
    return list.length ? list : ['Squat', 'Bench Press', 'Deadlift (conv)'];
  }

  function parseVariantKey(vKey) {
    if (!vKey || !vKey.includes(' [')) return { baseName: vKey || 'Squat', mods: [] };
    const parts = vKey.split(' [');
    const baseName = parts[0];
    const mods = parts[1].replace(/\]$/, '').split(', ').map(s => s.trim()).filter(Boolean);
    return { baseName, mods };
  }

  function getCalendarWeekBounds(offsetWeeks = 0) {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToMon = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
    
    const mon = new Date(now);
    mon.setDate(now.getDate() + diffToMon + (offsetWeeks * 7));
    mon.setHours(0, 0, 0, 0);

    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    sun.setHours(23, 59, 59, 999);

    const monLabel = `${mon.getMonth() + 1}/${mon.getDate()}`;
    const sunLabel = `${sun.getMonth() + 1}/${sun.getDate()}`;

    return {
      monTime: mon.getTime(),
      sunTime: sun.getTime(),
      rangeLabel: `${monLabel} - ${sunLabel}`
    };
  }

  function getCalendarMicrocycleVolume(modeKey = 'cur_cal_week', weighting = 'raw') {
    const totals = {};
    muscleGroupTaxonomy.forEach(m => totals[m] = 0);

    let startEpoch = 0;
    let endEpoch = Infinity;

    if (modeKey === 'cur_cal_week') {
      const b = getCalendarWeekBounds(0);
      startEpoch = b.monTime;
      endEpoch = b.sunTime;
    } else if (modeKey === 'prev_cal_week') {
      const b = getCalendarWeekBounds(-1);
      startEpoch = b.monTime;
      endEpoch = b.sunTime;
    } else if (modeKey === 'two_wks_ago') {
      const b = getCalendarWeekBounds(-2);
      startEpoch = b.monTime;
      endEpoch = b.sunTime;
    } else if (modeKey === 'last_30') {
      startEpoch = Date.now() - (30 * 86400000);
      endEpoch = Date.now();
    }

    const rpeWeight = (s) => {
      if (weighting !== 'effective') return 1.0;
      const rpe = Number(s?.actualRpe || s?.rpe || 0);
      if (!rpe || isNaN(rpe)) return 0.85;
      if (rpe >= 8.0) return 1.0;
      if (rpe >= 7.5) return 0.9;
      if (rpe >= 7.0) return 0.8;
      if (rpe >= 6.5) return 0.65;
      if (rpe >= 6.0) return 0.5;
      return 0.35;
    };

    Object.keys(state.dayLogs || {}).forEach(dKey => {
      const epoch = dateKeyToEpoch(dKey);
      if (epoch < startEpoch || epoch > endEpoch) return;
      
      const workout = state.dayLogs[dKey]?.workout;
      if (workout && Array.isArray(workout.exercises)) {
        workout.exercises.forEach(exObj => {
          const doneSets = (exObj.sets || []).filter(s => s && s.done);
          if (doneSets.length > 0) {
            const weightedSetCount = doneSets.reduce((sum, s) => sum + rpeWeight(s), 0);
            const attribution = core.getMuscleAttribution ? core.getMuscleAttribution(exObj.exercise, exObj.category) : (exerciseMuscleMap[exObj.exercise] || {});
            Object.keys(attribution).forEach(muscle => {
              if (totals[muscle] !== undefined) {
                totals[muscle] += weightedSetCount * (attribution[muscle] || 0);
              }
            });
          }
        });
      }
    });

    return totals;
  }
  if (window.apexCore) window.apexCore.getCalendarMicrocycleVolume = getCalendarMicrocycleVolume;

  function computeDualGhostPacer(exName, cleanMods, targetLoad, targetRpe, livePeakE1, targetReps, completedSets, sessionDateKey) {
    const meta = core.getExMeta ? core.getExMeta(exName) : { w: true, r: true, t: false, rpe: true };
    if (!meta.t && !(meta.w && meta.r)) return null;

    const variantKey = core.getVariantKey ? core.getVariantKey(exName, cleanMods) : exName;
    const rawExact = (typeof getLiftHistory === 'function') ? getLiftHistory(exName, true, cleanMods, true) : [];
    const exactFiltered = (rawExact || []).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey));
    const useBaseFallback = exactFiltered.length === 0;
    const history = useBaseFallback
      ? ((typeof getLiftHistory === 'function') ? getLiftHistory(exName, false, [], true) : []).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey))
      : exactFiltered;

    if (!history.length) return null;

    const cutoff90 = Date.now() - (90 * 86400000);
    const fmtShortDate = (dKey) => (dKey && dKey.length >= 10) ? dKey.slice(5).replace('-', '/') : (dKey || '');
    const fmtRpe = (r) => {
      const q = roundRpe(r);
      return q <= 5.5 ? '<6.0' : q.toFixed(1);
    };

    // Timed-only movements (e.g. Plank, Suitcase Carry)
    if (meta.t && !meta.r) {
      let best90Sec = 0, best90Date = '';
      let bestAtSec = 0, bestAtDate = '';
      history.forEach(h => {
        const ep = dateKeyToEpoch(h.date);
        (h.sets || []).forEach(s => {
          if (!s || !s.done) return;
          const sec = Number(s.actualTime) || 0;
          if (sec <= 0) return;
          if (sec > bestAtSec) { bestAtSec = sec; bestAtDate = h.date; }
          if (ep >= cutoff90 && sec > best90Sec) { best90Sec = sec; best90Date = h.date; }
        });
      });
      if (bestAtSec <= 0) return null;
      const liveBestSec = Math.max(0, ...(completedSets || []).map(s => Number(s.actualTime) || 0));
      const beat90 = liveBestSec > 0 && best90Sec > 0 && liveBestSec > best90Sec;
      const beatAt = liveBestSec > 0 && liveBestSec > bestAtSec;
      return {
        mode: 'timed',
        useBaseFallback,
        statusLabel: beatAt ? `NEW AT PR (+${fmtTime(liveBestSec - bestAtSec)})` : (beat90 ? `90D Best (+${fmtTime(liveBestSec - best90Sec)})` : ''),
        statusTone: (beatAt || beat90) ? 'text-emerald-400' : 'text-slate-400',
        recent: {
          title: '90D Best',
          primary: best90Sec > 0 ? fmtTime(best90Sec) : 'No 90D log',
          sub: best90Sec > 0 ? fmtShortDate(best90Date) : '—',
          beaten: beat90
        },
        allTime: {
          title: 'All-Time',
          primary: fmtTime(bestAtSec),
          sub: fmtShortDate(bestAtDate),
          beaten: beatAt
        }
      };
    }

    // Weighted rep movements: scaled nearby rep-zone (±2 for 1-5r, ±3 for 6-9r, ±5 for 10+r)
    const tReps = Math.max(1, Number(targetReps) || 5);
    const tRpe = roundRpe(targetRpe || 8.5);
    const repMargin = tReps <= 5 ? 2 : (tReps <= 9 ? 3 : 5);
    const minZoneRep = Math.max(1, tReps - repMargin);
    const maxZoneRep = tReps + repMargin;
    const zoneLabel = `${minZoneRep}-${maxZoneRep}r`;
    const targetPct = Math.max(30, getPct(tReps, tRpe));

    let best90Zone = null, best90ZoneDate = '';
    let bestAtZone = null, bestAtZoneDate = '';
    let best90E1 = 0, best90E1Set = null, best90E1Date = '';
    let bestAtE1 = 0, bestAtE1Set = null, bestAtE1Date = '';

    const isBetterZoneBench = (cand, cur) => {
      if (!cur) return true;
      if (cand.e1 !== cur.e1) return cand.e1 > cur.e1;
      const candDist = Math.abs(cand.r - tReps);
      const curDist = Math.abs(cur.r - tReps);
      if (candDist !== curDist) return candDist < curDist;
      return cand.w > cur.w;
    };

    history.forEach(h => {
      const ep = dateKeyToEpoch(h.date);
      const in90 = ep >= cutoff90;
      (h.sets || []).forEach(s => {
        if (!s || !s.done) return;
        const w = Number(s.actualWeight) || 0;
        const r = Number(s.actualReps) || 0;
        const rpe = roundRpe(s.actualRpe || s.rpe || 8.0);
        if (w <= 0 || r <= 0) return;

        const estE1 = typeof core.getUnifiedE1RM === 'function'
          ? core.getUnifiedE1RM(w, r, rpe, exName, h.date, cleanMods)
          : Math.round(w / (Math.max(30, getPct(r, rpe)) / 100));

        const snap = { w, r, rpe, e1: estE1 };

        if (estE1 > bestAtE1) {
          bestAtE1 = estE1;
          bestAtE1Set = snap;
          bestAtE1Date = h.date;
        }
        if (in90 && estE1 > best90E1) {
          best90E1 = estE1;
          best90E1Set = snap;
          best90E1Date = h.date;
        }

        if (r >= minZoneRep && r <= maxZoneRep) {
          if (isBetterZoneBench(snap, bestAtZone)) {
            bestAtZone = snap;
            bestAtZoneDate = h.date;
          }
          if (in90 && isBetterZoneBench(snap, best90Zone)) {
            best90Zone = snap;
            best90ZoneDate = h.date;
          }
        }
      });
    });

    if (bestAtE1 <= 0) return null;

    // Live set peak within the nearby rep zone (falls back to overall livePeakE1 if no sets inside zone)
    let liveZonePeakE1 = 0;
    (completedSets || []).forEach(s => {
      if (!s || !s.done) return;
      const w = Number(s.actualWeight) || 0;
      const r = Number(s.actualReps) || 0;
      const rpe = roundRpe(s.actualRpe || s.rpe || 8.0);
      if (w > 0 && r >= minZoneRep && r <= maxZoneRep) {
        const est = typeof core.getUnifiedE1RM === 'function'
          ? core.getUnifiedE1RM(w, r, rpe, exName, sessionDateKey, cleanMods)
          : Math.round(w / (Math.max(30, getPct(r, rpe)) / 100));
        if (est > liveZonePeakE1) liveZonePeakE1 = est;
      }
    });
    const compareLiveE1 = liveZonePeakE1 > 0 ? liveZonePeakE1 : livePeakE1;

    const ref90E1 = best90Zone ? best90Zone.e1 : best90E1;
    const refAtE1 = bestAtZone ? bestAtZone.e1 : bestAtE1;
    const beat90 = compareLiveE1 > 0 && ref90E1 > 0 && compareLiveE1 > ref90E1;
    const beatAt = compareLiveE1 > 0 && refAtE1 > 0 && compareLiveE1 > refAtE1;

    // Readiness-aware pacing badge
    const rollingRdy = core.getRollingReadiness ? core.getRollingReadiness(sessionDateKey, 3) : 80;
    let statusLabel = '';
    let statusTone = 'text-slate-400';

    if (beatAt) {
      statusLabel = bestAtZone
        ? `NEW ${zoneLabel} AT PR (+${compareLiveE1 - refAtE1} lbs)`
        : `NEW AT PR (+${compareLiveE1 - refAtE1} lbs)`;
      statusTone = 'text-emerald-400 font-bold';
    } else if (beat90) {
      statusLabel = best90Zone
        ? `90D ${zoneLabel} Best (+${compareLiveE1 - ref90E1} lbs)`
        : `90D Best (+${compareLiveE1 - ref90E1} lbs)`;
      statusTone = 'text-emerald-400 font-bold';
    } else if (rollingRdy < 65) {
      statusLabel = `Hold Baseline (${rollingRdy}% Rdy)`;
      statusTone = 'text-slate-300';
    } else if (useBaseFallback) {
      statusLabel = 'Base Lift Ref';
      statusTone = 'text-slate-400';
    }

    // Formats primary line with active-model e1RM and translates nearby-zone benchmark to today's target
    const formatBenchPrimary = (snap) => {
      const e1Num = Math.round(Number(snap.e1) || 0);
      const setStr = `${snap.w}x${snap.r}r @${fmtRpe(snap.rpe)}`;
      return e1Num > 0 ? `${setStr} = ${e1Num}` : setStr;
    };

    const formatBenchSub = (snap, dKey) => {
      const shortD = fmtShortDate(dKey);
      if (snap.r === tReps && roundRpe(snap.rpe) === tRpe) {
        return `Exact match • ${shortD}`;
      }
      const isBilatGhost = core.isBilateralDumbbell ? core.isBilateralDumbbell(exName, cleanMods) : false;
      const rawEq = snap.e1 * (targetPct / 100);
      const eqLoad = roundLoad(isBilatGhost ? (rawEq / 2) : rawEq);
      return `≈ ${eqLoad}x${tReps}r @${fmtRpe(tRpe)} • ${shortD}`;
    };

    // Build Recent (90D) tile
    let recentTile;
    if (best90Zone) {
      recentTile = {
        title: `90D (${zoneLabel})`,
        primary: formatBenchPrimary(best90Zone),
        sub: formatBenchSub(best90Zone, best90ZoneDate),
        beaten: beat90
      };
    } else if (best90E1 > 0 && best90E1Set) {
      recentTile = {
        title: '90D (All Reps)',
        primary: formatBenchPrimary(best90E1Set),
        sub: formatBenchSub(best90E1Set, best90E1Date),
        beaten: beat90
      };
    } else {
      recentTile = {
        title: `90D (${zoneLabel})`,
        primary: 'No 90D log',
        sub: 'Set fresh baseline',
        beaten: false
      };
    }

    // Build All-Time tile
    let allTimeTile;
    if (bestAtZone) {
      allTimeTile = {
        title: `All-Time (${zoneLabel})`,
        primary: formatBenchPrimary(bestAtZone),
        sub: formatBenchSub(bestAtZone, bestAtZoneDate),
        beaten: beatAt
      };
    } else {
      allTimeTile = {
        title: 'All-Time (All Reps)',
        primary: formatBenchPrimary(bestAtE1Set),
        sub: formatBenchSub(bestAtE1Set, bestAtE1Date),
        beaten: beatAt
      };
    }

    return {
      mode: tReps >= 6 ? 'hypertrophy' : 'strength',
      useBaseFallback,
      statusLabel,
      statusTone,
      recent: recentTile,
      allTime: allTimeTile
    };
  }

  function getRpeToneClass(rpeVal) {
    const r = Number(rpeVal) || 0;
    if (r <= 0) return 'text-slate-400';
    if (r <= 7.0) return 'text-teal-300';
    if (r <= 8.5) return 'text-accent';
    if (r <= 9.5) return 'text-orange-400';
    return 'text-rose-400';
  }

  function renderRadialRingSvg(pct, size = 34, strokeWidth = 3.2, centerLabel = '', strokeColor = 'var(--accent-primary, #38bdf8)') {
    const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = (size - strokeWidth) / 2;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - clamped / 100);
    return `
      <div class="relative inline-flex items-center justify-center shrink-0" style="width:${size}px;height:${size}px;">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="-rotate-90">
          <circle cx="${size/2}" cy="${size/2}" r="${r.toFixed(1)}" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="${strokeWidth}" />
          <circle cx="${size/2}" cy="${size/2}" r="${r.toFixed(1)}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round"
            stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" style="transition: stroke-dashoffset 0.4s ease;" />
        </svg>
        <span class="absolute text-[8.5px] font-mono font-black text-white leading-none">${centerLabel}</span>
      </div>
    `;
  }

  function renderRichChartSvg(dataPoints, unit = 'lbs', strokeColor = null) {
  strokeColor = 'var(--accent-primary, var(--accent, ' + (state.settings?.customAccent || '#ff4d00') + '))';
    const cleanPoints = (dataPoints || []).filter(p => p && typeof p.val === 'number' && !isNaN(p.val) && isFinite(p.val));
    if (cleanPoints.length < 2) {
      return `<div class="text-slate-500 text-xs text-center py-10 font-mono">Need at least 2 recorded sessions in this timeframe to plot trend curve.</div>`;
    }

    const vals = cleanPoints.map(p => p.val);
    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    let span = maxV - minV;

    if (span <= 0) {
      minV = Math.max(0, minV - 5);
      maxV += 5;
      span = maxV - minV;
    } else {
      const pad = span * 0.10;
      minV = Math.max(0, Math.floor((minV - pad) * 10) / 10);
      maxV = Math.ceil((maxV + pad) * 10) / 10;
      span = maxV - minV;
    }

    const midV = Math.round(((minV + maxV) / 2) * 10) / 10;

    const svgW = 340;
    const svgH = 155;
    const padL = 46;
    const padR = 14;
    const padT = 16;
    const padB = 26;

    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const n = cleanPoints.length;
    const coords = cleanPoints.map((p, idx) => {
      const x = padL + (idx * (plotW / (n - 1)));
      const y = padT + plotH - (((p.val - minV) / (span || 1)) * plotH);
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, p };
    });

    const ptsStr = coords.map(c => `${c.x},${c.y}`).join(' ');
    const baseY = (padT + plotH).toFixed(1);
    const areaPtsStr = `${coords[0].x},${baseY} ${ptsStr} ${coords[coords.length - 1].x},${baseY}`;

    // 3-point rolling moving-average trendline when >= 3 points exist
    let maPtsStr = '';
    if (n >= 3) {
      const maCoords = coords.map((c, idx) => {
        const winStart = Math.max(0, idx - 1);
        const winEnd = Math.min(n - 1, idx + 1);
        let sumVal = 0;
        let cnt = 0;
        for (let k = winStart; k <= winEnd; k++) { sumVal += cleanPoints[k].val; cnt++; }
        const avgVal = sumVal / cnt;
        const y = padT + plotH - (((avgVal - minV) / (span || 1)) * plotH);
        return `${c.x},${(Math.round(y * 10) / 10)}`;
      });
      maPtsStr = maCoords.join(' ');
    }

    const uid = Math.random().toString(36).slice(2, 8);
    const lineGradId = `apex-dual-line-${uid}`;
    const areaGradId = `apex-area-fill-${uid}`;

    let xTicks = '';
    const step = Math.max(1, Math.floor((n - 1) / 3));
    const tickIndices = new Set([0, n - 1]);
    for (let i = step; i < n - 1; i += step) tickIndices.add(i);

    Array.from(tickIndices).sort((a, b) => a - b).forEach(idx => {
      const c = coords[idx];
      if (c) {
        xTicks += `
          <line x1="${c.x}" y1="${padT + plotH}" x2="${c.x}" y2="${padT + plotH + 4}" stroke="#64748b" stroke-width="1" />
          <text x="${c.x}" y="${padT + plotH + 14}" fill="#94a3b8" font-size="8" text-anchor="middle">${c.p.label || ''}</text>
        `;
      }
    });

    const latestPt = cleanPoints[cleanPoints.length - 1];
    return `
      <div class="apex-chart-wrap w-full space-y-1">
        <div class="flex justify-between items-center px-1 text-[9px] font-mono">
          <span class="text-slate-500">Tap/hover point${maPtsStr ? ' • Dashed = Trend' : ''}</span>
          <span class="apex-chart-readout text-accent font-bold">${latestPt.date || latestPt.label}: ${latestPt.val}${unit}</span>
        </div>
        <svg class="w-full h-40 overflow-visible font-mono select-none" viewBox="0 0 ${svgW} ${svgH}">
        <line x1="${padL}" y1="${padT}" x2="${svgW - padR}" y2="${padT}" stroke="#334155" stroke-dasharray="3,3" stroke-width="1" />
        <line x1="${padL}" y1="${padT + plotH / 2}" x2="${svgW - padR}" y2="${padT + plotH / 2}" stroke="#334155" stroke-dasharray="3,3" stroke-width="1" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${svgW - padR}" y2="${padT + plotH}" stroke="#475569" stroke-width="1.5" />
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#475569" stroke-width="1.5" />

        <text x="${padL - 6}" y="${padT + 4}" fill="#94a3b8" font-size="8" text-anchor="end">${Math.round(maxV)}${unit}</text>
        <text x="${padL - 6}" y="${padT + (plotH / 2) + 3}" fill="#64748b" font-size="8" text-anchor="end">${Math.round(midV)}${unit}</text>
        <text x="${padL - 6}" y="${padT + plotH + 3}" fill="#94a3b8" font-size="8" text-anchor="end">${Math.round(minV)}${unit}</text>

        <defs>
          <linearGradient id="${lineGradId}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--accent-primary, #38bdf8)" />
            <stop offset="100%" stop-color="var(--accent-secondary, #a855f7)" />
          </linearGradient>
          <linearGradient id="${areaGradId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="var(--accent-primary, #38bdf8)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--accent-primary, #38bdf8)" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points="${areaPtsStr}" fill="url(#${areaGradId})" />
        ${maPtsStr ? `<polyline fill="none" stroke="var(--accent-secondary, #a855f7)" stroke-width="1.4" stroke-dasharray="4,3" stroke-linecap="round" opacity="0.65" points="${maPtsStr}" />` : ''}
        <polyline fill="none" stroke="url(#${lineGradId})" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${ptsStr}" />
        <line class="apex-chart-crosshair pointer-events-none" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="var(--accent-secondary, #a855f7)" stroke-width="1" stroke-dasharray="2,2" opacity="0" />
        <circle class="apex-chart-active-dot pointer-events-none" cx="0" cy="0" r="3.5" fill="var(--card-bg, #0e1524)" stroke="var(--accent-secondary, #a855f7)" stroke-width="2" opacity="0" />
        ${coords.map((c, idx) => {
          const prevX = idx > 0 ? (coords[idx - 1].x + c.x) / 2 : padL;
          const nextX = idx < coords.length - 1 ? (c.x + coords[idx + 1].x) / 2 : (svgW - padR);
          const hitW = Math.max(4, Math.round((nextX - prevX) * 10) / 10);
          const hitX = Math.round(prevX * 10) / 10;
          const labelTxt = `${c.p.date || c.p.label}: ${c.p.val}${unit}`.replace(/'/g, "\'");
          const inspectJs = `const w=this.closest('.apex-chart-wrap'); if(w){ const r=w.querySelector('.apex-chart-readout'); if(r) r.innerText='${labelTxt}'; const d=w.querySelector('.apex-chart-active-dot'); if(d){ d.setAttribute('cx','${c.x}'); d.setAttribute('cy','${c.y}'); d.setAttribute('opacity','1'); } const l=w.querySelector('.apex-chart-crosshair'); if(l){ l.setAttribute('x1','${c.x}'); l.setAttribute('x2','${c.x}'); l.setAttribute('opacity','0.75'); } }`;
          return `
            <rect x="${hitX}" y="${padT}" width="${hitW}" height="${plotH}" fill="transparent" class="cursor-pointer"
              onclick="${inspectJs}"
              onmouseenter="${inspectJs}">
              <title>${labelTxt}</title>
            </rect>
          `;
        }).join('')}
        ${xTicks}
        </svg>
      </div>
    `;
  }

  window.renderSyncIndicator = function() {
    const btn = document.getElementById('cloud-sync-btn');
    if (!btn) return;
    if (state.user) {
      btn.innerHTML = state.syncStatus === 'synced'
        ? `${ic('cloud','w-3.5 h-3.5 text-emerald-400')} <span class="text-emerald-400 font-bold">Synced</span>`
        : (state.syncStatus === 'syncing' ? `${ic('cloud','w-3.5 h-3.5 text-accent animate-pulse')} <span class="text-accent">Syncing...</span>` : `${ic('cloud','w-3.5 h-3.5 text-red-400')} <span class="text-red-400">Sync Err</span>`);
    } else {
      btn.innerHTML = `${ic('cloud','w-3.5 h-3.5 text-slate-300')} <span class="text-slate-200 font-bold">Cloud Sync</span>`;
    }
  };
  function generateRpeMatrix(performances, roundTo = 5) {
  const valid = (performances || []).filter(p => p.weight > 0 && p.reps > 0);
  if (!valid.length) return null;

  const e1rms = valid.map(p => {
    const cleanRpe = p.rpe && !isNaN(p.rpe) ? Math.min(Math.max(p.rpe, 6), 10) : 10;
    const rEff = p.reps + (10 - cleanRpe);
    return p.weight * (1 + rEff / 30);
  });
  const avgE1RM = e1rms.reduce((a, b) => a + b, 0) / e1rms.length;

  const repsList = [1, 2, 3, 4, 5, 6, 8, 10];
  const rpeList = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5];

  const rows = rpeList.map(rpe => {
    const row = { rpe, loads: {} };
    repsList.forEach(reps => {
      const rEff = reps + (10 - rpe);
      const rawLoad = avgE1RM / (1 + rEff / 30);
      row.loads[reps] = Math.round(rawLoad / roundTo) * roundTo;
    });
    return row;
  });

  return { avgE1RM, repsList, rows };
}

function renderRpeMatrixComponent(config) {
  const { title, sets, isModal = false } = config;
  const matrix = generateRpeMatrix(sets);
  const avgE1RM = matrix ? Math.round(matrix.avgE1RM) : 0;

  return `
    <div class="space-y-3">
      <!-- Input Samples Row -->
      <div class="bg-input/60 p-2.5 rounded-xl border border-sub space-y-2">
        <div class="flex justify-between items-center text-[11px] font-mono text-slate-400">
          <span>ANCHOR PERFORMANCES</span>
          <span class="text-accent font-bold">Base e1RM: ${avgE1RM} lbs</span>
        </div>
        <div class="space-y-1.5">
          ${sets.map((s, idx) => `
            <div class="flex items-center space-x-1.5 text-xs font-mono">
              <input type="number" step="5" value="${s.weight}" onchange="appActions.updateRpeMatrixSet(${idx}, 'weight', this.value)" class="w-16 bg-card border border-sub rounded px-1.5 py-1 text-center text-white" placeholder="lbs">
              <span class="text-slate-500">lbs ×</span>
              <input type="number" step="1" value="${s.reps}" onchange="appActions.updateRpeMatrixSet(${idx}, 'reps', this.value)" class="w-12 bg-card border border-sub rounded px-1.5 py-1 text-center text-white" placeholder="reps">
              <span class="text-slate-500">@</span>
              <input type="number" step="0.5" value="${s.rpe}" onchange="appActions.updateRpeMatrixSet(${idx}, 'rpe', this.value)" class="w-12 bg-card border border-sub rounded px-1.5 py-1 text-center text-white" placeholder="RPE">
              ${sets.length > 1 ? `<button type="button" onclick="appActions.removeRpeMatrixSet(${idx})" class="text-rose-400 hover:text-rose-300 px-1">✕</button>` : ''}
            </div>
          `).join('')}
        </div>
        <button type="button" onclick="appActions.addRpeMatrixSet()" class="text-[10px] font-mono text-accent hover:underline">+ Add Calibration Set</button>
      </div>

      <!-- Target Load Matrix Table -->
      <div class="overflow-x-auto rounded-xl border border-sub bg-card">
        <table class="w-full text-center text-xs font-mono">
          <thead>
            <tr class="text-slate-400 border-b border-sub bg-input/40">
              <th class="py-1.5 px-2 text-left text-[10px]">RPE</th>
              ${(matrix ? matrix.repsList : [1, 2, 3, 4, 5, 6, 8, 10]).map(r => `<th class="py-1.5 px-1 text-[10px]">${r}r</th>`).join('')}
            </tr>
          </thead>
          <tbody class="divide-y divide-sub/20">
            ${matrix ? matrix.rows.map(row => `
              <tr class="hover:bg-input/30">
                <td class="py-1.5 px-2 text-left font-bold text-accent text-[11px]">${row.rpe}</td>
                ${matrix.repsList.map(r => `<td class="py-1.5 px-1 text-slate-200 text-[11px]">${row.loads[r]}</td>`).join('')}
              </tr>
            `).join('') : `<tr><td colspan="9" class="py-4 text-slate-500 text-xs">Enter valid set data above</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
function renderPlanHubBar(activeScreen) {
  const tabs = [
    { id: 'blocks', label: 'Blocks' },
    { id: 'splits', label: 'Splits' },
    { id: 'programming_builder', label: 'Protocols' },
    { id: 'library', label: 'Library' }
  ];
  const curTab = tabs.find(t => t.id === activeScreen) || tabs[0];
  return `
    <div class="bg-card-sub/90 border border-sub rounded-2xl p-2 space-y-2 font-mono shadow-sm">
      <div class="flex items-center justify-between gap-2 px-1">
        <div class="flex items-center gap-1.5 text-[10px] text-slate-400">
          ${ic('compass', 'w-3.5 h-3.5 text-accent')}
          <span class="uppercase tracking-wider font-bold text-slate-300">Plan</span>
          <span class="text-slate-600">›</span>
          <span class="text-accent font-bold">${curTab.label}</span>
        </div>
        <button type="button" onclick="appActions.openPlanArchitect('workout')" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-accent/15 border border-accent/40 text-accent hover:bg-accent/25 text-[9.5px] font-bold tactile">
          ${ic('sparkles', 'w-3 h-3')} Architect
        </button>
      </div>
      <div class="grid grid-cols-4 gap-1 p-0.5 bg-input rounded-xl border border-sub/70">
        ${tabs.map(t => `
          <button type="button" onclick="appActions.navigate('${t.id}', event)" class="py-1.5 rounded-lg text-[10px] font-bold transition tactile ${activeScreen === t.id ? 'bg-accent text-black shadow-sm' : 'text-slate-400 hover:text-white'}">
            ${t.label}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderProfileHubBar(activeScreen) {
  const tabs = [
    { id: 'profile', label: 'Profile' },
    { id: 'resources', label: 'Gym' },
    { id: 'settings', label: 'Settings' },
    { id: 'guide', label: 'Guide' }
  ];
  const normScreen = activeScreen === 'about' ? 'guide' : activeScreen;
  const curLabel = normScreen === 'prs' ? 'PR Ledger' : (tabs.find(t => t.id === normScreen)?.label || 'Profile');
  return `
    <div class="bg-card-sub/90 border border-sub rounded-2xl p-2 space-y-2 font-mono shadow-sm">
      <div class="flex items-center justify-between gap-3 px-1">
        <div class="flex items-center gap-1.5 text-[10px] text-slate-400 min-w-0">
          ${ic('user', 'w-3.5 h-3.5 text-accent shrink-0')}
          <span class="uppercase tracking-wider font-bold text-slate-300">Profile</span>
          <span class="text-slate-600">›</span>
          <span class="text-accent font-bold truncate">${curLabel}</span>
          ${window.apexCore?.APP_VERSION ? `<span class="text-[9px] text-slate-500 font-normal shrink-0 ml-0.5">(${window.apexCore.APP_VERSION})</span>` : ''}
        </div>
        <button type="button" onclick="appActions.navigate('${normScreen === 'prs' ? 'profile' : 'prs'}', event)" class="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[9.5px] font-bold tactile ${normScreen === 'prs' ? 'bg-accent/20 border-accent/50 text-accent' : 'bg-input border-sub text-slate-300 hover:text-white'}">
          ${ic('trophy', 'w-3 h-3')} ${normScreen === 'prs' ? '← Profile' : 'PR Ledger'}
        </button>
      </div>
      <div class="grid grid-cols-4 gap-1 p-0.5 bg-input rounded-xl border border-sub/70">
        ${tabs.map(t => {
          const isAct = normScreen === t.id || (normScreen === 'prs' && t.id === 'profile');
          return `
            <button type="button" onclick="appActions.navigate('${t.id}', event)" class="py-1.5 rounded-lg text-[10px] font-bold transition tactile ${isAct ? 'bg-accent text-black shadow-sm' : 'text-slate-400 hover:text-white'}">
              ${t.label}
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

window.renderPlanHubBar = renderPlanHubBar;
window.renderProfileHubBar = renderProfileHubBar;

function renderBottomNav() {
  const cur = state.screen;
  const isWkActive = state.activeWorkout && state.activeWorkout.length > 0;
  const targetWorkoutScreen = isWkActive ? 'logger' : 'staging';
  const planScreens = ['blocks', 'splits', 'programming_builder', 'library'];
  const planTarget = state._lastPlanScreen && planScreens.includes(state._lastPlanScreen) ? state._lastPlanScreen : 'blocks';

  const navItems = [
    {
      id: 'calendar',
      label: 'Home',
      action: "appActions.navigate('calendar', event)",
      active: cur === 'calendar',
      iconName: 'calendar'
    },
    {
      id: 'workout',
      label: isWkActive ? 'Active' : 'Stage',
      action: `appActions.navigate('${targetWorkoutScreen}', event)`,
      active: cur === 'logger' || cur === 'staging',
      badge: isWkActive,
      iconName: 'dumbbell'
    },
    {
      id: 'plan',
      label: 'Plan',
      action: `appActions.navigate('${planTarget}', event)`,
      active: planScreens.includes(cur),
      iconName: 'compass'
    },
    {
      id: 'analytics',
      label: 'Analytics',
      action: "appActions.navigate('analytics', event)",
      active: cur === 'analytics',
      iconName: 'chart'
    },
    {
      id: 'nutrition',
      label: 'Nutrition',
      action: "appActions.navigate('nutrition', event)",
      active: cur === 'nutrition',
      iconName: 'utensils'
    }
  ];

  return `
    <nav class="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-sub px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex justify-around items-center max-w-lg mx-auto shadow-2xl md:hidden">
      ${navItems.map(item => `
        <button type="button" onclick="${item.action}" class="flex-1 flex flex-col items-center justify-center space-y-1 relative tactile transition ${item.active ? 'text-accent font-bold' : 'text-slate-400 hover:text-slate-200'}">
          <div class="relative">
            ${ic(item.iconName, 'w-5 h-5' + (item.active ? ' apex-ic-active' : ''))}
            ${item.badge ? `<span class="absolute -top-1 -right-1.5 w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span><span class="absolute -top-1 -right-1.5 w-2 h-2 bg-emerald-500 rounded-full"></span>` : ''}
          </div>
          <span class="text-[9.5px] font-mono tracking-tight">${item.label}</span>
          ${item.active ? `<span class="w-5 h-0.5 bg-accent-gradient rounded-full"></span>` : '<span class="w-5 h-0.5 bg-transparent"></span>'}
        </button>
      `).join('')}
    </nav>
  `;
}

  // Anatomical Front/Back Body Heat Map (MIT-Clean, Zero-Dependency Offline SVG)
  function renderMuscleBodyMapSvg({ mode = 'volume', values = {}, thresholds = {}, calFactor = 1.0, selectedMuscle = null, onClickFn = '', overrideKeys = [] } = {}) {
    const getFill = (m) => {
      const val = values[m];
      if (mode === 'soreness') {
        if (val === null || val === undefined || isNaN(Number(val))) return '#293548';
        const s = Number(val);
        if (s <= 1.8) return '#f43f5e';
        if (s <= 2.6) return '#f59e0b';
        if (s <= 3.6) return '#38bdf8';
        return '#10b981';
      }
      const sets = Number(val) || 0;
      const baseT = thresholds[m] || { mv: 4, mev: 8, mav: 16, mrv: 22 };
      const mv = baseT.mv;
      const mev = baseT.mev;
      const mav = Math.max(mev + 2, Math.round(baseT.mav * calFactor));
      const mrv = Math.max(mav + 2, Math.round(baseT.mrv * calFactor));
      if (sets < mv) return '#293548';
      if (sets < mev) return '#d97706';
      if (sets <= mav) return '#10b981';
      if (sets <= mrv) return '#6366f1';
      return '#f43f5e';
    };

    const getTip = (m) => {
      const val = values[m];
      if (mode === 'soreness') {
        return `${m}: ${val !== null && val !== undefined ? Number(val).toFixed(1) + '/5' : 'Unlogged'}`;
      }
      return `${m}: ${Math.round((Number(val) || 0) * 10) / 10} sets`;
    };

    const grp = (muscle, innerSvg) => {
      const fill = getFill(muscle);
      const isSel = selectedMuscle === muscle;
      const isOv = Array.isArray(overrideKeys) && overrideKeys.includes(muscle);
      const stroke = isSel ? '#ffffff' : (isOv ? '#38bdf8' : 'rgba(9,13,22,0.88)');
      const sw = isSel ? '1.9' : (isOv ? '1.35' : '1.05');
      const safeM = String(muscle).replace(/'/g, "\\'");
      const clickAttr = onClickFn ? `onclick="${onClickFn}('${safeM}')"` : '';
      return `<g class="cursor-pointer transition-opacity hover:opacity-85" ${clickAttr} fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"><title>${getTip(muscle)}</title>${innerSvg}</g>`;
    };

    return `
      <div class="w-full flex flex-col items-center">
        <svg class="w-full max-w-[360px] h-auto select-none" viewBox="0 0 400 385" xmlns="http://www.w3.org/2000/svg">
          <text x="100" y="14" fill="#94a3b8" font-size="10" font-weight="bold" letter-spacing="1.2" text-anchor="middle" font-family="monospace">FRONT</text>
          <text x="300" y="14" fill="#94a3b8" font-size="10" font-weight="bold" letter-spacing="1.2" text-anchor="middle" font-family="monospace">BACK</text>

          <!-- ANTERIOR (FRONT) NEUTRAL SILHOUETTE -->
          <g fill="#182234" stroke="#334155" stroke-width="1" stroke-linejoin="round">
            <path d="M 100,24 C 110,24 115,32 114,43 C 113,52 107,60 100,60 C 93,60 87,52 86,43 C 85,32 90,24 100,24 Z"/><path d="M 91,58 L 109,58 L 111,75 L 100,79 L 89,75 Z"/><path d="M 41,148 C 36,158 33,174 31,192 L 38,194 C 42,178 48,162 52,148 Z"/><path d="M 159.0,148.0 C 164.0,158.0 167.0,174.0 169.0,192.0 L 162.0,194.0 C 158.0,178.0 152.0,162.0 148.0,148.0 Z"/><path d="M 31,193 L 38,195 L 36,210 C 35,215 30,216 28,212 L 26,204 C 26,198 28,194 31,193 Z"/><path d="M 169.0,193.0 L 162.0,195.0 L 164.0,210.0 C 165.0,215.0 170.0,216.0 172.0,212.0 L 174.0,204.0 C 174.0,198.0 172.0,194.0 169.0,193.0 Z"/><path d="M 85,180 L 115,180 L 110,198 L 100,204 L 90,198 Z"/><path d="M 69,276 Q 78,272 86,276 Q 87,286 84,291 Q 77,294 70,290 Q 68,284 69,276 Z"/><path d="M 131.0,276.0 Q 122.0,272.0 114.0,276.0 Q 113.0,286.0 116.0,291.0 Q 123.0,294.0 130.0,290.0 Q 132.0,284.0 131.0,276.0 Z"/><path d="M 70,292 C 67,312 68,334 71,354 L 80,354 C 83,334 85,312 83,292 Z"/><path d="M 130.0,292.0 C 133.0,312.0 132.0,334.0 129.0,354.0 L 120.0,354.0 C 117.0,334.0 115.0,312.0 117.0,292.0 Z"/><path d="M 70,355 L 81,355 L 84,368 C 84,373 76,374 68,373 C 64,372 65,365 70,355 Z"/><path d="M 130.0,355.0 L 119.0,355.0 L 116.0,368.0 C 116.0,373.0 124.0,374.0 132.0,373.0 C 136.0,372.0 135.0,365.0 130.0,355.0 Z"/>
          </g>

          <!-- ANTERIOR (FRONT) MUSCLE GROUPS -->
          ${grp('Traps', '<path d="M 89,64 C 82,70 72,74 64,77 L 74,80 L 89,76 Z"/><path d="M 111.0,64.0 C 118.0,70.0 128.0,74.0 136.0,77.0 L 126.0,80.0 L 111.0,76.0 Z"/>')}
          ${grp('Front Delts', '<path d="M 64,78 C 54,80 48,88 48,98 C 50,106 56,108 61,105 C 63,96 66,87 71,82 Z"/><path d="M 136.0,78.0 C 146.0,80.0 152.0,88.0 152.0,98.0 C 150.0,106.0 144.0,108.0 139.0,105.0 C 137.0,96.0 134.0,87.0 129.0,82.0 Z"/>')}
          ${grp('Side/Rear Delts', '<path d="M 53,79 C 44,83 41,94 43,104 L 48,104 C 47,94 49,85 56,80 Z"/><path d="M 147.0,79.0 C 156.0,83.0 159.0,94.0 157.0,104.0 L 152.0,104.0 C 153.0,94.0 151.0,85.0 144.0,80.0 Z"/>')}
          ${grp('Chest', '<path d="M 98.5,80 C 86,79 73,81 64,86 C 61,94 63,105 70,111 C 80,115 92,113 98.5,107 Z"/><path d="M 101.5,80.0 C 114.0,79.0 127.0,81.0 136.0,86.0 C 139.0,94.0 137.0,105.0 130.0,111.0 C 120.0,115.0 108.0,113.0 101.5,107.0 Z"/>')}
          ${grp('Biceps', '<path d="M 48,107 C 42,118 40,134 42,146 L 52,146 C 56,134 59,120 59,108 Z"/><path d="M 152.0,107.0 C 158.0,118.0 160.0,134.0 158.0,146.0 L 148.0,146.0 C 144.0,134.0 141.0,120.0 141.0,108.0 Z"/>')}
          ${grp('Core', '<path d="M 98.5,114 L 84,116 L 83,131 L 98.5,131 Z"/><path d="M 101.5,114.0 L 116.0,116.0 L 117.0,131.0 L 101.5,131.0 Z"/><path d="M 98.5,133 L 83,133 L 84,149 L 98.5,149 Z"/><path d="M 101.5,133.0 L 117.0,133.0 L 116.0,149.0 L 101.5,149.0 Z"/><path d="M 98.5,151 L 85,151 L 88,176 L 98.5,178 Z"/><path d="M 101.5,151.0 L 115.0,151.0 L 112.0,176.0 L 101.5,178.0 Z"/><path d="M 68,113 C 66,130 68,150 71,168 L 83,174 L 81,116 Z"/><path d="M 132.0,113.0 C 134.0,130.0 132.0,150.0 129.0,168.0 L 117.0,174.0 L 119.0,116.0 Z"/>')}
          ${grp('Quads', '<path d="M 68,186 C 59,204 58,234 65,264 L 72,271 C 72,246 73,218 77,192 Z"/><path d="M 132.0,186.0 C 141.0,204.0 142.0,234.0 135.0,264.0 L 128.0,271.0 C 128.0,246.0 127.0,218.0 123.0,192.0 Z"/><path d="M 78,191 C 75,218 74,246 74,272 L 82,272 C 84,246 86,220 88,196 Z"/><path d="M 122.0,191.0 C 125.0,218.0 126.0,246.0 126.0,272.0 L 118.0,272.0 C 116.0,246.0 114.0,220.0 112.0,196.0 Z"/><path d="M 89,198 C 87,222 85,248 84,271 C 90,268 94,255 95,235 C 96,218 95,205 89,198 Z"/><path d="M 111.0,198.0 C 113.0,222.0 115.0,248.0 116.0,271.0 C 110.0,268.0 106.0,255.0 105.0,235.0 C 104.0,218.0 105.0,205.0 111.0,198.0 Z"/>')}
          ${grp('Calves', '<path d="M 68,298 C 63,310 63,326 68,338 L 69,320 Z"/><path d="M 132.0,298.0 C 137.0,310.0 137.0,326.0 132.0,338.0 L 131.0,320.0 Z"/>')}

          <!-- POSTERIOR (BACK) NEUTRAL SILHOUETTE -->
          <g fill="#182234" stroke="#334155" stroke-width="1" stroke-linejoin="round">
            <path d="M 300,24 C 310,24 315,32 314,43 C 313,52 307,60 300,60 C 293,60 287,52 286,43 C 285,32 290,24 300,24 Z"/><path d="M 291,58 L 309,58 L 311,70 L 289,70 Z"/><path d="M 241,148 C 236,158 233,174 231,192 L 238,194 C 242,178 248,162 252,148 Z"/><path d="M 359.0,148.0 C 364.0,158.0 367.0,174.0 369.0,192.0 L 362.0,194.0 C 358.0,178.0 352.0,162.0 348.0,148.0 Z"/><path d="M 231,193 L 238,195 L 236,210 C 235,215 230,216 228,212 L 226,204 C 226,198 228,194 231,193 Z"/><path d="M 369.0,193.0 L 362.0,195.0 L 364.0,210.0 C 365.0,215.0 370.0,216.0 372.0,212.0 L 374.0,204.0 C 374.0,198.0 372.0,194.0 369.0,193.0 Z"/><path d="M 270,278 L 286,278 L 285,288 L 270,288 Z"/><path d="M 330.0,278.0 L 314.0,278.0 L 315.0,288.0 L 330.0,288.0 Z"/><path d="M 272,338 L 282,338 L 281,355 L 272,355 Z"/><path d="M 328.0,338.0 L 318.0,338.0 L 319.0,355.0 L 328.0,355.0 Z"/><path d="M 271,356 L 282,356 L 283,371 C 280,374 271,374 269,370 Z"/><path d="M 329.0,356.0 L 318.0,356.0 L 317.0,371.0 C 320.0,374.0 329.0,374.0 331.0,370.0 Z"/>
          </g>

          <!-- POSTERIOR (BACK) MUSCLE GROUPS -->
          ${grp('Traps', '<path d="M 290,63 C 281,69 270,74 261,78 L 276,92 L 290,126 L 300,136 L 310,126 L 324,92 L 339,78 C 330,74 319,69 310,63 L 300,68 Z"/>')}
          ${grp('Side/Rear Delts', '<path d="M 260,79 C 248,81 241,91 243,104 C 246,110 253,111 259,106 C 263,97 266,88 271,84 Z"/><path d="M 340.0,79.0 C 352.0,81.0 359.0,91.0 357.0,104.0 C 354.0,110.0 347.0,111.0 341.0,106.0 C 337.0,97.0 334.0,88.0 329.0,84.0 Z"/>')}
          ${grp('Back / Lats', '<path d="M 273,93 C 264,98 259,107 258,120 C 259,138 266,154 273,168 L 286,166 L 288,126 Z"/><path d="M 327.0,93.0 C 336.0,98.0 341.0,107.0 342.0,120.0 C 341.0,138.0 334.0,154.0 327.0,168.0 L 314.0,166.0 L 312.0,126.0 Z"/><path d="M 298.5,138 L 287,132 L 284,173 L 298.5,175 Z"/><path d="M 301.5,138.0 L 313.0,132.0 L 316.0,173.0 L 301.5,175.0 Z"/>')}
          ${grp('Triceps', '<path d="M 243,108 C 239,120 239,134 242,146 L 248,146 L 250,111 Z"/><path d="M 357.0,108.0 C 361.0,120.0 361.0,134.0 358.0,146.0 L 352.0,146.0 L 350.0,111.0 Z"/><path d="M 251,110 L 249,146 L 255,146 C 259,134 260,120 258,109 Z"/><path d="M 349.0,110.0 L 351.0,146.0 L 345.0,146.0 C 341.0,134.0 340.0,120.0 342.0,109.0 Z"/>')}
          ${grp('Glutes', '<path d="M 298.5,178 C 284,177 271,180 266,192 C 262,204 263,216 268,224 C 278,228 292,226 298.5,218 Z"/><path d="M 301.5,178.0 C 316.0,177.0 329.0,180.0 334.0,192.0 C 338.0,204.0 337.0,216.0 332.0,224.0 C 322.0,228.0 308.0,226.0 301.5,218.0 Z"/>')}
          ${grp('Hamstrings', '<path d="M 268,226 C 263,244 265,264 270,277 L 278,277 L 280,228 Z"/><path d="M 332.0,226.0 C 337.0,244.0 335.0,264.0 330.0,277.0 L 322.0,277.0 L 320.0,228.0 Z"/><path d="M 281,228 L 279,277 L 288,277 C 292,262 294,242 293,225 Z"/><path d="M 319.0,228.0 L 321.0,277.0 L 312.0,277.0 C 308.0,262.0 306.0,242.0 307.0,225.0 Z"/>')}
          ${grp('Calves', '<path d="M 270,290 C 264,304 264,322 271,336 L 277,336 L 277,290 Z"/><path d="M 330.0,290.0 C 336.0,304.0 336.0,322.0 329.0,336.0 L 323.0,336.0 L 323.0,290.0 Z"/><path d="M 278,290 L 278,336 L 284,336 C 290,322 290,304 285,290 Z"/><path d="M 322.0,290.0 L 322.0,336.0 L 316.0,336.0 C 310.0,322.0 310.0,304.0 315.0,290.0 Z"/>')}
        </svg>
      </div>
    `;
  }



  function renderSystemicFatigueBanner() {
    const todayKey = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(core.TODAY_YEAR, core.TODAY_MONTH, core.TODAY_DATE);
    const acwr = core.computeAcwrMetrics ? core.computeAcwrMetrics() : null;
    const rolling3d = core.getRollingReadiness ? core.getRollingReadiness(todayKey, 3) : 80;
    const mom = core.computeBlockMomentumSignal ? core.computeBlockMomentumSignal() : null;

    const flags = [];
    if (acwr && acwr.ready && acwr.ratio > 1.35) flags.push(`ACWR ${acwr.ratio.toFixed(2)}x (Spike)`);
    if (rolling3d < 60) flags.push(`3D Readiness ${rolling3d}%`);
    if (mom && mom.verdict === 'Consider Transition / Deload') flags.push(`Momentum Stalled (${mom.stalled.length} dips)`);

    if (!flags.length) return '';

    const pos = getMesocyclePosition(todayKey);
    const alreadyDeload = pos.phase === 'Deload';

    return `
      <div class="bg-card-sub border border-rose-500/60 p-3 rounded-2xl space-y-2 font-mono text-xs shadow-lg" style="background: linear-gradient(135deg, rgba(76, 5, 25, 0.72), rgba(15, 23, 42, 0.92));">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start space-x-2 min-w-0">
            ${ic('alert', 'w-4 h-4 text-rose-400 shrink-0 mt-0.5')}
            <div class="min-w-0">
              <div class="text-rose-300 font-bold text-[11px] uppercase tracking-wider">Systemic Fatigue Alert</div>
              <div class="text-[10px] text-slate-200 mt-0.5">${flags.join(' • ')}</div>
            </div>
          </div>
          <span class="text-[8.5px] px-2 py-0.5 rounded-lg bg-rose-500/15 border border-rose-500/50 text-rose-200 font-bold uppercase shrink-0">Action Needed</span>
        </div>
        <div class="flex flex-wrap gap-1.5 pt-0.5">
          <button type="button" onclick="appActions.convertTodayToRecovery()" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[10px] font-bold shadow tactile">
            Convert Today to Recovery (½ Vol)
          </button>
          ${!alreadyDeload ? `
            <button type="button" onclick="appActions.insertDeloadWeekNow()" class="px-2.5 py-1.5 bg-input hover:bg-slate-800 border border-rose-500/60 text-rose-200 rounded-xl text-[10px] font-bold tactile">
              Insert 1w Deload Block
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  const QUICK_JUMP_ITEMS = [
    { id: 'today', label: 'Stage / Resume Today', hint: "Quick-launch today's session", tag: 'Action' },
    { id: 'calendar', label: 'Schedule (Home)', hint: 'Monthly calendar & weekly rollups', tag: 'Screen' },
    { id: 'staging', label: 'Stage Workout', hint: 'Preview & customize movements', tag: 'Screen' },
    { id: 'logger', label: 'Active Workout Logger', hint: 'Jump to live session', tag: 'Screen' },
    { id: 'programming_builder', label: 'Progression Protocols', hint: 'Edit schemes & blueprints', tag: 'Design' },
    { id: 'blocks', label: 'Training Blocks', hint: 'Mesocycle phases & wizard', tag: 'Design' },
    { id: 'splits', label: 'Weekly Splits', hint: 'Edit split templates', tag: 'Design' },
    { id: 'analytics', label: 'Performance Analytics', hint: 'Lifts, BW, Fatigue, Volume, Tools', tag: 'Data' },
    { id: 'nutrition', label: 'Nutrition & Macros', hint: 'Log food & Adaptive TDEE', tag: 'Data' },
    { id: 'prs', label: 'Personal Records', hint: 'PR ledger history', tag: 'Data' },
    { id: 'resources', label: 'Exercise Catalog & Gym Inventory', hint: 'Movements, modifiers & equipment', tag: 'Design' },
    { id: 'profile', label: 'Athlete Profile', hint: 'DOTS, biometrics & joint watchlist', tag: 'Account' },
    { id: 'settings', label: 'Preferences & Cloud Sync', hint: 'Themes, rep matrix & backups', tag: 'Account' },
    { id: 'coach', label: 'AI Performance Coach', hint: 'Open slide-up command drawer', tag: 'AI' },
    { id: 'library', label: 'Program Templates', hint: 'RTS, BBM, GZCL, SBS presets', tag: 'Design' },
    { id: 'guide', label: 'System & Guide', hint: 'How to Use, FAQ, 1RM Math & Scheme Codex', tag: 'Help' }
  ];

  window.renderQuickJumpListItems = function(query = '') {
    const q = String(query || '').trim().toLowerCase();
    const matches = QUICK_JUMP_ITEMS.filter(item =>
      !q || item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q)
    );
    if (!matches.length) {
      return `<div class="text-center py-6 text-slate-500 text-xs font-mono">No matching screens for "${q.replace(/</g, '&lt;')}"</div>`;
    }
    return matches.map((item, idx) => `
      <button type="button" onclick="appActions.runQuickJump('${item.id}')" data-qj-id="${item.id}"
        class="w-full text-left px-3 py-2 rounded-xl border border-transparent hover:border-accent/50 hover:bg-input flex items-center justify-between gap-2 transition tactile ${idx === 0 ? 'bg-input/80 border-sub' : ''}">
        <div class="min-w-0">
          <div class="text-xs font-bold text-white truncate">${item.label}</div>
          <div class="text-[9.5px] text-slate-400 truncate">${item.hint}</div>
        </div>
        <span class="text-[8.5px] uppercase px-1.5 py-0.5 rounded bg-card-sub border border-sub text-accent font-bold shrink-0">${item.tag}</span>
      </button>
    `).join('');
  };


  // Shared View Helpers Export for views-logger.js, views-modals.js, views-manage.js, views-insights.js & views.js
  window.apexViewHelpers = {
    ic,
    alphaSort,
    applyGlobalThemeAndFont,
    dateKeyToEpoch,
    getTimeframeCutoff,
    getEverUsedLiftVariants,
    parseVariantKey,
    getCalendarWeekBounds,
    getCalendarMicrocycleVolume,
    computeDualGhostPacer,
    getRpeToneClass,
    renderRadialRingSvg,
    renderRichChartSvg,
    generateRpeMatrix,
    renderRpeMatrixComponent,
    renderPlanHubBar,
    renderProfileHubBar,
    renderBottomNav,
    renderMuscleBodyMapSvg,
    renderSystemicFatigueBanner,
    defaultPhaseRepMatrix,
    exerciseMuscleMap
  };
})();
