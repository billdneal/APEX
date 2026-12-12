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
    dumbbell:  '<path d="M2 12h20M6 8v8M18 8v8M4 10v4M20 10v4"/>',
    download:  '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    target:    '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers:    '<path d="m12 2 10 5-10 5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
    trendUp:   '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    sliders:   '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>'
  };
  function ic(name, cls = 'w-3.5 h-3.5') {
    const inner = APEX_SVGS[name] || '';
    return `<svg class="${cls} inline-block shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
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
    document.body.className = `theme-${activeTheme} style-${activeStyle} bg-${activeBg}`;
    
    const themeColors = {
      onyx: { bg: '#000000', card: '#0f0f10', input: '#19191b', border: '#2b2b2f' },
      graphite: { bg: '#0d0e11', card: '#16181d', input: '#22252c', border: '#31353f' },
      midnight: { bg: '#070b12', card: '#0e1524', input: '#162238', border: '#263756' },
      abyss: { bg: '#04090e', card: '#0b141e', input: '#132130', border: '#1f354c' },
      slate: { bg: '#0f172a', card: '#1e293b', input: '#334155', border: '#475569' },
      vapor: { bg: '#0a0a0c', card: '#141418', input: '#1d1d24', border: '#2e2e38' },
      espresso: { bg: '#0d0a09', card: '#191412', input: '#271f1d', border: '#3d322f' }
    };

    const curThemeObj = themeColors[activeTheme] || themeColors.midnight;
    document.documentElement.style.setProperty('--bg-main', curThemeObj.bg);
    document.documentElement.style.setProperty('--card-bg', curThemeObj.card);
    document.documentElement.style.setProperty('--input-bg', curThemeObj.input);
    document.documentElement.style.setProperty('--border-sub', curThemeObj.border);

    const font = state.settings?.fontFamily || 'JetBrains Mono';
    const rawMonoFont = state.settings?.monoFontFamily || (state.settings?.splitTypography ? 'JetBrains Mono' : 'Match UI');
    const useSplitFonts = rawMonoFont && rawMonoFont !== 'Match UI';
    const dataFont = useSplitFonts ? rawMonoFont : font;
    
    let fontLink = document.getElementById('apex-webfonts-link');
    const desiredHref = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Cinzel:wght@400;600;700;900&family=Fira+Code:wght@400;500;600;700&family=Geist:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700;800&family=Rajdhani:wght@500;600;700&family=Roboto:wght@400;500;700&family=Share+Tech+Mono&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap';
    if (!fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = 'apex-webfonts-link';
      fontLink.rel = 'stylesheet';
      fontLink.href = desiredHref;
      document.head.appendChild(fontLink);
    } else if (fontLink.href !== desiredHref) {
      fontLink.href = desiredHref;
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
      .font-mono, input[type="number"], #workout-elapsed-time, #workout-rest-display, #workout-rest-countdown, .apex-num {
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

      /* Background Surface Textures */
      body.bg-radial {
        background-color: var(--bg-main) !important;
        background-image:
          radial-gradient(circle at 20% -10%, color-mix(in srgb, var(--accent-primary, #38bdf8) 17%, transparent) 0%, transparent 52%),
          radial-gradient(circle at 88% 108%, color-mix(in srgb, var(--accent-secondary, #a855f7) 14%, transparent) 0%, transparent 50%) !important;
        background-attachment: fixed !important;
      }
      body.bg-dots {
        background-color: var(--bg-main) !important;
        background-image: radial-gradient(color-mix(in srgb, var(--accent-primary, #38bdf8) 18%, rgba(255, 255, 255, 0.09)) 1px, transparent 1px) !important;
        background-size: 20px 20px !important;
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
          ? core.getUnifiedE1RM(w, r, rpe, exName, h.date)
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
          ? core.getUnifiedE1RM(w, r, rpe, exName, sessionDateKey)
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
      const eqLoad = roundLoad(snap.e1 * (targetPct / 100));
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
function renderBottomNav() {
  const cur = state.screen;
  const isWkActive = state.activeWorkout && state.activeWorkout.length > 0;
  const targetWorkoutScreen = isWkActive ? 'logger' : 'staging';

  const navItems = [
    {
      id: 'calendar',
      label: 'Home',
      action: "appActions.navigate('calendar', event)",
      active: cur === 'calendar',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>`
    },
    {
      id: 'workout',
      label: isWkActive ? 'Active' : 'Stage',
      action: `appActions.navigate('${targetWorkoutScreen}', event)`,
      active: cur === 'logger' || cur === 'staging',
      badge: isWkActive,
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M5 8v8"/><path d="M7 6v12"/><path d="M9 5v14"/><path d="M15 5v14"/><path d="M17 6v12"/><path d="M19 8v8"/></svg>`
    },
    {
      id: 'builder',
      label: 'Protocols',
      action: "appActions.navigate('programming_builder', event)",
      active: cur === 'programming_builder',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`
    },
    {
      id: 'analytics',
      label: 'Analytics',
      action: "appActions.navigate('analytics', event)",
      active: cur === 'analytics',
      icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="20" x2="6" y2="16"></line><line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line></svg>`
    },
    {
        id: 'nutrition',
        label: 'Nutrition',
        action: "appActions.navigate('nutrition', event)",
        active: cur === 'nutrition',
        icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`
      },
      {
        id: 'coach',
        label: 'Coach',
        action: "appActions.toggleCoachDrawer(event)",
        active: !!state.coachDrawerOpen,
        badge: !!(typeof window.getApexCoachConfig === 'function' && window.getApexCoachConfig().apiKey),
        icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>`
      }
    ];

  return `
    <nav class="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-sub px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex justify-around items-center max-w-lg mx-auto shadow-2xl md:hidden">
      ${navItems.map(item => `
        <button type="button" onclick="${item.action}" class="flex-1 flex flex-col items-center justify-center space-y-1 relative tactile transition ${item.active ? 'text-accent font-bold' : 'text-slate-400 hover:text-slate-200'}">
          <div class="relative">
            ${item.icon}
            ${item.badge ? `<span class="absolute -top-1 -right-1.5 w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span><span class="absolute -top-1 -right-1.5 w-2 h-2 bg-emerald-500 rounded-full"></span>` : ''}
          </div>
          <span class="text-[9px] font-mono tracking-tight">${item.label}</span>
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

  // Shared View Helpers Export for views-manage.js & views-insights.js
  window.apexViewHelpers = {
    ic,
    dateKeyToEpoch,
    getTimeframeCutoff,
    getEverUsedLiftVariants,
    parseVariantKey,
    getCalendarWeekBounds,
    getCalendarMicrocycleVolume,
    renderRichChartSvg,
    renderMuscleBodyMapSvg,
    defaultPhaseRepMatrix,
    exerciseMuscleMap
  };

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

  window.render = function() {
    try {
      const app = document.getElementById('app');
      if (!app) return;

      const validScreens = [
        'calendar', 'logger', 'staging', 'checkin', 'blocks', 'resources', 
        'profile', 'history_review', 'settings', 'about', 'library', 'splits', 
        'analytics', 'programming_builder', 'prs', 'guide', 'nutrition'
      ];
      if (!validScreens.includes(state.screen)) {
        state.screen = 'calendar';
      }

      const prevMain = app.querySelector('main');
      if (prevMain && state.screen) {
        state.screenScrolls[state.screen] = prevMain.scrollTop;
      }

      applyGlobalThemeAndFont();
      
      // Real-time position for app header bar
      const currentRealTimePos = getMesocyclePosition(new Date());
      const isWorkoutActive = state.activeWorkout && state.activeWorkout.length > 0;

      let syncBtnContent = state.user 
        ? (state.syncStatus === 'synced' ? `${ic('cloud','w-3.5 h-3.5 text-emerald-400')} <span class="text-emerald-400 font-bold">Synced</span>` : (state.syncStatus === 'syncing' ? `${ic('cloud','w-3.5 h-3.5 text-accent animate-pulse')} <span class="text-accent">Syncing...</span>` : `${ic('cloud','w-3.5 h-3.5 text-red-400')} <span class="text-red-400">Sync Err</span>`))
        : `${ic('cloud','w-3.5 h-3.5 text-slate-300')} <span class="text-slate-200 font-bold">Cloud Sync</span>`;

      let html = `
        <header class="flex justify-between items-center pb-2.5 border-b border-sub relative shrink-0 gap-2">
          <!-- Left: Logo & Mobile Hamburger -->
          <div class="flex items-center space-x-2 min-w-0 flex-1 md:flex-initial">
            <button type="button" onclick="appActions.toggleDrawer(event)" class="p-1.5 rounded-xl bg-card-sub border border-sub text-slate-300 hover:text-white flex flex-col justify-center items-center space-y-1 w-8 h-8 tactile shadow-sm shrink-0">
              <span class="w-4 h-0.5 bg-slate-300 rounded"></span>
              <span class="w-4 h-0.5 bg-slate-300 rounded"></span>
              <span class="w-4 h-0.5 bg-slate-300 rounded"></span>
            </button>
            <div class="flex items-center space-x-1.5 cursor-pointer shrink-0" onclick="appActions.navigate('calendar', event)">
              <span class="font-black tracking-wider text-base text-white font-mono">APEX</span>
              <span class="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-input border border-accent-secondary text-accent-secondary font-bold">PRO</span>
            </div>
            <button type="button" onclick="appActions.navigate('blocks', event)" class="text-[10px] font-mono bg-card-sub px-2 py-1 rounded-lg border border-sub text-slate-300 truncate min-w-0 max-w-[135px] sm:max-w-[180px] tactile">
              ${currentRealTimePos.phase} (W${currentRealTimePos.week}${currentRealTimePos.block?.openEnded ? ' • ES' : '/' + currentRealTimePos.block.weeks})
            </button>
          </div>

          <!-- Center: Desktop Navigation Bar (Visible on Laptop >= 768px) -->
          <nav class="hidden md:flex items-center space-x-1 font-mono text-xs flex-wrap justify-center">
            ${[
              { id: 'calendar', label: 'Home' },
              { id: isWorkoutActive ? 'logger' : 'staging', label: isWorkoutActive ? 'Active Workout' : 'Stage' },
              { id: 'programming_builder', label: 'Protocols' },
              { id: 'splits', label: 'Splits' },
              { id: 'blocks', label: 'Blocks' },
              { id: 'nutrition', label: 'Nutrition' },
              { id: 'analytics', label: 'Analytics' },
              { id: 'guide', label: 'System' },
              { id: 'settings', label: 'Settings' }
            ].map(tab => {
              const isActive = (tab.id === 'logger' || tab.id === 'staging') 
                ? (state.screen === 'logger' || state.screen === 'staging') 
                : (state.screen === tab.id);
              return `
                <button type="button" 
                  onclick="appActions.navigate('${tab.id}', event)" 
                  class="px-2.5 py-1 rounded-xl font-bold transition tactile ${isActive ? 'bg-accent/20 text-accent border border-accent/40 shadow-sm' : 'text-slate-400 hover:text-white hover:bg-input border border-transparent'}">
                  ${tab.label}
                </button>
              `;
            }).join('')}
          </nav>

          <!-- Right: Sync Status -->
          <div class="flex items-center space-x-2 font-mono text-xs shrink-0">
            <button type="button" id="cloud-sync-btn" onclick="appActions.openAuthModal()" class="px-2.5 py-1 bg-card-sub border border-sub hover:border-blue-600 rounded-xl text-[11px] font-semibold text-slate-300 flex items-center space-x-1 tactile shadow-sm">
              ${syncBtnContent}
            </button>
          </div>
        </header>

        ${(state.pwaUpdateReady && !state.pwaUpdateDismissed) ? `
          <div class="bg-emerald-950/80 border border-emerald-500/60 px-3 py-2 rounded-2xl flex items-center justify-between gap-2 text-xs font-mono shadow-lg shrink-0">
            <div class="flex items-center space-x-2 min-w-0">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0"></span>
              <span class="text-emerald-200 font-bold truncate">New APEX update ready</span>
            </div>
            <div class="flex items-center space-x-1.5 shrink-0">
              <button type="button" onclick="appActions.applyPwaUpdate()" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-[10px] shadow tactile">
                Reload Update
              </button>
              <button type="button" onclick="appActions.dismissPwaUpdateBanner()" class="px-1.5 py-1 text-slate-400 hover:text-white text-[10px] tactile">✕</button>
            </div>
          </div>
        ` : ''}

        ${(isWorkoutActive && state.screen !== 'logger') ? `
          <div class="bg-gradient-to-r from-blue-950/80 to-indigo-950/80 border border-blue-600/60 p-2.5 rounded-2xl flex justify-between items-center text-xs font-mono shadow-xl backdrop-blur-md shrink-0">
            <div class="flex items-center space-x-2.5">
              ${ic('dumbbell','w-4 h-4 text-accent')}
              <div>
                <span class="font-bold text-white">Active Session in Progress</span>
                <div class="text-[10px] text-blue-300">Started: ${state.activeWorkoutDateKey || 'Current'} • ${state.activeWorkout.length} Movements Active</div>
              </div>
            </div>
            <div class="flex items-center space-x-1.5">
              <button type="button" onclick="appActions.navigate('logger', event)" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-white text-[11px] shadow tactile">
                Resume &rarr;
              </button>
              <button type="button" onclick="appActions.forceClearActiveWorkout(event)" title="Clear stuck session" class="px-2.5 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-700 text-red-300 rounded-xl font-bold text-[11px] tactile">
                Clear ✕
              </button>
            </div>
          </div>
        ` : ''}

        ${state.drawerOpen ? `
          <div class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex" onclick="appActions.toggleDrawer(event)">
            <div class="w-64 bg-card border-r border-sub h-full p-4 flex flex-col justify-between shadow-2xl space-y-4" onclick="event.stopPropagation()">
              <div class="space-y-4">
                <div class="flex justify-between items-center pb-2 border-b border-sub">
                  <span class="font-black tracking-wider text-white font-mono">APEX PRO</span>
                  <button type="button" onclick="appActions.toggleDrawer(event)" class="text-slate-400 hover:text-white text-base">✕</button>
                </div>
                <nav class="space-y-1 font-mono text-xs overflow-y-auto max-h-[70vh] pr-0.5">
                  <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider px-1 pt-1">Training</div>
                  <button type="button" onclick="appActions.navigate('calendar', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'calendar' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg></span><span>Schedule</span>
                  </button>
                  <button type="button" onclick="appActions.toggleCoachDrawer(event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center gap-2.5 transition ${state.coachDrawerOpen ? 'bg-accent text-white font-bold' : 'bg-card text-slate-200 hover:bg-card-sub'}">
                    <span class="w-4 h-4 shrink-0 inline-flex items-center justify-center ${state.coachDrawerOpen ? 'text-white' : 'text-accent'}">✦</span><span>AI Performance Coach</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('nutrition', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'nutrition' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg></span><span>Nutrition & Macros</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('analytics', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'analytics' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg></span><span>Performance Analytics</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('prs', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'prs' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:text-white hover:bg-slate-800 font-semibold'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></span><span>Personal Records</span>
                  </button>

                  <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider px-1 pt-2">Program Design</div>
                  <button type="button" onclick="appActions.navigate('blocks', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'blocks' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 10 5-10 5-10-5Z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/></svg></span><span>Training Blocks</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('splits', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'splits' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg></span><span>Weekly Splits</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('programming_builder', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'programming_builder' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:text-white hover:bg-slate-800 font-semibold'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span><span>Progression Protocols</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('library', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'library' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg></span><span>Program Templates</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('resources', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'resources' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg></span><span>Exercise Catalog</span>
                  </button>

                  <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider px-1 pt-2">Account & Preferences</div>
                  <button type="button" onclick="appActions.navigate('profile', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'profile' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg></span><span>Athlete Profile</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('settings', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${state.screen === 'settings' ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:bg-slate-800'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg></span><span>Preferences</span>
                  </button>
                  <button type="button" onclick="appActions.navigate('guide', event)" class="w-full text-left p-2.5 rounded-xl border border-sub flex items-center space-x-2.5 tactile ${(state.screen === 'guide' || state.screen === 'about') ? 'bg-blue-600 text-white font-bold' : 'bg-card-sub text-slate-300 hover:text-white hover:bg-slate-800 font-semibold'}">
                    <span><svg class="w-4 h-4 shrink-0 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="16" y2="12"/><line x1="12" x2="12.01" y1="8" y2="8"/></svg></span><span>System &amp; Guide</span>
                  </button>
                </nav>
              </div>

              <div class="space-y-2 border-t border-sub pt-3 font-mono text-xs">
                <button type="button" onclick="appActions.promptInstallApp()" class="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl text-white font-bold flex items-center justify-center space-x-2 shadow-lg tactile">
                  ${ic('download','w-3.5 h-3.5')}<span>Install Standalone App</span>
                </button>
                <div class="text-[10px] text-slate-500 text-center">
                  <div>APEX Engine ${window.apexCore?.APP_VERSION || ''}</div>
                  <div class="text-slate-400 mt-0.5 truncate">${state.user ? 'User: ' + state.user.email : 'Offline Local Mode'}</div>
                </div>
              </div>
            </div>
          </div>
        ` : ''}
      `;


      // 1. CALENDAR SCREEN
      if (state.screen === 'calendar') {
        const firstDay = new Date(state.year, state.month, 1).getDay();
        const daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
        const prevDays = new Date(state.year, state.month, 0).getDate();

        // Today's Quick-Launch Telemetry
        const todayKey = core.getTodayDateString ? core.getTodayDateString() : formatIsoDate(core.TODAY_YEAR, core.TODAY_MONTH, core.TODAY_DATE);
        const todayLog = state.dayLogs?.[todayKey] || {};
        const todayDow = new Date(core.TODAY_YEAR, core.TODAY_MONTH, core.TODAY_DATE).getDay();
        const todaySplit = state.weekdaySplit?.[todayDow] || 'Rest & Recovery';
        const todayHasBw = (todayLog.weight !== undefined && todayLog.weight !== null && todayLog.weight !== '');
        const todayReady = todayLog.recovery?.score || null;
        const todayDone = Boolean(todayLog.workout?.done);
        const isTodayActive = Boolean(isWorkoutActive && state.activeWorkoutDateKey === todayKey);

        // Build Calendar Cells + Per-Week Rollup Aggregates
        const calendarSlots = [];
        for (let i = firstDay - 1; i >= 0; i--) {
          calendarSlots.push({ pad: true, dayNum: prevDays - i });
        }
        for (let d = 1; d <= daysInMonth; d++) {
          calendarSlots.push({ pad: false, dayNum: d, key: formatIsoDate(state.year, state.month, d) });
        }
        const rem = (7 - (calendarSlots.length % 7)) % 7;
        for (let n = 1; n <= rem; n++) {
          calendarSlots.push({ pad: true, dayNum: n });
        }

        const weekSummaries = [];
        let cellsHtml = '';

        for (let wIdx = 0; wIdx < calendarSlots.length; wIdx += 7) {
          const slice = calendarSlots.slice(wIdx, wIdx + 7);
          let wkSessions = 0;
          let wkAu = 0;
          const wkReady = [];
          const wkBw = [];
          let firstDayInMonth = null;
          let lastDayInMonth = null;

          slice.forEach(slot => {
            if (slot.pad) {
              cellsHtml += `<div class="min-h-[58px] sm:min-h-[64px] md:min-h-[85px] rounded-xl p-1 flex flex-col justify-between bg-card-sub/20 opacity-20 border border-sub"><span class="text-[10px] font-mono text-slate-500">${slot.dayNum}</span></div>`;
              return;
            }
            const d = slot.dayNum;
            const k = slot.key;
            if (firstDayInMonth === null) firstDayInMonth = d;
            lastDayInMonth = d;

            const log = state.dayLogs?.[k];
            if (log?.workout?.done) {
              wkSessions += 1;
              wkAu += Math.round((Number(log.workout.dur) || 45) * roundRpe(log.workout.srpe || 7.5));
            }
            if (log?.recovery?.score) wkReady.push(Number(log.recovery.score));
            if (log?.weight && Number(log.weight) > 0) wkBw.push(Number(log.weight));

            const isSelected = state.selectedDay === d;
            const isToday = (d === core.TODAY_DATE && state.month === core.TODAY_MONTH && state.year === core.TODAY_YEAR);
            const hasSavedStaged = state.savedStaged && state.savedStaged[k] && state.savedStaged[k].length > 0;
            const hasWorkoutEntry = Boolean(log?.workout?.done || hasSavedStaged || (isWorkoutActive && state.activeWorkoutDateKey === k));

            let badges = '';
            const badgeItems = [];
            if (log?.weight !== undefined && log?.weight !== null && log?.weight !== '') {
              badgeItems.push(`
                <span class="w-4 h-4 sm:w-5 sm:h-5 rounded bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400 shrink-0" title="Bodyweight: ${log.weight}">
                  <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <rect x="3" y="3" width="18" height="18" rx="4" />
                    <rect x="8" y="6" width="8" height="3" rx="1" fill="currentColor" />
                  </svg>
                </span>
              `);
            }
            if (log?.recovery?.score) {
              badgeItems.push(`
                <span class="w-4 h-4 sm:w-5 sm:h-5 rounded bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400 shrink-0" title="Readiness: ${log.recovery.score}%">
                  <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                  </svg>
                </span>
              `);
            }
            if (hasWorkoutEntry) {
              badgeItems.push(`
                <span class="w-4 h-4 sm:w-5 sm:h-5 rounded flex items-center justify-center shrink-0 shadow-sm" style="background-image: var(--accent-gradient); color: var(--accent-on-primary, #000000);" title="Workout Session">
                  <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M2 12h20M6 8v8M18 8v8M4 10v4M20 10v4"/>
                  </svg>
                </span>
              `);
            }
            if (log?.nutrition?.totals?.kcal > 0) {
              badgeItems.push(`
                <span class="w-4 h-4 sm:w-5 sm:h-5 rounded bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400 shrink-0" title="Nutrition: ${log.nutrition.totals.kcal} kcal (${log.nutrition.totals.p || 0}g P)">
                  <svg class="w-2.5 h-2.5 sm:w-3 sm:h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
                  </svg>
                </span>
              `);
            }

            if (badgeItems.length > 0) {
              const gridCols = badgeItems.length === 1 ? 'grid-cols-1' : 'grid-cols-2';
              badges = `
                <div class="grid ${gridCols} gap-0.5 place-items-center mx-auto my-auto">
                  ${badgeItems.join('')}
                </div>
              `;
            }

            let stripColor = '';
            let stripTip = '';
            if (log?.workout?.done) {
              const dayAu = Math.round((Number(log.workout.dur) || 45) * roundRpe(log.workout.srpe || 7.5));
              stripTip = `Foster Load: ${dayAu} AU`;
              if (dayAu >= 450) stripColor = 'bg-rose-500';
              else if (dayAu >= 320) stripColor = 'bg-orange-400';
              else if (dayAu >= 200) stripColor = 'bg-accent';
              else stripColor = 'bg-emerald-400';
            } else if (log?.recovery?.score) {
              const sc = Number(log.recovery.score);
              stripTip = `Readiness: ${sc}%`;
              if (sc >= 80) stripColor = 'bg-emerald-500/75';
              else if (sc >= 65) stripColor = 'bg-blue-400/70';
              else if (sc >= 50) stripColor = 'bg-amber-400/70';
              else stripColor = 'bg-rose-500/75';
            }

            cellsHtml += `
            <div onclick="appActions.selectDate(${d})" class="relative overflow-hidden min-h-[58px] sm:min-h-[64px] md:min-h-[85px] rounded-xl p-1 sm:p-1.5 flex flex-col justify-between cursor-pointer transition bg-card-sub hover:border-blue-400 tactile ${isSelected ? 'ring-2 ring-blue-500 shadow-accent' : (isToday ? 'border-2 border-accent shadow-sm' : 'border border-sub')}">
              <div class="flex justify-between items-center w-full">
                <span class="text-xs md:text-sm font-mono font-bold ${isToday ? 'text-accent font-black' : 'text-slate-300'}">${d}</span>
                ${isToday ? `<span class="w-1.5 h-1.5 rounded-full bg-accent animate-ping"></span>` : ''}
              </div>
              <div class="flex flex-row items-center justify-center gap-0.5 sm:gap-1 py-1 overflow-hidden">${badges}</div>
              ${stripColor ? `<div class="absolute bottom-0 left-0 right-0 h-[3px] ${stripColor}" title="${stripTip}"></div>` : ''}
            </div>
          `;
          });

          if (wkSessions > 0 || wkReady.length > 0 || wkBw.length > 0) {
            const avgRdy = wkReady.length ? Math.round(wkReady.reduce((a, b) => a + b, 0) / wkReady.length) : null;
            const avgBw = wkBw.length ? (Math.round((wkBw.reduce((a, b) => a + b, 0) / wkBw.length) * 10) / 10) : null;
            const isCurrentWk = (state.year === core.TODAY_YEAR && state.month === core.TODAY_MONTH && core.TODAY_DATE >= firstDayInMonth && core.TODAY_DATE <= lastDayInMonth);
            weekSummaries.push({
              wkNum: Math.floor(wIdx / 7) + 1,
              range: `${monthNames[state.month].slice(0, 3)} ${firstDayInMonth}–${lastDayInMonth}`,
              sessions: wkSessions,
              au: wkAu,
              avgRdy,
              avgBw,
              isCurrentWk
            });
          }
        }

        const fatigueBannerHtml = renderSystemicFatigueBanner();

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-2.5 w-full px-0 sm:px-1" onclick="appActions.closeCardMenu()">
            <!-- Today's Quick-Launch Bar -->
            <div class="bg-card-sub/90 p-2.5 sm:p-3 rounded-2xl border border-sub flex flex-wrap items-center justify-between gap-2 font-mono text-xs shadow-md">
              <button type="button" onclick="state.year=${core.TODAY_YEAR}; state.month=${core.TODAY_MONTH}; state.selectedDay=${core.TODAY_DATE}; appActions.navigate('checkin', event)" title="${todayReady ? `Today's Readiness: ${todayReady}%` : 'Tap to log Readiness'}" class="shrink-0 tactile">
                ${renderRadialRingSvg(
                  todayReady || 0,
                  38,
                  3.5,
                  todayReady ? `${todayReady}%` : '—',
                  todayReady ? (todayReady >= 80 ? '#10b981' : (todayReady >= 65 ? '#38bdf8' : (todayReady >= 50 ? '#f59e0b' : '#f43f5e'))) : 'rgba(148,163,184,0.35)'
                )}
              </button>
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="text-[9px] uppercase font-bold text-accent tracking-wider">Today • ${monthNames[core.TODAY_MONTH].slice(0, 3)} ${core.TODAY_DATE}</span>
                  <span class="text-xs font-black text-white truncate">${todaySplit}</span>
                </div>
                <div class="flex flex-wrap items-center gap-1.5 text-[9.5px]">
                  <button type="button" onclick="appActions.selectDate(${core.TODAY_DATE})" class="px-1.5 py-0.5 rounded-md border tactile ${todayHasBw ? 'bg-teal-950/50 border-teal-700/60 text-teal-300 font-bold' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                    ${todayHasBw ? `BW ${todayLog.weight}lb` : '+ Weigh-In'}
                  </button>
                  <button type="button" onclick="state.year=${core.TODAY_YEAR}; state.month=${core.TODAY_MONTH}; state.selectedDay=${core.TODAY_DATE}; appActions.navigate('checkin', event)" class="px-1.5 py-0.5 rounded-md border tactile ${todayReady ? 'bg-pink-950/50 border-pink-700/60 text-pink-300 font-bold' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                    ${todayReady ? `Ready ${todayReady}%` : '+ Readiness'}
                  </button>
                  <button type="button" onclick="appActions.openQuickJump()" class="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-input border border-sub text-slate-400 hover:text-white text-[9px] tactile" title="Quick Jump Palette">
                    Ctrl+K
                  </button>
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${isTodayActive ? `
                  <button type="button" onclick="appActions.quickLaunchToday('plan')" class="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[11px] shadow tactile">
                    Resume Active &rarr;
                  </button>
                ` : (todayDone ? `
                  <button type="button" onclick="appActions.quickLaunchToday('review')" class="px-3 py-2 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-600/70 text-emerald-300 rounded-xl font-bold text-[11px] tactile">
                    ✓ Review Today
                  </button>
                ` : `
                  <button type="button" onclick="appActions.quickLaunchToday('plan')" class="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[11px] shadow tactile">
                    Stage Today &rarr;
                  </button>
                `)}
              </div>
            </div>

            ${fatigueBannerHtml}

            <div class="w-full bg-card-sub/40 p-2 sm:p-3.5 rounded-2xl sm:rounded-3xl border border-sub space-y-2.5 backdrop-blur-md">
              <div class="flex justify-between items-center px-1 sm:px-2 py-0.5">
                <button type="button" onclick="appActions.changeMonth(-1)" class="w-8 h-8 rounded-xl bg-card-sub border border-sub flex items-center justify-center text-xs text-slate-300 hover:text-white tactile">&lsaquo;</button>
                <div class="flex items-center space-x-2">
                  <h1 class="text-base md:text-lg font-black text-white font-mono">${monthNames[state.month]} ${state.year}</h1>
                  <button type="button" onclick="appActions.jumpToToday()" class="text-[10px] font-mono bg-blue-600/30 text-blue-400 border border-blue-800 px-2 py-0.5 rounded-lg hover:bg-blue-600 hover:text-white tactile">
                    Today
                  </button>
                </div>
                <button type="button" onclick="appActions.changeMonth(1)" class="w-8 h-8 rounded-xl bg-card-sub border border-sub flex items-center justify-center text-xs text-slate-300 hover:text-white tactile">&rsaquo;</button>
              </div>
              <div class="grid grid-cols-7 gap-1 text-center text-xs font-mono text-slate-400 py-1 font-bold">
                <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
              </div>
              <div class="grid grid-cols-7 gap-1 sm:gap-1.5 w-full">${cellsHtml}</div>
              
              <div class="pt-2 border-t border-sub/50 flex flex-wrap gap-3 text-[10px] font-mono text-slate-400 justify-center">
                <div class="flex items-center gap-1.5">
            <span class="w-4 h-4 rounded-md bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400">
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <rect x="8" y="6" width="8" height="3" rx="1" fill="currentColor" />
              </svg>
            </span>
            <span>Bodyweight</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-4 h-4 rounded-md bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400">
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </span>
            <span>Readiness</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-4 h-4 rounded-md flex items-center justify-center shadow-sm" style="background-image: var(--accent-gradient); color: var(--accent-on-primary, #000000);">
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 12h20M6 8v8M18 8v8M4 10v4M20 10v4"/>
              </svg>
            </span>
            <span>Workout</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="w-4 h-4 rounded-md bg-slate-800/95 border border-slate-700/80 flex items-center justify-center text-slate-400">
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
              </svg>
            </span>
            <span>Nutrition</span>
          </div>
              </div>
            </div>

            <!-- Weekly Rollup Strip -->
            ${weekSummaries.length ? `
              <div class="bg-card-sub/60 p-3 rounded-2xl border border-sub space-y-1.5 font-mono text-[10px]">
                <div class="flex justify-between items-center text-[9px] text-accent font-bold uppercase tracking-wider px-0.5">
                  <span>Weekly Rollups (${monthNames[state.month]})</span>
                  <span class="text-slate-400 font-normal">Sessions • Load • Ready • BW</span>
                </div>
                <div class="space-y-1">
                  ${weekSummaries.map(ws => `
                    <div class="bg-input/80 px-2.5 py-1.5 rounded-xl border ${ws.isCurrentWk ? 'border-accent/50' : 'border-sub/70'} flex flex-wrap items-center justify-between gap-2">
                      <div class="flex items-center space-x-1.5">
                        <span class="text-[9px] font-bold ${ws.isCurrentWk ? 'text-accent' : 'text-slate-400'}">W${ws.wkNum}</span>
                        <span class="text-white font-bold">${ws.range}</span>
                      </div>
                      <div class="flex items-center space-x-2.5 text-[9.5px]">
                        <span class="text-slate-200 font-bold">${ws.sessions} <span class="text-slate-500 font-normal">sess</span></span>
                        <span class="text-pink-300 font-bold">${ws.au > 0 ? ws.au + ' AU' : '—'}</span>
                        <span class="text-emerald-300 font-bold">${ws.avgRdy !== null ? ws.avgRdy + '%' : '—'}</span>
                        <span class="text-teal-300 font-bold">${ws.avgBw !== null ? ws.avgBw.toFixed(1) + 'lb' : '—'}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </main>
        `;
      }

      // 3. ACTIVE LOGGER SCREEN
      else if (state.screen === 'logger') {
        const exercisesHtml = (state.activeWorkout || []).map((ex, exIdx) => {
          const meta = core.getExMeta ? core.getExMeta(ex.exercise) : { w: true, r: true, t: false, rpe: true };
          const isCollapsed = state.collapsedCards[exIdx];
          const cleanMods = sanitizeModifiers(ex.modifiers);
          const variantKey = core.getVariantKey ? core.getVariantKey(ex.exercise, cleanMods) : ex.exercise;
          const prEvent = state.sessionPRs[variantKey];
          const rmPrEvent = state.sessionRepMaxPRs?.[variantKey] || null;
          const sessionDateKey = state.isEditingHistorical ? state.historicalDateKey : (state.activeWorkoutDateKey || getCurKey());
          const prevLiftHist = (typeof getLiftHistory === 'function')
            ? getLiftHistory(ex.exercise, true, cleanMods).filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey))
            : [];
          const prevJointScore = (prevLiftHist && prevLiftHist.length && Number(prevLiftHist[0]?.jointDiscomfort) >= 2)
            ? Number(prevLiftHist[0].jointDiscomfort)
            : 0;

          // Inline Last Session Reference (strictly tied to selected modifiers)
          const lastRefSession = prevLiftHist.find(h => Array.isArray(h.sets) && h.sets.some(st => st && st.done)) || null;
          let lastSessionRefStr = '';
          let lastRefShortDate = '';
          let lastRefSetBits = [];
          let lastRefHasWeights = false;
          if (lastRefSession && Array.isArray(lastRefSession.sets)) {
            const lastDoneSets = lastRefSession.sets.filter(st => st && st.done);
            if (lastDoneSets.length) {
              lastRefShortDate = (lastRefSession.date || '').slice(5).replace('-', '/');
              lastRefSetBits = lastDoneSets.map(st => {
                const lw = Number(st.actualWeight) || 0;
                const lr = Number(st.actualReps) || 0;
                const lt = meta.t ? (Number(st.actualTime) || 0) : 0;
                const lrpe = st.actualRpe ? `@${roundRpe(st.actualRpe).toFixed(1)}` : '';
                if (lw > 0) lastRefHasWeights = true;
                if (lt > 0 && !lr) return `${lw > 0 ? lw + '×' : ''}${fmtTime(lt)}${lrpe}`;
                if (lw > 0) return `${lw}×${lr}${lrpe}`;
                return `${lr}r${lrpe}`;
              });
              lastSessionRefStr = `Last (${lastRefShortDate}): ${lastRefSetBits.slice(0, 3).join(', ')}${lastRefSetBits.length > 3 ? ` +${lastRefSetBits.length - 3}` : ''}`;
            }
          }
          const isLastRefExpanded = Boolean(state.expandedLastRef && state.expandedLastRef[exIdx]);
          const hasOpenSetsForCopy = (ex.sets || []).some(st => st && !st.done);

          // Stale Anchor / Detraining Guard (21+ days since last logged)
          let staleDays = 0;
          if (lastRefSession && lastRefSession.date && meta.w && !ex.staleGuardDismissed) {
            const lastEp = dateKeyToEpoch(lastRefSession.date);
            if (lastEp > 0) {
              staleDays = Math.floor((Date.now() - lastEp) / 86400000);
            }
          }
          const isStaleAnchor = staleDays >= 21;

          // Superset / Giant Set Position Badge (A1, A2, B1, B2)
          let supersetBadge = '';
          let supersetRailCls = '';
          if (ex.supersetGroup) {
            const grpMembers = (state.activeWorkout || [])
              .map((item, idx) => (item && item.supersetGroup === ex.supersetGroup ? idx : -1))
              .filter(idx => idx >= 0);
            const grpPos = grpMembers.indexOf(exIdx);
            if (grpMembers.length >= 2 && grpPos >= 0) {
              supersetBadge = `${ex.supersetGroup}${grpPos + 1}`;
              const isAlt = (ex.supersetGroup.charCodeAt(0) % 2 === 0);
              supersetRailCls = isAlt ? 'border-l-4 border-l-purple-500' : 'border-l-4 border-l-accent';
            }
          }
          const isBfrCard = (ex.scheme === 'BFR Occlusion (30-15-15-15)');
          const isEmomCard = (ex.scheme === 'EMOM / E2MOM Interval');

          const exBpObj = state.schemeBlueprints?.[ex.scheme] || DEFAULT_SCHEME_BLUEPRINTS?.[ex.scheme] || {};
          const isDensity = (ex.scheme === 'Density Block' || exBpObj.pattern === 'density_block');
          const isDensityRunning = ex.densityRunning;
          const isTimedCard = Boolean(meta.t && !isDensity);
          const liveTotalTimeSec = meta.t ? (ex.sets || []).reduce((sum, s) => sum + (s && (s.done || Number(s.actualTime) > 0) ? (Number(s.actualTime) || 0) : 0), 0) : 0;

          const completedSets = (ex.sets || []).filter(s => s && s.done);
          const liveReps = completedSets.reduce((sum, s) => sum + (Number(s.actualReps) || 0), 0);

          let livePeakE1 = 0;
          let liveLastE1 = 0;
         completedSets.forEach(s => {
  const rawW = Number(s.actualWeight) || 0;
  if (s.actualReps && s.actualRpe) {
    const cleanRpe = roundRpe(s.actualRpe);
    const c = getUnifiedE1RM(rawW, s.actualReps, cleanRpe, ex.exercise, sessionDateKey);
    if (c > 0) {
      if (c > livePeakE1) livePeakE1 = c;
      liveLastE1 = c;
    }
  }
});
          const liveFatiguePct = (livePeakE1 > 0 && liveLastE1 > 0)
            ? Math.max(0, Math.round(((livePeakE1 - liveLastE1) / livePeakE1) * 100))
            : 0;

          const nextOpenSet = (ex.sets || []).find(s => s && !s.done) || (ex.sets || [])[0] || {};
          const nextOpenReps = Number(nextOpenSet.actualReps) || parseInt(String(nextOpenSet.targetReps || '').split('-')[0], 10) || 0;
          const ghostPacer = (meta.t || (meta.w && meta.r))
            ? computeDualGhostPacer(ex.exercise, cleanMods, nextOpenSet.actualWeight || nextOpenSet.targetLoad || 0, nextOpenSet.targetRpe || 8.5, livePeakE1, nextOpenReps, completedSets, sessionDateKey)
            : null;

          const firstOpenIdx = (ex.sets || []).findIndex(x => x && !x.done);
          const setRows = (ex.sets || []).map((s, sIdx) => {
         const isLapActive = s.lapRunning;
         const isNextSpotlight = (!s.done && sIdx === firstOpenIdx);
const targetRpenum = roundRpe(s.targetRpe);
const displayTargetRpe = targetRpenum <= 5.5 ? '&lt;6.0' : targetRpenum.toFixed(1);
const actualRpenum = (s.actualRpe !== undefined && s.actualRpe !== null && s.actualRpe !== '') ? Number(s.actualRpe) : 0;
const targetRpeTone = getRpeToneClass(targetRpenum);
const actualRpeTone = getRpeToneClass(actualRpenum > 0 ? actualRpenum : targetRpenum);

          const rawLabel = String(s.label || '').trim();
          const isGroundingLabel = /🔥|grounding|calibration/i.test(rawLabel);
          const cleanCustomLabel = rawLabel.replace(/🔥\s*/g, '').trim();
          const rowStateCls = s.done
            ? 'bg-emerald-950/20 border-emerald-600/40 opacity-75 hover:opacity-100'
            : (isNextSpotlight
                ? 'bg-accent/10 border-accent/60 border-l-4 border-l-accent shadow-sm'
                : 'bg-input border-sub');

            return `
              <div id="set-row-${exIdx}-${sIdx}" class="px-2 py-1.5 rounded-xl border transition-all ${rowStateCls}">
                <div class="grid grid-cols-[44px_minmax(0,1fr)_136px_38px] sm:grid-cols-[50px_minmax(0,1fr)_172px_46px] gap-1.5 items-center">
                  
                  <!-- Col 1: Delete & Tight Compact Set Pill -->
                  <div class="flex items-center gap-1 min-w-0">
                    <button type="button" onclick="appActions.deleteSet(${exIdx},${sIdx})" class="w-3.5 text-[10px] text-slate-500 hover:text-rose-400 flex items-center justify-center shrink-0" title="Remove Set">✕</button>
                    <span title="${cleanCustomLabel || `Set ${sIdx + 1}`}" class="w-6 sm:w-7 h-7 rounded-md bg-card-sub border ${(isGroundingLabel || isNextSpotlight) ? 'border-accent/70 text-accent' : 'border-sub text-slate-300'} font-mono text-[10px] font-bold flex items-center justify-center shrink-0">S${sIdx + 1}</span>
                  </div>

                  <!-- Col 2: Target Prescription (Tap to Edit Inline) -->
                  <button type="button" onclick="appActions.toggleTargetEdit(${exIdx}, ${sIdx}, event)" title="Tap to edit target" class="min-w-0 flex items-center justify-start text-left font-mono leading-tight group cursor-pointer focus:outline-none">
                    <span class="inline-flex flex-wrap items-baseline gap-x-1 max-w-full border-b border-dotted border-slate-500/60 group-hover:border-accent pb-0.5">
                      <span class="text-[10px] sm:text-xs font-bold text-slate-200 group-hover:text-accent whitespace-nowrap">
                        ${(s.targetLoad !== undefined && s.targetLoad !== null && s.targetLoad !== '' && Number(s.targetLoad) > 0) ? s.targetLoad + 'x' : ''}${s.targetReps || ''}${meta.r ? 'r' : ''}
                      </span>
                      <span class="text-[9.5px] sm:text-[10.5px] font-bold ${targetRpeTone} group-hover:text-white whitespace-nowrap">@${displayTargetRpe}</span>
                    </span>
                  </button>

                  <!-- Col 3: Actual Inputs (Lbs, Reps, RPE) -->
                  <div class="grid grid-cols-[1.15fr_0.85fr_1fr] gap-1 items-center">
                    ${meta.w ? `
                      <input type="number" step="2.5" inputmode="decimal" placeholder="lbs" value="${s.actualWeight !== undefined && s.actualWeight !== null && s.actualWeight !== '' ? s.actualWeight : (s.targetLoad || '')}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualWeight', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-white px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    ` : `
                      <div class="w-full h-8 bg-card-sub/40 border border-sub/50 rounded-lg flex items-center justify-center font-mono text-xs font-bold text-slate-400">—</div>
                    `}

                    ${(meta.t && !meta.r) ? `
                      <input type="number" step="1" inputmode="numeric" placeholder="sec" value="${s.actualTime || ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualTime', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-accent px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    ` : `
                      <input type="number" step="1" inputmode="numeric" placeholder="Reps" value="${s.actualReps !== undefined && s.actualReps !== null ? s.actualReps : ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualReps', this.value)" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold text-white px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none">
                    `}

                    <select onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualRpe', this.value)" style="background-image: none;" class="w-full h-8 bg-card-sub border border-sub rounded-lg text-center font-mono text-xs font-bold ${actualRpeTone} px-0.5 appearance-none cursor-pointer">
                      <option value="">RPE</option>
                      <option value="5.5" ${actualRpenum > 0 && actualRpenum <= 5.5 ? 'selected' : ''}>&lt;6.0</option>
                      <option value="6.0" ${actualRpenum === 6 ? 'selected' : ''}>6.0</option>
                      <option value="6.5" ${actualRpenum === 6.5 ? 'selected' : ''}>6.5</option>
                      <option value="7.0" ${actualRpenum === 7 ? 'selected' : ''}>7.0</option>
                      <option value="7.5" ${actualRpenum === 7.5 ? 'selected' : ''}>7.5</option>
                      <option value="8.0" ${actualRpenum === 8 ? 'selected' : ''}>8.0</option>
                      <option value="8.5" ${actualRpenum === 8.5 ? 'selected' : ''}>8.5</option>
                      <option value="9.0" ${actualRpenum === 9 ? 'selected' : ''}>9.0</option>
                      <option value="9.5" ${actualRpenum === 9.5 ? 'selected' : ''}>9.5</option>
                      <option value="10.0" ${actualRpenum === 10 ? 'selected' : ''}>10.0</option>
                    </select>
                  </div>

                  <!-- Col 4: Compact Log Button -->
                  <div class="flex justify-end">
                    <button type="button" id="set-btn-${exIdx}-${sIdx}" onclick="appActions.logSet(${exIdx}, ${sIdx}, event)" class="w-full h-8 rounded-lg font-bold text-[11px] transition-all flex items-center justify-center ${s.done ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30' : 'bg-card-sub border border-sub text-slate-400 hover:text-white'}">
                      ${s.done ? '✓' : 'Log'}
                    </button>
                  </div>

                </div>

                ${(state.editingTarget && state.editingTarget.exIdx === exIdx && state.editingTarget.sIdx === sIdx) ? `
                  <div class="mt-1.5 pt-1.5 border-t border-accent/40 space-y-1.5 font-mono text-[10px]" onclick="event.stopPropagation()">
                    <div class="flex items-center justify-between text-[8.5px] uppercase font-bold text-accent">
                      <span>Edit S${sIdx + 1} Target</span>
                      <button type="button" onclick="appActions.closeTargetEdit()" class="text-slate-400 hover:text-white">✕</button>
                    </div>
                    <div class="grid grid-cols-12 gap-1.5 items-center">
                      <div class="col-span-5 flex items-center space-x-1">
                        <button type="button" onclick="appActions.stepTargetEditLoad(${exIdx}, ${sIdx}, -5)" class="px-1.5 h-7 bg-card-sub border border-sub rounded-lg text-[9.5px] font-bold text-slate-300 hover:text-white tactile">-5</button>
                        <input type="number" step="2.5" id="target-edit-load-${exIdx}-${sIdx}" value="${s.targetLoad || 0}" placeholder="lbs" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-white text-[11px] font-bold focus:outline-none focus:border-accent">
                        <button type="button" onclick="appActions.stepTargetEditLoad(${exIdx}, ${sIdx}, 5)" class="px-1.5 h-7 bg-card-sub border border-sub rounded-lg text-[9.5px] font-bold text-accent hover:text-white tactile">+5</button>
                      </div>
                      <div class="col-span-4">
                        <input type="text" id="target-edit-reps-${exIdx}-${sIdx}" value="${String(s.targetReps ?? '')}" placeholder="8 or 8-12" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-white text-[11px] font-bold focus:outline-none focus:border-accent">
                      </div>
                      <div class="col-span-3">
                        <select id="target-edit-rpe-${exIdx}-${sIdx}" class="w-full h-7 bg-card-sub border border-sub rounded-lg text-center text-accent text-[11px] font-bold focus:outline-none focus:border-accent">
                          <option value="5.5" ${targetRpenum <= 5.5 ? 'selected' : ''}>&lt;6.0</option>
                          ${[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].map(r => `<option value="${r}" ${targetRpenum === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`).join('')}
                        </select>
                      </div>
                    </div>
                    <div class="flex justify-end space-x-1.5">
                      <button type="button" onclick="appActions.closeTargetEdit()" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[9.5px] text-slate-400 hover:text-white tactile">Cancel</button>
                      <button type="button" onclick="appActions.applyTargetEdit(${exIdx}, ${sIdx}, false)" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 rounded-lg text-[9.5px] text-white font-bold tactile">This Set</button>
                      <button type="button" onclick="appActions.applyTargetEdit(${exIdx}, ${sIdx}, true)" class="px-2.5 py-1 bg-card-sub hover:bg-slate-800 border border-accent/60 rounded-lg text-[9.5px] text-accent font-bold tactile">All Open</button>
                    </div>
                  </div>
                ` : ''}

                ${(meta.t && meta.r) ? `
                  <div class="pt-1 mt-1 border-t border-sub/40 flex items-center justify-between text-[10px] font-mono">
                    <span class="text-slate-400">Round Time: <b class="${Number(s.actualTime) > 0 ? 'text-accent' : 'text-slate-500'}">${Number(s.actualTime) > 0 ? fmtTime(s.actualTime) : '—'}</b></span>
                    <div class="flex items-center space-x-1">
                      <input type="number" min="0" inputmode="numeric" placeholder="0" value="${s.actualTime || ''}" onchange="appActions.updateSetInput(${exIdx}, ${sIdx}, 'actualTime', this.value)" class="w-14 h-6 text-center bg-card-sub border border-sub/60 rounded-md text-white text-[10px] font-bold focus:outline-none focus:border-accent">
                      <span class="text-[9px] text-slate-500">sec</span>
                    </div>
                  </div>
                ` : ''}
              </div>
            `;
          }).join('');

// Build Inline Load Calculator Drawer
   // --- Inline Load & e1RM Calculator Actions ---
 // Build Inline Load & e1RM Calculator Drawer
    let calcDrawerHtml = '';
    if (state.openExerciseCalc === exIdx) {
      const calcState = (state.exerciseCalcState && state.exerciseCalcState[exIdx]) || { 
        calcMode: 'rpe', reps: 8, rpe: 8.0, modPct: 0, directPct: 75, customE1rm: null 
      };
      const isPctMode = calcState.calcMode === 'pct';

      const cleanMods = sanitizeModifiers(ex.modifiers || []);
      const variantKey = typeof getVariantKey === 'function' ? getVariantKey(ex.exercise, cleanMods) : ex.exercise;
      const baseAnchor = Number(
        (typeof getBaseAnchorE1rm === 'function' ? getBaseAnchorE1rm(ex.exercise, cleanMods) : null) || 
        state.anchorE1rms?.[variantKey] || 
        state.anchorE1rms?.[ex.exercise] || 
        state.e1rms?.[variantKey] || 
        state.e1rms?.[ex.exercise] || 0
      );
      
      const prVal = Number(state.e1rms?.[variantKey] || state.e1rms?.[ex.exercise] || baseAnchor || 0);
      const activeE1rm = calcState.customE1rm !== null && calcState.customE1rm !== undefined 
        ? Number(calcState.customE1rm) 
        : baseAnchor;

      const rounding = Number(state.settings?.rounding) || 5;
      const firstOpenSetIdx = (ex.sets || []).findIndex(s => !s.done);
      const targetSetIdx = firstOpenSetIdx !== -1 ? firstOpenSetIdx : 0;

      // Calculate Effective Percentage based on mode
      let effectivePct = 75.0;
      if (isPctMode) {
        effectivePct = Number(calcState.directPct) || 75.0;
      } else {
        const rawPct = typeof getPct === 'function' ? getPct(Number(calcState.reps) || 8, Number(calcState.rpe) || 8.0) : 80.7;
        const basePct = rawPct <= 1 ? rawPct * 100 : rawPct;
        effectivePct = Math.round((basePct + (Number(calcState.modPct) || 0)) * 10) / 10;
      }

      // Recommended Load calculation
      const recommendedLoad = activeE1rm > 0 
        ? (typeof roundLoad === 'function' ? roundLoad(activeE1rm * (effectivePct / 100), rounding) : Math.round((activeE1rm * (effectivePct / 100)) / rounding) * rounding) 
        : 0;

      // Delta against movement anchor
      const isCustomE1rm = calcState.customE1rm !== null && calcState.customE1rm !== undefined && calcState.customE1rm !== baseAnchor;
      const e1rmDiff = activeE1rm - baseAnchor;
      const diffColor = e1rmDiff > 0 ? 'text-emerald-400' : (e1rmDiff < 0 ? 'text-rose-400' : 'text-slate-400');
      const diffSign = e1rmDiff > 0 ? '+' : '';

      // Pre-build RPE dropdown options
      let rpeOptions = '';
      [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].forEach(r => {
        rpeOptions += `<option value="${r}" ${Number(calcState.rpe) === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`;
      });

      // Fetch recent history for this exact modifier variant (up to 10 prior sessions)
      const liftHistory = ((typeof getLiftHistory === 'function' 
        ? getLiftHistory(ex.exercise, true, cleanMods) 
        : (core.getLiftHistory ? core.getLiftHistory(ex.exercise, true, cleanMods) : [])) || [])
        .filter(h => h && h.date && normalizeDateKey(h.date) !== normalizeDateKey(sessionDateKey));

      const calcExMeta = core.getExMeta ? core.getExMeta(ex.exercise) : { w: true, r: true, t: false, rpe: true };
      const recentSets = [];
      for (const h of liftHistory) {
        if (!h.sets || !h.sets.length) continue;
        const isDensityHist = h.scheme === 'Density Block';
        const validSets = h.sets.filter(s => s && s.done && ((Number(s.actualWeight) > 0 && Number(s.actualReps) > 0) || (calcExMeta.t && Number(s.actualTime) > 0)));
        if (validSets.length) {
          const topSet = validSets.reduce((prev, cur) => {
            const cw = Number(cur.actualWeight) || 0;
            const pw = Number(prev.actualWeight) || 0;
            if (cw !== pw) return cw > pw ? cur : prev;
            return (Number(cur.actualTime) || 0) > (Number(prev.actualTime) || 0) ? cur : prev;
          }, validSets[0]);
          const totalTimeSec = calcExMeta.t ? validSets.reduce((sum, s) => sum + (Number(s.actualTime) || 0), 0) : 0;
          const bestTimeSec = calcExMeta.t ? Math.max(0, ...validSets.map(s => Number(s.actualTime) || 0)) : 0;
          const densityBlockSec = isDensityHist ? (Number(h.densityTotalSec) || Number(h.densityElapsedSec) || 0) : 0;
          const computedE1 = (Number(topSet.actualWeight) > 0 && Number(topSet.actualReps) > 0)
            ? (h.topE1 || Math.round(topSet.actualWeight / ((typeof getPct === 'function' ? getPct(topSet.actualReps, topSet.actualRpe || 8) : 80) / 100)))
            : 0;
          recentSets.push({
            date: h.date,
            weight: Number(topSet.actualWeight) || 0,
            reps: Number(topSet.actualReps) || 0,
            time: calcExMeta.t ? (Number(topSet.actualTime) || 0) : 0,
            bestTime: bestTimeSec,
            totalTime: totalTimeSec,
            densityBlockSec,
            rpe: topSet.actualRpe || topSet.rpe || 8.0,
            e1rm: computedE1
          });
        }
        if (recentSets.length >= 10) break;
      }

      let historyRowsHtml = '';
      if (recentSets.length) {
        historyRowsHtml = recentSets.map(h => {
          let formattedDate = h.date.slice(5);
          if (h.date.includes('-')) {
            const parts = h.date.split('-');
            const mIdx = Number(parts[1]) - 1;
            const shortMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
            if (shortMonths[mIdx]) formattedDate = `${shortMonths[mIdx]} ${Number(parts[2])}`;
          }

          let perfLabel = '';
          if (h.weight > 0 && h.reps > 0) {
            perfLabel = `${h.weight} lbs × ${h.reps}${h.time > 0 ? ` (${fmtTime(h.time)})` : ''}`;
          } else if (h.weight > 0 && h.time > 0) {
            perfLabel = `${h.weight} lbs × ${fmtTime(h.time)}`;
          } else if (h.time > 0) {
            perfLabel = `${fmtTime(h.time)}`;
          } else {
            perfLabel = `${h.weight} lbs × ${h.reps}`;
          }

          const blockTag = h.densityBlockSec > 0 ? ` • ${fmtTime(h.densityBlockSec)} Block` : (h.totalTime > 0 ? ` • ${fmtTime(h.totalTime)}` : '');
          const rightMetric = h.e1rm > 0
            ? `${h.e1rm} e1RM${blockTag}`
            : (h.densityBlockSec > 0 ? `${fmtTime(h.densityBlockSec)} Block` : (h.totalTime > 0 ? `Total ${fmtTime(h.totalTime)}` : ''));

          return `
            <div class="flex items-center justify-between py-1.5 text-[10px] hover:bg-card-sub/40 transition-colors px-1 rounded-lg">
              <span class="text-slate-400 font-medium w-16 shrink-0">${formattedDate}</span>
              <span class="text-white font-bold flex-1 text-left pl-1">
                ${perfLabel} <span class="text-accent font-normal">@${Number(h.rpe).toFixed(1)}</span>
              </span>
              <span class="text-slate-400 font-mono text-[9px] pr-2 shrink-0">${rightMetric}</span>
              ${h.weight > 0 && h.reps > 0 ? `
                <button type="button" 
                  onclick="appActions.useHistoryInCalc(${exIdx}, ${h.weight}, ${h.reps}, ${h.rpe})"
                  class="px-2 py-0.5 bg-input hover:bg-accent hover:text-black border border-sub text-slate-300 rounded text-[9px] font-bold transition-all tactile shrink-0">
                  Use
                </button>
              ` : ''}
            </div>
          `;
        }).join('');
      } else {
        historyRowsHtml = `<div class="text-[10px] text-slate-500 py-3 text-center">No prior completed sessions logged</div>`;
      }

      calcDrawerHtml = `
        <div class="mb-2 p-3 rounded-2xl bg-card-sub/95 border border-amber-500/30 font-mono space-y-3 text-xs shadow-xl" onclick="event.stopPropagation()">
          
          <!-- Top Row: Editable e1RM + Reset & PR -->
          <div class="flex justify-between items-center pb-2 border-b border-sub/50">
            <div class="flex items-center space-x-1.5">
              <span class="text-[9px] uppercase font-bold text-slate-400">e1RM</span>
              <div class="flex items-center bg-input border border-sub rounded-lg px-2 py-0.5">
                <input type="number" step="2.5" value="${activeE1rm}" 
                  onchange="appActions.updateExerciseCalc(${exIdx}, 'customE1rm', Number(this.value))"
                  class="w-14 bg-transparent text-white font-bold text-center text-xs focus:outline-none" />
                <span class="text-[9px] text-slate-400 ml-1">lbs</span>
              </div>
              <button type="button" 
                onclick="appActions.resetExerciseCalcE1rm(${exIdx})" 
                title="Reset to Anchor (${baseAnchor} lbs)" 
                class="text-slate-400 hover:text-accent p-1 text-sm transition-colors">
                ↺
              </button>
              ${isCustomE1rm ? `
                <span class="${diffColor} text-[10px] font-bold">
                  (${diffSign}${e1rmDiff} lbs)
                </span>
              ` : ''}
            </div>

            <div class="text-[10px] text-slate-400">
              PR: <span class="text-white font-bold">${prVal > 0 ? prVal + ' lbs' : 'None'}</span>
            </div>
          </div>

          <!-- Section: Inputs + RPE/% Toggle Switch -->
          <div class="space-y-1.5">
            <div class="flex justify-between items-center">
              <span class="text-[9px] font-bold uppercase tracking-wider text-slate-400">Inputs</span>
              
              <!-- Segmented RPE vs % Switch -->
              <div class="flex items-center space-x-1.5 bg-input px-2 py-0.5 rounded-lg border border-sub">
                <span class="text-[8.5px] font-bold ${!isPctMode ? 'text-accent' : 'text-slate-500'}">RPE</span>
                <button type="button" 
                  onclick="appActions.updateExerciseCalc(${exIdx}, 'calcMode', '${isPctMode ? 'rpe' : 'pct'}')"
                  class="w-7 h-3.5 bg-card-sub border border-sub rounded-full p-0.5 transition-colors relative flex items-center">
                  <span class="w-2.5 h-2.5 rounded-full transition-transform transform ${isPctMode ? 'translate-x-3 bg-accent' : 'translate-x-0 bg-slate-400'}"></span>
                </button>
                <span class="text-[8.5px] font-bold ${isPctMode ? 'text-accent' : 'text-slate-500'}">%</span>
              </div>
            </div>

            ${!isPctMode ? `
              <!-- RPE Mode: Reps, RPE, % Mod -->
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Reps</label>
                  <input type="number" min="1" max="30" value="${calcState.reps}" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'reps', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-white text-xs font-bold focus:outline-none focus:border-accent">
                </div>
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">RPE</label>
                  <select onchange="appActions.updateExerciseCalc(${exIdx}, 'rpe', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-accent text-xs font-bold focus:outline-none focus:border-accent">
                    ${rpeOptions}
                  </select>
                </div>
                <div>
                  <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Percent Mod</label>
                  <input type="number" step="0.5" value="${calcState.modPct || 0}" placeholder="±%" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'modPct', Number(this.value))"
                    class="w-full bg-input border border-sub rounded-xl py-1.5 text-center text-amber-400 text-xs font-bold focus:outline-none focus:border-accent">
                </div>
              </div>
            ` : `
              <!-- Percent Mode: Direct Percent Input -->
              <div class="flex items-center justify-between bg-input/70 border border-sub rounded-xl px-3 py-1.5">
                <label class="text-[9px] uppercase text-slate-400 font-bold">Target % of e1RM</label>
                <div class="flex items-center space-x-1">
                  <input type="number" step="0.5" min="10" max="120" value="${calcState.directPct || 75}" placeholder="75" 
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'directPct', Number(this.value))"
                    class="w-20 bg-card-sub border border-sub rounded-lg py-1 text-center text-accent text-xs font-bold focus:outline-none focus:border-accent">
                  <span class="text-[10px] text-slate-400 font-bold">%</span>
                </div>
              </div>
            `}
          </div>

          <!-- Section: Recommendation -->
          <div class="space-y-1 pt-1 border-t border-sub/40">
            <div class="text-[9px] font-bold uppercase tracking-wider text-slate-400">Recommendation</div>
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center space-x-2">
                <div class="bg-input border border-sub rounded-xl px-2 py-1 text-center min-w-[70px]">
                  <span class="block text-[8px] uppercase text-slate-400">Load</span>
                  <input type="number" step="2.5" value="${recommendedLoad}" 
                    onchange="appActions.updateCalcFromLoad(${exIdx}, this.value)"
                    title="Edit to reverse-project e1RM"
                    class="w-full bg-transparent text-sm font-black text-white text-center focus:outline-none focus:text-accent">
                </div>
                <div class="bg-input border border-sub rounded-xl px-2 py-1 text-center min-w-[50px]">
                  <span class="block text-[8px] uppercase text-slate-400">Reps</span>
                  <input type="number" min="1" max="30" value="${calcState.reps}"
                    onchange="appActions.updateExerciseCalc(${exIdx}, 'reps', Number(this.value))"
                    title="Target reps for this set"
                    class="w-full bg-transparent text-sm font-bold text-slate-200 text-center focus:outline-none focus:text-accent">
                </div>
                <div class="text-[10px] text-slate-400 pl-1 leading-tight">
                  <span class="text-amber-300 font-bold text-xs">${effectivePct.toFixed(1)}%</span><br>of e1RM
                </div>
              </div>

              <button type="button" 
                onclick="appActions.applyCalcToSet(${exIdx}, ${targetSetIdx}, ${recommendedLoad}, ${Number(calcState.reps) || 8})"
                class="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-bold shadow-md transition-colors whitespace-nowrap tactile">
                ↳ Apply to S${targetSetIdx + 1}
              </button>
            </div>
          </div>

          <!-- Section: Recent History (Scrollable Window) -->
          <div class="pt-2 border-t border-sub/40 space-y-1.5">
            <div class="flex justify-between items-center text-[9px] font-bold uppercase tracking-wider text-slate-400">
              <span class="flex items-center gap-1">
                <span>Recent History</span>
                <span class="text-[8px] bg-input border border-sub px-1.5 py-0.2 rounded text-slate-300 font-mono">${recentSets.length}</span>
              </span>
              <span class="text-[8px] text-slate-500 font-normal">Scroll for past entries</span>
            </div>

            <div class="bg-input/40 rounded-xl p-1 border border-sub/30 max-h-32 overflow-y-auto divide-y divide-sub/20 space-y-0.5" style="scrollbar-width: thin;">
              ${historyRowsHtml}
            </div>
          </div>

        </div>
      `;
    }

          const totalCardSets = (ex.sets || []).length;
          const cardProgPct = totalCardSets > 0 ? Math.round((completedSets.length / totalCardSets) * 100) : 0;
          return `
            <div id="active-ex-card-${exIdx}" class="bg-card-sub rounded-2xl border ${(isDensity || isTimedCard || isBfrCard) ? 'border-blue-700/80 shadow-lg' : 'border-sub'} ${(prEvent || rmPrEvent) ? 'apex-pr-card' : ''} ${supersetRailCls} p-3 space-y-2 relative overflow-hidden shadow-md scroll-mt-24">
              <div class="absolute top-0 left-0 right-0 h-[2px] bg-input/70">
                <div class="h-full transition-all duration-300 ${cardProgPct >= 100 ? 'bg-emerald-500' : 'bg-accent-gradient'}" style="width: ${cardProgPct}%"></div>
              </div>
              <div class="flex justify-between items-start border-b border-sub pb-1.5 cursor-pointer" onclick="appActions.toggleCardCollapse(${exIdx})">
                <div class="flex items-center space-x-2 min-w-0 flex-1 pr-1">
                  <span class="text-xs text-slate-400 shrink-0">${isCollapsed ? '▶' : '▼'}</span>
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      ${supersetBadge ? `<span class="text-[8.5px] font-mono px-1.5 py-0.2 rounded bg-accent/20 text-accent border border-accent/60 font-black">${supersetBadge}</span>` : ''}
                      <span class="text-[9px] font-mono uppercase text-slate-400 truncate">${ex.tier} • <b class="text-accent">${ex.scheme}</b></span>
                      ${prEvent ? `<span class="text-[8px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/60 px-1 py-0.2 rounded font-bold animate-pulse">🔥 PR +${prEvent.diff}lbs</span>` : ''}
                      ${rmPrEvent ? `<span class="text-[8px] font-mono bg-blue-500/20 text-accent border border-accent/60 px-1 py-0.2 rounded font-bold animate-pulse">🏆 New ${rmPrEvent.reps}RM (${rmPrEvent.weight}lb)</span>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                      <h3 class="text-xs md:text-sm font-bold text-white">${ex.exercise}</h3>
                      ${prevJointScore >= 2 ? `<span class="text-[8px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/60 px-1.5 py-0.2 rounded font-bold" title="Previous session logged joint discomfort ${prevJointScore}/3">Prev Joint: ${prevJointScore}/3</span>` : ''}
                    </div>

                    <div class="flex flex-wrap gap-1 mt-1 cursor-pointer" onclick="event.stopPropagation(); appActions.openConfig(${exIdx}, true)" title="Tap to adjust modifiers">
                      ${cleanMods.length ? cleanMods.map(m => `<span class="text-[8px] font-mono bg-input text-slate-300 hover:text-white px-1.5 py-0.2 rounded border border-sub">${m}</span>`).join('') : `<span class="text-[8px] font-mono text-slate-500 hover:text-accent">+ Add Modifiers</span>`}
                    </div>
                    ${lastSessionRefStr ? `
                      <button type="button" onclick="appActions.toggleLastSessionExpand(${exIdx}, event)" title="Tap to expand all sets or copy weights"
                        class="mt-1 text-left max-w-full inline-flex items-center gap-1 text-[9.5px] font-mono ${isLastRefExpanded ? 'text-accent font-bold' : 'text-slate-400 hover:text-slate-200'} truncate transition">
                        <span class="truncate">${lastSessionRefStr}</span>
                        <span class="text-[8px] shrink-0">${isLastRefExpanded ? '▴' : '▾'}</span>
                      </button>
                    ` : ''}
                  </div>
                </div>

                <div class="relative flex items-center gap-1.5" onclick="event.stopPropagation()">
      <!-- Protocol Instructions Info Icon -->
      <button type="button"
        onclick="appActions.openSchemeInfoModal('${String(ex.scheme || '').replace(/'/g, "\\'")}')"
        title="Protocol Instructions"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center bg-input text-slate-400 hover:text-accent border-sub tactile">
        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </button>

      <!-- Load Calculator Bolt Icon -->
      <button type="button" 
        onclick="appActions.toggleExerciseCalc(${exIdx})" 
        title="Load Calculator"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center tactile ${state.openExerciseCalc === exIdx ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-white border-sub'}">
        ${ic('bolt', 'w-3.5 h-3.5')}
      </button>

      <!-- Card Action Menu Button -->
      <button type="button" onclick="appActions.toggleCardMenu(${exIdx}, event)" title="Movement Options"
        class="p-1.5 rounded-xl border transition-colors flex items-center justify-center tactile ${state.cardMenuOpen === exIdx ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input border-sub text-slate-400 hover:text-white'}">
        ${ic('more', 'w-3.5 h-3.5')}
      </button>
                  ${state.cardMenuOpen === exIdx ? `
        <div class="absolute right-0 top-9 w-52 bg-card border border-sub rounded-2xl shadow-2xl z-40 p-1.5 font-mono text-[11px] space-y-0.5 backdrop-blur-md">
          <button type="button" onclick="appActions.openConfig(${exIdx}, true)" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('sliders','w-3.5 h-3.5 text-slate-400')}<span>Edit Modifiers / Lift</span></button>
          <button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-accent flex items-center gap-2 transition">${ic('refresh','w-3.5 h-3.5 text-accent')}<span>Swap Movement</span></button>
          <button type="button" onclick="appActions.toggleSupersetLink(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('layers','w-3.5 h-3.5 text-slate-400')}<span>${ex.supersetGroup ? `Unlink Superset (${ex.supersetGroup})` : 'Link Superset ↑'}</span></button>
          <button type="button" onclick="appActions.openPlanner(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-input text-slate-200 flex items-center gap-2 transition">${ic('chart','w-3.5 h-3.5 text-slate-400')}<span>Planner & History</span></button>
          <div class="grid grid-cols-2 gap-1 pt-0.5 border-t border-sub/50">
            <button type="button" onclick="appActions.moveActiveEx(${exIdx}, -1)" class="px-2 py-1.5 rounded-xl hover:bg-input text-slate-300 flex items-center justify-center gap-1 transition">${ic('arrowUp','w-3.5 h-3.5')}<span>Up</span></button>
            <button type="button" onclick="appActions.moveActiveEx(${exIdx}, 1)" class="px-2 py-1.5 rounded-xl hover:bg-input text-slate-300 flex items-center justify-center gap-1 transition">${ic('arrowDown','w-3.5 h-3.5')}<span>Down</span></button>
          </div>
          <div class="pt-0.5 border-t border-sub/50">
            <button type="button" onclick="appActions.deleteActiveEx(${exIdx})" class="w-full text-left px-2.5 py-2 rounded-xl hover:bg-red-950/60 text-red-400 flex items-center gap-2 transition">${ic('trash','w-3.5 h-3.5')}<span>Remove Movement</span></button>
          </div>
        </div>
      ` : ''}
                </div>
              </div>

              ${(isLastRefExpanded && lastRefSetBits.length) ? `
                <div class="p-2.5 rounded-xl bg-input/90 border border-accent/40 space-y-1.5 font-mono text-[10px]" onclick="event.stopPropagation()">
                  <div class="flex flex-wrap items-center justify-between gap-1.5">
                    <span class="text-[9px] uppercase font-bold text-accent">Last Session (${lastRefShortDate}) • ${lastRefSetBits.length} Set${lastRefSetBits.length === 1 ? '' : 's'}</span>
                    <div class="flex items-center gap-1.5">
                      ${(meta.w && lastRefHasWeights && hasOpenSetsForCopy) ? `
                        <button type="button" onclick="appActions.copyLastSessionWeights(${exIdx}, event)" class="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[9px] font-bold tactile shadow">
                          ↳ Copy Weights
                        </button>
                      ` : ''}
                      <button type="button" onclick="appActions.toggleLastSessionExpand(${exIdx}, event)" class="text-slate-400 hover:text-white text-[10px] px-1">✕</button>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1">
                    ${lastRefSetBits.map((bit, bIdx) => `
                      <span class="px-2 py-0.5 rounded-lg bg-card-sub border border-sub text-slate-200 text-[9.5px]">
                        <b class="text-slate-400">S${bIdx + 1}:</b> ${bit}
                      </span>
                    `).join('')}
                  </div>
                </div>
              ` : ''}

              ${calcDrawerHtml}

              ${isStaleAnchor ? `
                <div class="bg-input/90 border border-blue-500/50 px-2.5 py-1.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                  <span class="text-slate-200">⏱ <b class="text-accent">Stale Anchor (${staleDays}d)</b> — re-entry load guard</span>
                  <div class="flex items-center space-x-1 shrink-0">
                    <button type="button" onclick="appActions.applyStaleReentryDrop(${exIdx})" class="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-[9.5px] tactile">-5% Re-entry</button>
                    <button type="button" onclick="appActions.dismissStaleGuard(${exIdx})" class="px-1.5 py-0.5 bg-card-sub border border-sub text-slate-400 hover:text-white rounded-lg text-[9.5px] tactile">✕</button>
                  </div>
                </div>
              ` : ''}

              ${isBfrCard ? `
                <div class="bg-input/90 border border-accent/40 px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[9.5px] font-mono">
                  <span class="text-accent font-bold uppercase">BFR Occlusion (30-15-15-15)</span>
                  <span class="text-slate-300">25–30% e1RM • Auto 30s Rest</span>
                </div>
              ` : ''}

              ${isEmomCard ? (() => {
                const eInt = Math.max(30, Number(ex.emomIntervalSec) || 60);
                const eSec = ex.emomSec !== undefined ? Number(ex.emomSec) : eInt;
                const eRnd = Math.max(1, Number(ex.emomRound) || 1);
                const eTot = Math.max(1, (ex.sets || []).length || 8);
                const isERun = Boolean(ex.emomRunning);
                return `
                  <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                    <div class="flex flex-wrap justify-between items-center gap-2">
                      <div class="flex items-center space-x-2">
                        <span id="emom-round-disp-${exIdx}" class="text-[8.5px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">Round ${eRnd} / ${eTot}</span>
                        <div id="emom-clock-disp-${exIdx}" class="text-base font-black tracking-wider ${isERun ? 'text-emerald-400 animate-pulse' : 'text-accent'}">${fmtTime(eSec)}</div>
                      </div>
                      <div class="flex items-center space-x-1">
                        ${[60, 90, 120].map(sec => `
                          <button type="button" onclick="appActions.setEmomInterval(${exIdx}, ${sec})" class="px-2 py-0.5 rounded-lg border text-[9px] font-bold tactile ${eInt === sec ? 'bg-blue-600 text-white border-blue-500' : 'bg-card-sub text-slate-400 border-sub hover:text-white'}">${sec === 60 ? 'EMOM' : (sec === 120 ? 'E2MOM' : '90s')}</button>
                        `).join('')}
                        <button type="button" onclick="appActions.toggleEmomClock(${exIdx})" class="px-2.5 py-0.5 rounded-lg text-[9.5px] font-bold tactile shadow ${isERun ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">${isERun ? '⏸' : '▶'}</button>
                        <button type="button" onclick="appActions.resetEmomClock(${exIdx})" class="px-1.5 py-0.5 bg-card-sub border border-sub rounded-lg text-[9.5px] text-slate-300 hover:text-white tactile">↺</button>
                      </div>
                    </div>
                  </div>
                `;
              })() : ''}

              ${(ex.apreVerdict || ex.amrapVerdict) ? `
                <div class="bg-emerald-950/40 border border-emerald-500/50 px-2.5 py-1.5 rounded-xl text-[9.5px] font-mono text-emerald-200 font-bold">
                  ⚡ ${ex.apreVerdict || ex.amrapVerdict}
                </div>
              ` : ''}

              ${ex.tier === 'Main' ? `
                <div class="flex items-center space-x-1.5 pt-0.5 font-mono">
                  <button type="button" onclick="appActions.toggleGroundingSet(${exIdx}, true)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${ex.isGrounding ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                    ${ic('flame','w-3 h-3')}<span>${ex.isGrounding ? 'Calibration (@9.0)' : 'Calibration Set'}</span>
                  </button>
                  <button type="button" onclick="appActions.toggleSkipBackoffs(${exIdx}, true)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${ex.skipBackoffs ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                    ${ic('bolt','w-3 h-3')}<span>${ex.skipBackoffs ? 'Skip Back-offs (ON)' : 'Skip Back-offs'}</span>
                  </button>
                </div>
              ` : ''}

              ${ex.fatigueWarning ? `
                <div class="bg-amber-950/70 border border-amber-600/80 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div class="flex items-center space-x-2 min-w-0">
                    ${ic('alert','w-4 h-4 text-accent shrink-0')}
                    <div class="min-w-0">
                      <div class="text-amber-200 font-bold">${ex.fatigueWarning.lowReadiness ? 'Readiness + Deviation Pullback' : 'Fatigue Overshoot Detected'}</div>
                      <div class="text-[10px] text-amber-300/80">${ex.fatigueWarning.reason || 'RPE exceeded target by ≥1.0. Recommend -5% back-off.'}</div>
                    </div>
                  </div>
                  <div class="flex items-center space-x-1 shrink-0">
                    <button type="button" onclick="appActions.applyDrop(${exIdx})" class="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-black font-black rounded-lg text-[9.5px] uppercase shadow tactile">
                      -5% Load
                    </button>
                    <button type="button" onclick="appActions.trimRemainingSet(${exIdx})" class="px-2 py-1 bg-card-sub hover:bg-slate-800 border border-sub text-slate-200 font-bold rounded-lg text-[9.5px] tactile">
                      Trim 1 Set
                    </button>
                    <button type="button" onclick="appActions.dismissFatigueWarning(${exIdx})" class="px-1.5 py-1 bg-input text-slate-400 hover:text-white rounded-lg text-[10px] tactile">✕</button>
                  </div>
                </div>
              ` : ''}

              ${!isCollapsed ? `
                <div class="space-y-2">
                  ${isDensity ? `
                    <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                      <div class="flex flex-wrap justify-between items-center gap-2">
                        <div class="flex items-center space-x-2">
                          <span class="text-[8px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">⏱ Density Block</span>
                          <div id="density-timer-disp-${exIdx}" class="text-base font-black tracking-wider ${isDensityRunning ? 'text-emerald-400 animate-pulse' : 'text-accent'}">
                            ${fmtTime(ex.densitySec !== undefined ? ex.densitySec : 480)}
                          </div>
                        </div>
                        <div class="flex items-center space-x-1.5">
                          <button type="button" onclick="appActions.setDensityDuration(${exIdx}, Math.max(1, Math.round((ex.densityTotalSec || 480) / 60) - 1))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center tactile" title="-1 Minute">−</button>
                          <select onchange="appActions.setDensityDuration(${exIdx}, Number(this.value))" class="bg-card-sub border border-sub rounded-lg px-2 py-1 text-[10px] font-bold text-white focus:outline-none focus:border-accent">
                            ${Array.from({ length: 20 }, (_, i) => i + 1).map(m => `
                              <option value="${m}" ${Math.round((ex.densityTotalSec || 480) / 60) === m ? 'selected' : ''}>${m}:00 (${m}m)</option>
                            `).join('')}
                          </select>
                          <button type="button" onclick="appActions.setDensityDuration(${exIdx}, Math.min(20, Math.round((ex.densityTotalSec || 480) / 60) + 1))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-xs font-bold text-accent hover:text-white flex items-center justify-center tactile" title="+1 Minute">+</button>
                          <button type="button" onclick="appActions.toggleDensity(${exIdx})" class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition tactile shadow ${isDensityRunning ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">
                            ${isDensityRunning ? '⏸ Pause' : '▶ Start'}
                          </button>
                          <button type="button" onclick="appActions.resetDensity(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white tactile">
                            ↺
                          </button>
                        </div>
                      </div>
                      ${(() => {
                        const prevTotal = Number(ex.densityPrevReps || ex.sets?.[0]?.densityPrevReps) || 0;
                        const goalTotal = Number(ex.densityGoalReps || ex.sets?.[0]?.densityGoalReps) || 35;
                        const targetTotal = prevTotal > 0 ? prevTotal : goalTotal;
                        const beatPrev = prevTotal > 0 && liveReps > prevTotal;
                        const hitGoal = liveReps >= goalTotal;
                        return `
                          <div class="flex items-center justify-between pt-1.5 border-t border-blue-900/50 text-[9.5px]">
                            <span class="text-slate-400">Block Volume: <b class="${(beatPrev || hitGoal) ? 'text-emerald-400' : 'text-white'}">${liveReps}r</b></span>
                            <span class="${(beatPrev || hitGoal) ? 'text-emerald-400 font-bold' : 'text-accent font-semibold'}">
                              ${beatPrev ? `✓ Beat Last (${prevTotal}r)` : (prevTotal > 0 ? `Beat Last: ${prevTotal}r • Goal: ${goalTotal}r` : `Target Goal: ${goalTotal}r`)}
                            </span>
                          </div>
                        `;
                      })()}
                    </div>
                  ` : ''}

                  ${isTimedCard ? (() => {
                    const tMode = ex.timedMode || 'stopwatch';
                    const tTarget = Math.max(10, Number(ex.timedTargetSec) || 60);
                    const tSec = ex.timedSec !== undefined ? Number(ex.timedSec) : (tMode === 'countdown' ? tTarget : 0);
                    const isTRunning = Boolean(ex.timedRunning);
                    let nextLapIdx = (ex.sets || []).findIndex(s => s && !s.done && !(Number(s.actualTime) > 0));
                    if (nextLapIdx < 0) nextLapIdx = (ex.sets || []).findIndex(s => s && !s.done);
                    if (nextLapIdx < 0) nextLapIdx = Math.max(0, (ex.sets || []).length - 1);
                    const prevTimedSec = (prevLiftHist && prevLiftHist.length)
                      ? (prevLiftHist[0].sets || []).reduce((sum, s) => sum + (s && s.done ? (Number(s.actualTime) || 0) : 0), 0)
                      : 0;
                    const presets = [30, 45, 60, 90, 120, 180, 300, 600];
                    return `
                      <div class="bg-input/90 p-2.5 rounded-xl border border-blue-800/60 space-y-2 font-mono">
                        <div class="flex flex-wrap justify-between items-center gap-2">
                          <div class="flex items-center space-x-2">
                            <span class="text-[8px] uppercase bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded border border-blue-700 font-bold">⏱ ${tMode === 'countdown' ? 'Countdown' : 'Timed Circuit'}</span>
                            <div id="timed-clock-disp-${exIdx}" class="text-base font-black tracking-wider ${isTRunning ? 'text-emerald-400 animate-pulse' : 'text-accent'}">
                              ${fmtTime(tSec)}
                            </div>
                          </div>
                          <div class="flex items-center space-x-1 bg-card-sub p-0.5 rounded-lg border border-sub text-[9px]">
                            <button type="button" onclick="appActions.setTimedMode(${exIdx}, 'stopwatch')" class="px-2 py-0.5 rounded font-bold tactile ${tMode === 'stopwatch' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Up</button>
                            <button type="button" onclick="appActions.setTimedMode(${exIdx}, 'countdown')" class="px-2 py-0.5 rounded font-bold tactile ${tMode === 'countdown' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Down</button>
                          </div>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          ${tMode === 'countdown' ? `
                            <div class="flex items-center space-x-1">
                              <button type="button" onclick="appActions.setTimedTargetSec(${exIdx}, Math.max(15, ${tTarget} - 15))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white flex items-center justify-center tactile" title="-15s">−</button>
                              <select onchange="appActions.setTimedTargetSec(${exIdx}, Number(this.value))" class="bg-card-sub border border-sub rounded-lg px-1.5 py-1 text-[10px] font-bold text-white focus:outline-none focus:border-accent">
                                ${(!presets.includes(tTarget) ? [tTarget, ...presets].sort((a, b) => a - b) : presets).map(sec => `
                                  <option value="${sec}" ${tTarget === sec ? 'selected' : ''}>${fmtTime(sec)}</option>
                                `).join('')}
                              </select>
                              <button type="button" onclick="appActions.setTimedTargetSec(${exIdx}, Math.min(3600, ${tTarget} + 15))" class="w-6 h-6 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-accent hover:text-white flex items-center justify-center tactile" title="+15s">+</button>
                            </div>
                          ` : '<div></div>'}

                          <div class="flex items-center space-x-1.5">
                            <button type="button" onclick="appActions.toggleTimedClock(${exIdx})" class="px-2.5 py-1 rounded-lg text-[10px] font-bold transition tactile shadow ${isTRunning ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'}">
                              ${isTRunning ? '⏸ Pause' : '▶ Start'}
                            </button>
                            <button type="button" onclick="appActions.stampTimedLap(${exIdx})" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold transition tactile shadow" title="Stamp elapsed time into S${nextLapIdx + 1} and reset">
                              Lap → S${nextLapIdx + 1}
                            </button>
                            <button type="button" onclick="appActions.resetTimedClock(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-[10px] font-bold text-slate-300 hover:text-white tactile" title="Reset clock">
                              ↺
                            </button>
                          </div>
                        </div>

                        <div class="flex items-center justify-between pt-1.5 border-t border-blue-900/50 text-[9.5px]">
                          <span class="text-slate-400">Total Time: <b class="${liveTotalTimeSec > 0 ? 'text-white' : 'text-slate-500'}">${liveTotalTimeSec > 0 ? fmtTime(liveTotalTimeSec) : '0:00'}</b></span>
                          <span class="text-accent font-semibold">${prevTimedSec > 0 ? `Last Session: ${fmtTime(prevTimedSec)}` : 'Stamp rounds with Lap'}</span>
                        </div>
                      </div>
                    `;
                  })() : ''}

                  <div class="space-y-1.5">
                    <div class="grid grid-cols-[44px_minmax(0,1fr)_136px_38px] sm:grid-cols-[50px_minmax(0,1fr)_172px_46px] gap-1.5 px-2 text-[9px] sm:text-[10px] font-mono text-slate-400 font-bold items-end pb-0.5">
      <div class="pl-[18px] text-center pb-0.5">SET</div>
      <div class="text-left pb-0.5">TARGET</div>
      
      <!-- Stacked Actual + Sub-columns -->
      <div class="flex flex-col items-center">
        <span class="text-[7.5px] uppercase tracking-widest text-slate-500 font-semibold mb-0.5">
          ACTUAL
        </span>
        <div class="w-full grid grid-cols-[1.15fr_0.85fr_1fr] gap-1 text-center text-[9px] sm:text-[10px] text-slate-400">
          <span>LBS</span>
          <span>${(meta.t && !meta.r) ? 'SEC' : 'REPS'}</span>
          <span>RPE</span>
        </div>
      </div>

      <div class="text-center pb-0.5">LOG</div>
    </div>
    ${ex.liveAnchorSync ? `
                <div class="mb-2 p-2 bg-amber-500/10 border border-amber-500/40 rounded-xl flex items-center justify-between gap-2 font-mono text-[10.5px]">
                  <span class="text-amber-300">
                    ${ic('bolt','w-3 h-3 text-accent mr-1')}${ex.liveAnchorSync.mode === 'top_set_backoff'
                      ? `Top Set Logged &rarr; Scale Back-offs (-${ex.liveAnchorSync.dropPct}%): <b>${ex.liveAnchorSync.scaledBackoffLoad} lbs</b>`
                      : `Set 1 Drift: <b>${ex.liveAnchorSync.pctDiff > 0 ? '+' : ''}${ex.liveAnchorSync.pctDiff}%</b> (Live e1RM: <b>${ex.liveAnchorSync.liveE1} lbs</b>)`}
                  </span>
                  <button type="button" onclick="appActions.syncLiveAnchor(${exIdx})" class="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-bold shadow-sm transition tactile shrink-0">
                    ${ex.liveAnchorSync.mode === 'top_set_backoff' ? `Sync ${ex.liveAnchorSync.scaledBackoffLoad} lbs` : 'Sync Remaining'}
                  </button>
                </div>
              ` : ''}
                    <div class="space-y-1">
                  ${setRows}
                </div>
                    
                    ${ghostPacer ? `
                      <div class="p-2 mt-1 rounded-xl bg-input/70 border border-sub/70 space-y-1.5 text-[9.5px] font-mono">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-slate-400 font-bold uppercase tracking-wider shrink-0">${ic('activity','w-3 h-3 text-slate-400 mr-1')}Ghost Pacer</span>
                          ${ghostPacer.statusLabel ? `<span class="text-[9px] truncate ${ghostPacer.statusTone}">${ghostPacer.statusLabel}</span>` : ''}
                        </div>
                        <div class="grid grid-cols-2 gap-1.5">
                          <div class="bg-card-sub/80 px-2 py-1 rounded-lg border ${ghostPacer.recent.beaten ? 'border-emerald-500/60' : 'border-sub/70'} min-w-0">
                            <div class="text-[8px] text-slate-400 uppercase font-bold truncate">${ghostPacer.recent.title}</div>
                            <div class="text-[10.5px] font-bold truncate ${ghostPacer.recent.beaten ? 'text-emerald-400' : 'text-accent'}">${ghostPacer.recent.primary}</div>
                            <div class="text-[8px] text-slate-500 truncate">${ghostPacer.recent.sub}</div>
                          </div>
                          <div class="bg-card-sub/80 px-2 py-1 rounded-lg border ${ghostPacer.allTime.beaten ? 'border-emerald-500/60' : 'border-sub/70'} min-w-0">
                            <div class="text-[8px] text-slate-400 uppercase font-bold truncate">${ghostPacer.allTime.title}</div>
                            <div class="text-[10.5px] font-bold truncate ${ghostPacer.allTime.beaten ? 'text-emerald-400' : 'text-slate-200'}">${ghostPacer.allTime.primary}</div>
                            <div class="text-[8px] text-slate-500 truncate">${ghostPacer.allTime.sub}</div>
                          </div>
                        </div>
                      </div>
                    ` : ''}

                    <div class="mt-1.5 space-y-1.5">
                      ${(() => {
                        const hasNote = Boolean(ex.notes && String(ex.notes).trim());
                        const curJ = Number(ex.jointDiscomfort) || 0;
                        const noteOpen = Boolean(state.expandedCardNotes && state.expandedCardNotes[exIdx]);
                        const jointOpen = Boolean((state.expandedCardJoint && state.expandedCardJoint[exIdx]) || curJ >= 2);
                        const jointChipCls = curJ === 0
                          ? 'bg-input border-sub text-slate-400 hover:text-white'
                          : (curJ === 1 ? 'bg-blue-600/20 border-blue-500/60 text-blue-300 font-bold' : 'bg-rose-600/25 border-rose-500/70 text-rose-200 font-bold');
                        return `
                          <div class="flex flex-wrap items-center gap-1.5 font-mono text-[9.5px]">
                            <button type="button" onclick="appActions.toggleCardNoteDrawer(${exIdx}, event)" class="px-2 py-0.5 rounded-lg border transition tactile max-w-full truncate ${hasNote ? 'bg-input border-accent/50 text-slate-200 font-semibold' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                              ${hasNote ? `✎ ${String(ex.notes).trim().slice(0, 34)}${String(ex.notes).trim().length > 34 ? '…' : ''}` : '+ Note'}
                            </button>
                            <button type="button" onclick="appActions.toggleCardJointDrawer(${exIdx}, event)" class="px-2 py-0.5 rounded-lg border transition tactile shrink-0 ${jointChipCls}">
                              Joint: ${curJ}/3 ${jointOpen ? '▴' : '▾'}
                            </button>
                          </div>
                          ${noteOpen ? `
                            <input type="text" placeholder="${isBfrCard ? 'BFR cuff pressure / tightness (e.g. 7/10, 180 mmHg, strap notch 4)...' : 'Note (e.g. J-cup hole 11, bench notch 3, elbow cue)...'}"
                              value="${String(ex.notes || '').replace(/"/g, '&quot;')}"
                              onchange="appActions.updateExerciseNotes(${exIdx}, this.value)"
                              class="w-full bg-input/80 border border-accent/50 rounded-xl px-2.5 py-1.5 text-[10px] font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-accent" />
                          ` : ''}
                          ${jointOpen ? `
                            <div class="flex items-center justify-between px-1 font-mono text-[9.5px]">
                              <span class="text-slate-400 uppercase font-bold">Joint Discomfort</span>
                              <div class="flex items-center space-x-1">
                                ${[
                                  { v: 0, lbl: '0 Clean' },
                                  { v: 1, lbl: '1 Mild' },
                                  { v: 2, lbl: '2 Nag' },
                                  { v: 3, lbl: '3 Sharp' }
                                ].map(opt => {
                                  const active = curJ === opt.v;
                                  const activeCls = opt.v === 0
                                    ? 'bg-card-sub border-slate-400 text-white font-bold'
                                    : (opt.v === 1 ? 'bg-blue-600/30 border-blue-500 text-blue-300 font-bold'
                                      : (opt.v === 2 ? 'bg-rose-500/20 border-rose-400 text-rose-200 font-bold'
                                        : 'bg-rose-600/30 border-rose-500 text-rose-200 font-bold'));
                                  return `<button type="button" onclick="appActions.setExerciseJointDiscomfort(${exIdx}, ${opt.v})" class="px-1.5 py-0.5 rounded-lg border text-[9px] transition tactile ${active ? activeCls : 'bg-input border-sub text-slate-500 hover:text-slate-300'}">${opt.lbl}</button>`;
                                }).join('')}
                              </div>
                            </div>
                          ` : ''}
                        `;
                      })()}
                      ${(Number(ex.jointDiscomfort) >= 2 || ex.showSwapPrompt) ? (() => {
                        const swapOpts = (core.getJointSafeSwapSuggestions ? core.getJointSafeSwapSuggestions(ex.exercise, ex.category) : []).filter(o => !o.isIrritated).slice(0, 3);
                        return `
                          <div class="p-2 rounded-xl border border-rose-500/50 space-y-1.5 font-mono text-[9.5px]" style="background: rgba(76, 5, 25, 0.45);">
                            <div class="flex justify-between items-center">
                              <span class="text-rose-200 font-bold uppercase">Joint-Safe Quick Swap</span>
                              <button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="text-accent underline font-bold text-[9px]">All Options &rarr;</button>
                            </div>
                            <div class="flex flex-wrap gap-1">
                              ${!isBfrCard ? `
                                <button type="button" onclick="appActions.switchMovementToBfr(${exIdx}, true)"
                                  class="px-2 py-1 bg-teal-600/80 hover:bg-teal-500 text-white border border-teal-400/60 rounded-lg font-bold text-[9.5px] tactile">
                                  ⚡ Switch to BFR (30-15-15-15)
                                </button>
                              ` : ''}
                              ${swapOpts.length ? swapOpts.map(opt => `
                                <button type="button" onclick="appActions.applyQuickSwap(${exIdx}, '${String(opt.exercise).replace(/'/g, "\'")}', '${String(opt.category).replace(/'/g, "\'")}')"
                                  class="px-2 py-1 bg-card-sub hover:bg-blue-600 hover:text-white border border-sub rounded-lg text-slate-200 font-bold text-[9.5px] tactile">
                                  ⇄ ${opt.exercise}
                                </button>
                              `).join('') : `<button type="button" onclick="appActions.openQuickSwap(${exIdx})" class="px-2 py-1 bg-card-sub border border-sub rounded-lg text-slate-200 font-bold text-[9.5px] tactile">Pick Alternative Movement</button>`}
                            </div>
                          </div>
                        `;
                      })() : ''}
                    </div>

                    <div class="flex justify-between items-center pt-2 mt-1 border-t border-sub/40 font-mono text-[10px]">
                      <button type="button" onclick="appActions.addSet(${exIdx})" class="text-[9px] md:text-xs font-mono text-slate-300 bg-input px-2.5 py-1 rounded-xl border border-sub font-semibold hover:text-white tactile">+ Add Set</button>
                      <div class="flex items-center space-x-2 text-[10px] text-slate-400">
                        <span>e1RM: <b class="text-accent">${livePeakE1 > 0 ? livePeakE1 + 'lbs' : '—'}</b></span>
                        <span>•</span>
                        <span>Reps: <b class="text-slate-200">${liveReps}</b></span>
                        <span>•</span>
                        ${(() => {
                          const fTarget = Number(ex.fatigueTargetPct) || 0;
                          const hitStop = fTarget > 0 && liveFatiguePct >= fTarget;
                          return `<button type="button" onclick="appActions.cycleFatigueTarget(${exIdx})" title="Tap to set RTS Fatigue Stop % (3/5/7/10%)" class="px-1.5 py-0.5 rounded-md border transition tactile ${hitStop ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-bold' : (fTarget > 0 ? 'bg-input border-accent/50 text-slate-200' : 'border-transparent hover:border-sub text-slate-400')}">Drop: <b class="${hitStop ? 'text-amber-300' : (liveFatiguePct >= 5 ? 'text-amber-400' : 'text-slate-200')}">${liveFatiguePct}%</b>${fTarget > 0 ? `/${fTarget}%${hitStop ? ' STOP' : ''}` : ''}</button>`;
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        }).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 max-w-6xl mx-auto w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="sticky top-0 z-30 bg-card/95 backdrop-blur-md border border-sub p-2.5 rounded-2xl space-y-2 text-[10px] md:text-xs font-mono shadow-xl w-full relative overflow-hidden">
              ${state.restCountdownTarget > 0 ? (() => {
                const totR = Math.max(1, Number(state.restCountdownTotal) || 90);
                const remR = Math.max(0, Number(state.restCountdownSecs) || 0);
                const barPct = Math.min(100, Math.max(0, Math.round((remR / totR) * 100)));
                return `<div class="absolute bottom-0 left-0 right-0 h-[2.5px] bg-input/60"><div id="workout-rest-progress-bar" class="h-full transition-all duration-700 ${remR === 0 ? 'bg-emerald-500' : 'bg-accent-gradient'}" style="width: ${barPct}%"></div></div>`;
              })() : ''}
              ${(() => {
                const totSets = (state.activeWorkout || []).reduce((acc, x) => acc + ((x && x.sets) ? x.sets.length : 0), 0);
                const doneSets = (state.activeWorkout || []).reduce((acc, x) => acc + ((x && x.sets) ? x.sets.filter(st => st && st.done).length : 0), 0);
                const sessPct = totSets > 0 ? Math.round((doneSets / totSets) * 100) : 0;
                const ringCol = sessPct >= 100 ? '#10b981' : 'var(--accent-primary, #38bdf8)';
                return `
              <div class="flex flex-wrap justify-between items-center gap-2">
                <div class="flex items-center space-x-2">
                  <div title="Session Progress: ${doneSets}/${totSets} sets (${sessPct}%)">
                    ${renderRadialRingSvg(sessPct, 32, 3.0, `${doneSets}/${totSets}`, ringCol)}
                  </div>
                  <span class="text-slate-400 font-semibold">Session:</span>
                  <span id="workout-elapsed-time" class="text-slate-200 font-bold">${fmtTime(state.sessionSecs)}</span>`;
              })()}
                  <button type="button" onclick="appActions.toggleKeepScreenAwake(event)"
                    title="${state.keepScreenAwake ? 'Keep Screen On: ON (auto-off when leaving or after 15m idle)' : 'Keep screen awake during workout'}"
                    class="px-2 py-0.5 rounded-lg border text-[9.5px] font-bold flex items-center space-x-1 transition tactile ${state.keepScreenAwake ? 'bg-accent/20 border-accent text-accent shadow-sm' : 'bg-input border-sub text-slate-400 hover:text-white'}">
                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
                    <span>Awake</span>
                  </button>
                </div>
                <div class="flex items-center space-x-2.5">
                  ${state.restCountdownTarget > 0 ? `
                    <div class="flex items-center space-x-1 bg-input px-2 py-0.5 rounded-xl border border-accent/50">
                      <span class="text-[9px] text-slate-400 uppercase">Target:</span>
                      <span id="workout-rest-countdown" class="font-black text-xs ${state.restCountdownSecs > 0 ? 'text-accent' : 'text-emerald-400 animate-pulse'}">${state.restCountdownSecs > 0 ? fmtTime(state.restCountdownSecs) : 'GO!'}</span>
                      <button type="button" onclick="appActions.adjustRestCountdown(-15)" class="px-1 text-[9px] text-slate-400 hover:text-white">-15</button>
                      <button type="button" onclick="appActions.adjustRestCountdown(15)" class="px-1 text-[9px] text-slate-400 hover:text-white">+15</button>
                      <button type="button" onclick="appActions.clearRestCountdown()" class="px-1 text-[9px] text-slate-500 hover:text-rose-400">✕</button>
                    </div>
                  ` : ''}
                  <div class="flex items-center space-x-1.5">
                    <span class="text-slate-400 font-semibold">Rest:</span>
                    <span id="workout-rest-display" class="text-accent-secondary font-bold text-sm">${fmtTime(state.restStopwatchSecs)}</span>
                  </div>
                </div>
              </div>

              ${(state.activeWorkout || []).length > 1 ? `
                <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 border-t border-sub/50 pt-1.5" style="scrollbar-width: none;">
                  ${(state.activeWorkout || []).map((ex, idx) => {
                    const allDone = (ex.sets || []).length > 0 && (ex.sets || []).every(s => s && s.done);
                    return `
                      <button type="button" onclick="document.getElementById('active-ex-card-${idx}')?.scrollIntoView({ behavior: 'smooth', block: 'start' })"
                        class="px-2 py-0.5 rounded-lg border text-[9.5px] font-bold whitespace-nowrap shrink-0 tactile ${allDone ? 'bg-emerald-950/60 border-emerald-700/70 text-emerald-300' : 'bg-input border-sub text-slate-300 hover:border-accent hover:text-white'}">
                        ${allDone ? '✓ ' : ''}${ex.exercise}
                      </button>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3 w-full items-start">${exercisesHtml}</div>
            <button type="button" onclick="appActions.openAdd(true)" class="w-full py-2.5 bg-card-sub rounded-2xl text-xs font-bold text-slate-300 border border-sub hover:text-white tactile font-mono">+ Add Movement</button>
            
            <div class="space-y-2 pt-1.5 border-t border-sub/50 font-mono w-full">
              <button type="button" onclick="appActions.openFinishModal()" class="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 font-bold rounded-2xl text-xs text-white transition shadow-lg tactile">
                ${state.isEditingHistorical ? 'Update & Save Changes \u2192' : 'Finish Session \u2192'}
              </button>
              <button type="button" onclick="appActions.discardActiveWorkout()" class="w-full py-2 bg-input hover:bg-red-950/40 text-red-400 border border-sub rounded-2xl text-xs font-bold font-mono tactile">
                ${ic('trash','w-3.5 h-3.5 mr-1')}Discard Active Session
              </button>
            </div>
          </main>
        `;
      }


      // 4. STAGING SCREEN
      else if (state.screen === 'staging') {
        const targetDateKey = formatIsoDate(state.year, state.month, state.selectedDay);
        const totalPlannedStrain = (state.stagedSlots || []).reduce((acc, slot) => {
          const sets = slot.sets || [];
          return acc + (typeof calculateSchemeStrain === 'function' ? calculateSchemeStrain(sets).score : 0);
        }, 0);

        const curReadinessScore = typeof getReadinessScore === 'function' ? getReadinessScore() : 80;
        const ceiling = typeof getReadinessStrainCeiling === 'function' 
          ? getReadinessStrainCeiling(curReadinessScore) 
          : { max: 800, label: 'Optimal Capacity', badge: 'text-blue-400' };

        const strainPct = Math.min(100, Math.round((totalPlannedStrain / ceiling.max) * 100));
        const isOverCeiling = totalPlannedStrain > ceiling.max;
        const stagedPos = getMesocyclePosition(targetDateKey);
        const stagingCtx = state.stagingContext || { mode: 'plan', phaseOverride: null, splitOverride: null, isDetour: false };
        const curPhase = stagingCtx.phaseOverride || stagedPos.phase;
        const curWeek = stagedPos.week;
        const curBlockWeeks = stagedPos.block.weeks || 3;
        const calendarFocus = getDayFocus(state.selectedDay);
        const activeSplitLabel = stagingCtx.splitOverride === '__BLANK__'
          ? 'Blank Slate'
          : (stagingCtx.splitOverride || calendarFocus);
        const splitTemplateNames = alphaSort(Object.keys(state.customSplitBlueprints || {}));

        const rollingReady = core.getRollingReadiness ? core.getRollingReadiness(targetDateKey, 3) : 85;
        const readyBand = getReadinessBand(rollingReady);
        const lifterType = state.profile?.lifterType || 'Natural';
        const volumeLandmarkLabel = curPhase === 'Deload' ? 'MV (Taper)' : (curWeek === 1 ? 'MEV (Intro)' : (curWeek === 2 ? 'MAV (Accretion)' : 'MRV (Overload Peak)'));

        const slotsHtml = (state.stagedSlots || []).map((slot, i) => {
          const cleanMods = sanitizeModifiers(slot.modifiers || []);
          return `
          <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-2 shadow-md">
            <div class="flex justify-between items-start">
              <div>
                <span class="text-[9px] font-mono text-accent uppercase font-bold">${slot.tier} • ${slot.category}</span>
                <div class="text-xs md:text-sm font-bold text-white mt-1">${slot.exercise}</div>
              </div>
              <div class="flex items-center space-x-1">
                <button type="button" onclick="appActions.moveStagedSlot(${i}, -1)" class="w-6 h-6 rounded-lg bg-input border border-sub text-xs text-slate-300 hover:text-white flex items-center justify-center tactile">↑</button>
                <button type="button" onclick="appActions.moveStagedSlot(${i}, 1)" class="w-6 h-6 rounded-lg bg-input border border-sub text-xs text-slate-300 hover:text-white flex items-center justify-center tactile">↓</button>
                <button type="button" onclick="appActions.openConfig(${i}, false)" class="text-[10px] bg-input px-2 py-0.5 rounded-lg border border-sub text-slate-300 font-mono tactile">Edit</button>
                <button type="button" onclick="appActions.deleteStagedSlot(${i})" class="text-[10px] bg-input text-slate-400 hover:text-red-400 px-2 py-0.5 rounded-lg border border-sub tactile">✕</button>
              </div>
            </div>
            ${cleanMods.length ? `
              <div class="flex flex-wrap gap-1">
                ${cleanMods.map(m => `<span class="text-[8px] font-mono bg-input px-2 py-0.5 rounded-md text-accent border border-sub">${m}</span>`).join('')}
              </div>
            ` : ''}
            ${slot.adaptiveDup ? `
              <button type="button" onclick="appActions.cycleSlotDupOverride(${i})" title="Tap to cycle Auto → Force → Hypertrophy → Speed for this movement"
                class="w-full text-left px-2 py-1 rounded-xl border text-[9px] font-mono font-bold flex items-center justify-between gap-1.5 transition tactile hover:brightness-110 ${slot.adaptiveDup.badge || 'bg-blue-500/20 text-blue-300 border-blue-500/50'}">
                <span class="truncate">✦ ${slot.adaptiveDup.reason}</span>
                <span class="shrink-0 opacity-90 flex items-center gap-1">${slot.adaptiveDup.minRep}-${slot.adaptiveDup.maxRep}r <span class="text-[8px] opacity-75">↻</span></span>
              </button>
            ` : ''}
            ${(Number(slot.prevJointScore) >= 2 && slot.scheme !== 'BFR Occlusion (30-15-15-15)') ? `
              <div class="px-2 py-1.5 rounded-xl border border-rose-500/50 flex items-center justify-between gap-2 text-[9px] font-mono" style="background: rgba(76, 5, 25, 0.4);">
                <span class="text-rose-200 font-bold">Prev Joint: ${slot.prevJointScore}/3</span>
                <button type="button" onclick="appActions.switchMovementToBfr(${i}, false)" class="px-2 py-0.5 bg-teal-600/80 hover:bg-teal-500 text-white rounded-lg font-bold text-[9px] tactile shrink-0">
                  ⚡ Switch to BFR (30-15-15-15)
                </button>
              </div>
            ` : ''}

            ${slot.tier === 'Main' ? `
              <div class="flex items-center space-x-1.5 pt-0.5 font-mono">
                <button type="button" onclick="appActions.toggleGroundingSet(${i}, false)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${slot.isGrounding ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                  ${ic('flame','w-3 h-3')}<span>${slot.isGrounding ? 'Calibration (@9.0)' : 'Calibration Set'}</span>
                </button>
                <button type="button" onclick="appActions.toggleSkipBackoffs(${i}, false)" class="px-2 py-1 rounded-lg text-[9px] font-bold border transition tactile inline-flex items-center gap-1 ${slot.skipBackoffs ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-slate-200 border-sub'}">
                  ${ic('bolt','w-3 h-3')}<span>${slot.skipBackoffs ? 'Skip Back-offs (ON)' : 'Skip Back-offs'}</span>
                </button>
              </div>
            ` : ''}

            <div class="space-y-1.5 pt-1 border-t border-sub/50">
              <div class="flex justify-between items-center text-[10px] font-mono">
                <span class="text-slate-400 font-semibold">Rep Scheme:</span>
                <select onchange="appActions.changeSlotScheme(${i}, this.value)" class="bg-input border border-sub rounded-xl px-2.5 py-1 text-slate-200 focus:outline-none max-w-[240px] truncate font-bold">
                  <optgroup label="Hypertrophy Schemes">
                    ${alphaSort(hypertrophySchemes).map(s => `<option value="${s}" ${slot.scheme === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </optgroup>
                  <optgroup label="Strength & Force Schemes">
                    ${alphaSort(strengthSchemes).map(s => `<option value="${s}" ${slot.scheme === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </optgroup>
                </select>
              </div>
            </div>
          </div>
        `;
        }).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="space-y-3 w-full">
              <div class="flex justify-between items-center">
                <div>
                  <div class="flex items-center space-x-2">
                    <h2 class="text-base font-bold text-white font-mono">Stage Workout (Day ${state.selectedDay})</h2>
                    ${stagingCtx.isDetour ? `<span class="text-[8.5px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-600/70 text-indigo-300 font-bold">Detour</span>` : (stagingCtx.mode === 'catchup' ? `<span class="text-[8.5px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-600/70 text-emerald-300 font-bold">Catch-Up</span>` : '')}
                  </div>
                  <p class="text-[10px] text-slate-400 font-mono">${activeSplitLabel} • ${curPhase} ${stagingCtx.phaseOverride ? '(Custom Phase)' : `(W${curWeek}/${curBlockWeeks})`}</p>
                </div>
                <div class="flex items-center space-x-2">
                  <span class="text-[10px] font-mono text-slate-400">3D Ready: <b class="text-accent">${rollingReady}%</b></span>
                  <button type="button" onclick="appActions.navigate('calendar', event)" class="text-xs text-slate-400 underline font-mono">Calendar</button>
                </div>
              </div>

              ${renderSystemicFatigueBanner()}

              <!-- Session Context Bar (Phase & Split Building Blocks) -->
              <div class="p-3 bg-card-sub rounded-2xl border border-sub space-y-2 font-mono text-xs shadow-sm">
                <div class="flex justify-between items-center">
                  <span class="text-[9.5px] text-accent font-bold uppercase">Session Building Blocks</span>
                  <span class="text-[9px] text-slate-400">${stagingCtx.isDetour ? 'Active training block stays untouched' : 'Synced to active training block'}</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div class="space-y-0.5">
                    <label class="text-[8.5px] text-slate-400 uppercase font-bold">Phase (Rep & RPE Targets)</label>
                    <select onchange="appActions.setStagingPhase(this.value)" class="w-full bg-input border border-sub rounded-xl px-2.5 py-1.5 text-white font-bold text-[11px] focus:outline-none focus:border-accent">
                      <option value="__ACTIVE__" ${!stagingCtx.phaseOverride ? 'selected' : ''}>Active Block: ${stagedPos.phase} (W${curWeek})</option>
                      <optgroup label="Detour / Override Phase">
                        ${alphaSort(availablePhases).map(ph => `<option value="${ph}" ${stagingCtx.phaseOverride === ph ? 'selected' : ''}>${ph}</option>`).join('')}
                      </optgroup>
                    </select>
                  </div>
                  <div class="space-y-0.5">
                    <label class="text-[8.5px] text-slate-400 uppercase font-bold">Split Template</label>
                    <select onchange="appActions.setStagingSplit(this.value)" class="w-full bg-input border border-sub rounded-xl px-2.5 py-1.5 text-white font-bold text-[11px] focus:outline-none focus:border-accent">
                      <option value="__BLANK__" ${stagingCtx.splitOverride === '__BLANK__' ? 'selected' : ''}>Blank Slate (Empty Session)</option>
                      <optgroup label="Weekly Split Templates">
                        ${splitTemplateNames.map(sp => `<option value="${sp}" ${activeSplitLabel === sp ? 'selected' : ''}>${sp}${sp === calendarFocus ? ' (Scheduled)' : ''}</option>`).join('')}
                      </optgroup>
                    </select>
                  </div>
                </div>
                <div class="pt-1.5 border-t border-sub/50 flex flex-wrap items-center justify-between gap-1.5">
                  <span class="text-[8.5px] text-slate-400 uppercase font-bold">Recovery Session</span>
                  <div class="flex items-center space-x-1">
                    <button type="button" onclick="appActions.setStagingRecoveryMode('off')" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${!stagingCtx.recoveryMode ? 'bg-blue-600 text-white border-blue-500' : 'bg-input text-slate-400 border-sub hover:text-white'}">Normal</button>
                    <button type="button" onclick="appActions.setStagingRecoveryMode('sets_reps')" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${stagingCtx.recoveryMode === 'sets_reps' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-input text-slate-300 border-sub hover:text-white'}">½ Sets &amp; Reps</button>
                    <button type="button" onclick="appActions.setStagingRecoveryMode('sets_load')" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${stagingCtx.recoveryMode === 'sets_load' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-input text-slate-300 border-sub hover:text-white'}">½ Sets &amp; Load</button>
                  </div>
                </div>
                ${curPhase === 'DUP' ? (() => {
                  const dupOv = stagingCtx.dupOverride || 'auto';
                  return `
                    <div class="pt-1.5 border-t border-sub/50 flex flex-wrap items-center justify-between gap-1.5">
                      <span class="text-[8.5px] text-accent uppercase font-bold">✦ Adaptive DUP Mode</span>
                      <div class="flex items-center space-x-1">
                        ${[
                          { id: 'auto', lbl: 'Auto (Per-Lift)' },
                          { id: 'force', lbl: 'Force' },
                          { id: 'hypertrophy', lbl: 'Hyp' },
                          { id: 'speed', lbl: 'Speed' }
                        ].map(opt => `
                          <button type="button" onclick="appActions.setStagingDupOverride('${opt.id}')" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${dupOv === opt.id ? 'bg-blue-600 text-white border-blue-500 shadow' : 'bg-input text-slate-300 border-sub hover:text-white'}">${opt.lbl}</button>
                        `).join('')}
                      </div>
                    </div>
                  `;
                })() : ''}
              </div>
            <div class="bg-card-sub p-3 rounded-2xl border ${isOverCeiling ? 'border-rose-500/80' : 'border-sub'} font-mono space-y-1.5 shadow-sm">
      <div class="flex justify-between items-center text-xs">
        <span class="text-[10px] uppercase font-bold text-slate-400">Planned Workout Fatigue:</span>
        <span class="font-bold ${isOverCeiling ? 'text-rose-400 animate-pulse' : 'text-slate-200'}">
          ${totalPlannedStrain} / ${ceiling.max} (${ceiling.label})
        </span>
      </div>
      <div class="w-full bg-input rounded-full h-2 overflow-hidden border border-sub">
        <div class="h-full rounded-full transition-all duration-300 ${isOverCeiling ? 'bg-rose-500' : (strainPct > 80 ? 'bg-indigo-500' : 'bg-blue-500')}" style="width: ${strainPct}%"></div>
      </div>
      ${isOverCeiling ? `
        <div class="text-[9.5px] text-rose-300 font-semibold pt-0.5">
          ${ic('alert','w-3.5 h-3.5 mr-1')}High Fatigue Warning: Planned density exceeds your recovery threshold (${curReadinessScore}% Readiness). Consider substituting high-SFR clusters or trimming set volume.
        </div>
      ` : ''}
    </div>
              <div class="p-3 bg-card-sub rounded-2xl border border-sub flex justify-between items-center text-xs font-mono shadow-sm">
                <div>
                  <div class="flex items-center space-x-2">
                    <span class="text-slate-300 font-bold">Landmark: <span class="text-accent">${volumeLandmarkLabel}</span></span>
                    <span class="text-[9px] px-2 py-0.5 rounded-md font-bold border ${readyBand.badge}">${readyBand.desc}</span>
                  </div>
                  <div class="text-[10px] text-slate-400 mt-0.5">${lifterType} Lifter • ${state.settings?.baseOnLastWorkout ? 'Anchored to Last Log' : 'Static Baseline'}</div>
                </div>
                <button type="button" onclick="appActions.toggleTopSingle()" class="px-3 py-1 rounded-xl text-[11px] font-bold tactile ${state.settings.includeTopSingle ? 'bg-blue-600 text-white shadow' : 'bg-input text-slate-400 border border-sub'}">
                  1@8: ${state.settings.includeTopSingle ? 'ON' : 'OFF'}
                </button>
              </div>

              <div class="space-y-2.5">
                ${(state.stagedSlots && state.stagedSlots.length > 0) ? slotsHtml : `
                  <div class="p-6 bg-card-sub/70 rounded-2xl border border-dashed border-sub text-center space-y-2.5 font-mono">
                    <div class="text-xs font-bold text-slate-200">Blank Slate Session Ready</div>
                    <div class="text-[10px] text-slate-400">Add movements below, or pick a Split Template above to pre-populate.</div>
                    <button type="button" onclick="appActions.openAdd(false)" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow tactile">
                      + Add First Movement
                    </button>
                  </div>
                `}
              </div>
              
              <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono">
                <button type="button" onclick="appActions.openAdd(false)" class="py-2.5 bg-card-sub rounded-2xl text-slate-300 font-semibold border border-sub hover:text-white tactile">+ Movement</button>
                <button type="button" onclick="appActions.saveCurrentStagedBlueprint()" class="py-2.5 bg-indigo-950/70 text-indigo-300 border border-indigo-700 rounded-2xl font-bold hover:bg-indigo-900 tactile">${ic('save','w-3.5 h-3.5 mr-1')}Save Plan</button>
                <button type="button" onclick="appActions.openCopyModal('${targetDateKey}', state.stagedSlots)" class="py-2.5 bg-card-sub text-slate-300 rounded-2xl font-semibold border border-sub hover:text-white tactile">${ic('copy','w-3.5 h-3.5 mr-1')}Copy To...</button>
                <button type="button" onclick="appActions.navigate('calendar', event)" class="py-2.5 bg-input text-slate-400 rounded-2xl border border-sub tactile">Cancel</button>
              </div>
            </div>
            <button type="button" onclick="appActions.startActiveWorkout()" class="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 font-bold rounded-2xl text-xs text-white transition shadow-lg tactile font-mono">
              Lock In Targets & Start Workout &rarr;
            </button>
          </main>
        `;
      }


      // 5. PHYSIOLOGICAL CHECK-IN SCREEN
      else if (state.screen === 'checkin') {
        const metricTitles = {
          sleep: '1. Sleep Duration & Restfulness',
          pushSoreness: '2. Push Movers (Chest, Front Delts, Triceps)',
          pullSoreness: '3. Pull Movers (Lats, Upper Back, Biceps)',
          legSoreness: '4. Leg Movers (Quads, Hamstrings, Glutes)',
          energy: '5. CNS Drive & Energy Level',
          stress: '6. External Life & Cognitive Stress',
          motivation: '7. Motivation / Appetite to Train'
        };

        const score = getReadinessScore();
        const band = getReadinessBand(score);

        const metricPills = ['sleep', 'pushSoreness', 'pullSoreness', 'legSoreness', 'energy', 'stress', 'motivation'].map(p => {
          const val = state.formMetrics[p] !== undefined ? state.formMetrics[p] : 4;
          const pillOptions = (p === 'motivation') ? [0, 1, 2, 3, 4, 5] : [1, 2, 3, 4, 5];

          const pills = pillOptions.map(pt => `
            <button type="button" onclick="appActions.setMetricValue('${p}', ${pt})" class="flex-1 py-1.5 rounded-xl font-mono text-xs font-bold border transition tactile ${val === pt ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-input text-slate-400 border-sub'}">
              ${pt === 0 ? 'Rest' : pt}
            </button>
          `).join('');

          return `
            <div class="bg-card-sub p-3 rounded-2xl border border-sub space-y-2">
              <div class="flex justify-between items-center text-xs font-mono">
                <span class="text-slate-200 font-bold">${metricTitles[p]}</span>
                <span class="text-accent font-bold">${val === 0 ? 'Rest Day' : val + '/5'}</span>
              </div>
              <div class="flex gap-1.5">${pills}</div>
              <div class="text-[10px] text-slate-400 font-mono">${metricDescs[p] && metricDescs[p][val] ? metricDescs[p][val] : ''}</div>
            </div>
          `;
        }).join('');

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center font-mono w-full">
              <div>
                <h2 class="text-base font-bold text-white">${monthNames[state.month]} ${state.selectedDay} Readiness Intake</h2>
                <p class="text-[10px] text-slate-400">Autoregulated CNS & recovery metrics</p>
              </div>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-xs text-slate-400 hover:text-white underline">Back</button>
            </div>

            <div class="bg-card-sub p-3.5 rounded-2xl border border-sub space-y-3 shadow-md font-mono w-full">
              <div class="flex justify-between items-center text-xs border-b border-sub pb-2">
                <span class="font-bold uppercase tracking-wider text-slate-200">
                  Readiness: ${score}% (${band.name})
                </span>
                <span class="text-[9px] px-2 py-0.5 rounded-md font-bold border ${band.badge}">${band.desc}</span>
              </div>
              <div class="space-y-2">${metricPills}</div>

              ${(() => {
                const pinMap = (state.formMetrics.muscleSoreness && typeof state.formMetrics.muscleSoreness === 'object') ? state.formMetrics.muscleSoreness : {};
                const pinKeys = Object.keys(pinMap);
                const isOpen = Boolean(state.checkinPinpointOpen || pinKeys.length > 0);
                const sMode = state.settings?.checkinSorenessMode || 'chips';
                const selM = state.checkinSelectedMuscle || null;

                const resolvedValues = {};
                (muscleGroupTaxonomy || []).forEach(m => {
                  resolvedValues[m] = core.getMuscleSorenessFromMetrics
                    ? core.getMuscleSorenessFromMetrics(state.formMetrics, m)
                    : 4;
                });

                const scoreColor = (v) => {
                  if (v <= 1.8) return 'text-rose-400';
                  if (v <= 2.6) return 'text-amber-300';
                  if (v <= 3.6) return 'text-sky-300';
                  return 'text-emerald-400';
                };

                return `
                  <div class="pt-2 border-t border-sub/60 space-y-2.5">
                    <div class="flex flex-wrap justify-between items-center gap-2">
                      <button type="button" onclick="appActions.toggleCheckinPinpoint()" class="text-left flex items-center gap-1.5 text-[10.5px] font-bold text-accent hover:text-white tactile">
                        <span>${isOpen ? '▼' : '▶'}</span>
                        <span>Pinpoint Specific Muscles ${pinKeys.length ? `(${pinKeys.length} Custom)` : '(Optional)'}</span>
                      </button>
                      ${isOpen ? `
                        <div class="flex items-center space-x-1 bg-input p-0.5 rounded-xl border border-sub text-[9.5px]">
                          <button type="button" onclick="appActions.setCheckinSorenessMode('chips')" class="px-2 py-0.5 rounded-lg font-bold tactile ${sMode === 'chips' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Chips</button>
                          <button type="button" onclick="appActions.setCheckinSorenessMode('map')" class="px-2 py-0.5 rounded-lg font-bold tactile ${sMode === 'map' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}">Body Map</button>
                        </div>
                      ` : ''}
                    </div>

                    ${isOpen ? `
                      <div class="bg-input/60 p-2.5 rounded-2xl border border-sub space-y-2.5">
                        <div class="flex justify-between items-center text-[9px] text-slate-400">
                          <span>Overrides regional Push/Pull/Legs for any muscle that feels different</span>
                          ${pinKeys.length ? `<button type="button" onclick="appActions.clearAllMuscleSorenessPinpoints()" class="text-rose-400 hover:text-rose-300 underline font-bold shrink-0 ml-2">Clear All</button>` : ''}
                        </div>

                        ${sMode === 'map' ? `
                          ${renderMuscleBodyMapSvg({
                            mode: 'soreness',
                            values: resolvedValues,
                            selectedMuscle: selM,
                            onClickFn: 'appActions.selectCheckinMapMuscle',
                            overrideKeys: pinKeys
                          })}
                          <div class="flex flex-wrap justify-center gap-2 text-[8.5px] text-slate-400">
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span>1 Severe</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span>2 Heavy</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-sky-400"></span>3 Mod</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span>4-5 Fresh</span>
                          </div>
                          ${selM ? `
                            <div class="bg-card-sub p-2.5 rounded-xl border border-accent/60 space-y-1.5">
                              <div class="flex justify-between items-center text-[10px]">
                                <span class="font-bold text-white">${selM}</span>
                                <span class="text-slate-400">${pinMap[selM] ? `Custom: <b class="${scoreColor(pinMap[selM])}">${pinMap[selM]}/5</b>` : `Regional: <b class="${scoreColor(resolvedValues[selM])}">${resolvedValues[selM]}/5</b>`}</span>
                              </div>
                              <div class="flex gap-1">
                                ${[1, 2, 3, 4, 5].map(pt => `
                                  <button type="button" onclick="appActions.setMuscleSorenessPinpoint('${selM.replace(/'/g, "\'")}', ${pt})" class="flex-1 py-1.5 rounded-lg text-[10.5px] font-bold border tactile ${Number(pinMap[selM]) === pt ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-input text-slate-300 border-sub hover:text-white'}">${pt}</button>
                                `).join('')}
                                ${pinMap[selM] ? `<button type="button" onclick="appActions.setMuscleSorenessPinpoint('${selM.replace(/'/g, "\'")}', 0)" class="px-2 py-1.5 rounded-lg text-[9.5px] bg-input border border-sub text-slate-400 hover:text-rose-400 font-bold tactile">Reset</button>` : ''}
                              </div>
                            </div>
                          ` : `<div class="text-center text-[9.5px] text-slate-400 py-0.5">Tap any muscle on the diagram to set a 1–5 override</div>`}
                        ` : `
                          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            ${alphaSort(muscleGroupTaxonomy).map(m => {
                              const hasPin = pinMap[m] !== undefined;
                              const curVal = hasPin ? pinMap[m] : resolvedValues[m];
                              const isSel = selM === m;
                              return `
                                <button type="button" onclick="appActions.selectCheckinMapMuscle('${m.replace(/'/g, "\'")}')"
                                  class="px-2 py-1.5 rounded-xl border text-left flex justify-between items-center gap-1 transition tactile ${isSel ? 'bg-blue-600/25 border-accent text-white' : (hasPin ? 'bg-card-sub border-accent/60 text-white' : 'bg-card-sub/60 border-sub text-slate-300 hover:text-white')}">
                                  <span class="text-[9.5px] font-bold truncate">${m}</span>
                                  <span class="text-[9.5px] font-black shrink-0 ${scoreColor(curVal)}">${curVal !== null ? curVal : '—'}${hasPin ? '★' : ''}</span>
                                </button>
                              `;
                            }).join('')}
                          </div>
                          ${selM ? `
                            <div class="bg-card-sub p-2.5 rounded-xl border border-accent/60 space-y-1.5">
                              <div class="flex justify-between items-center text-[10px]">
                                <span class="font-bold text-white">${selM}</span>
                                <span class="text-slate-400">${pinMap[selM] ? `Custom: <b class="${scoreColor(pinMap[selM])}">${pinMap[selM]}/5</b>` : `Regional: <b class="${scoreColor(resolvedValues[selM])}">${resolvedValues[selM]}/5</b>`}</span>
                              </div>
                              <div class="flex gap-1">
                                ${[1, 2, 3, 4, 5].map(pt => `
                                  <button type="button" onclick="appActions.setMuscleSorenessPinpoint('${selM.replace(/'/g, "\'")}', ${pt})" class="flex-1 py-1.5 rounded-lg text-[10.5px] font-bold border tactile ${Number(pinMap[selM]) === pt ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-input text-slate-300 border-sub hover:text-white'}">${pt}</button>
                                `).join('')}
                                ${pinMap[selM] ? `<button type="button" onclick="appActions.setMuscleSorenessPinpoint('${selM.replace(/'/g, "\'")}', 0)" class="px-2 py-1.5 rounded-lg text-[9.5px] bg-input border border-sub text-slate-400 hover:text-rose-400 font-bold tactile">Reset</button>` : ''}
                              </div>
                            </div>
                          ` : ''}
                        `}
                      </div>
                    ` : ''}
                  </div>
                `;
              })()}
            </div>

            <button type="button" onclick="appActions.saveCheckin()" class="w-full py-3 bg-blue-600 hover:bg-blue-500 font-bold rounded-2xl text-xs text-white transition tactile shadow-lg font-mono">
              Save Readiness & Return &rarr;
            </button>
          </main>
        `;
      }


      // 6. HISTORICAL REVIEW SCREEN
      else if (state.screen === 'history_review') {
       const dKey = normalizeDateKey(state.reviewDateKey || getCurKey());
      const curLog = state.dayLogs?.[dKey] || state.dayLogs?.[state.reviewDateKey] || {};
      const histFallback = (Array.isArray(state.history) ? state.history.find(h => normalizeDateKey(h.date || h.dateKey) === dKey) : null) || {};
      const baseWorkout = curLog.workout || histFallback.workout || histFallback || {};
      const resolvedExercises = (
        (Array.isArray(baseWorkout.exercises) && baseWorkout.exercises.length ? baseWorkout.exercises : null) ||
        (Array.isArray(curLog.exercises) && curLog.exercises.length ? curLog.exercises : null) ||
        (Array.isArray(histFallback.exercises) && histFallback.exercises.length ? histFallback.exercises : null) ||
        []
      );
      const workout = {
        dur: baseWorkout.dur || curLog.dur || histFallback.dur || 45,
        srpe: baseWorkout.srpe || curLog.srpe || histFallback.srpe || 7.5,
        exercises: resolvedExercises
      };
      const srpeNum = roundRpe(workout.srpe);
      const displaySrpe = srpeNum <= 5.5 ? '&lt;6.0' : srpeNum.toFixed(1);

        html += `
          <main class="flex-1 min-h-0 overflow-y-auto space-y-3 w-full pr-0.5" onclick="appActions.closeCardMenu()">
            <div class="flex justify-between items-center border-b border-sub pb-2 font-mono w-full">
              <div>
                <div class="flex items-center space-x-1.5">
                  <span class="text-[9px] text-emerald-400 uppercase font-bold">✓ Historical Record</span>
                  ${baseWorkout.isRecovery ? `<span class="text-[8.5px] px-1.5 py-0.2 rounded bg-teal-500/20 border border-teal-500/60 text-teal-300 font-bold uppercase">Recovery</span>` : ''}
                </div>
                <h2 class="text-base font-bold text-white">${dKey} Completed Session</h2>
              </div>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="text-xs text-slate-400 hover:text-white underline">Calendar</button>
            </div>

            ${(() => {
              const curStats = core.computeSessionWorkloadStats
                ? core.computeSessionWorkloadStats(workout, dKey)
                : { tonnage: 0, totalSets: 0, effectiveSets: 0 };
              const prevMatch = core.findPreviousMatchingSplitSession
                ? core.findPreviousMatchingSplitSession(dKey, baseWorkout.splitName || '')
                : null;
              let tonDeltaHtml = '<div class="text-[8.5px] text-slate-500 mt-0.5">Baseline</div>';
              let effDeltaHtml = `<div class="text-[8.5px] text-slate-500 mt-0.5">${curStats.totalSets} raw sets</div>`;
              if (prevMatch && prevMatch.stats) {
                const pShort = (prevMatch.date || '').slice(5).replace('-', '/');
                const pLabel = prevMatch.exactMatch ? `vs ${pShort}` : `vs ${pShort} prev`;
                if (prevMatch.stats.tonnage > 0 && curStats.tonnage > 0) {
                  const pctDiff = Math.round(((curStats.tonnage - prevMatch.stats.tonnage) / prevMatch.stats.tonnage) * 100);
                  const cls = pctDiff > 0 ? 'text-emerald-400' : (pctDiff < 0 ? 'text-rose-400' : 'text-slate-400');
                  tonDeltaHtml = `<div class="text-[8.5px] font-bold ${cls} mt-0.5">${pctDiff > 0 ? '+' : ''}${pctDiff}% ${pLabel}</div>`;
                }
                const effDiff = Math.round((curStats.effectiveSets - prevMatch.stats.effectiveSets) * 10) / 10;
                const eCls = effDiff > 0 ? 'text-emerald-400' : (effDiff < 0 ? 'text-rose-400' : 'text-slate-400');
                effDeltaHtml = `<div class="text-[8.5px] font-bold ${eCls} mt-0.5">${effDiff > 0 ? '+' : ''}${effDiff} ${pLabel}</div>`;
              }
              return `
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono w-full">
                  <div class="bg-card-sub p-2.5 rounded-2xl border border-sub">
                    <div class="text-[9px] text-slate-400 uppercase">Duration</div>
                    <div class="text-sm font-bold text-white">${workout.dur || 45} Mins</div>
                  </div>
                  <div class="bg-card-sub p-2.5 rounded-2xl border border-sub">
                    <div class="text-[9px] text-slate-400 uppercase">Session RPE</div>
                    <div class="text-sm font-bold text-blue-400">${displaySrpe} / 10</div>
                  </div>
                  <div class="bg-card-sub p-2.5 rounded-2xl border border-sub">
                    <div class="text-[9px] text-slate-400 uppercase">Total Tonnage</div>
                    <div class="text-sm font-bold text-white">${curStats.tonnage > 0 ? curStats.tonnage.toLocaleString() + ' lb' : '—'}</div>
                    ${tonDeltaHtml}
                  </div>
                  <div class="bg-card-sub p-2.5 rounded-2xl border border-sub">
                    <div class="text-[9px] text-slate-400 uppercase">Effective Sets</div>
                    <div class="text-sm font-bold text-accent">${curStats.effectiveSets}</div>
                    ${effDeltaHtml}
                  </div>
                </div>
              `;
            })()}

            <div class="space-y-2">
              ${(workout.exercises || []).map(ex => {
          const exName = ex.exercise || ex.name || 'Exercise';
          const exMeta = core.getExMeta ? core.getExMeta(exName) : { w: true, r: true, t: false, rpe: true };
          const cleanMods = sanitizeModifiers(ex.modifiers || []);
          const isDensityRec = ex.scheme === 'Density Block';
          const densityBlockSec = isDensityRec ? (Number(ex.densityTotalSec) || Number(ex.densityElapsedSec) || 0) : 0;
          const totalTimeSec = exMeta.t ? (ex.sets || []).reduce((sum, s) => sum + (s && s.done ? (Number(s.actualTime) || 0) : 0), 0) : 0;
          const setDetails = (ex.sets || []).map((s, idx) => {
            const rawW = Number(s.actualWeight ?? s.weight ?? s.targetWeight ?? 0) || 0;
            const rawR = Number(s.actualReps ?? s.reps ?? s.targetReps ?? 0) || 0;
            const rawT = exMeta.t ? (Number(s.actualTime) || 0) : 0;
            const rawRpe = s.actualRpe ?? s.rpe ?? s.targetRpe ?? 8;
            const effectiveW = getExerciseLoad(exName, rawW, dKey);
            const cleanRpe = roundRpe(rawRpe);
            const displayRpe = cleanRpe <= 5.5 ? '&lt;6.0' : cleanRpe.toFixed(1);
            const rpeSpan = `<span class="${getRpeToneClass(cleanRpe)} font-bold">@${displayRpe}</span>`;
            if (rawT > 0) {
              if (exMeta.w && rawW > 0 && exMeta.r && rawR > 0) return `${idx + 1}. ${effectiveW}lbs × ${rawR}r (${fmtTime(rawT)}) ${rpeSpan}`;
              if (exMeta.w && rawW > 0) return `${idx + 1}. ${effectiveW}lbs × ${fmtTime(rawT)} ${rpeSpan}`;
              if (exMeta.r && rawR > 0) return `${idx + 1}. ${rawR}r (${fmtTime(rawT)}) ${rpeSpan}`;
              return `${idx + 1}. ${fmtTime(rawT)} ${rpeSpan}`;
            }
            return `${idx + 1}. ${effectiveW}lbs × ${rawR}r ${rpeSpan}`;
          }).join(' • ');

                return `
                  <div class="bg-card-sub p-3 rounded-2xl border border-sub space-y-1.5 font-mono text-xs shadow-sm">
                    <div class="flex justify-between items-start">
                      <div>
                        <span class="text-[9px] text-accent uppercase font-bold">${ex.tier || 'Main'} • ${ex.scheme || 'Straight Sets'}${densityBlockSec > 0 ? ` (${fmtTime(densityBlockSec)} Block)` : ''}</span>
                        <h4 class="text-xs font-bold text-white">${ex.exercise}</h4>
                      </div>
                      ${(() => {
                        const dSets = (ex.sets || []).filter(s => s && s.done && Number(s.actualWeight) > 0 && Number(s.actualReps) > 0);
                        let topE1 = 0;
                        dSets.forEach(s => {
                          const est = Math.round(Number(s.actualWeight) / (getPct(s.actualReps, s.actualRpe || 8.0) / 100));
                          if (est > topE1) topE1 = est;
                        });
                        const nl = dSets.reduce((a, s) => a + (Number(s.actualReps) || 0), 0);
                        const avgInt = (topE1 > 0 && nl > 0)
                          ? Math.round((dSets.reduce((a, s) => a + ((Number(s.actualWeight) / topE1) * 100 * (Number(s.actualReps) || 0)), 0) / nl) * 10) / 10
                          : 0;
                        const normVol = avgInt > 0 ? Math.round(nl * (avgInt / 100)) : 0;
                        const volNum = Math.round(ex.tonnage || 0);
                        const timeLine = densityBlockSec > 0
                          ? `<div class="text-[8.5px] text-accent">${fmtTime(densityBlockSec)} Density Block</div>`
                          : (totalTimeSec > 0 && volNum > 0 ? `<div class="text-[8.5px] text-accent">Time: ${fmtTime(totalTimeSec)}</div>` : '');
                        return `<div class="text-right font-mono"><div class="text-[9px] text-slate-300 font-bold">${volNum > 0 ? volNum.toLocaleString() + ' lbs vol' : (totalTimeSec > 0 ? 'Total ' + fmtTime(totalTimeSec) : '0 lbs vol')}</div>${timeLine}${avgInt > 0 ? `<div class="text-[8.5px] text-slate-400">Avg ${avgInt}% • NV ${normVol}</div>` : ''}</div>`;
                      })()}
                    </div>
                    ${cleanMods.length ? `
                      <div class="flex flex-wrap gap-1">
                        ${cleanMods.map(m => `<span class="text-[8px] bg-input text-accent px-1.5 py-0.2 rounded border border-sub">${m}</span>`).join('')}
                      </div>
                    ` : ''}
                    <div class="text-[10px] text-slate-300 pt-1 border-t border-sub/50 leading-relaxed">
                      ${setDetails || 'No completed sets recorded.'}
                    </div>
                    ${(Number(ex.jointDiscomfort) || 0) > 0 ? `<div class="text-[9px] font-bold ${Number(ex.jointDiscomfort) >= 2 ? 'text-rose-300' : 'text-slate-300'} pt-0.5">Joint Discomfort: ${ex.jointDiscomfort}/3</div>` : ''}
                    ${ex.notes ? `<div class="text-[9.5px] text-slate-400 italic pt-0.5">Note: ${ex.notes}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>

            <div class="grid grid-cols-2 md:grid-cols-4 gap-2 pt-1.5 border-t border-sub/60 font-mono text-xs w-full">
              <button type="button" onclick="appActions.deleteHistoricalSession('${dKey}')" class="py-2.5 bg-input hover:bg-red-950/40 text-red-400 border border-sub rounded-2xl font-bold tactile">Delete Log</button>
              <button type="button" onclick="appActions.openCopyModal('${dKey}')" class="py-2.5 bg-card-sub text-slate-300 rounded-2xl font-semibold border border-sub hover:text-white tactile">${ic('copy','w-3.5 h-3.5 mr-1')}Copy To...</button>
              <button type="button" onclick="appActions.editCompletedSession('${dKey}')" class="py-2.5 bg-amber-600 hover:bg-amber-500 rounded-2xl text-black font-bold tactile">${ic('edit','w-3.5 h-3.5 mr-1')}Edit</button>
              <button type="button" onclick="appActions.navigate('calendar', event)" class="py-2.5 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold text-white transition tactile">&larr; Calendar</button>
            </div>
          </main>
        `;
      }


      // 16. NUTRITION & MACROS SCREEN (Rendered by nutrition.js)
      else if (state.screen === 'nutrition') {
        html += (typeof window.renderNutritionScreen === 'function')
          ? window.renderNutritionScreen()
          : `<main class="flex-1 p-6 text-center font-mono text-xs text-slate-400">Nutrition module (nutrition.js) not loaded in index.html.</main>`;
      }


      // 7. PROGRAM DESIGN & ACCOUNT SCREENS (views-manage.js)
      else if (['programming_builder', 'blocks', 'resources', 'profile', 'settings', 'about', 'library', 'splits', 'guide'].includes(state.screen)) {
        html += (typeof window.renderManageScreen === 'function')
          ? window.renderManageScreen(state.screen, { currentRealTimePos })
          : `<main class="flex-1 p-6 text-center font-mono text-xs text-slate-400">Management view module (views-manage.js) not loaded in index.html.</main>`;
      }

      // 8. ANALYTICS & PR SCREENS (views-insights.js)
      else if (['analytics', 'prs'].includes(state.screen)) {
        html += (typeof window.renderInsightsScreen === 'function')
          ? window.renderInsightsScreen(state.screen, { currentRealTimePos })
          : `<main class="flex-1 p-6 text-center font-mono text-xs text-slate-400">Insights view module (views-insights.js) not loaded in index.html.</main>`;
      }

      // ======================================================================
      // MODAL PORTALS (Always Mounted Outside Main Scroller)
      // ======================================================================

      // Modal Portal: On-Demand Block Transition Wizard
      if (state.wizardModal && state.wizardModal.open && state.wizardModal.data) {
        const d = state.wizardModal.data;
        const recRows = (d.recommendations || []).map((rec, idx) => {
          const isApplied = rec.applied !== false;
          let badgeColor = 'text-slate-400 bg-input border-sub';
          if (rec.delta > 0) badgeColor = 'text-emerald-300 bg-emerald-950/60 border-emerald-700';
          else if (rec.delta < 0) badgeColor = 'text-amber-300 bg-amber-950/60 border-amber-700';

          return `
            <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5 font-mono text-xs">
              <div class="flex justify-between items-start">
                <div class="flex items-center space-x-2">
                  <input type="checkbox" ${isApplied ? 'checked' : ''} onchange="appActions.toggleWizardDelta(${idx})" class="w-4 h-4 rounded bg-card-sub border border-sub text-accent focus:ring-0 cursor-pointer">
                  <span class="font-bold text-white text-xs">${rec.muscle}</span>
                </div>
                <div class="flex items-center space-x-1.5">
                  <span class="text-[9px] px-2 py-0.5 rounded border ${badgeColor} font-bold">
                    ${rec.delta > 0 ? `+${rec.delta} Sets` : (rec.delta < 0 ? `${rec.delta} Sets` : 'Hold Volume')}
                  </span>
                  <span class="text-[9px] text-slate-400 font-bold">${rec.targetTier}</span>
                </div>
              </div>

              <div class="flex justify-between text-[9px] text-slate-400 pt-0.5 pl-6">
                <span>Avg: <b class="text-slate-200">${rec.weeklySets} sets/wk</b></span>
                <span>Soreness: <b class="${rec.avgSoreness <= 2.0 ? 'text-red-400' : 'text-slate-200'}">${rec.avgSoreness}/5</b></span>
                <span>MAV Range: ${rec.landmarks.mev}-${rec.landmarks.mav}</span>
              </div>

              <div class="text-[10px] text-slate-300 pl-6 leading-tight pt-0.5">
                ↳ ${rec.reason}
              </div>
            </div>
          `;
        }).join('');

        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-xl p-4 apex-modal space-y-3.5 shadow-2xl my-auto text-xs font-mono max-h-[90vh] flex flex-col">
              <div class="flex justify-between items-start border-b border-sub pb-2">
                <div>
                  <span class="text-[9px] text-accent font-bold uppercase">${ic('wand','w-3.5 h-3.5 mr-1')}End-of-Block Review & Transition</span>
                  <h3 class="text-sm font-bold text-white mt-0.5">Review ${d.currentPhase} Block &rarr; Advance to ${d.nextPhase}</h3>
                </div>
                <button type="button" onclick="appActions.closeBlockWizard()" class="text-slate-400 hover:text-white p-1 text-sm font-bold">✕</button>
              </div>

              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-input p-2 rounded-xl border border-sub">
                  <div class="text-[8px] text-slate-400 uppercase">Avg Readiness</div>
                  <div class="text-xs font-bold text-white mt-0.5">${d.avgReadiness}%</div>
                </div>
                <div class="bg-input p-2 rounded-xl border border-sub">
                  <div class="text-[8px] text-slate-400 uppercase">Foster Load</div>
                  <div class="text-xs font-bold text-pink-300 mt-0.5">${d.avgFosterLoad} AU</div>
                </div>
                <div class="bg-input p-2 rounded-xl border border-sub">
                  <div class="text-[8px] text-slate-400 uppercase">Bodyweight Trajectory</div>
                  <div class="text-xs font-bold ${d.bwVelocity >= 0 ? 'text-teal-300' : 'text-amber-300'} mt-0.5">
                    ${d.bwVelocity > 0 ? '+' : ''}${d.bwVelocity} lbs/wk
                  </div>
                </div>
              </div>

              <div class="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
                ${(d.jointSwapCandidates && d.jointSwapCandidates.length) ? `
                  <div class="p-2.5 bg-rose-950/40 border border-rose-500/60 rounded-2xl space-y-1">
                    <div class="text-[9.5px] text-rose-300 font-bold uppercase">Joint Discomfort Swap Candidates (2+ Sessions ≥ 2/3)</div>
                    ${d.jointSwapCandidates.map(j => `
                      <div class="flex justify-between items-center text-[10px] text-slate-200">
                        <span class="font-bold truncate pr-2">${j.variant}</span>
                        <span class="text-rose-300 shrink-0">${j.count}x logged (peak ${j.maxScore}/3)</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
                <span class="text-[10px] text-accent font-bold uppercase">Granular Tier Recommendations</span>
                ${recRows}
              </div>

              <div class="p-3 bg-input rounded-2xl border border-sub space-y-2">
                <div class="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <div class="text-[10px] font-bold text-slate-200 uppercase">Suggested Anchor Blending</div>
                    <div class="text-[9px] text-slate-400">Re-seeds starting e1RMs &amp; applies checked volume deltas</div>
                  </div>
                  <select onchange="state.wizardModal.data.suggestedBlending = this.value" class="bg-card-sub border border-sub rounded-xl px-2.5 py-1 text-accent font-bold text-xs focus:outline-none">
                    <option value="conservative" ${d.suggestedBlending === 'conservative' ? 'selected' : ''}>Conservative (20% New / 80% Prior)</option>
                    <option value="moderate" ${d.suggestedBlending === 'moderate' ? 'selected' : ''}>Moderate (40% New / 60% Prior)</option>
                    <option value="aggressive" ${d.suggestedBlending === 'aggressive' ? 'selected' : ''}>Aggressive (60% New / 40% Prior)</option>
                  </select>
                </div>
                <div class="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-sub/50">
                  <div>
                    <div class="text-[10px] font-bold text-slate-200 uppercase">Insert 1-Week Bridge Before Next Block</div>
                    <div class="text-[9px] text-slate-400">Inserts a recovery or variation washout week before advancing</div>
                  </div>
                  <div class="flex items-center space-x-1">
                    ${[
                      { k: 'none', lbl: 'None' },
                      { k: 'Deload', lbl: '1w Deload' },
                      { k: 'Pivot / Washout', lbl: '1w Pivot' }
                    ].map(opt => `
                      <button type="button" onclick="appActions.setWizardBridgeType('${opt.k}')" class="px-2 py-1 rounded-lg border text-[9.5px] font-bold tactile ${(d.insertBridgeType || 'none') === opt.k ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-card-sub text-slate-300 border-sub hover:text-white'}">${opt.lbl}</button>
                    `).join('')}
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 pt-1 border-t border-sub/60">
                <button type="button" onclick="appActions.closeBlockWizard()" class="py-2.5 bg-card-sub border border-sub rounded-xl text-slate-300 font-bold tactile">Cancel</button>
                <button type="button" onclick="appActions.commitBlockWizard()" class="py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl text-white font-bold tactile shadow-lg">
                  Commit & Launch Next Block &rarr;
                </button>
              </div>
            </div>
          </div>
        `;
      }

      // Date Action 3-Module Modal
      if (state.dateActionModal.open) {
        const d = state.dateActionModal.d;
        const k = formatIsoDate(state.year, state.month, d);
        const log = state.dayLogs?.[k] || {};
        const focus = getDayFocus(d);
        const hasExplicitBw = (log.weight !== undefined && log.weight !== null && log.weight !== '');
        const curWeightVal = hasExplicitBw ? log.weight : '';
        const hasLoggedWorkout = Boolean(log.workout?.done);
        const isCurrentActiveDay = (isWorkoutActive && state.activeWorkoutDateKey === k);
        const missedSplits = (!isCurrentActiveDay && !hasLoggedWorkout && core.getMissedSplitsForWeek)
          ? core.getMissedSplitsForWeek(k)
          : [];
        const firstMissed = missedSplits.length > 0 ? missedSplits[0] : null;

        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3.5 shadow-2xl my-auto text-xs font-mono">
              <div class="flex justify-between items-center border-b border-sub pb-2">
                <div>
                  <span class="text-[9px] text-accent font-bold uppercase">${monthNames[state.month]} ${d}, ${state.year}</span>
                  <h3 class="text-sm font-bold text-white">${focus}</h3>
                </div>
                <button type="button" onclick="appActions.closeDateActionModal()" class="text-slate-400 hover:text-white p-1 text-sm font-bold">✕</button>
              </div>

              <div class="space-y-2.5">
                <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5">
                  <div class="flex justify-between items-center text-[10px]">
                    <span class="text-teal-300 font-bold uppercase flex items-center space-x-1.5">
                      <span class="w-4 h-4 rounded bg-teal-500/20 border border-teal-500/40 flex items-center justify-center text-teal-300">
                        <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="4"/><rect x="8" y="6" width="8" height="3" rx="1" fill="currentColor"/></svg>
                      </span>
                      <span>Morning Bodyweight</span>
                    </span>
                    <span class="text-slate-400 text-[9px]">${hasExplicitBw ? '✓ Logged' : 'Not Logged'}</span>
                  </div>
                  <div class="flex items-center space-x-2 pt-0.5">
                    <input type="number" step="0.1" inputmode="decimal" placeholder="e.g. 196.2" id="modal-quick-bw-input" value="${curWeightVal}" class="flex-1 bg-card-sub border border-sub rounded-xl px-2.5 py-1.5 text-white font-bold text-xs focus:outline-none">
                    <span class="text-slate-400 text-[10px] font-bold">lbs</span>
                    <button type="button" onclick="appActions.quickSaveBw('${k}', document.getElementById('modal-quick-bw-input').value)" class="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold text-[10px] tactile shadow">
                      Save
                    </button>
                  </div>
                </div>

                <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5">
                  <div class="flex justify-between items-center text-[10px]">
                    <span class="text-pink-300 font-bold uppercase flex items-center space-x-1.5">
                      <span class="w-4 h-4 rounded bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-300">
                        <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                      </span>
                      <span>Physiological Readiness</span>
                    </span>
                    <span class="text-slate-300 font-bold text-[10px]">${log.recovery?.score ? log.recovery.score + '% (' + (log.recovery.band || 'Optimal') + ')' : 'Pending'}</span>
                  </div>
                  <button type="button" onclick="state.selectedDay=${d}; appActions.closeDateActionModal(); appActions.navigate('checkin')" class="w-full py-2 bg-card-sub hover:bg-slate-900 border border-sub text-pink-300 rounded-xl font-bold text-[10px] flex items-center justify-center space-x-1.5 tactile">
                    <span>${log.recovery?.score ? 'Update Check-In' : 'Complete 7-Point Intake'}</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5">
                  <div class="flex justify-between items-center text-[10px]">
                    <span class="text-indigo-300 font-bold uppercase flex items-center space-x-1.5">
                      <span class="w-4 h-4 rounded bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
                        <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12h20M6 8v8M18 8v8M4 10v4M20 10v4"/></svg>
                      </span>
                      <span>Workout Session</span>
                    </span>
                    <span class="text-[9px] text-slate-400 font-bold">${isCurrentActiveDay ? 'In Progress' : (hasLoggedWorkout ? 'Completed' : 'Scheduled')}</span>
                  </div>

                  ${isCurrentActiveDay ? `
                    <button type="button" onclick="appActions.closeDateActionModal(); appActions.navigate('logger')" class="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[10px] flex items-center justify-center space-x-1.5 tactile shadow">
                      <span>Resume Active Workout</span>
                      <span>&rarr;</span>
                    </button>
                  ` : (hasLoggedWorkout ? `
                    <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button type="button" onclick="appActions.viewCompletedSession('${k}')" class="py-2 bg-emerald-950/60 border border-emerald-800 text-emerald-300 rounded-xl font-bold text-[10px] tactile">
                        Review Log
                      </button>
                      <button type="button" onclick="appActions.editCompletedSession('${k}')" class="py-2 bg-card-sub border border-sub text-slate-200 rounded-xl font-bold text-[10px] tactile">
                        Edit Sets
                      </button>
                    </div>
                  ` : `
                    <div class="space-y-1.5 pt-0.5">
                      ${firstMissed ? `
                        <div class="grid grid-cols-2 gap-1.5">
                          <button type="button" onclick="state.selectedDay=${d}; appActions.initStaging({ mode: 'catchup', splitName: '${firstMissed.splitName.replace(/'/g, "\\'")}' })" class="py-2 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-[9.5px] leading-tight text-center tactile shadow">
                            <div class="text-[8px] uppercase opacity-80">Catch Up (${firstMissed.dayName})</div>
                            <div class="truncate">${firstMissed.splitName}</div>
                          </button>
                          <button type="button" onclick="state.selectedDay=${d}; appActions.initStaging({ mode: 'plan' })" class="py-2 px-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-[9.5px] leading-tight text-center tactile shadow">
                            <div class="text-[8px] uppercase opacity-80">Today's Split</div>
                            <div class="truncate">${focus}</div>
                          </button>
                        </div>
                      ` : `
                        <button type="button" onclick="state.selectedDay=${d}; appActions.initStaging({ mode: 'plan' })" class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-[10px] flex items-center justify-center space-x-1.5 tactile shadow">
                          <span>Continue Plan</span>
                          <span>&rarr;</span>
                        </button>
                      `}
                      <div class="grid grid-cols-2 gap-1.5">
                        <button type="button" onclick="state.selectedDay=${d}; appActions.initStaging({ mode: 'custom' })" class="py-1.5 bg-card-sub hover:bg-slate-800 border border-sub text-slate-200 rounded-xl font-bold text-[9.5px] tactile">
                          Custom Session
                        </button>
                        <button type="button" onclick="state.selectedDay=${d}; appActions.initStaging({ mode: 'blank' })" class="py-1.5 bg-card-sub hover:bg-slate-800 border border-sub text-slate-300 rounded-xl font-bold text-[9.5px] tactile">
                          Blank Slate
                        </button>
                      </div>
                    </div>
                  `)}
                </div>

                <div class="bg-input p-3 rounded-2xl border border-sub space-y-1.5">
                  <div class="flex justify-between items-center text-[10px]">
                    <span class="text-emerald-300 font-bold uppercase flex items-center space-x-1.5">
                      <span class="w-4 h-4 rounded bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-300"><svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg></span>
                      <span>Nutrition & Macros</span>
                    </span>
                    <span class="text-slate-300 font-bold text-[10px]">${log.nutrition?.totals?.kcal ? log.nutrition.totals.kcal + ' kcal (' + (log.nutrition.totals.p || 0) + 'g P)' : 'Not Logged'}</span>
                  </div>
                  <button type="button" onclick="appActions.openNutritionForDate('${k}')" class="w-full py-2 bg-card-sub hover:bg-slate-900 border border-sub text-emerald-300 rounded-xl font-bold text-[10px] flex items-center justify-center space-x-1.5 tactile">
                    <span>${log.nutrition?.totals?.kcal ? 'View / Add Foods' : 'Log Meals & Macros'}</span>
                    <span>&rarr;</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Planner Modal
      if (state.plannerModal.open) {
        const { ex, mods, exIdx, weight, reps, rpe, withMods, savedMsg } = state.plannerModal;
        const cleanRpe = roundRpe(rpe);
        const pE1 = getE1RM(weight, reps, cleanRpe);
        const pPct = (pE1 && Number(weight)) ? Math.round((Number(weight) / pE1) * 1000) / 10 : getPct(reps, cleanRpe);
        const history = getLiftHistory(ex, withMods, mods);

        const plannerExMeta = core.getExMeta ? core.getExMeta(ex) : { w: true, r: true, t: false, rpe: true };
        const historyHtml = history.length ? history.map(h => {
          const modText = h.modifiers && h.modifiers.length ? `[${h.modifiers.join(', ')}]` : 'Standard';
          const doneSets = (h.sets || []).filter(s => s && s.done);
          const isDensityP = h.scheme === 'Density Block';
          const dBlockSec = isDensityP ? (Number(h.densityTotalSec) || Number(h.densityElapsedSec) || 0) : 0;
          const totalTimeSec = plannerExMeta.t ? doneSets.reduce((sum, s) => sum + (Number(s.actualTime) || 0), 0) : 0;
          const bestTimeSec = plannerExMeta.t ? Math.max(0, ...doneSets.map(s => Number(s.actualTime) || 0)) : 0;
          const setDetails = doneSets.map(s => {
            const w = Number(s.actualWeight) || 0;
            const r = Number(s.actualReps) || 0;
            const t = plannerExMeta.t ? (Number(s.actualTime) || 0) : 0;
            const rpeTag = (s.actualRpe || s.rpe) ? `@${s.actualRpe || s.rpe}` : '';
            if (t > 0 || plannerExMeta.t) {
              const tStr = t > 0 ? fmtTime(t) : '';
              if (w > 0 && r > 0) return `${w}x${r}r${tStr ? ` (${tStr})` : ''}${rpeTag}`;
              if (w > 0 && tStr) return `${w}lbs×${tStr}${rpeTag}`;
              if (r > 0 && tStr) return `${r}r (${tStr})${rpeTag}`;
              if (tStr) return `${tStr}${rpeTag}`;
            }
            return `${w}x${r}${rpeTag}`;
          }).join(', ');

          const blockTag = dBlockSec > 0 ? ` • ${fmtTime(dBlockSec)} Block` : (totalTimeSec > 0 ? ` • ${fmtTime(totalTimeSec)}` : '');
          const topRightStat = h.topE1
            ? `${h.topE1} lbs e1RM${blockTag}`
            : (dBlockSec > 0 ? `${fmtTime(dBlockSec)} Block` : (bestTimeSec > 0 ? `Best ${fmtTime(bestTimeSec)} • Tot ${fmtTime(totalTimeSec)}` : ''));

          return `
            <div class="bg-input p-2 rounded-xl border border-sub space-y-1">
              <div class="flex justify-between items-center text-[10px]">
                <span class="font-bold text-white">${h.date}</span>
                <span class="text-accent font-bold">${topRightStat}</span>
              </div>
              <div class="flex justify-between items-center text-[9px] text-slate-400">
                <span class="truncate max-w-[155px]">${modText} • ${h.scheme}</span>
                <span class="text-slate-300 font-mono text-right">${setDetails || (totalTimeSec > 0 ? fmtTime(totalTimeSec) : `${h.totalReps} reps`)}</span>
              </div>
            </div>
          `;
        }).join('') : `<div class="text-center py-4 text-slate-500 text-[10px]">No completed sessions found for this ${withMods ? 'variant tag' : 'movement'}.</div>`;
// Build Planner Load Calculator Drawer
    let plannerCalcHtml = '';
    if (state.plannerCalcOpen) {
      const calc = state.plannerCalcState || { reps: 8, rpe: 8.0, modPct: 0, directPct: '' };
      const baseE1rm = Number(pE1 || 0);
      const rounding = Number(state.settings?.rounding) || 5;

      let effectivePct = 0;
      if (calc.directPct !== '' && !isNaN(Number(calc.directPct))) {
        effectivePct = Number(calc.directPct);
      } else {
  const rawPct = typeof getPct === 'function' ? getPct(Number(calc.reps) || 8, Number(calc.rpe) || 8.0) : 80.7;
  const basePct = rawPct <= 1 ? rawPct * 100 : rawPct;
  effectivePct = Math.round((basePct + (Number(calc.modPct) || 0)) * 10) / 10;
}

      const calculatedLoad = baseE1rm > 0 
        ? (typeof roundLoad === 'function' ? roundLoad(baseE1rm * (effectivePct / 100), rounding) : Math.round((baseE1rm * (effectivePct / 100)) / rounding) * rounding) 
        : 0;

      let rpeOptions = '';
      [6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].forEach(r => {
        rpeOptions += `<option value="${r}" ${Number(calc.rpe) === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`;
      });

      plannerCalcHtml = `
        <div class="mb-3 p-2.5 rounded-xl bg-card-sub border border-amber-500/30 font-mono space-y-2 text-xs" onclick="event.stopPropagation()">
          <div class="flex justify-between items-center text-[10px]">
            <span class="text-slate-400 uppercase tracking-wider">
              Planner e1RM: <strong class="text-accent">${baseE1rm > 0 ? baseE1rm + ' lbs' : 'None'}</strong>
            </span>
            <span id="planner-calc-result" class="text-xs font-bold text-amber-300">
              Result: <span class="text-white text-sm font-bold">${calculatedLoad} lbs</span> @ ${effectivePct.toFixed(1)}%
            </span>
          </div>

          <div class="grid grid-cols-4 gap-1.5">
            <div>
              <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Reps</label>
              <input type="number" min="1" max="30" value="${calc.reps}" 
                onchange="appActions.updatePlannerCalc('reps', Number(this.value))"
                class="w-full bg-input border border-sub rounded-lg py-1 text-center text-white text-xs font-bold focus:outline-none">
            </div>
            <div>
              <label class="block text-[8px] uppercase text-slate-400 mb-0.5">RPE</label>
              <select onchange="appActions.updatePlannerCalc('rpe', Number(this.value))"
                class="w-full bg-input border border-sub rounded-lg py-1 text-center text-accent text-xs font-bold focus:outline-none">
                ${rpeOptions}
              </select>
            </div>
            <div>
              <label class="block text-[8px] uppercase text-slate-400 mb-0.5">% Mod</label>
              <input type="number" step="0.5" value="${calc.modPct || 0}" placeholder="±%" 
                onchange="appActions.updatePlannerCalc('modPct', Number(this.value))"
                class="w-full bg-input border border-sub rounded-lg py-1 text-center text-amber-400 text-xs font-bold focus:outline-none">
            </div>
            <div>
              <label class="block text-[8px] uppercase text-slate-400 mb-0.5">Direct %</label>
              <input type="number" step="1" value="${calc.directPct}" placeholder="Auto" 
                oninput="appActions.updatePlannerCalc('directPct', this.value)"
                class="w-full bg-input border border-sub rounded-lg py-1 text-center text-blue-300 text-xs font-bold focus:outline-none">
            </div>
          </div>

          <div class="flex justify-between items-center pt-1 border-t border-sub/50">
            <span id="planner-calc-sub" class="text-[9px] text-slate-500">
              ${calc.directPct ? 'Direct % active' : `${calc.reps}r @${Number(calc.rpe).toFixed(1)} ${Number(calc.modPct) >= 0 ? '+' : ''}${calc.modPct}%`}
            </span>
            <button type="button" id="planner-calc-apply-btn"
              onclick="appActions.applyPlannerCalc(${calculatedLoad}, ${Number(calc.reps) || 8})"
              class="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[10px] font-bold shadow-sm transition-colors">
              ↳ Apply to Planner Input
            </button>
          </div>
        </div>
      `;
    }
        html += `
        <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
          <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3 shadow-2xl my-auto text-xs font-mono max-h-[88vh] flex flex-col">
            
            <div class="flex justify-between items-center border-b border-sub pb-2">
              <div>
                <span class="font-bold text-accent text-sm">${ic('chart','w-4 h-4 text-accent mr-1')}Planner: ${ex}</span>
              </div>
              <div class="flex items-center space-x-1.5">
                <button type="button" onclick="appActions.openRpeMatrixModal('${ex}')" class="p-1.5 rounded-lg bg-input border border-sub text-slate-300 hover:text-accent tactile" title="RPE Matrix">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                </button>
                <button type="button" onclick="appActions.togglePlannerCalc()" title="Load Calculator" class="p-1.5 rounded-lg border transition-colors flex items-center justify-center tactile ${state.plannerCalcOpen ? 'bg-accent/20 text-accent border-accent/60 shadow-sm' : 'bg-input text-slate-400 hover:text-white border-sub'}">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                </button>
                <button type="button" onclick="appActions.closePlanner()" class="p-1.5 rounded-lg bg-input border border-sub text-slate-400 hover:text-white leading-none tactile">✕</button>
              </div>
            </div>

              ${plannerCalcHtml}

              ${savedMsg ? `
                <div class="p-2 bg-emerald-950/60 border border-emerald-800 text-emerald-300 rounded-xl text-[10px] text-center font-bold animate-pulse">
                  ${savedMsg}
                </div>
              ` : ''}

              <div class="grid grid-cols-12 gap-1.5">
                <div class="col-span-4">
                  <label class="text-[9px] text-slate-400 uppercase">Weight</label>
                  <input type="number" step="2.5" value="${weight}" oninput="appActions.updatePlannerInput('weight', this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-white text-center font-bold mt-0.5 focus:outline-none">
                </div>
                <div class="col-span-4">
                  <label class="text-[9px] text-slate-400 uppercase">Reps</label>
                  <input type="number" min="1" max="25" value="${reps}" oninput="appActions.updatePlannerInput('reps', this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-white text-center font-bold mt-0.5 focus:outline-none">
                </div>
                <div class="col-span-4">
                  <label class="text-[9px] text-slate-400 uppercase">RPE</label>
                  <select onchange="appActions.updatePlannerInput('rpe', this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-white text-xs mt-0.5 focus:outline-none font-bold">
                    <option value="5.5" ${cleanRpe <= 5.5 ? 'selected' : ''}>&lt;6.0</option>
                    ${[6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].map(r => `<option value="${r}" ${cleanRpe === r ? 'selected' : ''}>@${r.toFixed(1)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="p-2.5 bg-input rounded-2xl border border-sub flex justify-between items-center">
                <div class="text-[10px] text-slate-400">Intensity: <b id="planner-pct-display" class="text-slate-200">${pPct}%</b></div>
                <div id="planner-e1-display" class="text-base font-black text-accent">${pE1} lbs e1RM</div>
              </div>

              <button type="button" onclick="appActions.savePlannerToLift(${exIdx})" class="w-full py-2.5 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold text-white text-xs tactile shadow-lg">
                Set ${pE1} lbs as e1RM & Update Targets
              </button>

              <div class="pt-2 border-t border-sub space-y-2 flex-1 min-h-0 flex flex-col">
                <div class="flex justify-between items-center">
                  <span class="text-[10px] text-accent font-bold uppercase">Performance History</span>
                  <button type="button" onclick="appActions.togglePlannerHistoryFilter()" class="text-[9px] bg-input px-2 py-0.5 rounded-lg border border-sub text-slate-300 hover:text-white transition tactile font-bold">
                    ${withMods ? 'Filter: Exact Modifiers' : 'Filter: Base Lift'}
                  </button>
                </div>
                <div class="space-y-1.5 overflow-y-auto max-h-44 pr-1 flex-1">
                  ${historyHtml}
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Copy Modal
      if (state.copyModal.open) {
        const { sourceDateKey, targetYear, targetMonth, targetDay } = state.copyModal;
        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3 shadow-2xl my-auto text-xs font-mono">
              <div class="flex justify-between items-center border-b border-sub pb-2">
                <span class="font-bold text-white text-sm">${ic('copy','w-4 h-4 text-accent mr-1')}Copy Workout Plan</span>
                <button type="button" onclick="appActions.closeCopyModal()" class="text-slate-400 hover:text-white p-1">✕</button>
              </div>
              <div class="space-y-2">
                <div class="text-[11px] text-slate-300">Copy slots from <b class="text-accent">${sourceDateKey}</b> to:</div>
                <div class="grid grid-cols-3 gap-1.5">
                  <input type="number" value="${targetYear}" onchange="appActions.setCopyTarget('targetYear', this.value)" class="bg-input border border-sub rounded-xl p-2 text-white text-center">
                  <select onchange="appActions.setCopyTarget('targetMonth', this.value)" class="bg-input border border-sub rounded-xl p-2 text-white text-xs">
                    ${monthNames.map((m, idx) => `<option value="${idx}" ${targetMonth === idx ? 'selected' : ''}>${m.slice(0,3)}</option>`).join('')}
                  </select>
                  <input type="number" min="1" max="31" value="${targetDay}" onchange="appActions.setCopyTarget('targetDay', this.value)" class="bg-input border border-sub rounded-xl p-2 text-white text-center">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2 pt-2">
                <button type="button" onclick="appActions.closeCopyModal()" class="py-2.5 bg-card-sub border border-sub rounded-xl text-slate-300 font-bold tactile">Cancel</button>
                <button type="button" onclick="appActions.confirmCopyTemplate()" class="py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl text-white font-bold tactile shadow-lg">Confirm Copy</button>
              </div>
            </div>
          </div>
        `;
      }

      // Finish Modal
      if (state.finishModal.open) {
        const curDur = state.finishModal.dur || 45;
        const curSrpe = roundRpe(state.finishModal.srpe || 7.5);
        const srpePills = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0, 9.5, 10.0].map(r => {
          const isSelected = (curSrpe === r) || (r === 5.5 && curSrpe <= 5.5);
          return `
            <button type="button" onclick="appActions.setFinishSrpe(${r})" class="py-2 rounded-xl text-xs font-bold border font-mono transition tactile ${isSelected ? 'bg-blue-600 text-white border-blue-400 shadow' : 'bg-input text-slate-300 border-sub'}">
              ${r === 5.5 ? '&lt;6.0' : r.toFixed(1)}
            </button>
          `;
        }).join('');

        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3.5 shadow-2xl my-auto text-xs font-mono">
              <div class="flex justify-between items-center border-b border-sub pb-2">
                <span class="font-bold text-white text-sm">${ic('flag','w-4 h-4 text-accent mr-1')}Finish & Save Session</span>
                <button type="button" onclick="appActions.closeFinishModal()" class="text-slate-400 hover:text-white p-1">✕</button>
              </div>
              
              <div class="space-y-3">
                <div>
                  <div class="flex justify-between items-center mb-1">
                    <label class="text-[10px] uppercase text-slate-400 font-bold">Session Duration</label>
                    <span class="text-xs font-bold text-accent font-mono">${curDur} Minutes</span>
                  </div>
                  <div class="flex items-center space-x-2">
                    <button type="button" onclick="appActions.adjFinishDur(-5)" class="px-3 py-2 bg-input border border-sub rounded-xl text-slate-300 font-bold tactile hover:text-white">-5m</button>
                    <input type="number" value="${curDur}" oninput="appActions.setFinishDur(this.value)" class="flex-1 bg-input border border-sub rounded-xl p-2 text-white font-mono text-center text-sm focus:outline-none font-bold">
                    <button type="button" onclick="appActions.adjFinishDur(5)" class="px-3 py-2 bg-input border border-sub rounded-xl text-slate-300 font-bold tactile hover:text-white">+5m</button>
                  </div>
                </div>

                <div class="space-y-1.5">
                  <div class="flex justify-between items-center">
                    <span class="text-[10px] uppercase text-slate-400 font-bold">Session Foster RPE (sRPE)</span>
                    <span class="font-bold text-accent text-xs">${curSrpe <= 5.5 ? '&lt;6.0' : curSrpe.toFixed(1)} / 10</span>
                  </div>
                  <div class="grid grid-cols-5 gap-1.5 pt-0.5">
                    ${srpePills}
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 pt-1 border-t border-sub/60">
                <button type="button" onclick="appActions.closeFinishModal()" class="py-2.5 bg-card-sub border border-sub rounded-xl text-slate-300 font-bold tactile">Resume</button>
                <button type="button" onclick="appActions.confirmFinishSession()" class="py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-white font-bold tactile shadow-lg">Confirm & Save</button>
              </div>
            </div>
          </div>
        `;
      }

      // Supabase Auth Modal
      if (state.authModal.open) {
        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3 shadow-2xl my-auto max-h-[88vh] overflow-y-auto font-mono text-xs">
              <div class="flex justify-between items-center border-b border-sub pb-2">
                <span class="text-xs font-bold text-white">${ic('cloud','w-4 h-4 text-accent mr-1')}Supabase Cloud Sync</span>
                <button type="button" onclick="appActions.closeAuthModal()" class="text-slate-400 hover:text-white p-1">✕</button>
              </div>

              ${state.authModal.msg ? `
                <div class="p-2.5 rounded-xl text-[11px] leading-tight ${state.authModal.msgType === 'err' ? 'bg-red-950/60 border border-red-800 text-red-300' : 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'}">
                  ${state.authModal.msg}
                </div>
              ` : ''}

              ${state.user ? (() => {
                const tel = core.getCloudSyncTelemetry
                  ? core.getCloudSyncTelemetry()
                  : { lastSyncRel: 'Unknown', lastSyncClock: '', pendingCount: 0, hasUnsynced: false };
                return `
                <div class="space-y-2">
                  <div class="p-2.5 bg-input rounded-2xl border border-sub space-y-2">
                    <div>
                      <div class="text-[10px] text-slate-400">Account Logged In:</div>
                      <div class="text-emerald-400 font-bold truncate">${state.user.email}</div>
                      <div class="text-[9px] text-blue-400 mt-0.5">⚡ Realtime Sync Active</div>
                    </div>
                    <div class="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-sub/60 text-center">
                      <div class="bg-card-sub p-1.5 rounded-xl border border-sub">
                        <div class="text-[8px] text-slate-400 uppercase font-bold">Last Synced</div>
                        <div class="text-[10.5px] font-bold text-white mt-0.5">${tel.lastSyncRel}${tel.lastSyncClock ? ` <span class="text-[8.5px] text-slate-400 font-normal">(${tel.lastSyncClock})</span>` : ''}</div>
                      </div>
                      <div class="bg-card-sub p-1.5 rounded-xl border border-sub">
                        <div class="text-[8px] text-slate-400 uppercase font-bold">Pending Edits</div>
                        <div class="text-[10.5px] font-bold mt-0.5 ${tel.pendingCount > 0 ? 'text-accent' : 'text-emerald-400'}">${tel.pendingCount > 0 ? `${tel.pendingCount} queued` : '0 pending'}</div>
                      </div>
                    </div>
                  </div>`;
              })() + `
                  <button type="button" onclick="window.pushToCloud(true)" class="w-full py-2.5 bg-emerald-600 font-bold rounded-2xl text-white tactile shadow-md">
                    Force Sync to Cloud &rarr;
                  </button>
                  <button type="button" onclick="window.pullFromCloud(true)" class="w-full py-2.5 bg-blue-600 font-bold rounded-2xl text-white tactile shadow-md">
                    Pull Latest Data &rarr;
                  </button>
                  <button type="button" onclick="appActions.handleSignOut()" class="w-full py-2 bg-card-sub text-red-400 rounded-2xl border border-sub tactile">
                    Log Out
                  </button>
                </div>
              ` : `
                <div class="space-y-2.5">
                  <div class="flex justify-between items-center text-[10px] text-slate-400 pb-1">
                    <span class="text-emerald-400 font-semibold">✓ Anon Public Key Embedded</span>
                  </div>

                  <div class="grid grid-cols-2 gap-1 p-1 bg-input rounded-2xl border border-sub">
                    <button type="button" onclick="appActions.setAuthMode('login')" class="py-1.5 rounded-xl text-center font-bold tactile ${state.authModal.mode === 'login' ? 'bg-blue-600 text-white shadow' : 'text-slate-400'}">Sign In</button>
                    <button type="button" onclick="appActions.setAuthMode('signup')" class="py-1.5 rounded-xl text-center font-bold tactile ${state.authModal.mode === 'signup' ? 'bg-blue-600 text-white shadow' : 'text-slate-400'}">Sign Up</button>
                  </div>
                  <div>
                    <label class="text-[9px] text-slate-400 uppercase">Email</label>
                    <input type="email" value="${state.authModal.email || ''}" oninput="appActions.setAuthEmail(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-white focus:outline-none mt-0.5 font-mono">
                  </div>
                  <div>
                    <label class="text-[9px] text-slate-400 uppercase">Password</label>
                    <input type="password" value="${state.authModal.password || ''}" oninput="appActions.setAuthPassword(this.value)" class="w-full bg-input border border-sub rounded-xl p-2 text-white focus:outline-none mt-0.5 font-mono">
                  </div>
                  <button type="button" onclick="appActions.handleAuthSubmit()" class="w-full py-3 bg-blue-600 hover:bg-blue-500 font-bold rounded-2xl text-white text-xs transition tactile shadow-lg">
                    ${state.authModal.mode === 'login' ? 'Sign In & Connect' : 'Create Account'}
                  </button>
                </div>
              `}
            </div>
          </div>
        `;
      }

      // Movement Config / Add Modal
      if (state.modal.open) {
        const catOptions = alphaSort(Object.keys(state.exercises || {})).map(c => `
          <option value="${c}" ${state.modal.cat === c ? 'selected' : ''}>${c}</option>
        `).join('');

        const exOptions = alphaSort(state.exercises[state.modal.cat] || []).map(e => `
          <option value="${e}" ${state.modal.ex === e ? 'selected' : ''}>${e}</option>
        `).join('');

        const cleanModalMods = sanitizeModifiers(state.modal.mods);
        const modifierSections = [...(state.modifierCats || [])].sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { sensitivity: 'base' })).map(cat => `
          <div class="space-y-1">
            <span class="text-[8px] font-mono uppercase text-slate-400 font-bold">${cat.name}</span>
            <div class="flex flex-wrap gap-1">
              ${alphaSort(cat.opts).map(opt => `
                <button type="button" onclick="appActions.toggleMod('${opt}')" class="text-[9px] px-2 py-0.5 rounded-lg font-mono transition tactile ${cleanModalMods.includes(opt) ? 'bg-slate-200 text-black font-bold shadow' : 'bg-input text-slate-400 border border-sub'}">
                  ${opt}
                </button>
              `).join('')}
            </div>
          </div>
        `).join('');

        html += `
          <div class="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 z-50 overflow-y-auto apex-backdrop" onclick="event.stopPropagation()">
            <div class="bg-card border border-sub rounded-3xl w-full max-w-sm p-4 apex-modal space-y-3 shadow-2xl my-auto max-h-[88vh] overflow-y-auto font-mono text-xs">
              <div class="flex justify-between font-bold border-b border-sub pb-2 text-slate-200">
                <span>${state.modal.isSplitEditor ? '+ Add Slot to Blueprint' : (state.modal.isNew ? '+ Add Movement' : 'Configure Movement')}</span>
                <button type="button" onclick="appActions.closeModal()" class="text-slate-400 hover:text-white p-1">✕</button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="text-[9px] text-slate-400 uppercase">Category</label>
                  <select onchange="appActions.onModalCatChange(this.value)" class="w-full bg-input border border-sub rounded-xl p-1.5 text-white mt-0.5 focus:outline-none">
                    ${catOptions}
                  </select>
                </div>
                <div>
                  <label class="text-[9px] text-slate-400 uppercase">Exercise</label>
                  <select onchange="appActions.setModalEx(this.value)" class="w-full bg-input border border-sub rounded-xl p-1.5 text-white mt-0.5 focus:outline-none">
                    ${exOptions}
                  </select>
                </div>
              </div>

              <div class="space-y-1.5 pt-1 border-t border-sub/60">
                <div class="flex justify-between items-center text-[10px]">
                  <span class="text-slate-400 font-semibold uppercase">Prescription Scheme:</span>
                  <select onchange="appActions.setModalScheme(this.value)" class="bg-input border border-sub rounded-xl px-2.5 py-1 text-slate-200 focus:outline-none max-w-[210px] truncate font-bold text-xs">
                    <optgroup label="Hypertrophy Schemes">
                      ${alphaSort(hypertrophySchemes).map(s => `<option value="${s}" ${state.modal.scheme === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </optgroup>
                    <optgroup label="Strength & Force Schemes">
                      ${alphaSort(strengthSchemes).map(s => `<option value="${s}" ${state.modal.scheme === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </optgroup>
                  </select>
                </div>
              </div>

              <div class="space-y-2 max-h-40 overflow-y-auto pr-1 border-t border-sub/50 pt-1.5">${modifierSections}</div>
              <button type="button" onclick="appActions.applyConfig()" class="w-full py-2.5 bg-blue-600 hover:bg-blue-500 rounded-2xl text-xs font-bold text-white transition tactile shadow-lg">
                ${state.modal.isSplitEditor ? 'Add Slot to Blueprint' : (state.modal.isNew ? 'Add Movement & Build Sets' : 'Apply Configuration')}
              </button>
            </div>
          </div>
        `;
      }


      html += `
        <footer class="pt-2 border-t border-sub/50 flex justify-between items-center text-[9px] font-mono text-slate-500 shrink-0" onclick="appActions.closeCardMenu()">
          <span>APEX Training Engine ${core.APP_VERSION || 'v4.6.5-PWA'}</span>
          <span>${state.user ? 'Connected (' + state.user.email.split('@')[0] + ')' : 'Offline PWA Mode'}</span>
        </footer>
      `;
      if (state.rpeMatrixModal && state.rpeMatrixModal.open) {
  html += `
    <div class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 backdrop-blur-sm animate-fade">
      <div class="bg-card border border-sub rounded-2xl p-4 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3 shadow-2xl">
        <div class="flex justify-between items-center border-b border-sub pb-2">
          <span class="font-bold text-sm text-white font-mono">${state.rpeMatrixModal.exName}</span>
          <button type="button" onclick="appActions.closeRpeMatrixModal()" class="text-slate-400 hover:text-white text-base">✕</button>
        </div>
        ${renderRpeMatrixComponent({ title: state.rpeMatrixModal.exName, sets: state.rpeMatrixModal.sets, isModal: true })}
      </div>
    </div>
  `;
}
      if (state.schemeInfoModal && state.schemeInfoModal.open) {
        html += `
          <div class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 backdrop-blur-sm" onclick="appActions.closeSchemeInfoModal()">
            <div class="bg-card border border-sub rounded-3xl p-4 w-full max-w-sm space-y-3 shadow-2xl font-mono text-xs" onclick="event.stopPropagation()">
              <div class="flex justify-between items-center border-b border-sub pb-2">
                <div class="flex items-center space-x-2">
                  <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <span class="font-bold text-sm text-white">${state.schemeInfoModal.scheme}</span>
                </div>
                <button type="button" onclick="appActions.closeSchemeInfoModal()" class="text-slate-400 hover:text-white text-base">✕</button>
              </div>
              <div class="flex items-center justify-between text-[10px] text-slate-400 bg-input px-3 py-1.5 rounded-xl border border-sub">
                <span>Pattern: <b class="text-slate-200 capitalize">${String(state.schemeInfoModal.pattern || 'straight').replace('_', ' ')}</b></span>
                <span>Target Rest: <b class="text-accent">${state.schemeInfoModal.restSeconds || 120}s</b></span>
              </div>
              <div class="p-3 bg-input/70 rounded-2xl border border-sub text-[11px] text-slate-200 leading-relaxed">
                ${state.schemeInfoModal.text}
              </div>
              <button type="button" onclick="appActions.closeSchemeInfoModal()" class="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs tactile">
                Got It
              </button>
            </div>
          </div>
        `;
      }
      if (state.confirmModal && state.confirmModal.open) {
        const isDanger = (state.confirmModal.tone || 'danger') === 'danger';
        html += `
          <div class="fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm" onclick="appActions.confirmModalCancel()">
            <div class="bg-card border ${isDanger ? 'border-rose-500/50' : 'border-sub'} rounded-3xl p-4 w-full max-w-sm space-y-3.5 shadow-2xl font-mono text-xs" onclick="event.stopPropagation()">
              <div class="flex items-center justify-between border-b border-sub pb-2">
                <span class="font-bold text-sm ${isDanger ? 'text-rose-300' : 'text-white'}">${state.confirmModal.title || 'Confirm Action'}</span>
                <button type="button" onclick="appActions.confirmModalCancel()" class="text-slate-400 hover:text-white text-base leading-none">✕</button>
              </div>
              <p class="text-[11px] text-slate-200 leading-relaxed">${state.confirmModal.message || 'Are you sure?'}</p>
              <div class="grid grid-cols-2 gap-2 pt-1">
                <button type="button" onclick="appActions.confirmModalCancel()" class="py-2.5 bg-input hover:bg-slate-800 border border-sub text-slate-300 font-bold rounded-xl text-xs tactile">
                  Cancel
                </button>
                <button type="button" onclick="appActions.confirmModalAccept()" class="py-2.5 ${isDanger ? 'bg-rose-600 hover:bg-rose-500' : 'bg-blue-600 hover:bg-blue-500'} text-white font-bold rounded-xl text-xs shadow-lg tactile">
                  ${state.confirmModal.confirmLabel || 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        `;
      }
      if (state.quickSwapModal && state.quickSwapModal.open) {
        const swIdx = state.quickSwapModal.exIdx;
        const swEx = state.activeWorkout?.[swIdx];
        if (swEx) {
          const suggestions = core.getJointSafeSwapSuggestions
            ? core.getJointSafeSwapSuggestions(swEx.exercise, swEx.category)
            : [];
          html += `
            <div class="fixed inset-0 z-[65] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3" onclick="appActions.closeQuickSwap()">
              <div class="bg-card border border-sub rounded-3xl w-full max-w-md p-4 space-y-3 shadow-2xl font-mono text-xs max-h-[85vh] flex flex-col" onclick="event.stopPropagation()">
                <div class="flex justify-between items-center border-b border-sub pb-2">
                  <div>
                    <span class="text-[9px] text-accent font-bold uppercase">Joint-Safe Quick Swap</span>
                    <h3 class="text-sm font-bold text-white mt-0.5">Replace: ${swEx.exercise}</h3>
                  </div>
                  <button type="button" onclick="appActions.closeQuickSwap()" class="text-slate-400 hover:text-white text-base">✕</button>
                </div>
                <div class="text-[10px] text-slate-400">
                  Keeps <b class="text-accent">${swEx.scheme}</b> and scales open sets to the replacement's anchor e1RM.
                </div>
                <div class="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
                  ${suggestions.length ? suggestions.map(opt => {
                    const estE1 = state.anchorE1rms?.[opt.exercise] || state.e1rms?.[opt.exercise] || 135;
                    return `
                      <button type="button" onclick="appActions.applyQuickSwap(${swIdx}, '${String(opt.exercise).replace(/'/g, "\'")}', '${String(opt.category).replace(/'/g, "\'")}')"
                        class="w-full text-left p-2.5 rounded-xl bg-input hover:bg-card-sub border ${opt.isIrritated ? 'border-rose-500/40 opacity-75' : 'border-sub hover:border-accent'} flex justify-between items-center gap-2 transition tactile">
                        <div class="min-w-0">
                          <div class="font-bold text-white text-xs truncate">${opt.exercise}</div>
                          <div class="text-[9px] ${opt.isIrritated ? 'text-rose-300' : 'text-slate-400'}">${opt.reason}</div>
                        </div>
                        <span class="text-[10px] text-accent font-bold shrink-0">${estE1} lb e1RM &rarr;</span>
                      </button>
                    `;
                  }).join('') : `<div class="text-center py-6 text-slate-500">No same-muscle alternatives found in catalog.</div>`}
                </div>
              </div>
            </div>
          `;
        }
      }
      if (state.quickJumpModal && state.quickJumpModal.open) {
        html += `
          <div class="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-start justify-center pt-16 p-3" onclick="appActions.closeQuickJump()">
            <div class="bg-card border border-accent/50 rounded-3xl w-full max-w-md p-3.5 space-y-2.5 shadow-2xl font-mono text-xs" onclick="event.stopPropagation()">
              <div class="flex items-center space-x-2 border-b border-sub pb-2">
                <span class="text-accent font-bold text-sm">⌘</span>
                <input type="text" id="apex-quick-jump-input" value="${String(state.quickJumpModal.query || '').replace(/"/g, '&quot;')}"
                  placeholder="Jump to screen or action (e.g. blocks, analytics, today)..."
                  oninput="appActions.setQuickJumpQuery(this.value)"
                  onkeydown="if(event.key==='Enter'){ const first=document.querySelector('#apex-quick-jump-list button'); if(first) first.click(); }"
                  class="flex-1 bg-transparent text-white text-xs focus:outline-none placeholder-slate-500" />
                <button type="button" onclick="appActions.closeQuickJump()" class="text-[10px] px-1.5 py-0.5 rounded bg-input border border-sub text-slate-400 hover:text-white">ESC</button>
              </div>
              <div id="apex-quick-jump-list" class="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                ${window.renderQuickJumpListItems(state.quickJumpModal.query || '')}
              </div>
            </div>
          </div>
        `;
      }
html += renderBottomNav();
      app.innerHTML = html;

      const nextMain = app.querySelector('main');
      if (nextMain && state.screen && state.screenScrolls[state.screen] !== undefined) {
        nextMain.scrollTop = state.screenScrolls[state.screen];
      }
    } catch (renderErr) {
      console.error("Critical render error in APEX Engine:", renderErr);
      const app = document.getElementById('app') || document.body;
      if (app) {
        app.innerHTML = `
          <div class="p-6 text-center space-y-3 font-mono">
            <div class="text-amber-400 font-bold text-sm">Telemetry Calculation Safeguard Tripped</div>
            <div class="text-slate-400 text-xs">${renderErr.message || 'Error processing historical session data.'}</div>
            <button onclick="state.screen='calendar'; window.render();" class="px-4 py-2 bg-blue-600 text-white rounded-2xl text-xs font-bold tactile shadow-lg">
              Return to Calendar
            </button>
          </div>
        `;
      }
    }
  };

  // Multi-Attempt Mobile DOM Bootstrapper
  let bootAttempts = 0;
  function bootApex() {
    bootAttempts++;
    const app = document.getElementById('app');
    if (!app) {
      if (bootAttempts < 20) {
        setTimeout(bootApex, 50);
      } else {
        console.warn("APEX Engine: '#app' container not found after 20 attempts.");
      }
      return;
    }
    try {
      if (typeof window.initSupabase === 'function') window.initSupabase();
      if (typeof core.initPwaUpdateWatcher === 'function') core.initPwaUpdateWatcher();
      window.render();
    } catch (err) {
      console.error("APEX Engine Part 4 render failure:", err);
      app.innerHTML = `
        <div class="p-6 text-center space-y-3 font-mono">
          <div class="text-amber-400 font-bold text-sm">Engine State Suspended</div>
          <div class="text-slate-400 text-xs">${err.message || 'Session conflict detected.'}</div>
          <button onclick="localStorage.removeItem('apex_activeWorkout'); location.reload();" class="px-4 py-2 bg-blue-600 text-white rounded-2xl text-xs font-bold tactile shadow-lg">
            Dismiss Active Session & Launch
          </button>
        </div>
      `;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApex);
  } else {
    bootApex();
  }
})();
