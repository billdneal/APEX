// ============================================================================
// APEX TRAINING ENGINE - CORE MODULE 1 OF 3: STATIC DATA & BLUEPRINTS
// Load order in index.html: core-data.js -> core.js -> core-sync.js
// ============================================================================

(function() {
  try {

    const APP_VERSION = window.APEX_VERSION || 'v5.7.4-PWA';
    const now = new Date();
    const TODAY_YEAR = now.getFullYear();
    const TODAY_MONTH = now.getMonth();
    const TODAY_DATE = now.getDate();

    const monthNames = [
      'January','February','March','April','May','June',
      'July','August','September','October','November','December'
    ];

    const availablePhases = [
      'Accumulation','Hypertrophy','Intensification','Powerbuilding',
      'Strength','Realization / Peaking','Resensitization','Specialization',
      'DUP','Pivot / Washout','Maintenance','Deload','GPP'
    ];
    
    const availableThemes = ['Onyx', 'Carbon', 'Graphite', 'Midnight', 'Abyss', 'Slate', 'Nordic', 'Pine', 'Oxblood', 'Vapor', 'Espresso'];
    const availableFonts = ['JetBrains Mono', 'Inter', 'Plus Jakarta Sans', 'Outfit', 'Sora', 'Barlow Condensed', 'Oxanium', 'Roboto', 'Geist', 'Cinzel'];

   // Neutralized Scheme Definitions
    const hypertrophySchemes = [
      'Straight Sets',
      'Double Progression',
      'Myo-reps',
      'Rest-Pause (Dogcrapp)',
      'Density Block',
      'Rep Goal System (Metabolic 50)',
      'Reverse Pyramid',
      'Tapered',
      'Ascending Pyramid',
      'Volume Pyramid',
      'Force/Metabolic Interleave',
      'Drop Set',
      'Hypertrophy Cluster',
      'Ascending Triplet + Load Drop',
      'Ascending RPE Ladder',
      'Intensity Matched',
      'The 3/7 Tension Ladder',
      'Integrated Lengthened Partials',
      'Statodynamic Occlusion Waves',
      'BFR Occlusion (30-15-15-15)',
      'Repeat to RPE Cap',
      'EMOM / E2MOM Interval',
      '3DMJ Compound Wave',
      'DDS Rep-Drop Cluster',
      '5/3/1 Boring But Big (BBB)',
      'Classic Juggernaut Wave',
      'Meadows Ramp + Intensifier'
    ];

    const strengthSchemes = [
      'Top Set + Back-off',
      'Primer Single + % Back-offs',
      'Benchmark + Density Back-Off',
      'Submaximal AMRAP Calibration',
      'Autoregulated Fatigue Stop',
      'Dynamic Effort (Speed Waves)',
      'Intra-Set Cluster (4x[2+2+2])',
      'Autoregulated Fatigue Drop (-5%)',
      'Prescription Table',
      'Wave Loading',
      'Double Pyramid',
      'Sawtooth',
      'Strength Cluster',
      'e1RM Grounding AMRAP',
      'Intensity Matched',
      'Rest-Redistribution Singles',
      'Reciprocal Antagonist Potentiation',
      'Inverted Juggernaut',
      'APRE (6RM Autoregulated)',
      'Hepburn Method (Power & Pump)',
      'Kizen Auto-AMRAP (5s)',
      'SBS Reps-to-Failure (RTF)',
      'Sheiko Technical Pyramid',
      'Calgary Hybrid Dual-Wave',
      '5/3/1 + FSL (First Set Last)',
      '5/3/1 5s PRO + SSL (Second Set Last)'
    ];

    // Backward-Compatibility Aliases
    const schemeAliases = {
      'BBM Top Single + % Back-offs': 'Primer Single + % Back-offs',
      'BBM Ascending Ladder': 'Ascending RPE Ladder',
      'RTS Ascending Triplet + Load Drop': 'Ascending Triplet + Load Drop',
      'RTS Benchmark + Density Back-Off': 'Benchmark + Density Back-Off',
      'RTS AMRAP Calibration': 'Submaximal AMRAP Calibration',
      'Montana 7-Min Density': 'Density Block'
    };

    function normalizeSchemeName(rawName) {
      if (!rawName) return 'Straight Sets';
      const clean = String(rawName).trim();
      return schemeAliases[clean] || clean;
    }

    const phaseDescriptions = {
      'Accumulation': 'High-volume base building (8-14 reps) focused on work capacity, connective tissue resilience, and hypertrophy priming.',
      'Hypertrophy': 'Targeted muscle mass accretion (6-12 reps) operating at 2-3 RIR with high mechanical tension and density clusters.',
      'Intensification': 'Load ramping (4-8 reps) bridging hypertrophy to maximal force production while volume systematically tapers.',
      'Powerbuilding': 'Hybrid split balancing heavy compound neural strength openers (1-5 reps) with high-density hypertrophy back-offs.',
      'Strength': 'Maximal neuromuscular recruitment and neural drive (2-5 reps) prioritizing bar velocity and motor unit firing rate.',
      'Realization / Peaking': 'Tapering fatigue to express peak 1RM capability (1-3 reps) with heavy singles and autoregulated anchor AMRAPs.',
      'Resensitization': 'Low-volume, submaximal reset block (6-10 reps) to clear systemic fatigue and restore anabolic sensitivity.',
      'Specialization': 'Priority focus block pushing 1-2 target muscle groups from MAV toward MRV while dropping non-priority muscles to MV so systemic fatigue stays capped.',
      'DUP': 'Adaptive Daily Undulating Periodization that dynamically assigns Force, Hypertrophy, Speed/High-SFR, or Joint-Safe schemes per movement using readiness, soreness, ACWR, and joint flags.',
      'Pivot / Washout': '1-2 week low-specificity washout using joint-friendly variations at moderate reps (8-12r, RPE <=7.5) to clear staleness and tendon irritation before a new block.',
      'Maintenance': 'Minimum-effective-dose block for travel, busy schedules, or aggressive cuts—cuts set volume ~50% while preserving top-set load intensity.',
      'Deload': 'Active recovery block cutting volume by 40-50% and capping RPE at 6.5 to facilitate supercompensation.',
      'GPP': 'General Physical Preparedness incorporating complexes, core stability, sled medleys, and aerobic base capacity.'
    };

    const schemeDescriptions = {
      'Straight Sets': 'Phase-calibrated sets with consistent baseline volume and autoregulated load.',
      'Double Progression': 'Add reps within the phase rep range at a fixed load until the ceiling is cleared, then increase weight by your step (lbs) and reset reps.',      'Myo-reps': '1 activation set (12-15r @ RPE 9.0) followed by short mini-sets (3-5r) on strict 15-20s rest intervals.',
      'Rest-Pause (Dogcrapp)': '1 all-out activation set followed by two 15-second rest-pause failure clusters.',
      'Density Block': 'Timed countdown block (7-10 min @ ~65% e1RM). Log mini-clusters with 1-tap buttons to beat your previous session total (+1 rep auto-progression).',
      'Rep Goal System (Metabolic 50)': 'Target 50 total accumulated reps across as few sets as possible (1-2 RIR). Optimal for core, calves, and isolation.',
      'Reverse Pyramid': 'Heaviest set first (RPE 8.5-9.0), systematically tapering load (-10% to -15%) as rep targets expand.',
      'Tapered': 'High-intensity opener followed by higher-volume back-off capacity sets (-15% load).',
      'Ascending Pyramid': 'Progressive load ramp across working sets building toward top target intensity.',
      'Volume Pyramid': 'Ascending and descending volume curve peaking intensity midway through sets.',
      'Force/Metabolic Interleave': 'Alternates heavy mechanical-tension sets (low-to-moderate reps @8.0–8.5) with lighter metabolic pump sets (higher reps @8.5–9.0) across consecutive rounds to pair high-threshold recruitment with metabolic stress.',
      'Drop Set': 'Heavy working sets followed immediately by 1–2 stripped-load drop sets (-20% / -40%) with minimal rest to extend time under tension and push local metabolic fatigue.',
      'Hypertrophy Cluster': 'Intra-set rest-pause clusters (15–20s pauses between mini-bursts) allowing heavier hypertrophy loads with higher bar speed and cleaner rep quality than straight failure sets.',
      'Ascending Triplet + Load Drop': 'Ascending effort ramp (x@7.0, x@8.0, x@9.0) followed by a single -5% to -10% down set to capture clean volume after peaking.',
      'Ascending RPE Ladder': 'Progressive fixed-rep work sets across ascending effort tiers (e.g., 8@6.0 -> 8@7.0 -> 8@8.0), building volume while gauging daily readiness on the final top set.',
      'The 3/7 Tension Ladder': 'Research-backed time-efficient protocol (Laurent/Stragier): 5 ascending mini-sets of 3, 4, 5, 6, and 7 reps (25 total reps) at ~70% 1RM with strict 15s intra-rest. Best on machines, cables, and moderate compounds.',
      'Integrated Lengthened Partials': 'Evidence-based long-muscle-length overload: perform full-ROM target reps to ~1–2 RIR, then immediately append 4–6 controlled partial reps in the deep stretched position. Ideal for stable DB, cable, and machine lifts.',
      'Statodynamic Occlusion Waves': 'Joint-friendly hypoxic/metabolic finisher (Seluyanov): 3×30s continuous-tension bursts (2s down, 2s up, zero lockout, zero bottom pause) with 30s rest. Drives local metabolic stress at light loads with minimal joint strain.',
      'Top Set + Back-off': 'Calibrate daily strength with 1 heavy top set (@8.0–9.0), then drop load 10–15% across repeat back-off sets to accumulate high-quality volume with controlled fatigue.',
      'Primer Single + % Back-offs': '1@8.0 primer single calibrating neuromuscular readiness, followed by repeat sets across at -10% to -15% load.',
      'Benchmark + Density Back-Off': 'Benchmark set (1-4@8.0) establishing baseline e1RM, followed by 6x5 @ 70% (-14%) on strict 30-60s rest.',
      'Submaximal AMRAP Calibration': '70% submaximal probe set (10@9.0) directly calibrating 2-4 back-off volume sets of 12 reps at 62%.',
      'Autoregulated Fatigue Stop': 'Repeat sets at target load until fatigue pushes RPE across the stop threshold (typically RPE 9.0 or +0.5–1.0 drift), then terminate the lift to cap systemic fatigue.',
      'Dynamic Effort (Speed Waves)': 'Sub-maximal explosive sets (60-70% e1RM) on strict 45-60s rest to train rate of force development (RFD) and crisp bar acceleration.',
      'Intra-Set Cluster (4x[2+2+2])': 'Perform 2 reps, rest 15–20s, 2 reps, rest 15–20s, and 2 final reps per working set to preserve bar velocity and power output with heavy loads.',
      'Autoregulated Fatigue Drop (-5%)': 'Repeat sets at target weight until fatigue triggers a +0.5 RPE drift, then drop load 5% and continue until reaching the fatigue ceiling again.',
      'Prescription Table': 'Structured submaximal percentage sets prioritizing bar-path precision, technical repeatability, and crisp concentric acceleration without grinding.',
      'Wave Loading': 'Two descending-rep waves (e.g., 5-3-1 then 5-3-1); Wave 1 primes neural drive via post-activation potentiation (PAP) so Wave 2 can be loaded heavier at the same reps.',
      'Double Pyramid': 'Climb up to a heavy low-rep apex peak, then descend back down through moderate and higher-rep sets—pairing peak force output with back-end volume under controlled fatigue.',
      'Sawtooth': 'Alternates heavy low-rep force sets with lighter higher-rep capacity sets across rounds (e.g., 4r heavy -> 8r moderate -> 4r heavy -> 8r moderate) to potentiate volume sets.',
      'Strength Cluster': 'Heavy doubles or triples at ~85–88% e1RM separated by strict 30s intra-set rests to sustain peak force production and crisp bar speed across every rep.',
      'e1RM Grounding AMRAP': 'Warm-up primers ramping into 1 controlled max-rep anchor set (capped at RPE 9.5) to re-anchor true current e1RM.',
      'Rest-Redistribution Singles': 'Velocity-preserving cluster singles: redistribute rest across crisp singles with maximal bar acceleration, terminating early if bar speed slows (RPE > 8.5).',
      'Reciprocal Antagonist Potentiation': 'Antagonist Paired Sets (APS): perform a submaximal antagonist set (e.g., Row @7.0) ~60s before each agonist set to cut session time while maintaining or boosting acute output.',
      'Intensity Matched': 'Target reps and RPE are fixed across sets; autoregulate by adjusting load on the bar set-to-set to hold the target effort.',
      'Repeat to RPE Cap': 'Hit 1 top set (@9.0), then repeat the exact same weight to RPE 8.0 (reps naturally vary) for predictable training stress without plate changes.',
      'BFR Occlusion (30-15-15-15)': 'Blood Flow Restriction finisher at 25-30% e1RM: 4 mini-sets (30-15-15-15 reps) with strict 30-second rest intervals while cuffs stay inflated.',
      'Inverted Juggernaut': 'High-velocity submaximal accumulation (10x5 @60% -> 10x3 @67.5% -> AMAP) on strict 60-90s rest to maximize bar speed and technical consistency.',
      'EMOM / E2MOM Interval': 'Repeating 60s, 90s, or 120s interval clock for crisp fixed-rep speed, hypertrophy, or GPP rounds.',
      '3DMJ Compound Wave': 'Weekly load-up / rep-down progression (W1 3x8 -> W2 3x7 +5lbs -> W3 3x6 +10lbs) to build volume and intensity smoothly.',
      'DDS Rep-Drop Cluster': 'Low-fatigue velocity-loss proxy (~75% e1RM, 24-rep goal): start @6.0 (4 RIR) and step down 1 rep per set to maximize SFR.',
      'APRE (6RM Autoregulated)': 'Clinically validated 4-set protocol: Set 3 AMRAP at 6RM load automatically adjusts Set 4 load mid-session via the APRE-6 table.',
      'Hepburn Method (Power & Pump)': 'Classic slow-grind strength (8x2 -> 8x3 adding 1 rep/session, then +10 lbs) or 3x6 -> 3x8 pump progression on accessories.',
      'Kizen Auto-AMRAP (5s)': 'Straight sets of 5 (70% -> 80% across weeks) capped by a 5+ AMRAP set that autoregulates next week (+2.5% / Hold / -2.5%).',
      'SBS Reps-to-Failure (RTF)': '4 submaximal straight sets + 1 final AMRAP set; beating the rep-out target bumps Training Max +0.5% per extra rep.',
      'Sheiko Technical Pyramid': 'Low-RPE up-and-down technical pyramid (50% -> 80% -> 70%) prioritizing crisp bar speed and zero grinding.',
      'Calgary Hybrid Dual-Wave': 'Pairs heavy fixed-% strength sets (3x3 @76% -> 5x2 @82%) with lighter % back-offs (2x5 @65%) in the same slot.',
      '5/3/1 + FSL (First Set Last)': 'Wendler 3-week submaximal wave off a 90% Training Max (W1: 65/75/85% x 5/5/5+, W2: 70/80/90% x 3/3/3+, W3: 75/85/95% x 5/3/1+) followed by 3–5x5 First Set Last back-offs at Set 1 weight.',
      '5/3/1 5s PRO + SSL (Second Set Last)': 'Wendler modern Leader template: 5 crisp submaximal reps on every 5/3/1 wave set (no AMRAP grind) followed by 3–5x5 heavier back-offs at Set 2 weight (75% / 80% / 85% of 90% TM).',
      '5/3/1 Boring But Big (BBB)': 'Classic 5/3/1 main wave (90% TM) paired with 5x10 supplemental hypertrophy sets at 50–60% TM to build high-volume muscle mass alongside steady strength.',
      'Classic Juggernaut Wave': 'Chad Wesley Smith 3-week high-rep wave: W1 5x10 @60% -> W2 3x10 @67.5% -> W3 Ramp + 10+ AMRAP @75% (shifts to 8s/5s in heavier blocks).',
      'Meadows Ramp + Intensifier': 'John Meadows Mountain Dog protocol: progressive ~10% feeder ramp (@6.0 -> @7.0 -> @8.0) into 1 hard top set (@9.5) followed by 1 stripped intensifier drop/stretch set (-20% @10.0).'
    };

    // Default Dual-Bound Rep Range Matrix (Low/High Bookends)
    const defaultPhaseRepMatrix = {
      'Strength':              { Main: { min: 2, max: 4 },  Secondary: { min: 4, max: 6 },  Assistance: { min: 8, max: 12 } },
      'Realization / Peaking': { Main: { min: 1, max: 3 },  Secondary: { min: 3, max: 5 },  Assistance: { min: 8, max: 10 } },
      'Intensification':       { Main: { min: 3, max: 5 },  Secondary: { min: 5, max: 7 },  Assistance: { min: 8, max: 12 } },
      'Powerbuilding':         { Main: { min: 3, max: 5 },  Secondary: { min: 6, max: 8 },  Assistance: { min: 10, max: 12 } },
      'Hypertrophy':           { Main: { min: 6, max: 8 },  Secondary: { min: 8, max: 10 }, Assistance: { min: 10, max: 15 } },
      'Accumulation':          { Main: { min: 8, max: 10 }, Secondary: { min: 10, max: 12 }, Assistance: { min: 12, max: 15 } },
      'Resensitization':       { Main: { min: 5, max: 7 },  Secondary: { min: 7, max: 9 },  Assistance: { min: 10, max: 12 } },
      'Specialization':        { Main: { min: 6, max: 10 }, Secondary: { min: 8, max: 12 }, Assistance: { min: 10, max: 15 } },
      'DUP':                   { Main: { min: 3, max: 8 },  Secondary: { min: 6, max: 12 }, Assistance: { min: 10, max: 15 } },
      'Pivot / Washout':       { Main: { min: 6, max: 10 }, Secondary: { min: 8, max: 12 }, Assistance: { min: 12, max: 15 } },
      'Maintenance':           { Main: { min: 4, max: 6 },  Secondary: { min: 6, max: 8 },  Assistance: { min: 8, max: 12 } },
      'Deload':                { Main: { min: 4, max: 6 },  Secondary: { min: 6, max: 8 },  Assistance: { min: 8, max: 10 } },
      'GPP':                   { Main: { min: 8, max: 12 }, Secondary: { min: 10, max: 14 }, Assistance: { min: 12, max: 20 } }
    };

    // Declarative Programming Builder Scheme Recipes (Neutral Names & Strict 0.5 RPE)
    const defaultSchemeRecipes = {
      'Straight Sets': { targetRpe: 7.5, setsCount: 3, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Double Progression': { targetRpe: 8.0, setsCount: 3, stepLbs: 5, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Myo-reps': { actRpe: 9.0, miniRpe: 9.5, miniSets: 4, intraRestSec: 15, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Rest-Pause (Dogcrapp)': { actRpe: 9.5, clusterRpe: 10.0, clusters: 2, intraRestSec: 15, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Density Block': { targetLoadPct: 65, defaultMinutes: 8, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Rep Goal System (Metabolic 50)': { targetLoadPct: 58, repTargets: [15, 13, 12, 10], enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Reverse Pyramid': { topRpe: 8.5, drop1Pct: 10, drop2Pct: 20, drop3Pct: 30, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Tapered': { openerRpe: 8.5, backoffRpe: 8.0, backoffLoadPct: 85, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Ascending Pyramid': { peakRpe: 8.5, rampStepPct: 9, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Volume Pyramid': { apexRpe: 8.5, midRpe: 8.0, baseRpe: 7.5, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Force/Metabolic Interleave': { forceRpe: 8.5, metaRpe: 8.5, metaReps: 15, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Drop Set': { workRpe: 8.0, drop1Pct: 20, drop2Pct: 40, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Hypertrophy Cluster': { clusterLoadPct: 75, intraRestSec: 20, setsCount: 3, clusterReps: 6, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Ascending Triplet + Load Drop': { topRpe: 9.0, dropPct: 7, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Ascending RPE Ladder': { startRpe: 5.5, midRpe: 7.0, topRpe: 8.0, enableRpeProgression: false, minReps: 8, maxReps: 8 },
      'Top Set + Back-off': { topRpe: 8.5, backoffRpe: 8.0, backoffDropPct: 10, backoffSets: 3, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Primer Single + % Back-offs': { singleRpe: 8.0, singlePct: 92, backoffDropPct: 12, backoffSets: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Benchmark + Density Back-Off': { benchRpe: 8.0, densityDropPct: 14, densitySets: 6, intraRestSec: 45, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Submaximal AMRAP Calibration': { anchorReps: 10, anchorRpe: 9.0, anchorPct: 70, repeatReps: 12, repeatRpe: 7.5, repeatPct: 62, backoffSets: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Autoregulated Fatigue Stop': { targetRpe: 8.0, stopRpe: 9.0, fatigueTargetPct: 5, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Dynamic Effort (Speed Waves)': { basePct: 65, speedStepPct: 2.5, setsCount: 6, reps: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Intra-Set Cluster (4x[2+2+2])': { loadPct: 85, intraRestSec: 15, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Autoregulated Fatigue Drop (-5%)': { topRpe: 8.5, dropPct: 5, fatigueTargetPct: 5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Prescription Table': { targetRpe: 7.5, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Wave Loading': { wave1TopRpe: 8.5, wave2TopRpe: 9.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Double Pyramid': { peakRpe: 8.5, enableRpeProgression: true, minReps: 0, maxReps: 0 },
      'Sawtooth': { heavyRpe: 8.5, repRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Strength Cluster': { loadPct: 88, intraRestSec: 30, setsCount: 4, reps: 2, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'e1RM Grounding AMRAP': { primer1Pct: 65, primer2Pct: 75, anchorRpe: 9.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Intensity Matched': { targetRpe: 8.0, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Repeat to RPE Cap': { topRpe: 9.0, capRpe: 8.0, setsCount: 3, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'BFR Occlusion (30-15-15-15)': { targetLoadPct: 27.5, setsCount: 4, reps: [30, 15, 15, 15], intraRestSec: 30, targetRpe: 9.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Inverted Juggernaut': { basePct: 60, setsCount: 10, reps: 5, intraRestSec: 60, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'EMOM / E2MOM Interval': { targetLoadPct: 70, setsCount: 8, reps: 3, intraRestSec: 60, targetRpe: 7.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      '3DMJ Compound Wave': { targetLoadPct: 75, setsCount: 3, reps: 8, targetRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'DDS Rep-Drop Cluster': { targetLoadPct: 75, setsCount: 5, reps: [7, 6, 5, 4, 2], targetRpe: 6.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'APRE (6RM Autoregulated)': { targetLoadPct: 85, setsCount: 4, reps: [10, 6, 6, 6], targetRpe: 9.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Hepburn Method (Power & Pump)': { targetLoadPct: 80, setsCount: 8, reps: 2, targetRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Kizen Auto-AMRAP (5s)': { targetLoadPct: 72.5, setsCount: 4, reps: 5, targetRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'SBS Reps-to-Failure (RTF)': { targetLoadPct: 75, setsCount: 5, reps: 5, targetRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Sheiko Technical Pyramid': { targetLoadPct: 80, setsCount: 8, reps: [5, 4, 3, 3, 2, 2, 3, 3], targetRpe: 7.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Calgary Hybrid Dual-Wave': { targetLoadPct: 76, setsCount: 5, reps: [3, 3, 3, 5, 5], targetRpe: 7.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      '5/3/1 + FSL (First Set Last)': { targetLoadPct: 90, backoffSets: 3, targetRpe: 8.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      '5/3/1 5s PRO + SSL (Second Set Last)': { targetLoadPct: 90, backoffSets: 3, targetRpe: 7.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      '5/3/1 Boring But Big (BBB)': { targetLoadPct: 90, backoffLoadPct: 55, backoffSets: 5, targetRpe: 8.0, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Classic Juggernaut Wave': { basePct: 60, setsCount: 5, reps: 10, targetRpe: 7.5, enableRpeProgression: false, minReps: 0, maxReps: 0 },
      'Meadows Ramp + Intensifier': { topRpe: 9.5, rampStepPct: 10, dropPct: 20, setsCount: 5, enableRpeProgression: false, minReps: 8, maxReps: 10 }
    };

    const defaultModifierCats = [
      { name: 'Implement', opts: ['Barbell', 'Swiss Bar', 'Safety Bar', 'Trap Bar', 'Dumbbell', 'Cable', 'EZ Bar'] },
      { name: 'Kit', opts: ['Belt', 'Knee Sleeves', 'Wrist Wraps', 'Lifting Straps', 'BFR Cuffs', 'Chalk', 'Belt Squat Belt'] },
      { name: 'Stance / Grip', opts: ['Close Grip', 'Wide Grip', 'Neutral Grip', 'Hook Grip', 'Mixed Grip', 'Narrow Stance', 'Sumo Stance', 'Wide Stance', 'Heels Elevated'] },
      { name: 'Tempo & Pause', opts: ['1ct Pause', '2ct Pause', '3ct Pause', '300 Tempo', '303 Tempo', 'Speed'] },
      { name: 'Range / Elevation', opts: ['2” Deficit', 'Decline', 'High Pin', 'Low Pin', 'Box', '2 Board'] },
      { name: 'Other', opts: ['Bands', 'Chains', 'Single Arm', 'Single Leg', 'Feet Up'] }
    ];

    const muscleGroupTaxonomy = [
      'Chest', 'Back / Lats', 'Quads', 'Hamstrings', 'Glutes', 
      'Side/Rear Delts', 'Front Delts', 'Triceps', 'Biceps', 'Traps', 'Calves', 'Core'
    ];

    const exerciseMuscleMap = {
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
      'Calf Raise': { 'Calves': 1.0 },
      'Hatfield Squat': { 'Quads': 1.0, 'Glutes': 0.75 },
      'Goblet Squat': { 'Quads': 1.0, 'Glutes': 0.5, 'Core': 0.5 },
      'Meadows Row': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
      'Seal Row': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
      'Flies': { 'Chest': 1.0, 'Front Delts': 0.5 },
      'Chest Fly': { 'Chest': 1.0, 'Front Delts': 0.5 },
      'Cable Fly': { 'Chest': 1.0, 'Front Delts': 0.5 },
      'JM Press': { 'Triceps': 1.0, 'Chest': 0.5 },
      'Landmine Press': { 'Front Delts': 1.0, 'Chest': 0.5, 'Triceps': 0.5 },
      'Pull Through': { 'Glutes': 1.0, 'Hamstrings': 0.75 },
      'Pallof Press': { 'Core': 1.0 },
      'Good Morning': { 'Hamstrings': 1.0, 'Glutes': 0.75, 'Back / Lats': 0.5 },
      'Leg Press': { 'Quads': 1.0, 'Glutes': 0.5 },
      'Skullcrushers': { 'Triceps': 1.0 },
      'Preacher Curl': { 'Biceps': 1.0 },
      'Rear Delt Fly': { 'Side/Rear Delts': 1.0, 'Traps': 0.5 }
    };

    const categoryMuscleFallbacks = {
      'Knee Dominant': { 'Quads': 1.0, 'Glutes': 0.5 },
      'Hip Dominant': { 'Hamstrings': 1.0, 'Glutes': 0.75 },
      'Horizontal Push': { 'Chest': 1.0, 'Triceps': 0.5, 'Front Delts': 0.5 },
      'Vertical Push': { 'Front Delts': 1.0, 'Triceps': 0.75 },
      'Horizontal Pull': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
      'Vertical Pull': { 'Back / Lats': 1.0, 'Biceps': 0.5, 'Traps': 0.5 },
      'Core': { 'Core': 1.0 }
    };

    const landmarkThresholds = {
      Natural: {
        'Chest': { mv: 4, mev: 8, mav: 16, mrv: 22 },
        'Back / Lats': { mv: 6, mev: 10, mav: 18, mrv: 25 },
        'Quads': { mv: 4, mev: 8, mav: 16, mrv: 22 },
        'Hamstrings': { mv: 3, mev: 6, mav: 14, mrv: 20 },
        'Glutes': { mv: 2, mev: 4, mav: 12, mrv: 18 },
        'Side/Rear Delts': { mv: 6, mev: 10, mav: 20, mrv: 28 },
        'Front Delts': { mv: 0, mev: 0, mav: 8, mrv: 14 },
        'Triceps': { mv: 2, mev: 4, mav: 12, mrv: 18 },
        'Biceps': { mv: 2, mev: 4, mav: 14, mrv: 20 },
        'Traps': { mv: 0, mev: 4, mav: 12, mrv: 20 },
        'Calves': { mv: 4, mev: 6, mav: 14, mrv: 20 },
        'Core': { mv: 0, mev: 4, mav: 12, mrv: 18 }
      },
      Enhanced: {
        'Chest': { mv: 6, mev: 10, mav: 22, mrv: 30 },
        'Back / Lats': { mv: 8, mev: 12, mav: 24, mrv: 34 },
        'Quads': { mv: 6, mev: 10, mav: 20, mrv: 28 },
        'Hamstrings': { mv: 4, mev: 8, mav: 18, mrv: 24 },
        'Glutes': { mv: 4, mev: 6, mav: 16, mrv: 22 },
        'Side/Rear Delts': { mv: 8, mev: 14, mav: 26, mrv: 36 },
        'Front Delts': { mv: 0, mev: 2, mav: 12, mrv: 18 },
        'Triceps': { mv: 4, mev: 6, mav: 16, mrv: 24 },
        'Biceps': { mv: 4, mev: 6, mav: 18, mrv: 26 },
        'Traps': { mv: 2, mev: 6, mav: 16, mrv: 26 },
        'Calves': { mv: 6, mev: 8, mav: 18, mrv: 26 },
        'Core': { mv: 2, mev: 6, mav: 16, mrv: 24 }
      }
    };

    const metricDescs = {
      sleep: { 
        1: '<5 hrs, restless or woke exhausted', 
        2: '5-6 hrs, broken rest', 
        3: '6-7 hrs, manageable baseline', 
        4: '7-8 hrs, solid uninterrupted recovery', 
        5: '>8 hrs, deeply refreshed' 
      },
      pushSoreness: { 
        1: 'Severe chest/delt/tricep soreness', 
        2: 'Heavy stiffness, painful to press', 
        3: 'Moderate tightness, pliable with warmup', 
        4: 'Mild localized tightness', 
        5: 'Zero soreness, fully recovered' 
      },
      pullSoreness: { 
        1: 'Severe back/lat/bicep stiffness', 
        2: 'Heavy stiffness, restricted reach', 
        3: 'Moderate soreness in lats/traps', 
        4: 'Mild fatigue, clears easily', 
        5: 'Zero soreness, primed and fluid' 
      },
      legSoreness: { 
        1: 'Crippling quad/hamstring/glute DOMS', 
        2: 'Heavy soreness, mobility restricted', 
        3: 'Noticeable tightness, manageable', 
        4: 'Mild tightness, pliable', 
        5: 'Legs fresh and explosive' 
      },
      energy: { 
        1: 'Lethargic, flat central drive', 
        2: 'Sluggish, morning brain fog', 
        3: 'Baseline energy, normal focus', 
        4: 'High energy, locked in & primed', 
        5: 'Peak central nervous drive' 
      },
      stress: { 
        1: 'Overwhelmed, severe cognitive friction', 
        2: 'Elevated mental/work pressure', 
        3: 'Moderate background demands', 
        4: 'Low friction, routine under control', 
        5: 'Zero stress, completely calm' 
      },
      motivation: { 
        0: 'No training planned (Scheduled rest day)',
        1: 'Dreading training, zero appetite', 
        2: 'Apathetic, going through the motions', 
        3: 'Neutral, ready to execute plan', 
        4: 'Eager to train', 
        5: 'Aggressive drive to train' 
      }
    };

    const defaultSplitBlueprints = {
      'Squat & Push Focus': [
        { tier: 'Main', category: 'Knee Dominant', exercise: 'Squat', modifiers: ['2ct Pause'], scheme: 'Top Set + Back-off' },
        { tier: 'Secondary', category: 'Horizontal Push', exercise: 'Incline Bench', modifiers: ['Dumbbell'], scheme: 'Straight Sets' },
        { tier: 'Assistance', category: 'Isolation', exercise: 'Curls', modifiers: ['Cable'], scheme: 'Density Block' }
      ],
      'Bench & Pull Focus': [
        { tier: 'Main', category: 'Horizontal Push', exercise: 'Bench Press', modifiers: ['1ct Pause'], scheme: 'Top Set + Back-off' },
        { tier: 'Secondary', category: 'Horizontal Pull', exercise: 'Chest Supported Row', modifiers: ['Dumbbell'], scheme: 'Reverse Pyramid' },
        { tier: 'Assistance', category: 'Vertical Push', exercise: 'Dips', modifiers: [], scheme: 'Myo-reps' }
      ],
      'Deadlift & Power Focus': [
        { tier: 'Main', category: 'Hip Dominant', exercise: 'Deadlift (conv)', modifiers: ['Trap Bar'], scheme: 'Top Set + Back-off' },
        { tier: 'Secondary', category: 'Vertical Pull', exercise: 'Pull Down', modifiers: ['Cable'], scheme: 'Ascending Pyramid' },
        { tier: 'Assistance', category: 'Isolation', exercise: 'Lateral Raise', modifiers: ['Dumbbell'], scheme: 'Density Block' }
      ],
      'Upper Density Focus': [
        { tier: 'Main', category: 'Horizontal Push', exercise: 'Bench Press', modifiers: ['Swiss Bar'], scheme: 'Ascending Pyramid' },
        { tier: 'Secondary', category: 'Vertical Pull', exercise: 'Pull Down', modifiers: ['Cable'], scheme: 'Density Block' },
        { tier: 'Assistance', category: 'Isolation', exercise: 'Lateral Raise', modifiers: ['Dumbbell'], scheme: 'Myo-reps' }
      ],
      'Lower Hypertrophy Focus': [
        { tier: 'Main', category: 'Knee Dominant', exercise: 'Hack Squat', modifiers: [], scheme: 'Double Progression' },
        { tier: 'Secondary', category: 'Hip Dominant', exercise: 'RDL', modifiers: ['Dumbbell'], scheme: 'Reverse Pyramid' },
        { tier: 'Assistance', category: 'Isolation', exercise: 'Calf Raise', modifiers: [], scheme: 'Rep Goal System (Metabolic 50)' }
      ],
      'GPP & Conditioning': [
        { tier: 'Main GPP', category: 'Core', exercise: 'Ab Wheel', modifiers: [], scheme: 'Rep Goal System (Metabolic 50)' },
        { tier: 'Secondary GPP', category: 'Isolation', exercise: 'Curls', modifiers: ['Dumbbell'], scheme: 'Myo-reps' },
        { tier: 'Conditioning Circuit', category: 'Circuits & GPP', exercise: 'Barbell Complex (RDL+Row+FSq+Press)', modifiers: ['Barbell'], scheme: 'Density Block' }
      ],
      'Rest & Recovery': [
        { tier: 'Active Recovery', category: 'Core', exercise: 'Plank', modifiers: [], scheme: 'Straight Sets' },
        { tier: 'Joint Mobility', category: 'Isolation', exercise: 'Calf Raise', modifiers: [], scheme: 'Straight Sets' }
      ]
    };

    const programPresets = [
      {
        id: 'rts_hyp',
        name: 'RTS 7-Week Hypertrophy',
        author: 'Mike Tuchscherer (RTS)',
        desc: 'Ascending effort ramp-ups (x@7.0, x@8.0, x@9.0) with percentage down sets; 6s down to 4s with Week 4 fatigue-stripped pivot.',
        macro: [
          { id: 1, phase: 'Hypertrophy', weeks: 3 },
          { id: 2, phase: 'Deload', weeks: 1 },
          { id: 3, phase: 'Intensification', weeks: 3 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'rts_pb',
        name: 'RTS 8-Week Powerbuild',
        author: 'Mike Tuchscherer (RTS)',
        desc: 'Benchmark sets (1-4@8.0) establishing baseline e1RM followed by 70-84% density volume back-offs (30-60s rest) and 70% AMRAP supplemental slots.',
        macro: [
          { id: 1, phase: 'Powerbuilding', weeks: 3 },
          { id: 2, phase: 'Deload', weeks: 1 },
          { id: 3, phase: 'Strength', weeks: 3 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'bbm_pb',
        name: 'BBM Powerbuilding I (Gen 2)',
        author: 'Barbell Medicine',
        desc: '1@8.0 Over-warmup singles, -10% to -15% back-offs, RPE 6/7/8 ramping, rep range double progression, and timed non-specific GPP circuits.',
        macro: [
          { id: 1, phase: 'Accumulation', weeks: 4 },
          { id: 2, phase: 'Intensification', weeks: 4 },
          { id: 3, phase: 'Realization / Peaking', weeks: 2 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'bbm_bb',
        name: 'BBM Bodybuilding Specialization',
        author: 'Barbell Medicine',
        desc: 'High-density hypertrophy split, RPE 7-8 straight sets, superset pairings, myo-reps, and metabolic trunk/arm circuits.',
        macro: [
          { id: 1, phase: 'Hypertrophy', weeks: 4 },
          { id: 2, phase: 'Accumulation', weeks: 4 },
          { id: 3, phase: 'Resensitization', weeks: 2 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Lower Hypertrophy Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Lower Hypertrophy Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'gzcl',
        name: 'GZCL / GZCLP Powerbuilder',
        author: 'Cody Lefever',
        desc: '3-Tier methodology (T1 Heavy Strength 85-100%, T2 Supplemental 65-85%, T3 Density & Accessories <65%).',
        macro: [
          { id: 1, phase: 'Hypertrophy', weeks: 3 },
          { id: 2, phase: 'Intensification', weeks: 3 },
          { id: 3, phase: 'Strength', weeks: 3 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'sbs',
        name: 'Stronger By Science (SBS)',
        author: 'Greg Nuckols',
        desc: 'Daily undulating periodization with autoregulated rep targets and auxiliary movement fatigue modulation.',
        macro: [
          { id: 1, phase: 'Accumulation', weeks: 4 },
          { id: 2, phase: 'Intensification', weeks: 3 },
          { id: 3, phase: 'Realization / Peaking', weeks: 2 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Upper Density Focus', 4: 'Deadlift & Power Focus', 5: 'GPP & Conditioning', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'rp',
        name: 'RP Hypertrophy Mesocycle',
        author: 'Dr. Mike Israetel',
        desc: 'Strict RIR stepping across mesocycles (3 RIR -> 2 RIR -> 1 RIR -> 0 RIR/Myo-reps -> Deload).',
        macro: [
          { id: 1, phase: 'Accumulation', weeks: 3 },
          { id: 2, phase: 'Hypertrophy', weeks: 3 },
          { id: 3, phase: 'Resensitization', weeks: 2 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Upper Density Focus', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Upper Density Focus', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: '531',
        name: '5/3/1 Forever / BBB',
        author: 'Jim Wendler',
        desc: 'Submaximal 5/3/1 wave (90% TM) paired with Boring But Big 5x10 supplemental hypertrophy volume.',
        macro: [
          { id: 1, phase: 'Strength', weeks: 3 },
          { id: 2, phase: 'Accumulation', weeks: 3 },
          { id: 3, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: '531_fsl',
        name: '5/3/1 + FSL (Leader / Anchor)',
        author: 'Jim Wendler',
        desc: 'Two 3-week submaximal 5/3/1 Leader cycles (5s PRO + SSL / FSL) followed by a 7th-week Deload and an Anchor PR-set + FSL cycle.',
        macro: [
          { id: 1, phase: 'Strength', weeks: 3 },
          { id: 2, phase: 'Intensification', weeks: 3 },
          { id: 3, phase: 'Deload', weeks: 1 },
          { id: 4, phase: 'Powerbuilding', weeks: 3 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'phat',
        name: 'PHAT (Power Hypertrophy Adaptive)',
        author: 'Dr. Layne Norton',
        desc: 'Blends early-week max force neural power days with late-week speed work and high-density hypertrophy sets.',
        macro: [
          { id: 1, phase: 'Hypertrophy', weeks: 4 },
          { id: 2, phase: 'Powerbuilding', weeks: 3 },
          { id: 3, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Upper Density Focus', 5: 'Lower Hypertrophy Focus', 6: 'GPP & Conditioning', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'phul',
        name: 'PHUL (Power Hypertrophy Upper Lower)',
        author: 'Brandon Campbell',
        desc: '4-day upper/lower protocol combining compound power work (3-5 reps) with targeted hypertrophy volume (8-15 reps).',
        macro: [
          { id: 1, phase: 'Strength', weeks: 3 },
          { id: 2, phase: 'Hypertrophy', weeks: 3 },
          { id: 3, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Lower Hypertrophy Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Lower Hypertrophy Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'bullmastiff',
        name: 'Bullmastiff Wave Progression',
        author: 'Alexander Bromley',
        desc: '3-week ramping waves with volume accretion leading to auto-regulated + sets and submaximal strength realization.',
        macro: [
          { id: 1, phase: 'Accumulation', weeks: 3 },
          { id: 2, phase: 'Intensification', weeks: 3 },
          { id: 3, phase: 'Realization / Peaking', weeks: 3 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'GPP & Conditioning', 4: 'Deadlift & Power Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'nsuns',
        name: 'nSuns Linear Progression',
        author: 'nSuns',
        desc: 'High-volume Tier 1 / Tier 2 paired linear overload with +1 AMRAP top sets and pyramid back-offs.',
        macro: [
          { id: 1, phase: 'Intensification', weeks: 4 },
          { id: 2, phase: 'Strength', weeks: 4 },
          { id: 3, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Bench & Pull Focus', 2: 'Squat & Push Focus', 3: 'Rest & Recovery', 4: 'Upper Density Focus', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Bench & Pull Focus', 2: 'Squat & Push Focus', 3: 'Upper Density Focus', 4: 'Deadlift & Power Focus', 5: 'GPP & Conditioning', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      },
      {
        id: 'nippard',
        name: 'Pure Hypertrophy Science',
        author: 'Jeff Nippard',
        desc: 'Biomechanical stretch-mediated hypertrophy, long muscle length bias, strict tempo control, and integrated myo-reps.',
        macro: [
          { id: 1, phase: 'Hypertrophy', weeks: 4 },
          { id: 2, phase: 'Accumulation', weeks: 3 },
          { id: 3, phase: 'Resensitization', weeks: 2 },
          { id: 4, phase: 'Deload', weeks: 1 }
        ],
        splits: {
          3: { 1: 'Squat & Push Focus', 2: 'Rest & Recovery', 3: 'Bench & Pull Focus', 4: 'Rest & Recovery', 5: 'Deadlift & Power Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          4: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Rest & Recovery', 4: 'Lower Hypertrophy Focus', 5: 'Upper Density Focus', 6: 'Rest & Recovery', 0: 'Rest & Recovery' },
          5: { 1: 'Squat & Push Focus', 2: 'Bench & Pull Focus', 3: 'Upper Density Focus', 4: 'Lower Hypertrophy Focus', 5: 'GPP & Conditioning', 6: 'Rest & Recovery', 0: 'Rest & Recovery' }
        }
      }
    ];

const defaultEquipmentInventory = {
      dumbbells: {
    pairedMax: 90,          // Max per-hand for fixed/adjustable paired DBs (Presses, Flyes, Curls)
    singleHandleMax: 185,   // Max capacity for your heavy loadable DB handle (Rows, Carries, Single-Arm)
    singleHandleTare: 5,    // Empty weight of the loadable DB handle + collars (lbs)
    increment: 5
  },
      cable: {
        ratio: 0.5,             // 0.5 = 2:1 Pulley (100lbs plated = 50lbs felt), 1.0 = 1:1
        carriageWeight: 0,
        increment: 2.5
      },
      bars: {
        'Barbell': 45,
        'Safety Bar': 65,
        'Trap Bar': 55,
        'Swiss Bar': 35,
        'EZ Bar': 25
      },
// Plate inventory removed
    };

// ==========================================
// SCHEME BLUEPRINTS & UNIVERSAL GENERATOR
// ==========================================

const DEFAULT_SCHEME_BLUEPRINTS = {
  // ==========================================
  // HYPERTROPHY SCHEMES
  // ==========================================
  'Straight Sets': {
    id: 'straight_sets',
    name: 'Straight Sets',
    category: 'Hypertrophy',
    pattern: 'straight',
    baseSets: 3,
    reps: 8,
    targetRpe: 8.0,
    rpeStepDelta: 0.0,
    fatigueDropPct: 0.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Hold weight and target reps flat across all working sets. Increase bar weight (+5 lbs) when all sets reach the top rep target at or below target RPE.',
    sfrRating: 'B+'
  },
  'Double Progression': {
    id: 'double_progression',
    name: 'Double Progression',
    category: 'Hypertrophy',
    pattern: 'double_progression',
    baseSets: 3,
    reps: '8-12',
    repLockMode: 'phase',   // 'phase' = inherit Phase Rep Matrix | 'locked' = lock to blueprint reps
    targetRpe: 8.5,
    enableRpeProgression: true,
    rpeStepDelta: 0.0,
    fatigueDropPct: 0.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    stepLbs: 5,             // Weight jump (+2.5, +5, +10, +15, +20 lbs) when rep ceiling is cleared
    dpMode: 'all',          // 'all' = all sets hit ceiling | 'first' = Set 1 hits ceiling | 'independent' = per-set graduation
    backoffStep: false,     // true = drop each subsequent set by 1 stepLbs (-5 lbs) from Set 1
    deloadPct: 90,          // Reset to 90% load if stalled for 2+ consecutive sessions
    instructions: 'Work within the phase rep range at a fixed load. Add reps weekly until the ceiling of the range is reached, then increase load by your step (lbs) and reset reps to the bottom.',
    sfrRating: 'A-'
  },
  'Myo-reps': {
    id: 'myo_reps',
    name: 'Myo-reps',
    category: 'Hypertrophy',
    pattern: 'rest_pause',
    actRpe: 9.0,
    miniRpe: 9.5,
    miniSets: 4,
    baseSets: 5,
    reps: [12, 3, 3, 3, 3],
    targetRpe: 9.5,
    restSeconds: 120,
    intraSetRest: 15,
    densityPenalty: 0.85,
    instructions: 'Execute 1 activation set to near-failure (@9.0-9.5), rack for 15s, then perform 3-5 mini-sets of 3-5 reps on strict 15s rest intervals until velocity noticeably decays.',
    sfrRating: 'A+'
  },
  'Rest-Pause (Dogcrapp)': {
    id: 'rest_pause_dc',
    name: 'Rest-Pause (Dogcrapp)',
    category: 'Hypertrophy',
    pattern: 'rest_pause',
    actRpe: 9.5,
    clusterRpe: 10.0,
    clusters: 2,
    baseSets: 3,
    reps: [8, 4, 2],
    targetRpe: 10.0,
    restSeconds: 180,
    intraSetRest: 25,
    densityPenalty: 0.90,
    instructions: 'Take the activation set to technical failure, take 10-15 deep breaths (approx. 20-25s), grind out cluster 1 to failure, rest another 10-15 deep breaths, and finish cluster 2 to failure.',
    sfrRating: 'A'
  },
  'Density Block': {
    id: 'density_block',
    name: 'Density Block',
    category: 'Hypertrophy',
    pattern: 'density_block',
    baseSets: 4,
    reps: 8,
    repLockMode: 'phase',
    targetRpe: 8.0,
    targetLoadPct: 65,
    defaultMinutes: 8,
    restSeconds: 45,
    intraSetRest: 45,
    densityPenalty: 0.85,
    repGoal: 35,
    instructions: 'Set the countdown clock (1-20 min) with fixed target weight. Cycle quality submaximal mini-sets. Advance load when total volume reps within the block reach your rep goal or increase by >= 15%.',
    sfrRating: 'A-'
  },
  'Rep Goal System (Metabolic 50)': {
    id: 'rep_goal_50',
    name: 'Rep Goal System (Metabolic 50)',
    category: 'Hypertrophy',
    pattern: 'rep_goal',
    baseSets: 4,
    repGoal: 50,
    targetRpe: 9.0,
    restSeconds: 90,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Accumulate 50 total reps across as few sets as possible. Terminate each set 1-2 reps shy of failure. Advance load (+5 lbs) once 50 reps are accumulated in 3 or fewer sets.',
    sfrRating: 'A'
  },
  'Reverse Pyramid': {
    id: 'reverse_pyramid',
    name: 'Reverse Pyramid',
    category: 'Hypertrophy',
    pattern: 'reverse_pyramid',
    drop1Pct: 10,
    drop2Pct: 20,
    drop3Pct: 30,
    baseSets: 3,
    topSetCount: 1,
    reps: [4, 6, 8],
    targetRpe: 9.0,
    fatigueDropPct: 0.10,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Warm up to the heavy top set first. Strip load by 10-20% for back-off sets while expanding rep targets by +2 to +4 reps to compound volume under fatigue.',
    sfrRating: 'A'
  },
  'Tapered': {
    id: 'tapered',
    name: 'Tapered',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 3,
    topSetCount: 1,
    reps: [6, 8, 10],
    targetRpe: 8.5,
    fatigueDropPct: 0.075,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Hit a high-intensity opener set, then drop load by 10-15% for uniform capacity back-offs to collect safe mechanical tension.',
    sfrRating: 'B+'
  },
  'Ascending Pyramid': {
    id: 'ascending_pyramid',
    name: 'Ascending Pyramid',
    category: 'Hypertrophy',
    pattern: 'ramp',
    baseSets: 3,
    reps: [12, 10, 8],
    targetRpe: 7.5,
    rpeStepDelta: 0.5,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Step up load and effort each set as reps decrease. Treat earlier sets as potentiation ramp sets; only the final peak set reaches maximum intensity.',
    sfrRating: 'B'
  },
  'Volume Pyramid': {
    id: 'volume_pyramid',
    name: 'Volume Pyramid',
    category: 'Hypertrophy',
    pattern: 'ramp',
    baseSets: 4,
    reps: [10, 8, 8, 12],
    targetRpe: 8.0,
    rpeStepDelta: 0.5,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Ascend in load to an apex peak set, then descend down the ladder. Use the eccentric fatigue on descending sets to maximize metabolic stress.',
    sfrRating: 'B-'
  },
  'Force/Metabolic Interleave': {
    id: 'force_metabolic_interleave',
    name: 'Force/Metabolic Interleave',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 1,
    reps: [5, 15, 5, 20],
    targetRpe: 9.0,
    fatigueDropPct: 0.20,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Alternate between heavy low-rep mechanical tension sets (3-5r) and light high-rep pump sets (15-20r) to simultaneously exhaust different motor unit pools.',
    sfrRating: 'B+'
  },
  'Drop Set': {
    id: 'drop_set',
    name: 'Drop Set',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 3,
    topSetCount: 1,
    reps: [8, 8, 8],
    targetRpe: 9.5,
    fatigueDropPct: 0.15,
    restSeconds: 15,
    intraSetRest: 15,
    densityPenalty: 0.85,
    instructions: 'Take the primary set to near-failure, immediately strip 15-20% of the load without resting, repeat to failure, and strip a second time.',
    sfrRating: 'A-'
  },
  'Hypertrophy Cluster': {
    id: 'hypertrophy_cluster',
    name: 'Hypertrophy Cluster',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 4,
    reps: 6,
    targetRpe: 8.0,
    targetLoadPct: 72.5,
    restSeconds: 120,
    intraSetRest: 20,
    densityPenalty: 0.90,
    instructions: 'Use a moderately heavy load (approx. 72.5-75% e1RM) for repeatable sets of 6 on strict 20s intra-set pacing to maintain bar speed.',
    sfrRating: 'A'
  },
  'Ascending Triplet + Load Drop': {
    id: 'ascending_triplet_drop',
    name: 'Ascending Triplet + Load Drop',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 3,
    reps: 3,
    targetRpe: 9.0,
    fatigueDropPct: 0.12,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Climb through 3 progressive effort benchmarks (x@7.0, x@8.0, x@9.0), then strip 7-12% load for a single volume down set.',
    sfrRating: 'A-'
  },
  'Ascending RPE Ladder': {
    id: 'ascending_rpe_ladder',
    name: 'Ascending RPE Ladder',
    category: 'Hypertrophy',
    pattern: 'ramp',
    baseSets: 3,
    reps: 8,
    targetRpe: 8.0,
    rpeStepDelta: 1.0,
    rampStepPct: 6,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Keep reps fixed while ascending effort tiers (@6.0 -> @7.0 -> @8.0). Gauge neuromuscular fatigue by how much load is needed to hit the final @8.0 threshold.',
    sfrRating: 'B+'
  },
  'Intensity Matched': {
    id: 'intensity_matched',
    name: 'Intensity Matched',
    category: 'Hypertrophy',
    pattern: 'straight',
    baseSets: 3,
    reps: 8,
    targetRpe: 8.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Reps and target RPE are locked across sets. Autoregulate by manually adjusting load up or down from set to set based on immediate bar speed.',
    sfrRating: 'B'
  },
  'The 3/7 Tension Ladder': {
    id: 'tension_ladder_37',
    name: 'The 3/7 Tension Ladder',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 5,
    reps: [3, 4, 5, 6, 7],
    targetLoadPct: 70.0,
    targetRpe: 9.5,
    restSeconds: 180,
    intraSetRest: 15,
    densityPenalty: 0.90,
    instructions: 'Advance load (+5 lbs) when all 7 reps of the 5th cluster are completed at or below RPE 9.5 on strict 15s intra-rest.',
    sfrRating: 'A',
    tierScaling: {
      Main: { baseSets: 5, intraSetRest: 15, restSeconds: 180 },
      Secondary: { baseSets: 5, intraSetRest: 15, restSeconds: 150 },
      Assistance: { baseSets: 5, intraSetRest: 12, restSeconds: 120 }
    }
  },
  'Integrated Lengthened Partials': {
    id: 'lengthened_partials_cascade',
    name: 'Integrated Lengthened Partials',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 3,
    topSetCount: 1,
    reps: [8, 10, 12],
    targetRpe: 8.5,
    fatigueDropPct: 0.10,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Complete full ROM target reps, then immediately pulse 4-6 partials in the deep lengthened stretch to failure before re-racking.',
    sfrRating: 'A+',
    tierScaling: {
      Main: { targetRpe: 8.5, restSeconds: 180 },
      Secondary: { targetRpe: 9.0, restSeconds: 120 },
      Assistance: { targetRpe: 9.5, restSeconds: 90 }
    }
  },
  'BFR Occlusion (30-15-15-15)': {
    id: 'bfr_occlusion_3015',
    name: 'BFR Occlusion (30-15-15-15)',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 4,
    reps: [30, 15, 15, 15],
    targetLoadPct: 27.5,
    targetRpe: 9.0,
    restSeconds: 30,
    intraSetRest: 30,
    densityPenalty: 1.0,
    instructions: 'BFR Occlusion Finisher (25-30% 1RM): Keep cuffs inflated across all 4 mini-sets (30, 15, 15, 15 reps) with strict 30s rest between sets. Log cuff pressure or tightness in Notes.',
    sfrRating: 'A+',
    tierScaling: {
      Main: { baseSets: 4, targetLoadPct: 27.5, intraSetRest: 30, restSeconds: 30 },
      Secondary: { baseSets: 4, targetLoadPct: 27.5, intraSetRest: 30, restSeconds: 30 },
      Assistance: { baseSets: 4, targetLoadPct: 27.5, intraSetRest: 30, restSeconds: 30 }
    }
  },
  'Statodynamic Occlusion Waves': {
    id: 'statodynamic_waves',
    name: 'Statodynamic Occlusion Waves',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 3,
    reps: 10,
    targetLoadPct: 58.0,
    targetRpe: 9.0,
    restSeconds: 120,
    intraSetRest: 30,
    densityPenalty: 0.90,
    instructions: 'Continuous tension: 2s down, 2s up, zero lockouts, zero bottom pauses. 3 bursts of 30s continuous work with 30s intra-rest.',
    sfrRating: 'A',
    tierScaling: {
      Main: { baseSets: 3, intraSetRest: 30 },
      Secondary: { baseSets: 3, intraSetRest: 30 },
      Assistance: { baseSets: 4, intraSetRest: 20 }
    }
  },

  // ==========================================
  // STRENGTH SCHEMES
  // ==========================================
  'Top Set + Back-off': {
    id: 'top_set_backoff',
    name: 'Top Set + Back-off',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 1,
    reps: [3, 5, 5, 5],
    targetRpe: 9.0,
    fatigueDropPct: 0.10,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Calibrate neuromuscular readiness with 1 heavy top set (@8.5-9.0), then drop load 10-15% across working sets to accumulate clean strength volume.',
    sfrRating: 'A'
  },
  'Primer Single + % Back-offs': {
    id: 'primer_single_backoffs',
    name: 'Primer Single + % Back-offs',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 1,
    reps: [1, 5, 5, 5],
    targetRpe: 8.5,
    fatigueDropPct: 0.15,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Perform a single at RPE 8.0 to prime neural recruitment without inducing excessive fatigue, followed by repeat sets across at 85-88% of that single\'s load.',
    sfrRating: 'S'
  },
  'Benchmark + Density Back-Off': {
    id: 'benchmark_density',
    name: 'Benchmark + Density Back-Off',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 1,
    reps: [3, 8, 8, 8],
    targetRpe: 9.0,
    fatigueDropPct: 0.20,
    restSeconds: 90,
    intraSetRest: 0,
    densityPenalty: 0.90,
    instructions: 'Establish daily e1RM with a calibrated benchmark set (1-4@8.0), followed by 6 tight speed-density back-off sets at 70-80% on strict 30-60s rest.',
    sfrRating: 'A-'
  },
  'Submaximal AMRAP Calibration': {
    id: 'submax_amrap_cal',
    name: 'Submaximal AMRAP Calibration',
    category: 'Strength',
    pattern: 'ramp',
    baseSets: 3,
    reps: 5,
    targetRpe: 8.0,
    rpeStepDelta: 0.5,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Use a submaximal anchor set (10@9.0 or 5@8.0) to calibrate exact estimated 1RM, directly driving loads for subsequent back-off volume sets.',
    sfrRating: 'A'
  },
  'Autoregulated Fatigue Stop': {
    id: 'autoreg_fatigue_stop',
    name: 'Autoregulated Fatigue Stop',
    category: 'Strength',
    pattern: 'repeats',
    baseSets: 4,
    reps: 5,
    targetRpe: 8.0,
    fatigueStopRpe: 9.5,
    fatigueTargetPct: 5,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Repeat sets across at target load until fatigue causes perceived effort to cross the stop threshold (typically RPE 9.0 or a 0.5-1.0 RPE rise), then terminate the movement.',
    sfrRating: 'A'
  },
  'Dynamic Effort (Speed Waves)': {
    id: 'dynamic_effort_waves',
    name: 'Dynamic Effort (Speed Waves)',
    category: 'Strength',
    pattern: 'straight',
    baseSets: 6,
    reps: 3,
    targetRpe: 7.0,
    restSeconds: 60,
    intraSetRest: 0,
    densityPenalty: 0.80,
    instructions: 'Move 60-70% e1RM bar weight with maximum intent and acceleration on short 45-60s rest intervals. Terminate early if velocity drops visibly.',
    sfrRating: 'A'
  },
  'Intra-Set Cluster (4x[2+2+2])': {
    id: 'intra_set_cluster_222',
    name: 'Intra-Set Cluster (4x[2+2+2])',
    category: 'Strength',
    pattern: 'cluster',
    baseSets: 4,
    reps: 6,
    targetRpe: 8.5,
    targetLoadPct: 75.0,
    restSeconds: 180,
    intraSetRest: 20,
    densityPenalty: 0.95,
    instructions: 'Perform 2 reps, rack for 15-20s, perform 2 reps, rack for 15-20s, finish final 2 reps. Counts as 1 cluster working set; keeps power output high with heavy weights.',
    sfrRating: 'A+'
  },
  'Autoregulated Fatigue Drop (-5%)': {
    id: 'autoreg_fatigue_drop_5',
    name: 'Autoregulated Fatigue Drop (-5%)',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 4,
    topSetCount: 1,
    reps: 5,
    targetRpe: 9.0,
    fatigueDropPct: 0.05,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Work at top load until perceived effort drifts +0.5 above target. Drop bar weight by exactly 5% and continue until hitting the fatigue ceiling again.',
    sfrRating: 'B+'
  },
  'Prescription Table': {
    id: 'prescription_table',
    name: 'Prescription Table',
    category: 'Strength',
    pattern: 'straight',
    baseSets: 3,
    reps: 5,
    targetRpe: 8.0,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Execute strict percentage-based sets focusing on bar path consistency and crisp acceleration without grinding.',
    sfrRating: 'B'
  },
  'Wave Loading': {
    id: 'wave_loading',
    name: 'Wave Loading',
    category: 'Strength',
    pattern: 'wave',
    wave1TopRpe: 8.5,
    wave2TopRpe: 9.0,
    baseSets: 6,
    reps: [5, 3, 1, 5, 3, 1],
    targetRpe: 8.0,
    rpeStepDelta: 0.5,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Perform Wave 1 (5, 3, 1 reps) ending submaximally; use the neural post-activation potentiation to load Wave 2 (5, 3, 1 reps) heavier than Wave 1.',
    sfrRating: 'A'
  },
  'Double Pyramid': {
    id: 'double_pyramid',
    name: 'Double Pyramid',
    category: 'Strength',
    pattern: 'wave',
    baseSets: 5,
    reps: [6, 4, 2, 4, 6],
    targetRpe: 8.0,
    rpeStepDelta: 0.5,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Ramp up to a heavy double/triple apex peak, then descend the ladder while fatigue accumulates. Prioritize technical discipline on the descent.',
    sfrRating: 'B'
  },
  'Sawtooth': {
    id: 'sawtooth',
    name: 'Sawtooth',
    category: 'Strength',
    pattern: 'wave',
    heavyRpe: 8.5,
    repRpe: 8.0,
    baseSets: 6,
    reps: [6, 4, 6, 4, 6, 4],
    targetRpe: 8.0,
    rpeStepDelta: 0.5,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Alternate between heavy low-rep anchor sets and lighter rep-capacity sets across consecutive rounds (e.g., 4r heavy -> 8r moderate -> 4r heavy -> 8r moderate).',
    sfrRating: 'B+'
  },
  'Strength Cluster': {
    id: 'strength_cluster',
    name: 'Strength Cluster',
    category: 'Strength',
    pattern: 'cluster',
    baseSets: 4,
    reps: 3,
    targetRpe: 9.0,
    restSeconds: 180,
    intraSetRest: 20,
    densityPenalty: 0.95,
    instructions: 'Use an 85-88% e1RM load for doubles or triples on strict 30s intra-set rest. Emphasize maximal force production on every individual rep.',
    sfrRating: 'A'
  },
  'e1RM Grounding AMRAP': {
    id: 'grounding_amrap',
    name: 'e1RM Grounding AMRAP',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 3,
    topSetCount: 1,
    reps: [5, 8, 8],
    targetRpe: 9.5,
    fatigueDropPct: 0.10,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Build through warm-up primers into 1 max-effort AMRAP set capped at RPE 9.5 to establish and re-anchor true current estimated 1RM.',
    sfrRating: 'A'
  },
  'Rest-Redistribution Singles': {
    id: 'rest_redistribution_singles',
    name: 'Rest-Redistribution Singles',
    category: 'Strength',
    pattern: 'cluster',
    baseSets: 12,
    reps: 1,
    targetLoadPct: 82.5,
    targetRpe: 7.5,
    restSeconds: 180,
    intraSetRest: 20,
    densityPenalty: 1.0,
    instructions: 'Execute every single with maximal bar acceleration. Terminate cluster series early if bar speed visibly drops (RPE > 8.5).',
    sfrRating: 'S',
    tierScaling: {
      Main: { baseSets: 12, targetLoadPct: 82.5, intraSetRest: 20 },
      Secondary: { baseSets: 8, targetLoadPct: 80.0, intraSetRest: 15 },
      Assistance: { baseSets: 6, targetLoadPct: 75.0, intraSetRest: 15 }
    }
  },
  'Reciprocal Antagonist Potentiation': {
    id: 'reciprocal_potentiation_waves',
    name: 'Reciprocal Antagonist Potentiation',
    category: 'Strength',
    pattern: 'ramp',
    baseSets: 4,
    reps: [5, 4, 3, 2],
    targetRpe: 8.5,
    rpeStepDelta: 0.5,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Perform a heavy submaximal antagonist movement (e.g. Row @7.0) 60s before each pressing effort.',
    sfrRating: 'B+',
    tierScaling: {
      Main: { restSeconds: 180, targetRpe: 8.5 },
      Secondary: { restSeconds: 120, targetRpe: 8.0 },
      Assistance: { restSeconds: 90, targetRpe: 8.5 }
    }
  },
  'Repeat to RPE Cap': {
    id: 'repeat_to_rpe_cap',
    name: 'Repeat to RPE Cap',
    category: 'Hypertrophy',
    pattern: 'repeats',
    baseSets: 3,
    reps: 8,
    topRpe: 9.0,
    capRpe: 8.0,
    targetRpe: 9.0,
    fatigueStopRpe: 8.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Hit Set 1 at target reps @9.0, then keep the exact same weight and repeat sets until you hit @8.0 (reps naturally drop by 1-2).',
    sfrRating: 'A'
  },
  'Inverted Juggernaut': {
    id: 'inverted_juggernaut',
    name: 'Inverted Juggernaut',
    category: 'Strength',
    pattern: 'cluster',
    baseSets: 10,
    reps: 5,
    targetLoadPct: 60.0,
    targetRpe: 7.0,
    restSeconds: 60,
    intraSetRest: 60,
    densityPenalty: 1.0,
    instructions: 'W1: 10x5 @60% (60s rest) | W2: 10x3 @67.5% (90s rest) | W3: Ramp to 75% AMAP. Prioritize crisp bar velocity on every rep.',
    sfrRating: 'A'
  },
  'EMOM / E2MOM Interval': {
    id: 'emom_e2mom_interval',
    name: 'EMOM / E2MOM Interval',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 8,
    reps: 3,
    targetLoadPct: 70.0,
    targetRpe: 7.0,
    restSeconds: 60,
    intraSetRest: 60,
    densityPenalty: 1.0,
    instructions: 'Start a set at the top of every 60s (EMOM), 90s, or 120s (E2MOM) interval. Use the remainder of the minute as rest. Prioritize crisp rep velocity.',
    sfrRating: 'A'
  },
  '3DMJ Compound Wave': {
    id: 'compound_wave_3dmj',
    name: '3DMJ Compound Wave',
    category: 'Hypertrophy',
    pattern: 'wave',
    baseSets: 3,
    reps: 8,
    targetLoadPct: 75.0,
    targetRpe: 8.0,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: '3DMJ Load-Up / Rep-Down Wave: W1 3x8 -> W2 3x7 (+5 lbs) -> W3 3x6 (+10 lbs) -> W4 Deload. Restart next wave +5 lbs heavier at 3x8.',
    sfrRating: 'A'
  },
  'DDS Rep-Drop Cluster': {
    id: 'dds_rep_drop_cluster',
    name: 'DDS Rep-Drop Cluster',
    category: 'Hypertrophy',
    pattern: 'cluster',
    baseSets: 5,
    reps: [7, 6, 5, 4, 2],
    targetLoadPct: 75.0,
    targetRpe: 6.5,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'DDS 20% Velocity-Loss Proxy (24-rep goal @~75%): Hit Set 1 at 4 RIR (@6.0), then step down 1 rep per set to keep bar speed crisp and systemic fatigue minimal.',
    sfrRating: 'S'
  },
  'APRE (6RM Autoregulated)': {
    id: 'apre_6rm',
    name: 'APRE (6RM Autoregulated)',
    category: 'Strength',
    pattern: 'ramp',
    baseSets: 4,
    reps: [10, 6, 6, 6],
    targetLoadPct: 85.0,
    targetRpe: 9.5,
    restSeconds: 180,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'APRE-6 Protocol: S1 10r @50% of 6RM, S2 6r @75% of 6RM, S3 AMRAP @100% of 6RM (auto-adjusts S4 load mid-session), S4 AMRAP sets next week.',
    sfrRating: 'A'
  },
  'Hepburn Method (Power & Pump)': {
    id: 'hepburn_method',
    name: 'Hepburn Method (Power & Pump)',
    category: 'Strength',
    pattern: 'straight',
    baseSets: 8,
    reps: 2,
    targetLoadPct: 80.0,
    targetRpe: 8.0,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Main: 8x2 @80% — add 1 rep to one set each session until 8x3, then add +10 lbs and reset to 8x2. Secondary/Assistance: 3x6 -> 3x8 pump wave.',
    sfrRating: 'A'
  },
  'Kizen Auto-AMRAP (5s)': {
    id: 'kizen_auto_amrap',
    name: 'Kizen Auto-AMRAP (5s)',
    category: 'Strength',
    pattern: 'straight',
    baseSets: 4,
    reps: [5, 5, 5, 5],
    targetLoadPct: 72.5,
    targetRpe: 8.0,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: '3 straight sets of 5 (70% -> 80% across weeks) + final 5+ AMRAP. Next week auto-step: >=8 reps (+2.5%), 5-7 reps (Hold), <=4 reps (-2.5%).',
    sfrRating: 'A'
  },
  'SBS Reps-to-Failure (RTF)': {
    id: 'sbs_rtf_amrap',
    name: 'SBS Reps-to-Failure (RTF)',
    category: 'Strength',
    pattern: 'straight',
    baseSets: 5,
    reps: [5, 5, 5, 5, 10],
    targetLoadPct: 75.0,
    targetRpe: 8.0,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: '4 submaximal straight sets + 1 final AMRAP set against the rep-out target. Beating target bumps Training Max +0.5% per extra rep; missing trims -1% per rep.',
    sfrRating: 'A+'
  },
  'Sheiko Technical Pyramid': {
    id: 'sheiko_technical_pyramid',
    name: 'Sheiko Technical Pyramid',
    category: 'Strength',
    pattern: 'wave',
    baseSets: 8,
    reps: [5, 4, 3, 3, 2, 2, 3, 3],
    targetLoadPct: 80.0,
    targetRpe: 7.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Submaximal technical pyramid (50% -> 60% -> 70% -> 75% -> 80% -> 75% -> 70%). Never grind; keep every rep crisp at 2-3+ RIR.',
    sfrRating: 'S'
  },
  'Calgary Hybrid Dual-Wave': {
    id: 'calgary_hybrid_dual_wave',
    name: 'Calgary Hybrid Dual-Wave',
    category: 'Strength',
    pattern: 'load_drop',
    baseSets: 5,
    topSetCount: 3,
    reps: [3, 3, 3, 5, 5],
    targetLoadPct: 76.0,
    targetRpe: 7.5,
    fatigueDropPct: 0.14,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Pairs fixed-% heavy sets (W1 3x3 @76% -> W2 4x3 @78% -> W3 5x2 @82%) with lighter % volume back-offs (2x5 @65%) in the same slot.',
    sfrRating: 'A'
  },
  '5/3/1 + FSL (First Set Last)': {
    id: '531_fsl',
    name: '5/3/1 + FSL (First Set Last)',
    category: 'Strength',
    pattern: 'wave',
    baseSets: 6,
    reps: 5,
    targetLoadPct: 90.0,
    targetRpe: 8.5,
    backoffSets: 3,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Wendler 3-week submaximal wave off a 90% TM (W1 65/75/85% 5/5/5+, W2 70/80/90% 3/3/3+, W3 75/85/95% 5/3/1+) + 3–5x5 First Set Last back-offs at Set 1 weight.',
    sfrRating: 'A'
  },
  '5/3/1 5s PRO + SSL (Second Set Last)': {
    id: '531_5s_pro_ssl',
    name: '5/3/1 5s PRO + SSL (Second Set Last)',
    category: 'Strength',
    pattern: 'wave',
    baseSets: 6,
    reps: 5,
    targetLoadPct: 90.0,
    targetRpe: 7.5,
    backoffSets: 3,
    restSeconds: 150,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Wendler Leader template: 5 crisp submaximal reps on every 5/3/1 wave set (no AMRAP grind) + 3–5x5 heavier back-offs at Set 2 weight (75% / 80% / 85% TM).',
    sfrRating: 'A+'
  },
  '5/3/1 Boring But Big (BBB)': {
    id: '531_bbb',
    name: '5/3/1 Boring But Big (BBB)',
    category: 'Hypertrophy',
    pattern: 'load_drop',
    baseSets: 8,
    reps: 10,
    targetLoadPct: 90.0,
    backoffLoadPct: 55.0,
    backoffSets: 5,
    targetRpe: 8.0,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'Classic 5/3/1 main wave (90% TM) paired with 5x10 supplemental hypertrophy sets at 50–60% TM.',
    sfrRating: 'A-'
  },
  'Classic Juggernaut Wave': {
    id: 'classic_juggernaut',
    name: 'Classic Juggernaut Wave',
    category: 'Hypertrophy',
    pattern: 'wave',
    baseSets: 5,
    reps: 10,
    targetLoadPct: 60.0,
    targetRpe: 7.5,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'W1: 5x10 @60% -> W2: 3x10 @67.5% -> W3: Ramp + 10+ AMRAP @75% (shifts to 8s/5s in heavier phases).',
    sfrRating: 'A-'
  },
  'Meadows Ramp + Intensifier': {
    id: 'meadows_ramp_intensifier',
    name: 'Meadows Ramp + Intensifier',
    category: 'Hypertrophy',
    pattern: 'ramp',
    baseSets: 5,
    reps: 8,
    targetRpe: 9.5,
    rpeStepDelta: 1.0,
    rampStepPct: 10,
    fatigueDropPct: 0.20,
    restSeconds: 120,
    intraSetRest: 0,
    densityPenalty: 1.0,
    instructions: 'John Meadows Mountain Dog ramp: progressive ~10% feeder sets (@6.0 -> @7.0 -> @8.0) into 1 hard top set (@9.5) + 1 stripped intensifier drop/stretch set (-20% @10.0).',
    sfrRating: 'A'
  }
};
window.DEFAULT_SCHEME_BLUEPRINTS = DEFAULT_SCHEME_BLUEPRINTS;

// ==========================================
// RPE MATRIX & E1RM ENGINE
// ==========================================

const RPE_COLS = [10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6, 5.5, 5];

const DEFAULT_HIGH_CAPACITY_BASE = {
  1:  { 10: 100.0, 9.5: 99.1, 9: 98.1, 8.5: 97.2, 8: 96.2, 7.5: 95.3, 7: 94.4, 6.5: 93.5, 6: 92.6, 5.5: 91.8, 5: 90.9 },
  2:  { 10: 98.1,  9.5: 97.2, 9: 96.2, 8.5: 95.3, 8: 94.4, 7.5: 93.5, 7: 92.6, 6.5: 91.8, 6: 90.9, 5.5: 90.1, 5: 89.2 },
  3:  { 10: 96.2,  9.5: 95.3, 9: 94.4, 8.5: 93.5, 8: 92.6, 7.5: 91.8, 7: 90.9, 6.5: 90.1, 6: 89.2, 5.5: 88.4, 5: 87.5 },
  4:  { 10: 94.4,  9.5: 93.5, 9: 92.6, 8.5: 91.8, 8: 90.9, 7.5: 90.1, 7: 89.2, 6.5: 88.4, 6: 87.5, 5.5: 86.7, 5: 85.8 },
  5:  { 10: 92.6,  9.5: 91.8, 9: 90.9, 8.5: 90.1, 8: 89.2, 7.5: 88.4, 7: 87.5, 6.5: 86.7, 6: 85.8, 5.5: 85.0, 5: 84.2 },
  6:  { 10: 90.9,  9.5: 90.1, 9: 89.2, 8.5: 88.4, 8: 87.5, 7.5: 86.7, 7: 85.8, 6.5: 85.0, 6: 84.2, 5.5: 83.5, 5: 82.7 },
  7:  { 10: 89.2,  9.5: 88.4, 9: 87.5, 8.5: 86.7, 8: 85.8, 7.5: 85.0, 7: 84.2, 6.5: 83.5, 6: 82.7, 5.5: 81.9, 5: 81.1 },
  8:  { 10: 87.5,  9.5: 86.7, 9: 85.8, 8.5: 85.0, 8: 84.2, 7.5: 83.5, 7: 82.7, 6.5: 81.9, 6: 81.1, 5.5: 80.4, 5: 79.6 },
  9:  { 10: 85.8,  9.5: 85.0, 9: 84.2, 8.5: 83.5, 8: 82.7, 7.5: 81.9, 7: 81.1, 6.5: 80.4, 6: 79.6, 5.5: 78.9, 5: 78.1 },
  10: { 10: 84.2,  9.5: 83.5, 9: 82.7, 8.5: 81.9, 8: 81.1, 7.5: 80.4, 7: 79.6, 6.5: 78.9, 6: 78.1, 5.5: 77.4, 5: 76.6 },
  11: { 10: 82.7,  9.5: 81.9, 9: 81.1, 8.5: 80.4, 8: 79.6, 7.5: 78.9, 7: 78.1, 6.5: 77.4, 6: 76.6, 5.5: 75.9, 5: 75.2 },
  12: { 10: 81.1,  9.5: 80.4, 9: 79.6, 8.5: 78.9, 8: 78.1, 7.5: 77.4, 7: 76.6, 6.5: 75.9, 6: 75.2, 5.5: 74.5, 5: 73.8 }
};
window.DEFAULT_HIGH_CAPACITY_BASE = DEFAULT_HIGH_CAPACITY_BASE;


    window.apexCoreData = {
      APP_VERSION,
      TODAY_YEAR,
      TODAY_MONTH,
      TODAY_DATE,
      monthNames,
      availablePhases,
      availableThemes,
      availableFonts,
      hypertrophySchemes,
      strengthSchemes,
      schemeAliases,
      normalizeSchemeName,
      phaseDescriptions,
      schemeDescriptions,
      defaultPhaseRepMatrix,
      defaultSchemeRecipes,
      defaultModifierCats,
      muscleGroupTaxonomy,
      exerciseMuscleMap,
      categoryMuscleFallbacks,
      landmarkThresholds,
      metricDescs,
      defaultSplitBlueprints,
      programPresets,
      defaultEquipmentInventory,
      DEFAULT_SCHEME_BLUEPRINTS,
      RPE_COLS,
      DEFAULT_HIGH_CAPACITY_BASE
    };
  } catch (err) {
    console.error("APEX Core Data initialization error:", err);
  }
})();
