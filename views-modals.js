// ============================================================================
// APEX TRAINING ENGINE - VIEW MODULE: MODAL PORTALS & FOOTER
// Load order in index.html: views-helpers.js -> views-logger.js -> views-modals.js -> views.js
// ============================================================================

(function() {
  window.renderAllModals = function({ isWorkoutActive = false } = {}) {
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
    let html = '';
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
        const hasExplicitWaist = (log.waist !== undefined && log.waist !== null && log.waist !== '');
        const curWaistVal = hasExplicitWaist ? log.waist : '';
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
                  <div class="flex items-center space-x-2 pt-1.5 mt-1 border-t border-sub/40">
                    <span class="text-[9px] text-slate-400 uppercase font-bold whitespace-nowrap">Waist (opt.)</span>
                    <input type="number" step="0.1" inputmode="decimal" placeholder="e.g. 33.5" id="modal-quick-waist-input" value="${curWaistVal}" class="flex-1 bg-card-sub border border-sub rounded-xl px-2 py-1 text-white font-bold text-[11px] focus:outline-none">
                    <span class="text-slate-400 text-[10px] font-bold">in</span>
                    <button type="button" onclick="appActions.quickSaveWaist('${k}', document.getElementById('modal-quick-waist-input').value)" class="px-2.5 py-1 bg-card-sub hover:bg-slate-800 border border-sub text-slate-200 rounded-xl font-bold text-[10px] tactile">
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
    return html;
  };
})();
