// ============================================================================
// APEX TRAINING ENGINE - PART 2B: ADAPTIVE DUP & PERFORMANCE ANALYTICS
// Load order in index.html: engine.js -> engine-analytics.js
// ============================================================================

(function() {
  try {
    const {
      roundRpe, getPct, getCurKey, getLiftHistory, getExMeta,
      getRollingReadiness
    } = window.apexCore;

    const state = window.state;

    // ========================================================================
    // ADAPTIVE DUP ENGINE (Per-Movement Telemetry-Driven Stimulus & Scheme)
    // ========================================================================
    function getPrimaryMuscleForEx(exName = '') {
      const mMap = window.apexCore?.exerciseMuscleMap || {};
      const entry = mMap[exName];
      if (!entry) return null;
      let bestM = null, bestW = 0;
      Object.entries(entry).forEach(([m, w]) => {
        if (w > bestW) { bestW = w; bestM = m; }
      });
      return bestM;
    }

    function getLatestDomainSoreness(domainKey, targetDateKey = null) {
      if (!state.dayLogs) return 4;
      const dates = Object.keys(state.dayLogs).sort().reverse();
      const targetStr = targetDateKey || getCurKey();
      for (const dKey of dates) {
        if (targetStr && dKey > targetStr) continue;
        const m = state.dayLogs[dKey]?.recovery?.metrics;
        if (m) {
          if (domainKey === 'avg') {
            return Math.round((((Number(m.pushSoreness) || 4) + (Number(m.pullSoreness) || 4) + (Number(m.legSoreness) || 4)) / 3) * 10) / 10;
          }
          if (m[domainKey] !== undefined) return Number(m[domainKey]) || 4;
        }
      }
      return 4;
    }

    function getWeeklyDomainStimuli(domainKey, targetDateKey = null) {
      const counts = { Force: 0, Hypertrophy: 0, Speed: 0 };
      try {
        const refKey = targetDateKey || getCurKey();
        const [y, m, d] = refKey.split('-').map(Number);
        const refDate = new Date(y, (m || 1) - 1, d || 1);
        refDate.setHours(0, 0, 0, 0);
        const dow = refDate.getDay();
        const diffToMon = (dow === 0 ? -6 : 1) - dow;
        const monDate = new Date(refDate);
        monDate.setDate(refDate.getDate() + diffToMon);

        const cursor = new Date(monDate);
        while (cursor < refDate) {
          const ck = window.apexCore?.formatIsoDate
            ? window.apexCore.formatIsoDate(cursor.getFullYear(), cursor.getMonth(), cursor.getDate())
            : '';
          const wk = state.dayLogs?.[ck]?.workout;
          if (wk && wk.done && !wk.isDeload && !wk.isRecovery && Array.isArray(wk.exercises)) {
            wk.exercises.forEach(exObj => {
              if (!exObj || !exObj.exercise) return;
              const dom = getMovementSorenessDomain(exObj.exercise, exObj.category || '');
              if (domainKey !== 'avg' && dom !== domainKey) return;
              const doneSets = (exObj.sets || []).filter(s => s && s.done && Number(s.actualReps) > 0);
              if (!doneSets.length) return;
              const avgReps = doneSets.reduce((a, s) => a + Number(s.actualReps), 0) / doneSets.length;
              const sch = String(exObj.scheme || '');
              if (/Dynamic Effort|Inverted Juggernaut/i.test(sch)) counts.Speed += 1;
              else if (avgReps <= 5.5) counts.Force += 1;
              else counts.Hypertrophy += 1;
            });
          }
          cursor.setDate(cursor.getDate() + 1);
        }
      } catch (e) {}
      return counts;
    }

    function resolveAdaptiveDupForMovement(exName, tier = 'Main', mods = [], targetDateKey = null, dupOverride = null) {
      const refKey = targetDateKey || state.activeWorkoutDateKey || getCurKey();
      const ready = getRollingReadiness(refKey, 3);
      const domain = getMovementSorenessDomain(exName, '');
      const domLabel = domain === 'legSoreness' ? 'Legs' : (domain === 'pushSoreness' ? 'Push' : (domain === 'pullSoreness' ? 'Pull' : 'Body'));
      const domSoreness = getLatestDomainSoreness(domain, refKey);
      const acwr = computeAcwrMetrics();
      const acwrVal = acwr?.ready ? acwr.ratio : 1.0;
      const calMod = getCalorieAwareVolumeMultiplier();
      const isDeficit = calMod?.state === 'Deficit';

      // Check last logged joint discomfort on this movement
      const hist = getLiftHistory(exName, true, mods, false) || [];
      const lastJoint = hist.length ? (Number(hist[0]?.jointDiscomfort) || 0) : 0;

      // Weekly anti-repetition tracking
      const wkStim = getWeeklyDomainStimuli(domain, refKey);

      let stimulus = 'Hypertrophy';
      let reasonParts = [`${ready}% Ready`, `${domLabel} ${domSoreness}/5`];
      if (acwr?.ready) reasonParts.push(`ACWR ${acwrVal.toFixed(2)}x`);

      if (dupOverride && dupOverride !== 'auto') {
        stimulus = dupOverride === 'force' ? 'Force' : (dupOverride === 'speed' ? 'Speed' : 'Hypertrophy');
        reasonParts = ['Manual Override', ...reasonParts.slice(0, 2)];
      } else if (lastJoint >= 2) {
        stimulus = 'Joint-Safe';
        reasonParts = [`Prev Joint ${lastJoint}/3`, `${domLabel} ${domSoreness}/5`];
      } else if (ready < 65 || acwrVal > 1.30 || domSoreness <= 2) {
        stimulus = 'Speed';
        if (domSoreness <= 2) reasonParts.push('Localized DOMS');
        else if (acwrVal > 1.30) reasonParts.push('ACWR Guardrail');
      } else if (ready >= 82 && domSoreness >= 4 && acwrVal <= 1.25 && wkStim.Force === 0) {
        stimulus = 'Force';
      } else if (wkStim.Force > 0 && wkStim.Hypertrophy === 0) {
        stimulus = 'Hypertrophy';
        reasonParts.push('Anti-Repeat Rotation');
      } else if (wkStim.Force > 0 && wkStim.Hypertrophy > 0 && wkStim.Speed === 0) {
        stimulus = 'Speed';
        reasonParts.push('Weekly Wave Balance');
      } else {
        stimulus = 'Hypertrophy';
      }

      if (isDeficit) reasonParts.push('Deficit High-SFR');

      // Per-Movement & Per-Tier Scheme + Rep Range Matrix
      let scheme = 'Straight Sets';
      let minRep = 6;
      let maxRep = 8;
      let rpeCap = 8.5;
      let badge = 'bg-blue-500/20 text-blue-300 border-blue-500/50';

      if (stimulus === 'Joint-Safe') {
        badge = 'bg-rose-500/20 text-rose-300 border-rose-500/60';
        rpeCap = 7.5;
        if (tier === 'Main') { scheme = 'Straight Sets'; minRep = 8; maxRep = 12; }
        else if (tier === 'Secondary') { scheme = 'Density Block'; minRep = 10; maxRep = 12; }
        else { scheme = 'Density Block'; minRep = 12; maxRep = 15; }
      } else if (stimulus === 'Force') {
        badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60';
        rpeCap = 9.0;
        if (tier === 'Main') {
          scheme = isDeficit ? 'Top Set + Back-off' : 'Primer Single + % Back-offs';
          minRep = 3; maxRep = 5;
        } else if (tier === 'Secondary') {
          scheme = 'Reverse Pyramid';
          minRep = 5; maxRep = 7;
        } else {
          scheme = 'Double Progression';
          minRep = 8; maxRep = 10;
        }
      } else if (stimulus === 'Speed') {
        badge = 'bg-teal-500/20 text-teal-300 border-teal-500/60';
        rpeCap = 7.5;
        if (tier === 'Main') {
          scheme = (acwrVal <= 1.15 && !isDeficit) ? 'Inverted Juggernaut' : 'Dynamic Effort (Speed Waves)';
          minRep = 3; maxRep = 5;
        } else if (tier === 'Secondary') {
          scheme = 'Density Block';
          minRep = 8; maxRep = 12;
        } else {
          scheme = 'Myo-reps';
          minRep = 12; maxRep = 15;
          rpeCap = 8.5;
        }
      } else {
        // Hypertrophy / Volume
        badge = 'bg-indigo-500/20 text-indigo-300 border-indigo-500/60';
        rpeCap = 8.5;
        if (tier === 'Main') {
          scheme = isDeficit ? 'Repeat to RPE Cap' : 'Reverse Pyramid';
          minRep = 6; maxRep = 8;
        } else if (tier === 'Secondary') {
          scheme = 'Double Progression';
          minRep = 8; maxRep = 10;
        } else {
          scheme = isDeficit ? 'Myo-reps' : 'Double Progression';
          minRep = 10; maxRep = 15;
          rpeCap = 9.0;
        }
      }

      return {
        stimulus,
        scheme,
        minRep,
        maxRep,
        rpeCap,
        badge,
        reason: `${stimulus}: ${reasonParts.join(' • ')}`
      };
    }


    // =========================================================================
    // PASS 1 ANALYTICS: SFR LEADERBOARD, TIME-TO-PEAK, CALORIE-AWARE VOLUME & GHOST PACER
    // =========================================================================
    function getMovementSorenessDomain(exName = '', category = '') {
      const text = `${exName} ${category}`.toLowerCase();
      if (/(squat|deadlift|rdl|sldl|lunge|leg|calf|glute|hip|knee)/.test(text)) return 'legSoreness';
      if (/(bench|press|dip|push|tricep|fly|delt|raise|chest)/.test(text)) return 'pushSoreness';
      if (/(row|pull|curl|lat|shrug|trap|face pull|chin)/.test(text)) return 'pullSoreness';
      return 'avg';
    }

    function computePersonalSfrLeaderboard(cutoffEpoch = 0) {
      const dates = Object.keys(state.dayLogs || {}).sort();
      const map = {};

      dates.forEach(dKey => {
        const parts = dKey.split('-').map(Number);
        if (parts.length < 3) return;
        const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
        if (ep < cutoffEpoch) return;

        const dLog = state.dayLogs[dKey];
        const wk = dLog?.workout;
        if (!wk || !wk.done || wk.isRecovery || !Array.isArray(wk.exercises)) return;

        // Look up next calendar day's localized soreness
        const nextDate = new Date(parts[0], parts[1] - 1, parts[2] + 1);
        const nextKey = window.apexCore?.formatIsoDate
          ? window.apexCore.formatIsoDate(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate())
          : '';
        const nextMetrics = state.dayLogs?.[nextKey]?.recovery?.metrics || null;
        const srpe = Number(wk.srpe) || 7.5;

        wk.exercises.forEach(exObj => {
          if (!exObj || !exObj.exercise) return;
          const doneSets = (exObj.sets || []).filter(s => s && s.done && Number(s.actualWeight) > 0 && Number(s.actualReps) > 0);
          if (!doneSets.length) return;

          const cleanMods = window.apexCore?.sanitizeModifiers ? window.apexCore.sanitizeModifiers(exObj.modifiers || []) : (exObj.modifiers || []);
          const vKey = window.apexCore?.getVariantKey ? window.apexCore.getVariantKey(exObj.exercise, cleanMods) : exObj.exercise;

          let topE1 = 0;
          doneSets.forEach(s => {
            const c = Math.round(Number(s.actualWeight) / (getPct(s.actualReps, s.actualRpe || 8.0) / 100));
            if (c > topE1) topE1 = c;
          });
          if (topE1 <= 0) return;

          const domain = getMovementSorenessDomain(exObj.exercise, exObj.category);
          let nextSoreness = 3.8; // neutral default if next-day check-in wasn't logged
          if (nextMetrics) {
            if (domain === 'avg') {
              nextSoreness = ((Number(nextMetrics.pushSoreness) || 4) + (Number(nextMetrics.pullSoreness) || 4) + (Number(nextMetrics.legSoreness) || 4)) / 3;
            } else {
              nextSoreness = Number(nextMetrics[domain]) || 3.8;
            }
          }

          if (!map[vKey]) {
            map[vKey] = {
              variant: vKey,
              sessions: 0,
              startE1: topE1,
              latestE1: topE1,
              peakE1: topE1,
              sorenessSum: 0,
              srpeSum: 0,
              jointSum: 0
            };
          }
          const rec = map[vKey];
          rec.sessions += 1;
          rec.latestE1 = topE1;
          if (topE1 > rec.peakE1) rec.peakE1 = topE1;
          rec.sorenessSum += nextSoreness;
          rec.srpeSum += srpe;
          rec.jointSum += (Number(exObj.jointDiscomfort) || 0);
        });
      });

      return Object.values(map)
        .filter(r => r.sessions >= 2)
        .map(r => {
          const avgSoreness = Math.round((r.sorenessSum / r.sessions) * 10) / 10;
          const avgSrpe = Math.round((r.srpeSum / r.sessions) * 10) / 10;
          const avgJoint = Math.round((r.jointSum / r.sessions) * 10) / 10;
          const gainLbs = r.peakE1 - r.startE1;
          const gainPct = r.startE1 > 0 ? (gainLbs / r.startE1) * 100 : 0;
          // Higher soreness rating (5 = zero DOMS) = lower fatigue cost; joint discomfort adds direct fatigue penalty
          const fatigueCost = Math.max(1.5, ((6.0 - avgSoreness) * 1.4) + (avgSrpe * 0.45) + (avgJoint * 1.15));
          const rawScore = ((gainPct + 4.0) * (1 + Math.min(r.sessions, 8) * 0.05)) / fatigueCost;
          const sfrScore = Math.max(10, Math.min(99, Math.round(rawScore * 22)));

          let grade = 'B';
          let badge = 'bg-blue-500/20 text-blue-300 border-blue-500/50';
          if (sfrScore >= 80) { grade = 'S'; badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60'; }
          else if (sfrScore >= 65) { grade = 'A'; badge = 'bg-teal-500/20 text-teal-300 border-teal-500/50'; }
          else if (sfrScore < 45) { grade = 'C'; badge = 'bg-rose-500/20 text-rose-300 border-rose-500/50'; }

          return {
            variant: r.variant,
            sessions: r.sessions,
            startE1: r.startE1,
            peakE1: r.peakE1,
            gainLbs,
            avgNextDaySoreness: avgSoreness,
            avgSrpe,
            avgJointDiscomfort: avgJoint,
            sfrScore,
            grade,
            badge
          };
        })
        .sort((a, b) => b.sfrScore - a.sfrScore);
    }

    function computeLiftTimeToPeak(exName, mods = []) {
      const hist = getLiftHistory(exName, true, mods, true) || [];
      const valid = hist.filter(h => h && h.topE1 > 0);
      if (valid.length < 3) {
        return {
          peakWeek: null,
          sampleSessions: valid.length,
          weekProfile: [],
          recommendation: `Log at least 3 non-deload sessions of ${exName} to calibrate your personal Time-to-Peak window.`
        };
      }

      const byWeek = {};
      valid.forEach(h => {
        const w = Math.min(6, Math.max(1, Number(h.week) || 1));
        if (!byWeek[w]) byWeek[w] = { week: w, sumE1: 0, maxE1: 0, count: 0 };
        byWeek[w].sumE1 += h.topE1;
        if (h.topE1 > byWeek[w].maxE1) byWeek[w].maxE1 = h.topE1;
        byWeek[w].count += 1;
      });

      const weekProfile = Object.values(byWeek)
        .sort((a, b) => a.week - b.week)
        .map(w => ({
          week: w.week,
          avgE1: Math.round(w.sumE1 / w.count),
          maxE1: w.maxE1,
          count: w.count
        }));

      let best = weekProfile[0];
      weekProfile.forEach(wp => {
        if (wp.avgE1 > best.avgE1) best = wp;
      });

      return {
        peakWeek: best.week,
        sampleSessions: valid.length,
        weekProfile,
        recommendation: `${exName} historically peaks in Week ${best.week} (avg ${best.avgE1} lbs e1RM). Plan your deload or pivot after Week ${best.week}.`
      };
    }

    function getCalorieAwareVolumeMultiplier() {
      // 1. Prefer actual 21-day Energy Balance (Avg Intake vs. Adaptive TDEE) when calibrated
      if (typeof window.apexCore?.computeAdaptiveTdee === 'function') {
        const tdee = window.apexCore.computeAdaptiveTdee(21);
        if (tdee && tdee.ready && tdee.estimatedTdee > 0 && tdee.avgKcal > 0) {
          const balance = Math.round(tdee.avgKcal - tdee.estimatedTdee);
          if (balance <= -250) {
            return {
              factor: 0.85,
              state: 'Deficit',
              label: `Deficit Adjusted (-15% MRV • ${balance} kcal/d)`,
              badge: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
              bwVelocity: tdee.weeklyBwDelta || 0
            };
          }
          if (balance >= 200) {
            return {
              factor: 1.08,
              state: 'Surplus',
              label: `Surplus Boost (+8% MRV • +${balance} kcal/d)`,
              badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
              bwVelocity: tdee.weeklyBwDelta || 0
            };
          }
          return {
            factor: 1.0,
            state: 'Maintenance',
            label: `Maintenance (${balance >= 0 ? '+' : ''}${balance} kcal/d vs TDEE)`,
            badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
            bwVelocity: tdee.weeklyBwDelta || 0
          };
        }
      }

      // 2. Fallback to 21-day bodyweight velocity when Nutrition TDEE is still calibrating
      const allBwDates = Object.keys(state.dayLogs || {})
        .filter(k => state.dayLogs[k]?.weight && Number(state.dayLogs[k].weight) > 0)
        .sort();

      if (allBwDates.length < 2) {
        return {
          factor: 1.0,
          state: 'Maintenance',
          label: 'Maintenance Baseline',
          badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
          bwVelocity: 0
        };
      }

      // Measure bodyweight velocity across the last 21 days
      const nowMs = Date.now();
      const recent = allBwDates.filter(k => {
        const [y, m, d] = k.split('-').map(Number);
        return (nowMs - new Date(y, m - 1, d).getTime()) <= (21 * 86400000);
      });
      const sample = recent.length >= 2 ? recent : allBwDates.slice(-7);
      const firstKey = sample[0];
      const lastKey = sample[sample.length - 1];
      const [y1, m1, d1] = firstKey.split('-').map(Number);
      const [y2, m2, d2] = lastKey.split('-').map(Number);
      const weeksSpan = Math.max(0.5, (new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / (7 * 86400000));
      const bwDelta = Number(state.dayLogs[lastKey].weight) - Number(state.dayLogs[firstKey].weight);
      const bwVelocity = Math.round((bwDelta / weeksSpan) * 10) / 10;

      if (bwVelocity <= -0.5) {
        return {
          factor: 0.85,
          state: 'Deficit',
          label: `Deficit Adjusted (-15% MRV • ${bwVelocity} lbs/wk)`,
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
          bwVelocity
        };
      }
      if (bwVelocity >= 0.4) {
        return {
          factor: 1.08,
          state: 'Surplus',
          label: `Surplus Boost (+8% MRV • +${bwVelocity} lbs/wk)`,
          badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
          bwVelocity
        };
      }
      return {
        factor: 1.0,
        state: 'Maintenance',
        label: `Maintenance Baseline (${bwVelocity >= 0 ? '+' : ''}${bwVelocity} lbs/wk)`,
        badge: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
        bwVelocity
      };
    }

    function getGhostPacerForLift(exName, mods = [], nextSetLoad = 0, nextSetRpe = 8.5, livePeakE1 = 0, nextSetReps = 0, liveSets = []) {
      const meta = getExMeta(exName);
      if (meta && meta.t) {
        const fmtT = window.apexCore?.fmtTime || ((s) => {
          const t = Math.max(0, Math.floor(Number(s) || 0));
          return `${Math.floor(t / 60)}:${t % 60 < 10 ? '0' : ''}${t % 60}`;
        });
        const isFasterBetter = Boolean(meta.r || /\b(complex|circuit|medley|sprint|row|run|erg)\b/i.test(exName));
        const isBetter = (a, b) => isFasterBetter ? (a < b) : (a > b);

        const targetW = meta.w ? (Number(nextSetLoad) || 0) : 0;
        const targetR = meta.r ? (Number(nextSetReps) || 0) : 0;

        const fmtCombo = (w, r) => {
          if (meta.w && meta.r) return `${w}lbs×${r}r`;
          if (meta.w) return `${w}lbs`;
          if (meta.r) return `${r}r`;
          return 'Hold';
        };
        const targetCombo = fmtCombo(targetW, targetR);

        let hist = getLiftHistory(exName, true, mods, true) || [];
        const extractTimed = (list) => {
          const out = [];
          list.forEach(h => {
            (h.sets || []).forEach(s => {
              if (s && s.done && Number(s.actualTime) > 0) {
                out.push({
                  w: meta.w ? (Number(s.actualWeight) || 0) : 0,
                  r: meta.r ? (Number(s.actualReps) || 0) : 0,
                  t: Number(s.actualTime) || 0,
                  date: h.date
                });
              }
            });
          });
          return out;
        };

        let timedSets = extractTimed(hist);
        if (!timedSets.length) {
          hist = getLiftHistory(exName, false, mods, true) || [];
          timedSets = extractTimed(hist);
        }

        const matchesTarget = (s) => {
          if (meta.w && s.w !== targetW) return false;
          if (meta.r && s.r !== targetR) return false;
          return true;
        };

        const exactMatches = timedSets.filter(matchesTarget);
        const exactBest = exactMatches.length
          ? exactMatches.reduce((best, cur) => isBetter(cur.t, best.t) ? cur : best, exactMatches[0])
          : null;

        // Check if current live session already beat the best time for this exact (weight, reps)
        const liveMatches = (Array.isArray(liveSets) ? liveSets : [])
          .filter(s => s && s.done && Number(s.actualTime) > 0)
          .map(s => ({
            w: meta.w ? (Number(s.actualWeight) || 0) : 0,
            r: meta.r ? (Number(s.actualReps) || 0) : 0,
            t: Number(s.actualTime) || 0
          }))
          .filter(matchesTarget);
        const liveBest = liveMatches.length
          ? liveMatches.reduce((best, cur) => isBetter(cur.t, best.t) ? cur : best, liveMatches[0])
          : null;

        if (liveBest && exactBest && isBetter(liveBest.t, exactBest.t)) {
          const diff = Math.abs(exactBest.t - liveBest.t);
          return {
            avg90E1: 0,
            prE1: 0,
            deltaVs90: 1,
            repsNeeded: null,
            cue: `New Best (${targetCombo}): ${fmtT(liveBest.t)} (${isFasterBetter ? '-' : '+'}${diff}s)`
          };
        }

        if (exactBest) {
          return {
            avg90E1: 0,
            prE1: 0,
            deltaVs90: null,
            repsNeeded: null,
            cue: `Best Time (${targetCombo}): ${fmtT(exactBest.t)} • Beat ${isFasterBetter ? '<' : '>'}${fmtT(exactBest.t)}`
          };
        }

        // Fallback 1: Same weight, closest rep count
        if (meta.w && meta.r && targetW > 0) {
          const sameW = timedSets.filter(s => s.w === targetW);
          if (sameW.length) {
            const closest = sameW.reduce((best, cur) => {
              const dCur = Math.abs(cur.r - targetR);
              const dBest = Math.abs(best.r - targetR);
              if (dCur !== dBest) return dCur < dBest ? cur : best;
              return isBetter(cur.t, best.t) ? cur : best;
            }, sameW[0]);
            return {
              avg90E1: 0,
              prE1: 0,
              deltaVs90: null,
              repsNeeded: null,
              cue: `No ${targetCombo} yet • Best @${targetW}lbs: ${closest.r}r in ${fmtT(closest.t)}`
            };
          }
        }

        // Fallback 2: Overall best timed set on this movement
        if (timedSets.length) {
          const overall = timedSets.reduce((best, cur) => isBetter(cur.t, best.t) ? cur : best, timedSets[0]);
          return {
            avg90E1: 0,
            prE1: 0,
            deltaVs90: null,
            repsNeeded: null,
            cue: `No ${targetCombo} yet • Best: ${fmtCombo(overall.w, overall.r)} in ${fmtT(overall.t)}`
          };
        }

        return {
          avg90E1: 0,
          prE1: 0,
          deltaVs90: null,
          repsNeeded: null,
          cue: `Set 1st Time PR (${targetCombo})`
        };
      }

      const hist = getLiftHistory(exName, true, mods, true) || [];
      const cutoff90 = Date.now() - (90 * 86400000);
      const recent90 = hist.filter(h => {
        if (!h || !h.topE1 || h.topE1 <= 0) return false;
        const [y, m, d] = (h.date || '').split('-').map(Number);
        return new Date(y, m - 1, d).getTime() >= cutoff90;
      });

      const avg90E1 = recent90.length
        ? Math.round(recent90.reduce((sum, h) => sum + h.topE1, 0) / recent90.length)
        : 0;
      const cleanMods = window.apexCore?.sanitizeModifiers ? window.apexCore.sanitizeModifiers(mods) : mods;
      const vKey = window.apexCore?.getVariantKey ? window.apexCore.getVariantKey(exName, cleanMods) : exName;
      const prE1 = Number(state.e1rms?.[vKey] || state.e1rms?.[exName] || 0);

      if (avg90E1 <= 0 && prE1 <= 0) return null;

      const targetBenchmark = (livePeakE1 > 0 && livePeakE1 >= avg90E1 && prE1 > livePeakE1) ? prE1 : (avg90E1 || prE1);
      const isChasingPr = (targetBenchmark === prE1 && livePeakE1 >= avg90E1);
      const load = Number(nextSetLoad) || 0;
      const rpe = roundRpe(nextSetRpe || 8.5);

      let repsNeeded = null;
      if (load > 0 && targetBenchmark > 0) {
        for (let r = 1; r <= 20; r++) {
          const est = Math.round(load / (getPct(r, rpe) / 100));
          if (est > targetBenchmark) {
            repsNeeded = r;
            break;
          }
        }
      }

      const deltaVs90 = (livePeakE1 > 0 && avg90E1 > 0) ? (livePeakE1 - avg90E1) : null;
      let cue = '';
      if (deltaVs90 !== null && deltaVs90 > 0) {
        cue = `Ahead of 90D Avg (+${deltaVs90} lbs)` + (repsNeeded && isChasingPr ? ` • PR: ${load}x${repsNeeded}r @${rpe.toFixed(1)}` : '');
      } else if (repsNeeded) {
        cue = `Beat ${isChasingPr ? 'PR' : '90D Avg'} (${targetBenchmark} lbs): ${load}x${repsNeeded}r @${rpe.toFixed(1)}`;
      } else {
        cue = `90D Avg: ${avg90E1 || '—'} lbs • PR: ${prE1 || '—'} lbs`;
      }

      return { avg90E1, prE1, deltaVs90, repsNeeded, cue };
    }

    window.apexCore.computePersonalSfrLeaderboard = computePersonalSfrLeaderboard;
    window.apexCore.computeLiftTimeToPeak = computeLiftTimeToPeak;
    window.apexCore.getCalorieAwareVolumeMultiplier = getCalorieAwareVolumeMultiplier;
    function computeAcwrMetrics(refDate = new Date()) {
      const nowMs = refDate instanceof Date ? refDate.getTime() : Date.now();
      const dayMs = 86400000;
      let acute7 = 0;
      let total28 = 0;
      let sessions28 = 0;

      Object.keys(state.dayLogs || {}).forEach(dKey => {
        const wk = state.dayLogs[dKey]?.workout;
        if (!wk || !wk.done) return;
        const parts = dKey.split('-').map(Number);
        if (parts.length < 3) return;
        const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
        const ageDays = (nowMs - ep) / dayMs;
        if (ageDays < 0 || ageDays > 28) return;
        const au = Math.round((Number(wk.dur) || 45) * roundRpe(wk.srpe || 7.5));
        total28 += au;
        sessions28 += 1;
        if (ageDays <= 7) acute7 += au;
      });

      const chronicWeeklyAvg = Math.round(total28 / 4);
      const ready = sessions28 >= 4 && chronicWeeklyAvg > 0;
      const ratio = ready ? Math.round((acute7 / chronicWeeklyAvg) * 100) / 100 : null;

      let status = 'Calibrating';
      let badge = 'bg-slate-700/40 text-slate-300 border-slate-600';
      if (ready) {
        if (ratio > 1.35) {
          status = 'Spike Risk (>1.35x)';
          badge = 'bg-rose-500/20 text-rose-300 border-rose-500/60';
        } else if (ratio < 0.80) {
          status = 'Under-Loaded (<0.80x)';
          badge = 'bg-amber-500/20 text-amber-300 border-amber-500/50';
        } else {
          status = 'Optimal Zone';
          badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60';
        }
      }
      return { ready, acute7, chronicWeeklyAvg, ratio, status, badge, sessions28 };
    }

    function computeIntensityAndNormalizedVolume(cutoffEpoch = 0) {
      const brackets = { '<60%': 0, '60-70%': 0, '70-80%': 0, '80-90%': 0, '90%+': 0 };
      let totalNL = 0;
      let weightedIntensitySum = 0;

      Object.keys(state.dayLogs || {}).forEach(dKey => {
        const parts = dKey.split('-').map(Number);
        if (parts.length < 3) return;
        const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
        if (ep < cutoffEpoch) return;

        const wk = state.dayLogs[dKey]?.workout;
        if (!wk || !wk.done || !Array.isArray(wk.exercises)) return;

        wk.exercises.forEach(exObj => {
          if (!exObj || !exObj.exercise) return;
          const doneSets = (exObj.sets || []).filter(s => s && s.done && Number(s.actualWeight) > 0 && Number(s.actualReps) > 0);
          if (!doneSets.length) return;

          const cleanMods = window.apexCore?.sanitizeModifiers ? window.apexCore.sanitizeModifiers(exObj.modifiers || []) : (exObj.modifiers || []);
          const vKey = window.apexCore?.getVariantKey ? window.apexCore.getVariantKey(exObj.exercise, cleanMods) : exObj.exercise;
          let refE1 = Number(state.e1rms?.[vKey] || state.e1rms?.[exObj.exercise] || 0);
          doneSets.forEach(s => {
            const est = Math.round(Number(s.actualWeight) / (getPct(s.actualReps, s.actualRpe || 8.0) / 100));
            if (est > refE1) refE1 = est;
          });
          if (refE1 <= 0) return;

          doneSets.forEach(s => {
            const reps = Number(s.actualReps) || 0;
            const pct = Math.min(105, Math.max(20, (Number(s.actualWeight) / refE1) * 100));
            totalNL += reps;
            weightedIntensitySum += (pct * reps);
            if (pct < 60) brackets['<60%'] += reps;
            else if (pct < 70) brackets['60-70%'] += reps;
            else if (pct < 80) brackets['70-80%'] += reps;
            else if (pct < 90) brackets['80-90%'] += reps;
            else brackets['90%+'] += reps;
          });
        });
      });

      const avgIntensityPct = totalNL > 0 ? Math.round((weightedIntensitySum / totalNL) * 10) / 10 : 0;
      const normalizedVolume = Math.round(totalNL * (avgIntensityPct / 100));
      return { totalNL, avgIntensityPct, normalizedVolume, brackets };
    }

    function computeBlockMomentumSignal() {
      const cutoff28 = Date.now() - (28 * 86400000);
      const liftSeries = {};

      Object.keys(state.dayLogs || {}).sort().forEach(dKey => {
        const parts = dKey.split('-').map(Number);
        if (parts.length < 3) return;
        const ep = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
        if (ep < cutoff28) return;

        const wk = state.dayLogs[dKey]?.workout;
        if (!wk || !wk.done || wk.isDeload || wk.isRecovery || wk.phase === 'Deload' || !Array.isArray(wk.exercises)) return;

        wk.exercises.forEach(exObj => {
          if (!exObj || !exObj.exercise) return;
          const doneSets = (exObj.sets || []).filter(s => s && s.done && Number(s.actualWeight) > 0 && Number(s.actualReps) > 0);
          if (!doneSets.length) return;
          const cleanMods = window.apexCore?.sanitizeModifiers ? window.apexCore.sanitizeModifiers(exObj.modifiers || []) : (exObj.modifiers || []);
          const vKey = window.apexCore?.getVariantKey ? window.apexCore.getVariantKey(exObj.exercise, cleanMods) : exObj.exercise;

          let topE1 = 0;
          doneSets.forEach(s => {
            const c = Math.round(Number(s.actualWeight) / (getPct(s.actualReps, s.actualRpe || 8.0) / 100));
            if (c > topE1) topE1 = c;
          });
          if (topE1 <= 0) return;
          if (!liftSeries[vKey]) liftSeries[vKey] = [];
          liftSeries[vKey].push({ date: dKey, e1: topE1 });
        });
      });

      const up = [];
      const holding = [];
      const stalled = [];

      Object.entries(liftSeries).forEach(([vKey, pts]) => {
        if (pts.length < 2) return;
        const latest = pts[pts.length - 1].e1;
        const priorPts = pts.slice(Math.max(0, pts.length - 3), pts.length - 1);
        const priorAvg = priorPts.reduce((s, p) => s + p.e1, 0) / priorPts.length;
        const pctDelta = priorAvg > 0 ? ((latest - priorAvg) / priorAvg) * 100 : 0;

        if (pctDelta >= 1.0) up.push({ variant: vKey, deltaPct: Math.round(pctDelta * 10) / 10 });
        else if (pctDelta <= -1.0) stalled.push({ variant: vKey, deltaPct: Math.round(pctDelta * 10) / 10 });
        else holding.push({ variant: vKey, deltaPct: Math.round(pctDelta * 10) / 10 });
      });

      const tracked = up.length + holding.length + stalled.length;
      let verdict = 'Gathering 2-3 Week Baseline';
      let detail = 'Log at least 2 non-deload exposures per lift to evaluate block momentum.';
      let badge = 'bg-slate-700/40 text-slate-300 border-slate-600';

      if (tracked >= 2) {
        if (stalled.length >= 3 || (stalled.length >= 2 && stalled.length >= up.length)) {
          verdict = 'Consider Transition / Deload';
          detail = `${stalled.length} active lifts trending down over the last 2–4 weeks. Good window to deload or pivot exercises.`;
          badge = 'bg-rose-500/20 text-rose-300 border-rose-500/60';
        } else if (up.length >= Math.max(2, Math.ceil(tracked * 0.5))) {
          verdict = 'Extend Block — Gains Rolling';
          detail = `${up.length} of ${tracked} tracked lifts are still climbing. No need to short-circuit this block early.`;
          badge = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/60';
        } else {
          verdict = 'Steady Accumulation';
          detail = `${up.length} climbing, ${holding.length} holding, ${stalled.length} dipping. Stay the course and monitor next week.`;
          badge = 'bg-blue-500/20 text-blue-300 border-blue-500/50';
        }
      }

      return { tracked, up, holding, stalled, verdict, detail, badge };
    }


    Object.assign(window.apexCore, {
      getPrimaryMuscleForEx,
      getMovementSorenessDomain,
      resolveAdaptiveDupForMovement,
      computePersonalSfrLeaderboard,
      computeLiftTimeToPeak,
      getCalorieAwareVolumeMultiplier,
      getGhostPacerForLift,
      computeAcwrMetrics,
      computeIntensityAndNormalizedVolume,
      computeBlockMomentumSignal
    });
  } catch (err) {
    console.error("APEX Engine Part 2B Analytics initialization error:", err);
  }
})();
