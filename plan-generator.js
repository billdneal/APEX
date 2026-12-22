// ============================================================================
// APEX TRAINING ENGINE - 5-TIER PLAN ARCHITECT & GENERATOR MODULE
// Load in index.html right after rts-hanley.js: <script src="plan-generator.js"></script>
// Scopes:
//   1. Circuit / Complex  (Equipment-aware, zero-KB, weakest-link auto-loading, EMOM chime)
//   2. Single Workout     (Readiness-aware, time-capped, slot-lock + reroll, detour-safe)
//   3. Microcycle (1 Wk)  (3-6 day balanced splits saved to savedSplitSchedules)
//   4. Mesocycle (Block)  (3-6 wk or Open-Ended ES block + linked weekly split)
//   5. Full Program       (Multi-block macrocycle pipeline + 1-tap Undo snapshot)
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  if (!window.apexCore || window._apexPlanGeneratorLoaded) return;
  window._apexPlanGeneratorLoaded = true;

  const persist = () => (typeof window.persist === 'function' ? window.persist() : null);
  const showToast = (msg) => (typeof core.showToast === 'function' ? core.showToast(msg) : console.log(msg));
  const ic = (name, cls = 'w-3 h-3') => (typeof window.apexIcon === 'function' ? window.apexIcon(name, cls) : '');
  const roundLoad = (v) => (typeof core.roundLoad === 'function' ? core.roundLoad(v) : Math.round(Number(v) / 5) * 5);
  const sanitizeModifiers = (m) => (typeof core.sanitizeModifiers === 'function' ? core.sanitizeModifiers(m) : (Array.isArray(m) ? m : []));
  const normalizeSchemeName = (s) => (typeof core.normalizeSchemeName === 'function' ? core.normalizeSchemeName(s) : String(s || 'Straight Sets'));
  const getRollingReadiness = (dk) => (typeof core.getRollingReadiness === 'function' ? core.getRollingReadiness(dk, 3) : 80);
  const formatIsoDate = (y, m, d) => (typeof core.formatIsoDate === 'function'
    ? core.formatIsoDate(y, m, d)
    : `${y}-${String(Number(m) + 1).padStart(2, '0')}-${String(Number(d)).padStart(2, '0')}`);

  function getHelpers() {
    return window.apexActionHelpers || {};
  }

  function getAnchor(exName, mods = []) {
    const h = getHelpers();
    if (typeof h.getBaseAnchorE1rm === 'function') return h.getBaseAnchorE1rm(exName, mods);
    if (typeof core.getBaseAnchorE1rm === 'function') return core.getBaseAnchorE1rm(exName, mods);
    return state.anchorE1rms?.[exName] || state.e1rms?.[exName] || 135;
  }

  function buildSetsSafe(scheme, anchorE1, factor, tier, exName, mods, opts) {
    const h = getHelpers();
    if (typeof h.dispatchBuildSets === 'function') {
      return h.dispatchBuildSets(scheme, anchorE1, factor, tier, exName, mods, opts);
    }
    if (typeof core.buildSets === 'function') {
      return core.buildSets(scheme, anchorE1, factor, tier, exName, mods, opts);
    }
    return [];
  }

  function getEqConfig() {
    if (typeof core.getEquipmentConfig === 'function') return core.getEquipmentConfig();
    return {
      dumbbells: { pairedMax: 90, singleHandleMax: 185, increment: 5 },
      cable: { increment: 2.5 },
      bars: { 'Barbell': 45, 'Safety Bar': 65, 'Trap Bar': 55, 'Swiss Bar': 35, 'EZ Bar': 25 }
    };
  }

  function triggerSync() {
    const h = getHelpers();
    if (typeof h.triggerCloudSync === 'function') h.triggerCloudSync(1500);
    else if (typeof window.pushToCloud === 'function') window.pushToCloud(false);
  }

  function haptic(ms = 35) {
    const h = getHelpers();
    if (typeof h.triggerHaptic === 'function') h.triggerHaptic(ms);
  }

  function playChime(freq = 988, dur = 0.16) {
    const h = getHelpers();
    if (typeof h.playAudioBeep === 'function') {
      h.playAudioBeep(freq, dur);
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.1, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch (e) {}
  }

  // ==========================================================================
  // 1. MOVEMENT POOLS & CIRCUIT TEMPLATES (ZERO KETTLEBELLS)
  // ==========================================================================
  const EQUIPMENT_KEYS = ['Barbell', 'Specialty Bars', 'Dumbbells', 'Cable', 'Bodyweight'];

  const CIRCUIT_TEMPLATES = [
    {
      id: 'db_abc',
      name: 'DB Armor Building Complex (2-1-3)',
      eq: ['Dumbbells'],
      biases: ['Strength', 'Powerbuilding', 'GPP / Conditioning', 'Joint-Friendly / Low Axial'],
      format: '10-Min EMOM',
      scheme: 'Density Block',
      minutes: 10,
      emomChime: true,
      bottleneckEx: 'Standing Military',
      bottleneckPct: 0.55,
      perHand: true,
      sequence: '2 DB Cleans -> 1 DB Press -> 3 DB Front Squats (1 round/min)',
      note: 'EMOM: 2 DB Cleans -> 1 DB Press -> 3 DB Front Squats on the top of every minute.'
    },
    {
      id: 'db_unilateral',
      name: 'Unilateral DB Complex (5-5-6-8)',
      eq: ['Dumbbells'],
      biases: ['Hypertrophy', 'Powerbuilding', 'GPP / Conditioning', 'Joint-Friendly / Low Axial'],
      format: '4 Rounds (90s rest)',
      scheme: 'Straight Sets',
      rounds: 4,
      repsPerRound: 24,
      bottleneckEx: 'Standing Military',
      bottleneckPct: 0.62,
      perHand: true,
      sequence: '5 DB Hang Cleans -> 5/leg Reverse Lunges -> 6 DB Push Press -> 8 Gorilla Rows',
      note: '4 Rounds (90s rest): 5 DB Hang Cleans -> 5/leg Reverse Lunges -> 6 DB Push Press -> 8 Gorilla Rows.'
    },
    {
      id: 'cable_bw_gpp',
      name: 'Low-Eccentric Cable & BW GPP',
      eq: ['Cable', 'Bodyweight'],
      biases: ['Joint-Friendly / Low Axial', 'GPP / Conditioning', 'Strength'],
      format: '12-Min Density AMRAP',
      scheme: 'Density Block',
      minutes: 12,
      emomChime: false,
      bottleneckEx: 'Pull Through',
      bottleneckPct: 0.60,
      perHand: false,
      sequence: '12 Cable Pull-Throughs -> 10 Push-Ups/Dips -> 12 Face Pulls -> 30s/side Suitcase Carry',
      note: 'Low-DOMS GPP: 12 Cable Pull-Throughs -> 10 Push-Ups/Dips -> 12 Face Pulls -> 30s/side Suitcase Carry.'
    },
    {
      id: 'bb_ladder',
      name: 'Descending Barbell Ladder (5-4-3-2-1)',
      eq: ['Barbell'],
      biases: ['Hypertrophy', 'Powerbuilding', 'Strength'],
      format: '5 Rounds (5-4-3-2-1, 60s rest)',
      scheme: 'Straight Sets',
      rounds: 5,
      repsPerRound: 15,
      bottleneckEx: 'Standing Military',
      bottleneckPct: 0.72,
      perHand: false,
      sequence: '5-4-3-2-1: Power Clean -> Front Squat -> Push Press -> Bent Row -> RDL',
      note: 'Descending Ladder (5-4-3-2-1, 60s rest): Power Clean -> Front Squat -> Push Press -> Row -> RDL.'
    },
    {
      id: 'trap_medley',
      name: 'Trap Bar Strength Medley',
      eq: ['Specialty Bars'],
      biases: ['Strength', 'Powerbuilding', 'GPP / Conditioning'],
      format: '4 Rounds (90s rest)',
      scheme: 'Straight Sets',
      rounds: 4,
      repsPerRound: 10,
      bottleneckEx: 'Deadlift (conv)',
      bottleneckPct: 0.62,
      perHand: false,
      sequence: '5 Trap Bar Deadlifts -> 5 Trap Bar Shrugs -> 30s Farmer Hold / Walk',
      note: '4 Rounds (90s rest): 5 Trap Bar Deadlifts -> 5 Shrugs -> 30s Farmer Hold/Walk.'
    },
    {
      id: 'montana_7min_db',
      name: 'Montana 7-Min DB Density Block',
      eq: ['Dumbbells'],
      biases: ['Hypertrophy', 'GPP / Conditioning', 'Joint-Friendly / Low Axial'],
      format: '7-Min Timed Density (+1 Rep)',
      scheme: 'Montana 7-Min Density',
      minutes: 7,
      emomChime: false,
      bottleneckEx: 'Row',
      bottleneckPct: 0.65,
      perHand: true,
      sequence: '6 DB Rows -> 6 DB RDL -> 6 DB Push Press (accumulate total reps in 7m)',
      note: '7-Min Density @65%: 6 DB Rows -> 6 DB RDLs -> 6 DB Push Press. Beat last total by +1 rep.'
    },
    {
      id: 'bw_conditioning',
      name: 'Zero-Load Bodyweight Circuit',
      eq: ['Bodyweight'],
      biases: ['Joint-Friendly / Low Axial', 'GPP / Conditioning'],
      format: '10-Min Density AMRAP',
      scheme: 'Density Block',
      minutes: 10,
      emomChime: false,
      bottleneckEx: 'Push Up',
      bottleneckPct: 0,
      perHand: false,
      sequence: '10 Push-Ups -> 8 BW Pull-Ups -> 12 Alternating Lunges -> 45s Plank',
      note: '10-Min AMRAP: 10 Push-Ups -> 8 BW Pull-Ups -> 12 Lunges -> 45s Plank.'
    }
  ];

  // Movement catalog indexed by pattern with equipment tag & axial rating ('high' | 'mod' | 'low')
  const PATTERN_POOLS = {
    'Knee Dominant': [
      { ex: 'Squat', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Main' },
      { ex: 'Front Squat', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Main' },
      { ex: 'Squat', mods: ['Safety Bar'], eq: 'Specialty Bars', axial: 'mod', tier: 'Main' },
      { ex: 'Belt Squat', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Main' },
      { ex: 'Bulgarian Split Squat', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Goblet Squat', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Lunges', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Leg Extensions', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' }
    ],
    'Hip Dominant': [
      { ex: 'Deadlift (conv)', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Main' },
      { ex: 'Deadlift (sumo)', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Main' },
      { ex: 'Deadlift (conv)', mods: ['Trap Bar'], eq: 'Specialty Bars', axial: 'mod', tier: 'Main' },
      { ex: 'RDL', mods: ['Barbell'], eq: 'Barbell', axial: 'mod', tier: 'Secondary' },
      { ex: 'RDL', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Hip Thrust', mods: ['Barbell'], eq: 'Barbell', axial: 'low', tier: 'Secondary' },
      { ex: 'Pull Through', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' },
      { ex: 'Leg Curls', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' }
    ],
    'Horizontal Push': [
      { ex: 'Bench Press', mods: ['Barbell'], eq: 'Barbell', axial: 'mod', tier: 'Main' },
      { ex: 'Incline Bench', mods: ['Barbell'], eq: 'Barbell', axial: 'mod', tier: 'Secondary' },
      { ex: 'Larsen Bench', mods: ['Barbell'], eq: 'Barbell', axial: 'low', tier: 'Secondary' },
      { ex: 'Bench Press', mods: ['Swiss Bar'], eq: 'Specialty Bars', axial: 'low', tier: 'Main' },
      { ex: 'Floor Press', mods: ['Swiss Bar'], eq: 'Specialty Bars', axial: 'low', tier: 'Secondary' },
      { ex: 'Bench Press', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Incline Bench', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Push Up', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' }
    ],
    'Vertical Push': [
      { ex: 'Standing Military', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Secondary' },
      { ex: 'Seated Military', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Landmine Press', mods: ['Barbell'], eq: 'Barbell', axial: 'low', tier: 'Secondary' },
      { ex: 'Dips', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Secondary' },
      { ex: 'BW Dips', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' }
    ],
    'Horizontal Pull': [
      { ex: 'Pendlay Row', mods: ['Barbell'], eq: 'Barbell', axial: 'high', tier: 'Secondary' },
      { ex: 'Row', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Chest Supported Row', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Secondary' },
      { ex: 'Seal Row', mods: ['Barbell'], eq: 'Barbell', axial: 'low', tier: 'Secondary' },
      { ex: 'Cable Row', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Secondary' },
      { ex: 'Face Pull', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' }
    ],
    'Vertical Pull': [
      { ex: 'Pull Up', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Secondary' },
      { ex: 'BW Pull Up', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' },
      { ex: 'Pull Down', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Secondary' },
      { ex: 'Shrugs', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Shrugs', mods: ['Trap Bar'], eq: 'Specialty Bars', axial: 'mod', tier: 'Assistance' }
    ],
    'Isolation': [
      { ex: 'Curls', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Hammer Curl', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Incline Curl', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Lateral Raise', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Tricep Pushdowns', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' },
      { ex: 'Tricep Extension', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Calf Raise', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' }
    ],
    'Core': [
      { ex: 'Ab Wheel', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' },
      { ex: 'Pallof Press', mods: ['Cable'], eq: 'Cable', axial: 'low', tier: 'Assistance' },
      { ex: 'Suitcase Carry', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low', tier: 'Assistance' },
      { ex: 'Hanging Leg Raise', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' },
      { ex: 'Plank', mods: [], eq: 'Bodyweight', axial: 'low', tier: 'Assistance' }
    ]
  };

  const PRIORITY_POOLS = {
    'Chest': [
      { cat: 'Horizontal Push', ex: 'Incline Bench', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Horizontal Push', ex: 'Incline Bench', mods: ['Barbell'], eq: 'Barbell', axial: 'low' },
      { cat: 'Horizontal Push', ex: 'Bench Press', mods: ['Barbell'], eq: 'Barbell', axial: 'low' },
      { cat: 'Horizontal Push', ex: 'Floor Press', mods: ['Swiss Bar'], eq: 'Specialty Bars', axial: 'low' },
      { cat: 'Horizontal Push', ex: 'Push Up', mods: [], eq: 'Bodyweight', axial: 'low' }
    ],
    'Back': [
      { cat: 'Horizontal Pull', ex: 'Chest Supported Row', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Horizontal Pull', ex: 'Cable Row', mods: ['Cable'], eq: 'Cable', axial: 'low' },
      { cat: 'Horizontal Pull', ex: 'Pendlay Row', mods: ['Barbell'], eq: 'Barbell', axial: 'high' },
      { cat: 'Horizontal Pull', ex: 'Seal Row', mods: ['Barbell'], eq: 'Barbell', axial: 'low' },
      { cat: 'Vertical Pull', ex: 'BW Pull Up', mods: [], eq: 'Bodyweight', axial: 'low' }
    ],
    'Quads': [
      { cat: 'Knee Dominant', ex: 'Bulgarian Split Squat', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Knee Dominant', ex: 'Front Squat', mods: ['Barbell'], eq: 'Barbell', axial: 'med' },
      { cat: 'Knee Dominant', ex: 'Squat', mods: ['Safety Bar'], eq: 'Specialty Bars', axial: 'med' },
      { cat: 'Knee Dominant', ex: 'Goblet Squat', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Knee Dominant', ex: 'Bulgarian Split Squat', mods: [], eq: 'Bodyweight', axial: 'low' }
    ],
    'Hamstrings': [
      { cat: 'Hip Dominant', ex: 'RDL', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Hip Dominant', ex: 'RDL', mods: ['Barbell'], eq: 'Barbell', axial: 'med' },
      { cat: 'Hip Dominant', ex: 'Pull Through', mods: ['Cable'], eq: 'Cable', axial: 'low' },
      { cat: 'Hip Dominant', ex: 'Hip Thrust', mods: ['Barbell'], eq: 'Barbell', axial: 'low' },
      { cat: 'Hip Dominant', ex: 'Hip Thrust', mods: [], eq: 'Bodyweight', axial: 'low' }
    ],
    'Shoulders': [
      { cat: 'Isolation', ex: 'Lateral Raise', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Isolation', ex: 'Lateral Raise', mods: ['Cable'], eq: 'Cable', axial: 'low' },
      { cat: 'Vertical Push', ex: 'Seated Military', mods: ['Barbell'], eq: 'Barbell', axial: 'med' },
      { cat: 'Isolation', ex: 'Lu Raise', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Vertical Push', ex: 'BW Dips', mods: [], eq: 'Bodyweight', axial: 'low' }
    ],
    'Arms': [
      { cat: 'Isolation', ex: 'Hammer Curl', mods: ['Dumbbell'], eq: 'Dumbbells', axial: 'low' },
      { cat: 'Isolation', ex: 'Tricep Pushdowns', mods: ['Cable'], eq: 'Cable', axial: 'low' },
      { cat: 'Isolation', ex: 'Curls', mods: ['Barbell'], eq: 'Barbell', axial: 'low' },
      { cat: 'Isolation', ex: 'Curls', mods: ['EZ Bar'], eq: 'Specialty Bars', axial: 'low' },
      { cat: 'Vertical Push', ex: 'BW Dips', mods: [], eq: 'Bodyweight', axial: 'low' }
    ]
  };

  // ==========================================================================
  // 2. ARCHITECT STATE, PREFERENCE PERSISTENCE & SCHEME RESOLVER
  // ==========================================================================
  const ARCHITECT_PREFS_KEY = 'apex_architect_prefs';

  function loadSavedPrefs() {
    try {
      const fromState = state.settings && state.settings.architectPrefs;
      if (fromState && typeof fromState === 'object') return fromState;
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(ARCHITECT_PREFS_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return {};
  }

  const savedPrefs = loadSavedPrefs();

  const archState = {
    open: false,
    scope: 'circuit',           // circuit | workout | microcycle | mesocycle | program
    bias: savedPrefs.bias || 'Powerbuilding', // Strength | Hypertrophy | Powerbuilding | GPP / Conditioning | Joint-Friendly / Low Axial
    methodology: savedPrefs.methodology || 'Emerging Strategies', // Emerging Strategies | Adaptive DUP | Montana / Hanley (H/P/S) | Linear / Block | RTS Autoregulated
    daysPerWeek: Number(savedPrefs.daysPerWeek) || 4,
    timeCap: Number(savedPrefs.timeCap) || 45,
    workoutFocus: savedPrefs.workoutFocus || 'Auto', // Auto | Full Body | Upper | Lower | Push | Pull
    blockWeeks: Number(savedPrefs.blockWeeks) || 4,
    openEnded: typeof savedPrefs.openEnded === 'boolean' ? savedPrefs.openEnded : true,
    priorityMuscles: Array.isArray(savedPrefs.priorityMuscles) ? savedPrefs.priorityMuscles.slice(0, 2) : [],
    equipment: Array.isArray(savedPrefs.equipment) && savedPrefs.equipment.length
      ? savedPrefs.equipment.filter(e => EQUIPMENT_KEYS.includes(e))
      : [...EQUIPMENT_KEYS],
    includeFinisher: typeof savedPrefs.includeFinisher === 'boolean' ? savedPrefs.includeFinisher : true,
    preferAnchored: typeof savedPrefs.preferAnchored === 'boolean' ? savedPrefs.preferAnchored : true,
    seed: 1,
    lockedSlots: {},            // index -> true (for workout reroll)
    preview: null
  };
  if (!archState.equipment.length) archState.equipment = [...EQUIPMENT_KEYS];

  function saveArchPrefs() {
    const prefs = {
      bias: archState.bias,
      methodology: archState.methodology,
      daysPerWeek: archState.daysPerWeek,
      timeCap: archState.timeCap,
      workoutFocus: archState.workoutFocus,
      blockWeeks: archState.blockWeeks,
      openEnded: archState.openEnded,
      priorityMuscles: [...archState.priorityMuscles],
      equipment: [...archState.equipment],
      includeFinisher: archState.includeFinisher,
      preferAnchored: archState.preferAnchored
    };
    try {
      if (state.settings && typeof state.settings === 'object') {
        state.settings.architectPrefs = prefs;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ARCHITECT_PREFS_KEY, JSON.stringify(prefs));
      }
      persist();
    } catch (e) {}
  }

  function seededPick(arr, offset = 0) {
    if (!Array.isArray(arr) || !arr.length) return null;
    const idx = Math.abs((archState.seed * 7 + offset * 3)) % arr.length;
    return arr[idx];
  }

  function hasRealAnchor(exName) {
    const a = Number(state.anchorE1rms?.[exName]);
    const e = Number(state.e1rms?.[exName]);
    return (Number.isFinite(a) && a > 0) || (Number.isFinite(e) && e > 0);
  }

  function getCategoryPool(cat) {
    const base = PATTERN_POOLS[cat] || [];
    const userExList = Array.isArray(state.exercises?.[cat]) ? state.exercises[cat] : [];
    if (!userExList.length) return base;
    const existingNames = new Set(base.map(i => i.ex));
    const extras = [];
    userExList.forEach(exName => {
      if (!exName || existingNames.has(exName)) return;
      const meta = state.exerciseMeta?.[exName];
      const isBw = meta && meta.w === false;
      const lower = String(exName).toLowerCase();
      const inferredEq = isBw
        ? 'Bodyweight'
        : (lower.includes('cable') || lower.includes('pulldown') || lower.includes('pushdown')
          ? 'Cable'
          : (lower.includes('db') || lower.includes('dumbbell')
            ? 'Dumbbells'
            : (lower.includes('trap') || lower.includes('safety') || lower.includes('swiss') || lower.includes('ez')
              ? 'Specialty Bars'
              : 'Barbell')));
      const inferredMods = inferredEq === 'Dumbbells' ? ['Dumbbell'] : (inferredEq === 'Cable' ? ['Cable'] : []);
      extras.push({
        ex: exName,
        mods: inferredMods,
        eq: inferredEq,
        tier: 'Secondary',
        axial: 'low',
        isCustom: true
      });
    });
    return extras.length ? [...base, ...extras] : base;
  }

  function resolveSchemeFor(tier, methodology, bias, slotIdx = 0) {
    if (bias === 'GPP / Conditioning') {
      return tier === 'Main' ? 'Density Block' : 'Montana 7-Min Density';
    }
    if (bias === 'Joint-Friendly / Low Axial') {
      return tier === 'Main' ? 'Repeat to RPE Cap' : (slotIdx % 2 === 0 ? 'Double Progression' : 'Density Block');
    }
    if (methodology === 'Montana / Hanley (H/P/S)') {
      if (tier === 'Main') return 'Montana Method (H/P/S)';
      if (tier === 'Secondary') return 'Straight Sets';
      return 'Montana 7-Min Density';
    }
    if (methodology === 'RTS Autoregulated') {
      if (tier === 'Main') return 'RTS Fatigue Percents';
      if (tier === 'Secondary') return 'Repeat to RPE Cap';
      return 'Myo-reps';
    }
    if (methodology === 'Adaptive DUP') {
      if (tier === 'Main') return bias === 'Strength' ? 'Top Set + Back-off' : 'Repeat to RPE Cap';
      if (tier === 'Secondary') return 'Double Progression';
      return slotIdx % 2 === 0 ? 'Density Block' : 'Myo-reps';
    }
    if (methodology === 'Emerging Strategies') {
      if (tier === 'Main') return bias === 'Hypertrophy' ? 'Repeat to RPE Cap' : 'Top Set + Back-off';
      if (tier === 'Secondary') return 'Ascending RPE Ladder';
      return 'Double Progression';
    }
    // Linear / Block
    if (tier === 'Main') return bias === 'Strength' ? 'Top Set + Back-off' : 'Straight Sets';
    if (tier === 'Secondary') return 'Double Progression';
    return 'Reverse Pyramid';
  }

  function pickMovement(cat, tierPref, lowAxialOnly, usedSet, offset = 0) {
    const fullPool = getCategoryPool(cat);
    const pool = fullPool.filter(item => {
      if (!archState.equipment.includes(item.eq)) return false;
      if (lowAxialOnly && item.axial === 'high') return false;
      return true;
    });
    const fallbackPool = fullPool.filter(item => archState.equipment.includes(item.eq));
    const candidates = pool.length ? pool : (fallbackPool.length ? fallbackPool : fullPool);
    const tierFiltered = candidates.filter(c => c.tier === tierPref && !usedSet.has(c.ex));
    const fresh = candidates.filter(c => !usedSet.has(c.ex));
    let shortlist = tierFiltered.length ? tierFiltered : (fresh.length ? fresh : candidates);
    if (archState.preferAnchored) {
      const anchored = shortlist.filter(c => hasRealAnchor(c.ex));
      if (anchored.length) shortlist = anchored;
    }
    const chosen = seededPick(shortlist, offset) || { ex: 'Row', mods: ['Dumbbell'], tier: tierPref };
    usedSet.add(chosen.ex);
    return {
      tier: tierPref,
      category: cat,
      exercise: chosen.ex,
      modifiers: [...(chosen.mods || [])]
    };
  }

  function pickPriorityMovement(priorityKey, lowAxialOnly, usedSet, offset = 0) {
    const raw = PRIORITY_POOLS[priorityKey] || [];
    const eqFiltered = raw.filter(item => archState.equipment.includes(item.eq) && (!lowAxialOnly || item.axial !== 'high'));
    const eqFallback = raw.filter(item => archState.equipment.includes(item.eq));
    const base = eqFiltered.length ? eqFiltered : (eqFallback.length ? eqFallback : raw);
    const fresh = base.filter(c => !usedSet.has(c.ex));
    let shortlist = fresh.length ? fresh : base;
    if (archState.preferAnchored) {
      const anchored = shortlist.filter(c => hasRealAnchor(c.ex));
      if (anchored.length) shortlist = anchored;
    }
    const chosen = seededPick(shortlist, offset) || raw[0];
    if (!chosen) return null;
    usedSet.add(chosen.ex);
    return {
      tier: 'Assistance',
      category: chosen.cat,
      exercise: chosen.ex,
      modifiers: [...(chosen.mods || [])]
    };
  }

  function resolveAutoWorkoutFocus(dateKey) {
    const dayLogs = state.dayLogs || {};
    const baseDate = new Date(`${dateKey}T12:00:00`);
    const tally = { upper: 0, lower: 0, push: 0, pull: 0 };
    let mostRecentTag = '';
    let mostRecentDaysAgo = 99;

    if (!Number.isNaN(baseDate.getTime())) {
      for (let d = 1; d <= 3; d++) {
        const dt = new Date(baseDate.getTime() - d * 86400000);
        const key = formatIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
        const log = dayLogs[key];
        const w = Array.isArray(log?.workout) ? log.workout : [];
        if (!w.length) continue;
        const weight = d === 1 ? 3 : (d === 2 ? 2 : 1);
        let dayUpper = 0;
        let dayLower = 0;
        w.forEach(item => {
          const cat = String(item?.category || '').toLowerCase();
          const name = String(item?.exercise || '').toLowerCase();
          if (cat.includes('knee') || cat.includes('hip') || /squat|deadlift|rdl|lunge|leg |calf|thrust/.test(name)) {
            tally.lower += weight;
            dayLower++;
          } else if (cat.includes('push') || /bench|press|dip|push up|tricep/.test(name)) {
            tally.upper += weight;
            tally.push += weight;
            dayUpper++;
          } else if (cat.includes('pull') || /row|pull|curl|shrug|chin/.test(name)) {
            tally.upper += weight;
            tally.pull += weight;
            dayUpper++;
          }
        });
        if (d < mostRecentDaysAgo && (dayUpper || dayLower)) {
          mostRecentDaysAgo = d;
          mostRecentTag = dayLower > dayUpper ? 'Lower' : (dayUpper > dayLower ? 'Upper' : 'Full Body');
        }
      }
    }

    if (mostRecentDaysAgo <= 2) {
      if (tally.lower > tally.upper * 1.2) {
        return { focus: 'Upper', reason: `Auto → Upper (Lower logged ${mostRecentDaysAgo}d ago)` };
      }
      if (tally.upper > tally.lower * 1.2) {
        return { focus: 'Lower', reason: `Auto → Lower (Upper logged ${mostRecentDaysAgo}d ago)` };
      }
      if (tally.push > tally.pull * 1.5) {
        return { focus: 'Pull', reason: `Auto → Pull (Push logged ${mostRecentDaysAgo}d ago)` };
      }
      if (tally.pull > tally.push * 1.5) {
        return { focus: 'Push', reason: `Auto → Push (Pull logged ${mostRecentDaysAgo}d ago)` };
      }
    }

    // Fallback to today's weekdaySplit if it specifies a clear focus
    if (!Number.isNaN(baseDate.getTime()) && state.weekdaySplit) {
      const splitName = String(state.weekdaySplit[baseDate.getDay()] || '').toLowerCase();
      if (splitName && !splitName.includes('rest')) {
        if (splitName.includes('lower') || splitName.includes('squat') || splitName.includes('deadlift')) {
          return { focus: 'Lower', reason: 'Auto → Lower (today’s split)' };
        }
        if (splitName.includes('upper')) {
          return { focus: 'Upper', reason: 'Auto → Upper (today’s split)' };
        }
        if (splitName.includes('push') || splitName.includes('bench')) {
          return { focus: 'Push', reason: 'Auto → Push (today’s split)' };
        }
        if (splitName.includes('pull')) {
          return { focus: 'Pull', reason: 'Auto → Pull (today’s split)' };
        }
        if (splitName.includes('full')) {
          return { focus: 'Full Body', reason: 'Auto → Full Body (today’s split)' };
        }
      }
    }

    const fallback = seededPick(['Upper', 'Lower', 'Full Body'], 2) || 'Full Body';
    return { focus: fallback, reason: `Auto → ${fallback} (fresh recovery)` };
  }

  // ==========================================================================
  // 3. GENERATORS FOR ALL 5 SCOPES
  // ==========================================================================
  function generateCircuitPreview() {
    const eqCfg = getEqConfig();
    const pairedMax = Number(eqCfg.dumbbells?.pairedMax) || 90;
    const eligible = CIRCUIT_TEMPLATES.filter(t => t.eq.every(e => archState.equipment.includes(e)));
    const biasMatch = eligible.filter(t => t.biases.includes(archState.bias));
    const pool = biasMatch.length ? biasMatch : (eligible.length ? eligible : CIRCUIT_TEMPLATES);
    const tpl = seededPick(pool, 0) || CIRCUIT_TEMPLATES[0];

    let prescribedLoad = 0;
    let bottleneckInfo = 'Bodyweight / Unloaded';
    if (tpl.bottleneckPct > 0) {
      const bE1 = getAnchor(tpl.bottleneckEx, tpl.perHand ? ['Dumbbell'] : []);
      let raw = bE1 * tpl.bottleneckPct;
      if (tpl.perHand) {
        raw = Math.min(pairedMax, raw / 2);
      }
      prescribedLoad = Math.max(15, roundLoad(raw));
      bottleneckInfo = `${tpl.bottleneckEx} 90d e1RM (${bE1} lbs) → ${prescribedLoad} lbs${tpl.perHand ? '/hand' : ''}`;
    }

    return {
      scope: 'circuit',
      title: tpl.name,
      subtitle: `${tpl.format} • ${tpl.scheme}`,
      tpl,
      prescribedLoad,
      bottleneckInfo
    };
  }

  function generateWorkoutPreview(prevPreview = null) {
    const dateKey = formatIsoDate(state.year, state.month, state.selectedDay);
    const readiness = getRollingReadiness(dateKey);
    const lowAxial = (archState.bias === 'Joint-Friendly / Low Axial') || (readiness < 70);

    let focus = archState.workoutFocus;
    let autoReason = '';
    if (focus === 'Auto') {
      const resolved = resolveAutoWorkoutFocus(dateKey);
      focus = resolved.focus;
      autoReason = resolved.reason;
    }

    let blueprintCats = [];
    if (focus === 'Upper') {
      blueprintCats = [
        { cat: 'Horizontal Push', tier: 'Main' },
        { cat: 'Horizontal Pull', tier: 'Secondary' },
        { cat: 'Vertical Push', tier: 'Secondary' },
        { cat: 'Vertical Pull', tier: 'Assistance' },
        { cat: 'Isolation', tier: 'Assistance' }
      ];
    } else if (focus === 'Lower') {
      blueprintCats = [
        { cat: 'Knee Dominant', tier: 'Main' },
        { cat: 'Hip Dominant', tier: 'Secondary' },
        { cat: 'Knee Dominant', tier: 'Assistance' },
        { cat: 'Hip Dominant', tier: 'Assistance' },
        { cat: 'Core', tier: 'Assistance' }
      ];
    } else if (focus === 'Push') {
      blueprintCats = [
        { cat: 'Horizontal Push', tier: 'Main' },
        { cat: 'Vertical Push', tier: 'Secondary' },
        { cat: 'Horizontal Push', tier: 'Secondary' },
        { cat: 'Isolation', tier: 'Assistance' },
        { cat: 'Core', tier: 'Assistance' }
      ];
    } else if (focus === 'Pull') {
      blueprintCats = [
        { cat: 'Hip Dominant', tier: 'Main' },
        { cat: 'Horizontal Pull', tier: 'Secondary' },
        { cat: 'Vertical Pull', tier: 'Secondary' },
        { cat: 'Horizontal Pull', tier: 'Assistance' },
        { cat: 'Isolation', tier: 'Assistance' }
      ];
    } else {
      // Full Body
      blueprintCats = [
        { cat: 'Knee Dominant', tier: 'Main' },
        { cat: 'Horizontal Push', tier: 'Main' },
        { cat: 'Horizontal Pull', tier: 'Secondary' },
        { cat: 'Hip Dominant', tier: 'Secondary' },
        { cat: 'Isolation', tier: 'Assistance' }
      ];
    }

    // Trim by time cap
    const maxSlots = archState.timeCap <= 20 ? 2 : (archState.timeCap <= 35 ? 3 : (archState.timeCap <= 50 ? 4 : 5));
    blueprintCats = blueprintCats.slice(0, maxSlots);

    // Inject up to 2 equipment-aware priority muscle slots when room allows
    if (archState.priorityMuscles.length && blueprintCats.length >= 3) {
      const pCount = Math.min(archState.priorityMuscles.length, blueprintCats.length >= 4 ? 2 : 1);
      for (let i = 0; i < pCount; i++) {
        const pKey = archState.priorityMuscles[i];
        if (PRIORITY_POOLS[pKey]) {
          const targetIdx = blueprintCats.length - 1 - i;
          blueprintCats[targetIdx] = { cat: PRIORITY_POOLS[pKey][0].cat, tier: 'Assistance', priorityKey: pKey };
        }
      }
    }

    const used = new Set();
    const prevSlots = (prevPreview && prevPreview.scope === 'workout' && Array.isArray(prevPreview.slots)) ? prevPreview.slots : [];
    const slots = blueprintCats.map((spec, idx) => {
      if (archState.lockedSlots[idx] && prevSlots[idx]) {
        used.add(prevSlots[idx].exercise);
        return prevSlots[idx];
      }
      let mv;
      if (spec.priorityKey) {
        mv = pickPriorityMovement(spec.priorityKey, lowAxial, used, idx + 1)
          || pickMovement(spec.cat, spec.tier, lowAxial, used, idx + 1);
      } else {
        mv = pickMovement(spec.cat, spec.tier, lowAxial, used, idx + 1);
      }
      const scheme = resolveSchemeFor(mv.tier, archState.methodology, archState.bias, idx);
      const anchor = getAnchor(mv.exercise, mv.modifiers);
      return {
        ...mv,
        scheme,
        anchorE1: anchor,
        manualSchemeLock: true,
        adaptiveDup: null
      };
    });

    if (archState.includeFinisher && archState.timeCap >= 30) {
      const circ = generateCircuitPreview();
      slots.push({
        tier: 'Assistance',
        category: 'Circuits & GPP',
        exercise: circ.tpl.name,
        modifiers: circ.tpl.eq.includes('Dumbbells') ? ['Dumbbell'] : (circ.tpl.eq.includes('Cable') ? ['Cable'] : []),
        scheme: circ.tpl.scheme,
        anchorE1: circ.prescribedLoad,
        isCircuitFinisher: true,
        circuitMeta: circ,
        notes: circ.tpl.note,
        manualSchemeLock: true,
        adaptiveDup: null
      });
    }

    return {
      scope: 'workout',
      title: `${focus} Session (${archState.timeCap}m • ${archState.bias})`,
      subtitle: `${autoReason ? `${autoReason} • ` : ''}Readiness ${readiness}%${lowAxial ? ' • Low-Axial Guard Active' : ''} • ${archState.methodology}`,
      readiness,
      lowAxial,
      autoReason,
      slots
    };
  }

  function buildMicrocycleData(namePrefix = 'Architect', methodologyOverride = null, biasOverride = null) {
    const meth = methodologyOverride || archState.methodology;
    const bias = biasOverride || archState.bias;
    const days = Number(archState.daysPerWeek) || 4;
    const lowAxial = bias === 'Joint-Friendly / Low Axial';

    const dayLayouts = {
      3: [
        { dow: 1, name: `${namePrefix}: Full Body A (Squat/Push)`, cats: [['Knee Dominant', 'Main'], ['Horizontal Push', 'Secondary'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 3, name: `${namePrefix}: Full Body B (Hinge/Press)`, cats: [['Hip Dominant', 'Main'], ['Vertical Push', 'Secondary'], ['Vertical Pull', 'Secondary'], ['Core', 'Assistance']] },
        { dow: 5, name: `${namePrefix}: Full Body C (Bench/Row)`, cats: [['Horizontal Push', 'Main'], ['Knee Dominant', 'Secondary'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] }
      ],
      4: [
        { dow: 1, name: `${namePrefix}: Lower A (Squat)`, cats: [['Knee Dominant', 'Main'], ['Hip Dominant', 'Secondary'], ['Knee Dominant', 'Assistance'], ['Core', 'Assistance']] },
        { dow: 2, name: `${namePrefix}: Upper A (Bench)`, cats: [['Horizontal Push', 'Main'], ['Horizontal Pull', 'Secondary'], ['Vertical Push', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 4, name: `${namePrefix}: Lower B (Hinge)`, cats: [['Hip Dominant', 'Main'], ['Knee Dominant', 'Secondary'], ['Hip Dominant', 'Assistance'], ['Core', 'Assistance']] },
        { dow: 5, name: `${namePrefix}: Upper B (Press/Pull)`, cats: [['Horizontal Push', 'Main'], ['Vertical Pull', 'Secondary'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] }
      ],
      5: [
        { dow: 1, name: `${namePrefix}: Lower A (Squat)`, cats: [['Knee Dominant', 'Main'], ['Hip Dominant', 'Secondary'], ['Core', 'Assistance']] },
        { dow: 2, name: `${namePrefix}: Upper A (Bench)`, cats: [['Horizontal Push', 'Main'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 3, name: `${namePrefix}: GPP & Arms`, cats: [['Horizontal Pull', 'Assistance'], ['Isolation', 'Assistance'], ['Core', 'Assistance']] },
        { dow: 5, name: `${namePrefix}: Lower B (Hinge)`, cats: [['Hip Dominant', 'Main'], ['Knee Dominant', 'Secondary'], ['Core', 'Assistance']] },
        { dow: 6, name: `${namePrefix}: Upper B (Press)`, cats: [['Vertical Push', 'Main'], ['Vertical Pull', 'Secondary'], ['Isolation', 'Assistance']] }
      ],
      6: [
        { dow: 1, name: `${namePrefix}: Push A`, cats: [['Horizontal Push', 'Main'], ['Vertical Push', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 2, name: `${namePrefix}: Pull A`, cats: [['Hip Dominant', 'Main'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 3, name: `${namePrefix}: Legs A`, cats: [['Knee Dominant', 'Main'], ['Hip Dominant', 'Secondary'], ['Core', 'Assistance']] },
        { dow: 4, name: `${namePrefix}: Push B`, cats: [['Horizontal Push', 'Main'], ['Horizontal Push', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 5, name: `${namePrefix}: Pull B`, cats: [['Vertical Pull', 'Main'], ['Horizontal Pull', 'Secondary'], ['Isolation', 'Assistance']] },
        { dow: 6, name: `${namePrefix}: Legs B`, cats: [['Knee Dominant', 'Main'], ['Knee Dominant', 'Secondary'], ['Core', 'Assistance']] }
      ]
    };

    const selected = dayLayouts[days] || dayLayouts[4];
    const weekdaySplit = { 0: 'Rest & Recovery', 1: 'Rest & Recovery', 2: 'Rest & Recovery', 3: 'Rest & Recovery', 4: 'Rest & Recovery', 5: 'Rest & Recovery', 6: 'Rest & Recovery' };
    const blueprints = {};

    selected.forEach((dayDef, dIdx) => {
      const used = new Set();
      const slots = dayDef.cats.map(([cat, tier], sIdx) => {
        const mv = pickMovement(cat, tier, lowAxial, used, dIdx * 3 + sIdx);
        return {
          tier: mv.tier,
          category: mv.category,
          exercise: mv.exercise,
          modifiers: mv.modifiers,
          scheme: resolveSchemeFor(mv.tier, meth, bias, sIdx),
          isGrounding: false,
          skipBackoffs: false
        };
      });
      // Priority muscle bonus on Day 1 & Day 3 (equipment-aware)
      if (archState.priorityMuscles.length && (dIdx === 0 || dIdx === 2)) {
        const pKey = archState.priorityMuscles[(dIdx === 0 ? 0 : 1) % archState.priorityMuscles.length];
        const pMv = pickPriorityMovement(pKey, lowAxial, used, dIdx + 7);
        if (pMv && !slots.some(s => s.exercise === pMv.exercise)) {
          slots.push({
            tier: 'Assistance',
            category: pMv.category,
            exercise: pMv.exercise,
            modifiers: [...pMv.modifiers],
            scheme: 'Double Progression',
            isGrounding: false,
            skipBackoffs: false
          });
        }
      }
      if (archState.includeFinisher && dIdx === selected.length - 1) {
        const circ = generateCircuitPreview();
        slots.push({
          tier: 'Assistance',
          category: 'Circuits & GPP',
          exercise: circ.tpl.name,
          modifiers: circ.tpl.eq.includes('Dumbbells') ? ['Dumbbell'] : [],
          scheme: circ.tpl.scheme,
          notes: circ.tpl.note,
          isGrounding: false,
          skipBackoffs: false
        });
      }
      weekdaySplit[dayDef.dow] = dayDef.name;
      blueprints[dayDef.name] = slots;
    });

    const scheduleName = `${namePrefix} ${days}d (${bias.split(' ')[0]})`;
    return { scheduleName, weekdaySplit, blueprints, days: selected };
  }

  function generateMicrocyclePreview() {
    const micro = buildMicrocycleData('Arch');
    return {
      scope: 'microcycle',
      title: micro.scheduleName,
      subtitle: `${archState.daysPerWeek} Days/Week • ${archState.methodology}${archState.priorityMuscles.length ? ` • Priority: ${archState.priorityMuscles.join(', ')}` : ''}`,
      ...micro
    };
  }

  function resolvePhaseForBias(bias, methodology) {
    if (methodology === 'Adaptive DUP' || methodology === 'Montana / Hanley (H/P/S)') return 'DUP';
    if (bias === 'Strength') return 'Strength';
    if (bias === 'Hypertrophy') return 'Hypertrophy';
    if (bias === 'Powerbuilding') return 'Accumulation';
    if (bias === 'Joint-Friendly / Low Axial') return 'Pivot / Washout';
    return 'Accumulation';
  }

  function generateMesocyclePreview() {
    const phase = resolvePhaseForBias(archState.bias, archState.methodology);
    const isEs = archState.methodology === 'Emerging Strategies' || archState.openEnded;
    const weeks = Number(archState.blockWeeks) || 4;
    const micro = buildMicrocycleData(phase.slice(0, 4));
    const block = {
      id: Date.now(),
      phase,
      weeks,
      openEnded: Boolean(isEs),
      progressionMode: ['Accumulation', 'Hypertrophy', 'Deload', 'Pivot / Washout'].includes(phase) ? 'load' : 'intensity',
      rpeCap: phase === 'Pivot / Washout' ? 7.5 : (archState.bias === 'Joint-Friendly / Low Axial' ? 8.0 : 8.5),
      priorityMuscles: [...archState.priorityMuscles],
      linkedSplitSchedule: micro.scheduleName,
      notes: `Generated by Plan Architect (${archState.methodology} • ${archState.bias})`
    };

    return {
      scope: 'mesocycle',
      title: `${phase} Mesocycle (${isEs ? 'Open-Ended ES' : `${weeks} Weeks`})`,
      subtitle: `RPE Cap @${block.rpeCap.toFixed(1)} • Linked Split: ${micro.scheduleName}`,
      block,
      micro
    };
  }

  function generateProgramPreview() {
    const meth = archState.methodology;
    const bias = archState.bias;
    let specs = [];

    if (meth === 'Montana / Hanley (H/P/S)') {
      specs = [
        { phase: 'DUP', weeks: 4, openEnded: true, prog: 'load', rpeCap: 8.5, bias: 'Powerbuilding', note: 'Montana H/P/S 2-Week Wave (Open-Ended ES)' },
        { phase: 'Deload', weeks: 1, openEnded: false, prog: 'load', rpeCap: 6.5, bias: 'Joint-Friendly / Low Axial', note: 'Washout / Fatigue Dissipation' },
        { phase: 'Strength', weeks: 3, openEnded: false, prog: 'intensity', rpeCap: 9.0, bias: 'Strength', note: 'Realization / Heavy Singles & Triples' }
      ];
    } else if (meth === 'Emerging Strategies' || meth === 'RTS Autoregulated') {
      specs = [
        { phase: bias === 'Strength' ? 'Strength' : 'Hypertrophy', weeks: 5, openEnded: true, prog: 'load', rpeCap: 8.5, bias, note: 'Development Block (Run to TTP / Peak)' },
        { phase: 'Pivot / Washout', weeks: 1, openEnded: false, prog: 'load', rpeCap: 7.5, bias: 'Joint-Friendly / Low Axial', note: '1-Wk Pivot Variation Swaps & Resensitization' },
        { phase: 'Strength', weeks: 4, openEnded: true, prog: 'intensity', rpeCap: 9.0, bias: 'Strength', note: 'Next Development / Realization Cycle' }
      ];
    } else if (bias === 'Hypertrophy') {
      specs = [
        { phase: 'Accumulation', weeks: 3, openEnded: false, prog: 'load', rpeCap: 8.0, bias: 'Hypertrophy', note: 'Base Volume Accumulation' },
        { phase: 'Hypertrophy', weeks: 4, openEnded: false, prog: 'load', rpeCap: 8.5, bias: 'Hypertrophy', note: 'High-Volume Hypertrophy Overreach' },
        { phase: 'Deload', weeks: 1, openEnded: false, prog: 'load', rpeCap: 6.5, bias: 'Joint-Friendly / Low Axial', note: 'Systemic Recovery Deload' },
        { phase: 'Specialization', weeks: 3, openEnded: false, prog: 'load', rpeCap: 8.5, bias: 'Hypertrophy', note: 'Priority Muscle Specialization' }
      ];
    } else {
      specs = [
        { phase: 'Accumulation', weeks: 3, openEnded: false, prog: 'load', rpeCap: 8.0, bias: 'Powerbuilding', note: 'Work Capacity & Hypertrophy Base' },
        { phase: 'DUP', weeks: 4, openEnded: false, prog: 'intensity', rpeCap: 8.5, bias: 'Powerbuilding', note: 'Undulating Force / Hypertrophy / Speed' },
        { phase: 'Strength', weeks: 3, openEnded: false, prog: 'intensity', rpeCap: 9.0, bias: 'Strength', note: 'Heavy Peak & Neural Realization' },
        { phase: 'Deload', weeks: 1, openEnded: false, prog: 'load', rpeCap: 6.5, bias: 'Joint-Friendly / Low Axial', note: '1-Week Washout Deload' }
      ];
    }

    const blocks = [];
    const micros = [];
    specs.forEach((sp, i) => {
      const m = buildMicrocycleData(`P${i + 1}-${sp.phase.slice(0, 3)}`, meth, sp.bias);
      micros.push(m);
      blocks.push({
        id: Date.now() + i,
        phase: sp.phase,
        weeks: sp.weeks,
        openEnded: sp.openEnded,
        progressionMode: sp.prog,
        rpeCap: sp.rpeCap,
        priorityMuscles: [...archState.priorityMuscles],
        linkedSplitSchedule: m.scheduleName,
        notes: sp.note
      });
    });

    const totalWks = blocks.reduce((a, b) => a + b.weeks, 0);
    return {
      scope: 'program',
      title: `${meth} ${bias} Program`,
      subtitle: `${blocks.length} Blocks • ~${totalWks} Weeks • ${archState.daysPerWeek}d/wk`,
      blocks,
      micros
    };
  }

  function computePreview(prevPreview = null) {
    if (archState.scope === 'circuit') return generateCircuitPreview();
    if (archState.scope === 'workout') return generateWorkoutPreview(prevPreview);
    if (archState.scope === 'microcycle') return generateMicrocyclePreview();
    if (archState.scope === 'mesocycle') return generateMesocyclePreview();
    return generateProgramPreview();
  }

  // ==========================================================================
  // 4. APPLY & UNDO HANDLERS (SAFE, NON-DESTRUCTIVE SNAPSHOTS)
  // ==========================================================================
  function saveUndoSnapshot() {
    state._architectUndoSnapshot = {
      timestamp: Date.now(),
      mesocycle: JSON.parse(JSON.stringify(state.mesocycle || [])),
      activeBlockIdx: state.activeBlockIdx || 0,
      activeWeek: state.activeWeek || 1,
      weekdaySplit: JSON.parse(JSON.stringify(state.weekdaySplit || {})),
      stagedSlots: JSON.parse(JSON.stringify(state.stagedSlots || [])),
      customSplitBlueprints: JSON.parse(JSON.stringify(state.customSplitBlueprints || {})),
      savedSplitSchedules: JSON.parse(JSON.stringify(state.savedSplitSchedules || {}))
    };
  }

  function applyPreview(mode = 'default') {
    const p = archState.preview;
    if (!p) return;
    const h = getHelpers();
    const targetDateKey = state.screen === 'logger'
      ? (state.activeWorkoutDateKey || formatIsoDate(state.year, state.month, state.selectedDay))
      : formatIsoDate(state.year, state.month, state.selectedDay);

    saveUndoSnapshot();

    if (p.scope === 'circuit') {
      const tpl = p.tpl;
      // Ensure circuit movement exists in Circuits & GPP catalog
      if (!state.exercises) state.exercises = {};
      if (!Array.isArray(state.exercises['Circuits & GPP'])) state.exercises['Circuits & GPP'] = [];
      if (!state.exercises['Circuits & GPP'].includes(tpl.name)) {
        state.exercises['Circuits & GPP'].push(tpl.name);
      }
      if (!state.exerciseMeta) state.exerciseMeta = {};
      state.exerciseMeta[tpl.name] = { w: tpl.bottleneckPct > 0, r: true, t: true, rpe: true };

      const cleanMods = tpl.eq.includes('Dumbbells') ? ['Dumbbell'] : (tpl.eq.includes('Cable') ? ['Cable'] : []);
      const isDensity = tpl.scheme === 'Density Block' || tpl.scheme === 'Montana 7-Min Density';
      const mins = tpl.minutes || 10;
      const totalSec = mins * 60;

      let sets = [];
      if (isDensity) {
        sets = [{
          label: `${tpl.format}`,
          targetLoad: p.prescribedLoad,
          targetReps: tpl.emomChime ? mins : 35,
          targetTime: totalSec,
          targetRpe: 8.0,
          actualWeight: p.prescribedLoad,
          actualReps: tpl.emomChime ? mins : 35,
          actualTime: 0,
          actualRpe: 8.0,
          done: false,
          lapRunning: false
        }];
      } else {
        const rCnt = tpl.rounds || 4;
        sets = Array.from({ length: rCnt }, (_, i) => ({
          label: `Round ${i + 1}`,
          targetLoad: p.prescribedLoad,
          targetReps: tpl.repsPerRound || 15,
          targetTime: 90,
          targetRpe: 8.0,
          actualWeight: p.prescribedLoad,
          actualReps: tpl.repsPerRound || 15,
          actualTime: 0,
          actualRpe: 8.0,
          done: false,
          lapRunning: false
        }));
      }

      const slotObj = {
        tier: 'Assistance',
        category: 'Circuits & GPP',
        exercise: tpl.name,
        modifiers: cleanMods,
        scheme: tpl.scheme,
        manualSchemeLock: true,
        adaptiveDup: null,
        isGrounding: false,
        skipBackoffs: false,
        notes: tpl.note,
        complexSequence: tpl.sequence,
        emomChime: Boolean(tpl.emomChime),
        densityLoad: p.prescribedLoad,
        densitySec: totalSec,
        densityTotalSec: totalSec,
        densityRunning: false,
        densityTimerObj: null,
        densityReps: 0,
        sets
      };

      if (state.screen === 'logger' && Array.isArray(state.activeWorkout)) {
        state.activeWorkout.push(slotObj);
        showToast(`Added "${tpl.name}" to Active Session`);
      } else {
        if (!Array.isArray(state.stagedSlots)) state.stagedSlots = [];
        state.stagedSlots.push(slotObj);
        if (state.screen !== 'staging') state.screen = 'staging';
        showToast(`Added "${tpl.name}" to Staging`);
      }
    } else if (p.scope === 'workout') {
      const builtSlots = p.slots.map(sl => {
        if (sl.isCircuitFinisher && sl.circuitMeta) {
          const tpl = sl.circuitMeta.tpl;
          const mins = tpl.minutes || 10;
          return {
            tier: 'Assistance',
            category: 'Circuits & GPP',
            exercise: tpl.name,
            modifiers: sl.modifiers || [],
            scheme: tpl.scheme,
            manualSchemeLock: true,
            adaptiveDup: null,
            notes: tpl.note,
            emomChime: Boolean(tpl.emomChime),
            densityLoad: sl.circuitMeta.prescribedLoad,
            densitySec: mins * 60,
            densityTotalSec: mins * 60,
            densityRunning: false,
            densityReps: 0,
            sets: [{
              label: tpl.format,
              targetLoad: sl.circuitMeta.prescribedLoad,
              targetReps: tpl.rounds ? (tpl.repsPerRound || 15) : mins,
              targetTime: mins * 60,
              targetRpe: 8.0,
              actualWeight: sl.circuitMeta.prescribedLoad,
              actualReps: tpl.rounds ? (tpl.repsPerRound || 15) : mins,
              actualTime: 0,
              actualRpe: 8.0,
              done: false
            }]
          };
        }
        const sets = buildSetsSafe(sl.scheme, sl.anchorE1, 1.0, sl.tier, sl.exercise, sl.modifiers, {
          dateKey: targetDateKey,
          manualSchemeLock: true
        });
        return {
          tier: sl.tier,
          category: sl.category,
          exercise: sl.exercise,
          modifiers: [...(sl.modifiers || [])],
          scheme: sl.scheme,
          manualSchemeLock: true,
          adaptiveDup: null,
          isGrounding: false,
          skipBackoffs: false,
          sets
        };
      });

      state.stagingContext = {
        mode: 'custom',
        phaseOverride: null,
        splitOverride: null,
        isDetour: true,
        recoveryMode: null
      };
      state.stagedSlots = builtSlots;
      state.screen = 'staging';
      showToast(`Loaded "${p.title}" into Staging (Detour Mode)`);
    } else if (p.scope === 'microcycle') {
      if (!state.customSplitBlueprints) state.customSplitBlueprints = {};
      Object.assign(state.customSplitBlueprints, JSON.parse(JSON.stringify(p.blueprints)));
      if (!state.savedSplitSchedules) state.savedSplitSchedules = {};
      state.savedSplitSchedules[p.scheduleName] = { ...p.weekdaySplit };
      if (mode === 'activate') {
        state.weekdaySplit = { ...p.weekdaySplit };
        showToast(`Saved & Activated Weekly Split: "${p.scheduleName}"`);
      } else {
        showToast(`Saved Weekly Split "${p.scheduleName}" to Split Library`);
      }
    } else if (p.scope === 'mesocycle') {
      if (!state.customSplitBlueprints) state.customSplitBlueprints = {};
      Object.assign(state.customSplitBlueprints, JSON.parse(JSON.stringify(p.micro.blueprints)));
      if (!state.savedSplitSchedules) state.savedSplitSchedules = {};
      state.savedSplitSchedules[p.micro.scheduleName] = { ...p.micro.weekdaySplit };
      if (!Array.isArray(state.mesocycle)) state.mesocycle = [];

      const blk = JSON.parse(JSON.stringify(p.block));
      if (mode === 'activate') {
        blk.blockStartDate = typeof h.getMondayIsoForDate === 'function' ? h.getMondayIsoForDate(new Date()) : '';
        state.mesocycle.push(blk);
        state.activeBlockIdx = state.mesocycle.length - 1;
        state.activeWeek = 1;
        state.weekdaySplit = { ...p.micro.weekdaySplit };
        state.screen = 'blocks';
        showToast(`Activated "${blk.phase}" Block & Linked Split`);
      } else {
        state.mesocycle.push(blk);
        state.screen = 'blocks';
        showToast(`Queued "${blk.phase}" Block in Mesocycle`);
      }
    } else if (p.scope === 'program') {
      if (!state.customSplitBlueprints) state.customSplitBlueprints = {};
      if (!state.savedSplitSchedules) state.savedSplitSchedules = {};
      p.micros.forEach(m => {
        Object.assign(state.customSplitBlueprints, JSON.parse(JSON.stringify(m.blueprints)));
        state.savedSplitSchedules[m.scheduleName] = { ...m.weekdaySplit };
      });
      const newBlocks = JSON.parse(JSON.stringify(p.blocks));
      if (newBlocks[0]) {
        newBlocks[0].blockStartDate = typeof h.getMondayIsoForDate === 'function' ? h.getMondayIsoForDate(new Date()) : '';
      }
      if (mode === 'append') {
        if (!Array.isArray(state.mesocycle)) state.mesocycle = [];
        state.mesocycle.push(...newBlocks);
        showToast(`Appended ${newBlocks.length}-Block Program to Mesocycle`);
      } else {
        state.mesocycle = newBlocks;
        state.activeBlockIdx = 0;
        state.activeWeek = 1;
        if (p.micros[0]) state.weekdaySplit = { ...p.micros[0].weekdaySplit };
        showToast(`Launched ${newBlocks.length}-Block Program (Undo available)`);
      }
      state.screen = 'blocks';
    }

    archState.open = false;
    removeModalDom();
    persist();
    triggerSync();
    haptic(50);
    if (typeof window.render === 'function') window.render();
  }

  function undoLastApply() {
    const snap = state._architectUndoSnapshot;
    if (!snap) return;
    state.mesocycle = JSON.parse(JSON.stringify(snap.mesocycle));
    state.activeBlockIdx = snap.activeBlockIdx;
    state.activeWeek = snap.activeWeek;
    state.weekdaySplit = JSON.parse(JSON.stringify(snap.weekdaySplit));
    state.stagedSlots = JSON.parse(JSON.stringify(snap.stagedSlots));
    if (snap.customSplitBlueprints) {
      state.customSplitBlueprints = JSON.parse(JSON.stringify(snap.customSplitBlueprints));
    }
    if (snap.savedSplitSchedules) {
      state.savedSplitSchedules = JSON.parse(JSON.stringify(snap.savedSplitSchedules));
    }
    delete state._architectUndoSnapshot;
    persist();
    triggerSync();
    showToast('Restored previous blocks, splits & staging');
    renderModalDom();
    if (typeof window.render === 'function') window.render();
  }

  // ==========================================================================
  // 5. ZERO-FLASH DEDICATED MODAL DOM (UPDATES IN-PLACE WITHOUT safeRender)
  // ==========================================================================
  function removeModalDom() {
    const el = document.getElementById('apex-architect-modal');
    if (el) el.remove();
  }

  function renderPreviewHtml() {
    const p = archState.preview;
    if (!p) return '';

    if (p.scope === 'circuit') {
      return `
        <div class="p-3 bg-input rounded-xl border border-sub space-y-2 text-[11px] font-mono">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-xs font-bold text-white">${p.title}</div>
              <div class="text-[10px] text-accent">${p.subtitle}</div>
            </div>
            ${p.tpl.emomChime ? `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 text-[10px] font-bold shrink-0">${ic('bell', 'w-3 h-3')} 60s EMOM</span>` : ''}
          </div>
          <div class="p-2 bg-card-sub rounded-lg border border-sub/70 text-[10.5px] text-slate-200 leading-relaxed">
            ${p.tpl.sequence}
          </div>
          <div class="text-[9.5px] text-slate-400">
            Auto-Load: <b class="text-emerald-300">${p.bottleneckInfo}</b>
          </div>
        </div>
      `;
    }

    if (p.scope === 'workout') {
      return `
        <div class="p-2.5 bg-input rounded-xl border border-sub space-y-2 text-[10.5px] font-mono">
          <div>
            <div class="text-xs font-bold text-white">${p.title}</div>
            <div class="text-[9.5px] text-slate-400">${p.subtitle}</div>
          </div>
          <div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${p.slots.map((sl, idx) => `
              <div class="p-2 bg-card-sub rounded-lg border border-sub flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-[11px] font-bold text-white truncate">${sl.exercise} ${sl.modifiers?.length ? `<span class="text-[9px] text-slate-400 font-normal">[${sl.modifiers.join(', ')}]</span>` : ''}</div>
                  <div class="text-[9px] text-accent">${sl.tier} • ${sl.scheme}${sl.anchorE1 > 0 ? ` • e1RM/Load ${sl.anchorE1}` : ''}</div>
                </div>
                ${!sl.isCircuitFinisher ? `
                  <button type="button" onclick="appActions.architectToggleLock(${idx})" class="px-1.5 py-1 rounded border text-[9px] shrink-0 ${archState.lockedSlots[idx] ? 'bg-blue-600 text-white border-blue-400' : 'bg-input text-slate-400 border-sub'}">
                    ${archState.lockedSlots[idx] ? '🔒' : '🔓'}
                  </button>
                ` : `<span class="text-[9px] text-amber-300 shrink-0">GPP</span>`}
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (p.scope === 'microcycle') {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return `
        <div class="p-2.5 bg-input rounded-xl border border-sub space-y-2 text-[10px] font-mono">
          <div>
            <div class="text-xs font-bold text-white">${p.title}</div>
            <div class="text-[9.5px] text-slate-400">${p.subtitle}</div>
          </div>
          <div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${p.days.map(d => {
              const sls = p.blueprints[d.name] || [];
              return `
                <div class="p-2 bg-card-sub rounded-lg border border-sub space-y-0.5">
                  <div class="text-[10.5px] font-bold text-white">${dayNames[d.dow]} — ${d.name}</div>
                  <div class="text-[9px] text-slate-300 leading-snug">
                    ${sls.map(s => `${s.exercise} (${s.scheme})`).join(' • ')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (p.scope === 'mesocycle') {
      return `
        <div class="p-2.5 bg-input rounded-xl border border-sub space-y-2 text-[10px] font-mono">
          <div>
            <div class="text-xs font-bold text-white">${p.title}</div>
            <div class="text-[9.5px] text-accent">${p.subtitle}</div>
          </div>
          <div class="grid grid-cols-3 gap-1.5 text-center">
            <div class="p-1.5 bg-card-sub rounded-lg border border-sub">
              <div class="text-[8.5px] text-slate-400">MODE</div>
              <div class="font-bold text-white uppercase">${p.block.progressionMode}</div>
            </div>
            <div class="p-1.5 bg-card-sub rounded-lg border border-sub">
              <div class="text-[8.5px] text-slate-400">RPE CAP</div>
              <div class="font-bold text-amber-300">@${p.block.rpeCap.toFixed(1)}</div>
            </div>
            <div class="p-1.5 bg-card-sub rounded-lg border border-sub">
              <div class="text-[8.5px] text-slate-400">DAYS/WK</div>
              <div class="font-bold text-emerald-300">${archState.daysPerWeek}d</div>
            </div>
          </div>
          <div class="text-[9.5px] text-slate-300 leading-snug">
            Includes linked ${archState.daysPerWeek}-day split: <b>${p.micro.scheduleName}</b>
          </div>
        </div>
      `;
    }

    // Program
    return `
      <div class="p-2.5 bg-input rounded-xl border border-sub space-y-2 text-[10px] font-mono">
        <div>
          <div class="text-xs font-bold text-white">${p.title}</div>
          <div class="text-[9.5px] text-accent">${p.subtitle}</div>
        </div>
        <div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          ${p.blocks.map((b, i) => `
            <div class="p-2 bg-card-sub rounded-lg border border-sub flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-[10.5px] font-bold text-white">B${i + 1}: ${b.phase} <span class="text-slate-400 font-normal">(${b.openEnded ? 'Open-Ended ES' : `${b.weeks}w`})</span></div>
                <div class="text-[9px] text-slate-400 truncate">${b.notes}</div>
              </div>
              <span class="px-1.5 py-0.5 rounded bg-input border border-sub text-[9px] text-amber-300 shrink-0">@${b.rpeCap.toFixed(1)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderModalDom() {
    if (!archState.open) { removeModalDom(); return; }
    let root = document.getElementById('apex-architect-modal');
    if (!root) {
      root = document.createElement('div');
      root.id = 'apex-architect-modal';
      root.className = 'fixed inset-0 bg-black/85 z-[90] flex items-center justify-center p-3 overflow-y-auto';
      root.setAttribute('onclick', 'if(event.target===this) appActions.closePlanArchitect();');
      document.body.appendChild(root);
    }

    const scopes = [
      ['circuit', 'Circuit'],
      ['workout', 'Workout'],
      ['microcycle', 'Micro'],
      ['mesocycle', 'Meso'],
      ['program', 'Program']
    ];
    const biases = ['Strength', 'Hypertrophy', 'Powerbuilding', 'GPP / Conditioning', 'Joint-Friendly / Low Axial'];
    const methods = ['Emerging Strategies', 'Adaptive DUP', 'Montana / Hanley (H/P/S)', 'Linear / Block', 'RTS Autoregulated'];
    const priorities = ['Chest', 'Back', 'Quads', 'Hamstrings', 'Shoulders', 'Arms'];

    const showDays = ['microcycle', 'mesocycle', 'program'].includes(archState.scope);
    const showTime = archState.scope === 'workout';
    const showMesoOpts = archState.scope === 'mesocycle';

    let actionButtons = '';
    if (archState.scope === 'circuit') {
      actionButtons = `
        <button type="button" onclick="appActions.architectApply('default')" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs">
          + Add to ${state.screen === 'logger' ? 'Active Session' : 'Staging'}
        </button>
      `;
    } else if (archState.scope === 'workout') {
      actionButtons = `
        <button type="button" onclick="appActions.architectApply('default')" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs">
          Load into Staging &rarr;
        </button>
      `;
    } else if (archState.scope === 'microcycle') {
      actionButtons = `
        <button type="button" onclick="appActions.architectApply('save')" class="flex-1 py-2.5 bg-card-sub border border-sub text-slate-200 font-bold rounded-xl text-xs">
          Save Split Only
        </button>
        <button type="button" onclick="appActions.architectApply('activate')" class="flex-1 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs">
          Save &amp; Activate
        </button>
      `;
    } else if (archState.scope === 'mesocycle') {
      actionButtons = `
        <button type="button" onclick="appActions.architectApply('queue')" class="flex-1 py-2.5 bg-card-sub border border-sub text-slate-200 font-bold rounded-xl text-xs">
          Queue Next
        </button>
        <button type="button" onclick="appActions.architectApply('activate')" class="flex-1 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs">
          Activate Now
        </button>
      `;
    } else {
      actionButtons = `
        <button type="button" onclick="appActions.architectApply('append')" class="flex-1 py-2.5 bg-card-sub border border-sub text-slate-200 font-bold rounded-xl text-xs">
          Append Blocks
        </button>
        <button type="button" onclick="appActions.architectApply('replace')" class="flex-1 py-2.5 bg-emerald-600 text-white font-bold rounded-xl text-xs">
          Replace &amp; Launch
        </button>
      `;
    }

    root.innerHTML = `
      <div class="bg-card border border-sub rounded-2xl w-full max-w-md p-4 space-y-3 shadow-2xl my-auto max-h-[90vh] overflow-y-auto" onclick="event.stopPropagation()">
        <div class="flex items-center justify-between border-b border-sub pb-2">
          <div>
            <div class="flex items-center gap-1.5 text-xs font-black tracking-wide text-white uppercase">${ic('bolt', 'w-3.5 h-3.5 text-accent')} APEX Plan Architect</div>
            <div class="text-[9.5px] font-mono text-slate-400">Offline 5-Tier Builder • Zero-KB Equipment Aware</div>
          </div>
          <button type="button" onclick="appActions.closePlanArchitect()" class="w-7 h-7 rounded-lg bg-input border border-sub text-slate-400 hover:text-white text-xs">✕</button>
        </div>

        <!-- Scope Tabs -->
        <div class="grid grid-cols-5 gap-1 p-1 bg-input rounded-xl border border-sub font-mono text-[10px]">
          ${scopes.map(([k, lbl]) => `
            <button type="button" onclick="appActions.architectSet('scope','${k}')" class="py-2 rounded-lg font-bold transition tactile ${archState.scope === k ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}">${lbl}</button>
          `).join('')}
        </div>

        <!-- Guided Inputs -->
        <div class="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
          <div>
            <label class="text-[9px] text-slate-400 uppercase">Primary Bias</label>
            <select onchange="appActions.architectSet('bias', this.value)" class="w-full mt-0.5 bg-input border border-sub rounded-lg p-1.5 text-white text-[11px] focus:outline-none">
              ${biases.map(b => `<option value="${b}" ${archState.bias === b ? 'selected' : ''}>${b}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="text-[9px] text-slate-400 uppercase">Methodology</label>
            <select onchange="appActions.architectSet('methodology', this.value)" class="w-full mt-0.5 bg-input border border-sub rounded-lg p-1.5 text-white text-[11px] focus:outline-none">
              ${methods.map(m => `<option value="${m}" ${archState.methodology === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
        </div>

        ${showTime ? `
          <div class="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
            <div>
              <label class="text-[9px] text-slate-400 uppercase">Focus</label>
              <select onchange="appActions.architectSet('workoutFocus', this.value)" class="w-full mt-0.5 bg-input border border-sub rounded-lg p-1.5 text-white text-[11px] focus:outline-none">
                ${['Auto', 'Full Body', 'Upper', 'Lower', 'Push', 'Pull'].map(f => `<option value="${f}" ${archState.workoutFocus === f ? 'selected' : ''}>${f}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[9px] text-slate-400 uppercase">Time Cap</label>
              <div class="grid grid-cols-4 gap-1 mt-0.5">
                ${[20, 35, 45, 60].map(t => `
                  <button type="button" onclick="appActions.architectSet('timeCap', ${t})" class="py-1 rounded border text-[10px] font-bold ${archState.timeCap === t ? 'bg-blue-600 text-white border-blue-400' : 'bg-input text-slate-400 border-sub'}">${t}m</button>
                `).join('')}
              </div>
            </div>
          </div>
        ` : ''}

        ${showDays ? `
          <div class="flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <span class="text-[9.5px] text-slate-400 uppercase">Days / Week</span>
            <div class="flex gap-1">
              ${[3, 4, 5, 6].map(d => `
                <button type="button" onclick="appActions.architectSet('daysPerWeek', ${d})" class="px-2.5 py-1 rounded-lg border text-[10px] font-bold ${archState.daysPerWeek === d ? 'bg-blue-600 text-white border-blue-400' : 'bg-input text-slate-400 border-sub'}">${d}d</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${showMesoOpts ? `
          <div class="flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <div class="flex items-center gap-1.5">
              <span class="text-[9.5px] text-slate-400 uppercase">Length</span>
              ${[3, 4, 5, 6].map(w => `
                <button type="button" onclick="appActions.architectSet('blockWeeks', ${w})" class="px-2 py-0.5 rounded border text-[10px] font-bold ${archState.blockWeeks === w ? 'bg-blue-600 text-white border-blue-400' : 'bg-input text-slate-400 border-sub'}">${w}w</button>
              `).join('')}
            </div>
            <button type="button" onclick="appActions.architectSet('openEnded', ${!archState.openEnded})" class="px-2 py-0.5 rounded border text-[9.5px] font-bold ${archState.openEnded ? 'bg-purple-600 text-white border-purple-400' : 'bg-input text-slate-400 border-sub'}">
              ES Open-Ended: ${archState.openEnded ? 'ON' : 'OFF'}
            </button>
          </div>
        ` : ''}

        <!-- Equipment Filter (Zero Kettlebells) -->
        <div class="space-y-1 font-mono">
          <div class="flex items-center justify-between">
            <span class="text-[9px] text-slate-400 uppercase">Equipment Filter</span>
            ${archState.scope !== 'circuit' ? `
              <button type="button" onclick="appActions.architectSet('preferAnchored', ${!archState.preferAnchored})" class="text-[9px] ${archState.preferAnchored ? 'text-emerald-300' : 'text-slate-500'}">
                ${archState.preferAnchored ? '✓ Prefer Anchored Lifts' : '+ Prefer Anchored Lifts'}
              </button>
            ` : ''}
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${EQUIPMENT_KEYS.map(eq => {
              const on = archState.equipment.includes(eq);
              return `<button type="button" onclick="appActions.architectToggleEq('${eq}')" class="px-2.5 py-1.5 rounded-lg border text-[10px] font-bold tactile ${on ? 'bg-blue-600/80 text-white border-blue-400' : 'bg-input text-slate-500 border-sub'}">${eq}</button>`;
            }).join('')}
          </div>
        </div>

        ${archState.scope !== 'circuit' ? `
          <div class="space-y-1 font-mono">
            <div class="flex items-center justify-between">
              <span class="text-[9px] text-slate-400 uppercase">Priority Focus (Optional, Max 2)</span>
              <button type="button" onclick="appActions.architectSet('includeFinisher', ${!archState.includeFinisher})" class="text-[9.5px] py-0.5 tactile ${archState.includeFinisher ? 'text-emerald-300' : 'text-slate-500'}">
                ${archState.includeFinisher ? '✓ GPP Finisher ON' : '+ Add GPP Finisher'}
              </button>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${priorities.map(pr => {
                const on = archState.priorityMuscles.includes(pr);
                return `<button type="button" onclick="appActions.architectTogglePriority('${pr}')" class="px-2.5 py-1.5 rounded-lg border text-[10px] font-bold tactile ${on ? 'bg-emerald-600 text-white border-emerald-400' : 'bg-input text-slate-400 border-sub'}">${pr}</button>`;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Preview Card -->
        ${renderPreviewHtml()}

        <!-- Footer Controls -->
        <div class="flex items-center gap-2 pt-1 font-mono">
          <button type="button" onclick="appActions.architectReroll()" class="inline-flex items-center gap-1.5 px-3 py-2.5 bg-card-sub hover:bg-slate-800 border border-sub text-blue-300 font-bold rounded-xl text-xs shrink-0 tactile">
            ${ic('refresh', 'w-3.5 h-3.5')} Reroll
          </button>
          ${actionButtons}
        </div>

        ${state._architectUndoSnapshot ? `
          <button type="button" onclick="appActions.architectUndo()" class="w-full inline-flex items-center justify-center gap-1.5 py-2 bg-amber-950/40 border border-amber-700/60 rounded-xl text-[10.5px] font-mono font-bold text-amber-300 tactile">
            ${ic('undo', 'w-3.5 h-3.5')} Undo Last Architect Apply
          </button>
        ` : ''}
      </div>
    `;
  }

  // ==========================================================================
  // 6. REGISTER PUBLIC ACTIONS & EMOM 60-SECOND CHIME MONITOR
  // ==========================================================================
  if (window.appActions) {
    Object.assign(window.appActions, {
      openPlanArchitect(defaultScope = null) {
        if (defaultScope && ['circuit', 'workout', 'microcycle', 'mesocycle', 'program'].includes(defaultScope)) {
          archState.scope = defaultScope;
        } else if (state.screen === 'blocks') {
          archState.scope = 'mesocycle';
        } else if (state.screen === 'logger') {
          archState.scope = 'circuit';
        } else {
          archState.scope = 'workout';
        }
        archState.open = true;
        archState.lockedSlots = {};
        archState.preview = computePreview(null);
        renderModalDom();
      },

      closePlanArchitect() {
        archState.open = false;
        removeModalDom();
      },

      architectSet(field, val) {
        archState[field] = val;
        if (field === 'scope' || field === 'workoutFocus') archState.lockedSlots = {};
        if (field !== 'scope') saveArchPrefs();
        archState.preview = computePreview(archState.preview);
        renderModalDom();
      },

      architectToggleEq(eq) {
        const idx = archState.equipment.indexOf(eq);
        if (idx >= 0) {
          if (archState.equipment.length > 1) archState.equipment.splice(idx, 1);
        } else {
          archState.equipment.push(eq);
        }
        saveArchPrefs();
        archState.preview = computePreview(archState.preview);
        renderModalDom();
      },

      architectTogglePriority(m) {
        const idx = archState.priorityMuscles.indexOf(m);
        if (idx >= 0) archState.priorityMuscles.splice(idx, 1);
        else {
          if (archState.priorityMuscles.length >= 2) archState.priorityMuscles.shift();
          archState.priorityMuscles.push(m);
        }
        saveArchPrefs();
        archState.preview = computePreview(archState.preview);
        renderModalDom();
      },

      architectToggleLock(slotIdx) {
        archState.lockedSlots[slotIdx] = !archState.lockedSlots[slotIdx];
        renderModalDom();
      },

      architectReroll() {
        archState.seed = (archState.seed + 1) % 997;
        archState.preview = computePreview(archState.preview);
        haptic(25);
        renderModalDom();
      },

      architectApply(mode = 'default') {
        applyPreview(mode);
      },

      architectUndo() {
        undoLastApply();
      }
    });
  }

  // Lightweight 60s EMOM chime monitor for active Density timers with emomChime = true
  if (!window._apexEmomMonitor) {
    window._apexEmomMonitor = setInterval(() => {
      if (!Array.isArray(state.activeWorkout) || state.screen !== 'logger') return;
      state.activeWorkout.forEach(ex => {
        if (!ex || !ex.emomChime || !ex.densityRunning) return;
        const sec = Number(ex.densitySec) || 0;
        const total = Number(ex.densityTotalSec) || 600;
        if (sec > 0 && sec < total && sec % 60 === 0 && ex._lastEmomChimeSec !== sec) {
          ex._lastEmomChimeSec = sec;
          playChime(1046, 0.18);
          haptic(50);
          showToast(`🔔 EMOM Minute Mark (${Math.floor(sec / 60)}:00 left) — GO!`);
        }
      });
    }, 500);
  }

  // ==========================================================================
  // 7. NON-INVASIVE LAUNCH BUTTON INJECTOR (STAGING, BLOCKS, ACTIVE LOGGER)
  // ==========================================================================
  function injectArchitectLauncher() {
    try {
      const screen = state.screen;
      if (!['staging', 'blocks', 'logger'].includes(screen)) return;
      const mainEl = document.querySelector('#app main');
      if (!mainEl) return;

      const existing = document.getElementById('apex-architect-launcher');
      if (existing) existing.remove();

      const bar = document.createElement('div');
      bar.id = 'apex-architect-launcher';
      bar.className = 'flex items-center justify-between gap-2 px-3 py-1.5 bg-card-sub rounded-xl border border-sub font-mono text-[10px] shadow-sm';

      if (screen === 'logger') {
        bar.innerHTML = `
          <span class="text-slate-400">Need a finisher or complex?</span>
          <button type="button" onclick="appActions.openPlanArchitect('circuit')" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 border border-blue-500/50 text-blue-300 font-bold text-[10px] tactile">
            ${ic('bolt', 'w-3 h-3')} Add Circuit / GPP
          </button>
        `;
      } else if (screen === 'blocks') {
        bar.innerHTML = `
          <span class="inline-flex items-center gap-1 text-slate-300 font-bold">${ic('bolt', 'w-3 h-3 text-accent')} Plan Architect</span>
          <div class="flex gap-1.5">
            <button type="button" onclick="appActions.openPlanArchitect('microcycle')" class="px-2 py-1 rounded-lg bg-input border border-sub text-slate-300 font-bold text-[10px] tactile">Micro</button>
            <button type="button" onclick="appActions.openPlanArchitect('mesocycle')" class="px-2 py-1 rounded-lg bg-blue-600/20 border border-blue-500/50 text-blue-300 font-bold text-[10px] tactile">Meso</button>
            <button type="button" onclick="appActions.openPlanArchitect('program')" class="px-2 py-1 rounded-lg bg-purple-600/20 border border-purple-500/50 text-purple-300 font-bold text-[10px] tactile">Program</button>
          </div>
        `;
      } else {
        // Staging
        bar.innerHTML = `
          <span class="inline-flex items-center gap-1 text-slate-300 font-bold">${ic('bolt', 'w-3 h-3 text-accent')} Plan Architect</span>
          <div class="flex gap-1.5">
            <button type="button" onclick="appActions.openPlanArchitect('circuit')" class="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold text-[10px] tactile">+ Circuit</button>
            <button type="button" onclick="appActions.openPlanArchitect('workout')" class="px-2 py-1 rounded-lg bg-blue-600/20 border border-blue-500/50 text-blue-300 font-bold text-[10px] tactile">Workout</button>
            <button type="button" onclick="appActions.openPlanArchitect('program')" class="px-2 py-1 rounded-lg bg-purple-600/20 border border-purple-500/50 text-purple-300 font-bold text-[10px] tactile">Program</button>
          </div>
        `;
      }

      const hud = document.getElementById('apex-rts-hanley-hud');
      if (hud && hud.parentNode === mainEl) {
        mainEl.insertBefore(bar, hud.nextSibling);
      } else {
        mainEl.insertBefore(bar, mainEl.children[1] || mainEl.firstChild);
      }
    } catch (e) {}
  }

  if (typeof window.render === 'function' && !window._architectRenderWrapped) {
    window._architectRenderWrapped = true;
    const origRender = window.render;
    window.render = function() {
      const out = origRender.apply(this, arguments);
      injectArchitectLauncher();
      return out;
    };
    setTimeout(injectArchitectLauncher, 100);
  }
})();
