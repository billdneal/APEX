// ============================================================================
// APEX TRAINING ENGINE - VIEW SHELL, CALENDAR, STAGING, CHECK-IN & BOOTSTRAP
// Load order in index.html: views-helpers.js -> views-logger.js -> views-modals.js -> views.js
// ============================================================================

(function() {
  const state = window.state || {};
  const core = window.apexCore || {};
  const vh = window.apexViewHelpers || {};
  const DEFAULT_SCHEME_BLUEPRINTS = window.DEFAULT_SCHEME_BLUEPRINTS || {};
  const getE1RM = window.getE1RM || function() { return 0; };
  const {
    ic = window.apexIcon || (() => ''),
    alphaSort = (arr) => [...(arr || [])].sort((a, b) => String(a).localeCompare(String(b), undefined, { sensitivity: 'base' })),
    applyGlobalThemeAndFont = () => {},
    dateKeyToEpoch = () => 0,
    computeDualGhostPacer = () => null,
    getRpeToneClass = () => 'text-accent',
    renderRadialRingSvg = () => '',
    renderRpeMatrixComponent = () => '',
    renderBottomNav = () => '',
    renderMuscleBodyMapSvg = () => '',
    renderSystemicFatigueBanner = () => ''
  } = vh;
  const {
    fmtTime = (sec) => {
      const s = Math.max(0, Math.floor(Number(sec) || 0));
      return `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;
    },
    getCurKey = () => '',
    getDayFocus = () => 'Rest & Recovery',
    monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'],
    availablePhases = [],
    hypertrophySchemes = [],
    strengthSchemes = [],
    muscleGroupTaxonomy = [],
    getReadinessScore = () => 80,
    getReadinessBand = () => ({ name: 'Optimal', badge: '', desc: '', factor: 1.0, rpeCap: 10, setReduction: 0 }),
    getMesocyclePosition = () => ({ blockIdx: 0, week: 1, phase: 'Hypertrophy', block: { phase: 'Hypertrophy', weeks: 3 } }),
    metricDescs = {},
    getLiftHistory = () => [],
    getPct = (r, rpe, f) => Math.max(40, Math.round((100 - (r - 1 + (10 - rpe)) * 2.15) * 10) / 10),
    roundLoad = (v) => Math.round(v / 5) * 5,
    roundRpe = (v) => Math.round(Math.min(10, Math.max(5.5, Number(v) || 5.5)) * 2) / 2,
    sanitizeModifiers = (m) => Array.isArray(m) ? m : [],
    formatIsoDate = (y, m, d) => `${y}-${String(Number(m)+1).padStart(2,'0')}-${String(Number(d)).padStart(2,'0')}`,
    normalizeDateKey = (k) => k,
    getExerciseLoad = (exName, w) => Number(w) || 0
  } = core;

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
              <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-input border border-accent-secondary text-accent-secondary font-bold">PRO</span>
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

        ${(isWorkoutActive && state.screen === 'logger') ? (() => {
          let totalSets = 0;
          let doneSets = 0;
          (state.activeWorkout || []).forEach(ex => {
            const arr = Array.isArray(ex?.sets) ? ex.sets : [];
            totalSets += arr.length;
            arr.forEach(s => { if (s && s.done) doneSets++; });
          });
          const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
          return `
            <div class="pt-1.5 pb-1 shrink-0 font-mono">
              <div class="flex items-center justify-between text-[9.5px] text-slate-400 mb-1">
                <span>Session Progress</span>
                <span class="apex-num text-accent font-bold">${doneSets}/${totalSets} sets • ${pct}%</span>
              </div>
              <div class="w-full h-1.5 bg-input rounded-full overflow-hidden border border-sub/60">
                <div class="h-full bg-accent rounded-full transition-all duration-300" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })() : ''}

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

      // 3. ACTIVE LOGGER SCREEN (views-logger.js)
      else if (state.screen === 'logger') {
        html += (typeof window.renderLoggerScreen === 'function')
          ? window.renderLoggerScreen()
          : `<main class="flex-1 p-6 text-center font-mono text-xs text-slate-400">Logger view module (views-logger.js) not loaded in index.html.</main>`;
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
                  ${ic('bolt', 'w-3 h-3')} Switch to BFR (30-15-15-15)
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

              ${typeof window.renderSessionRescueBar === 'function' ? window.renderSessionRescueBar() : ''}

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

            ${typeof window.renderCheckinBpCard === 'function' ? window.renderCheckinBpCard() : ''}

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
                  ${baseWorkout.isRecovery ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/20 border border-teal-500/60 text-teal-300 font-bold uppercase">Recovery</span>` : ''}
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
                        ${cleanMods.map(m => `<span class="text-[10px] bg-input text-accent px-1.5 py-0.5 rounded border border-sub">${m}</span>`).join('')}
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

      // MODAL PORTALS & FOOTER (views-modals.js)
      if (typeof window.renderAllModals === 'function') {
        html += window.renderAllModals({ isWorkoutActive });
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
