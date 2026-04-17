/**
 * useStore.js — Calorix local database (Zustand + AsyncStorage persist)
 *
 * Schema
 * ──────
 * profile          { name, age, gender, weight, height, goal, targetKg,
 *                    timelineWeeks, activityLevel, targetCalories, targetProtein }
 * streak           number   — consecutive days a meal was logged
 * lastLogDate      'YYYY-MM-DD' | null
 * dailyLog         DayLog   — today's live meal log (resets at midnight)
 * dailyHistory     DayLog[] — archived past days, newest first (max 180 days)
 * lastMotivationDate 'YYYY-MM-DD' | null
 *
 * DayLog { date, caloriesConsumed, proteinConsumed, carbsConsumed, fatsConsumed, meals[] }
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Date helpers ─────────────────────────────────────────────────────────────
const todayStr = () => new Date().toISOString().split('T')[0];

const dateStr = (d) => d.toISOString().split('T')[0];

const daysBetween = (isoA, isoB) => {
  const msA = new Date(isoA).getTime();
  const msB = new Date(isoB).getTime();
  return Math.round(Math.abs(msA - msB) / 86400000);
};

const emptyLog = (date) => ({
  date,
  caloriesConsumed: 0,
  proteinConsumed:  0,
  carbsConsumed:    0,
  fatsConsumed:     0,
  meals: [],
});

/**
 * Build the list of missing days (with empty logs) between `fromDate` (exclusive)
 * and `toDate` (exclusive). Used to backfill gaps in history.
 */
const buildGapLogs = (fromDateStr, toDateStr) => {
  const logs = [];
  const from = new Date(fromDateStr);
  const to   = new Date(toDateStr);
  const cursor = new Date(from);
  cursor.setDate(cursor.getDate() + 1);
  while (cursor < to) {
    logs.push(emptyLog(dateStr(cursor)));
    cursor.setDate(cursor.getDate() + 1);
  }
  return logs;
};

// ─── Store ────────────────────────────────────────────────────────────────────
const INITIAL_STATE = {
  profile:             null,
  streak:              0,
  lastLogDate:         null,
  dailyLog:            emptyLog(todayStr()),
  dailyHistory:        [],   // newest first, max 180 entries
  lastMotivationDate:  null,
};

export const useStore = create(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,

      // ── Profile ────────────────────────────────────────────────────────────
      setProfile: (profile) => set({ profile }),

      /**
       * Wipe all user data (called from Profile → Reset).
       * Preserves nothing — user must go through onboarding again.
       */
      resetAll: () => set({ ...INITIAL_STATE, dailyLog: emptyLog(todayStr()) }),

      // ── Daily motivation ───────────────────────────────────────────────────
      markMotivationShown: () => set({ lastMotivationDate: todayStr() }),

      // ─────────────────────────────────────────────────────────────────────
      // checkDayRollover
      //
      // Call on every app foreground / launch.
      // Handles:
      //  • Archiving the previous day's log to history
      //  • Backfilling empty logs for any days the app wasn't opened
      //  • Resetting the live daily log to today
      //  • Breaking the streak when more than 1 day has passed without logging
      // ─────────────────────────────────────────────────────────────────────
      checkDayRollover: () => {
        const { dailyLog, lastLogDate, streak, dailyHistory } = get();
        const today = todayStr();

        // Already up to date
        if (dailyLog.date === today) {
          // Still check streak breakage (e.g. midnight passed while app was open)
          if (lastLogDate && daysBetween(lastLogDate, today) > 1 && streak > 0) {
            set({ streak: 0 });
          }
          return;
        }

        // ── Archive outgoing day + fill gaps ──────────────────────────────
        const outgoingDate = dailyLog.date;
        let newHistory = [...dailyHistory];

        if (outgoingDate && outgoingDate !== today) {
          // Only archive if meals were actually logged that day
          if (dailyLog.meals.length > 0) {
            newHistory = [
              dailyLog,
              ...newHistory.filter(h => h.date !== outgoingDate),
            ];
          }

          // Backfill any days skipped between outgoing and today
          const gapLogs = buildGapLogs(outgoingDate, today);
          // Don't overwrite existing real entries when backfilling
          gapLogs.forEach(gLog => {
            if (!newHistory.find(h => h.date === gLog.date)) {
              newHistory.push(gLog);
            }
          });

          // Sort newest-first and cap at 180 days
          newHistory = newHistory
            .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
            .slice(0, 180);
        }

        // ── Streak management ─────────────────────────────────────────────
        let newStreak = streak;
        if (lastLogDate && daysBetween(lastLogDate, today) > 1) {
          newStreak = 0; // missed at least one day → break streak
        }

        set({
          dailyLog:     emptyLog(today),
          dailyHistory: newHistory,
          streak:       newStreak,
        });
      },

      // ─────────────────────────────────────────────────────────────────────
      // addMeal
      //
      // Logs a meal for today, updates calorie totals, and advances the streak.
      // ─────────────────────────────────────────────────────────────────────
      addMeal: (meal) => set((state) => {
        const today = todayStr();

        // Ensure streak logic
        const lastLog  = state.lastLogDate;
        let newStreak  = state.streak;
        if (lastLog !== today) {
          const gap = lastLog ? daysBetween(lastLog, today) : 9999;
          newStreak = (gap === 1) ? state.streak + 1 : 1;
        }

        // Make sure the live log is for today
        const baseLog = state.dailyLog.date === today
          ? state.dailyLog
          : emptyLog(today);

        const updatedLog = {
          ...baseLog,
          caloriesConsumed: baseLog.caloriesConsumed + (Number(meal.calories) || 0),
          proteinConsumed:  baseLog.proteinConsumed  + (Number(meal.protein)  || 0),
          carbsConsumed:    baseLog.carbsConsumed    + (Number(meal.carbs)    || 0),
          fatsConsumed:     baseLog.fatsConsumed     + (Number(meal.fats)     || 0),
          meals:            [...baseLog.meals, meal],
        };

        // Also keep dailyHistory up to date with today's live totals
        // (so Progress screen always sees current day's data)
        const historyWithoutToday = state.dailyHistory.filter(h => h.date !== today);
        const liveHistoryEntry = { ...updatedLog }; // snapshot without meals array to save space
        const newHistory = [liveHistoryEntry, ...historyWithoutToday].slice(0, 180);

        return {
          streak:       newStreak,
          lastLogDate:  today,
          dailyLog:     updatedLog,
          dailyHistory: newHistory,
        };
      }),

      // ─────────────────────────────────────────────────────────────────────
      // deleteMeal
      //
      // Remove a meal by index from today's log and recalculate totals.
      // ─────────────────────────────────────────────────────────────────────
      deleteMeal: (index) => set((state) => {
        const today = todayStr();
        const log = state.dailyLog.date === today ? state.dailyLog : emptyLog(today);
        const meals = log.meals.filter((_, i) => i !== index);

        const updatedLog = {
          ...log,
          meals,
          caloriesConsumed: meals.reduce((s, m) => s + (Number(m.calories) || 0), 0),
          proteinConsumed:  meals.reduce((s, m) => s + (Number(m.protein)  || 0), 0),
          carbsConsumed:    meals.reduce((s, m) => s + (Number(m.carbs)    || 0), 0),
          fatsConsumed:     meals.reduce((s, m) => s + (Number(m.fats)     || 0), 0),
        };

        const newHistory = [
          updatedLog,
          ...state.dailyHistory.filter(h => h.date !== today),
        ].slice(0, 180);

        return { dailyLog: updatedLog, dailyHistory: newHistory };
      }),

      // ─────────────────────────────────────────────────────────────────────
      // updateDailyProgress
      //
      // Sync today's live dailyLog snapshot into dailyHistory.
      // Call this periodically (on app foreground) to keep Progress up to date.
      // ─────────────────────────────────────────────────────────────────────
      updateDailyProgress: () => set((state) => {
        const today = todayStr();
        if (state.dailyLog.date !== today) return state;
        const newHistory = [
          { ...state.dailyLog },
          ...state.dailyHistory.filter(h => h.date !== today),
        ].slice(0, 180);
        return { dailyHistory: newHistory };
      }),
    }),
    {
      name:    'calorix-storage-v2',   // v2 key → fresh start, no corrupt old data
      storage: createJSONStorage(() => AsyncStorage),
      // Omit heavy transient data from serialisation if needed in future
      // partialize: (s) => ({ ...s })
    }
  )
);
