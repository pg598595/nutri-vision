import { create } from 'zustand';

export const useStore = create((set) => ({
  user: null,         // e.g. { uid, email }
  profile: null,      // e.g. { age, weight, goal, activityLevel, targetCalories, targetProtein }
  dailyLog: {
    caloriesConsumed: 0,
    proteinConsumed: 0,
    carbsConsumed: 0,
    fatsConsumed: 0,
    meals: []         // array of { imageUri, calories, protein, carbs, fats, name, timestamp }
  },

  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),

  addMeal: (meal) => set((state) => ({
    dailyLog: {
      ...state.dailyLog,
      caloriesConsumed: state.dailyLog.caloriesConsumed + meal.calories,
      proteinConsumed: state.dailyLog.proteinConsumed + meal.protein,
      carbsConsumed: state.dailyLog.carbsConsumed + meal.carbs,
      fatsConsumed: state.dailyLog.fatsConsumed + meal.fats,
      meals: [...state.dailyLog.meals, meal]
    }
  })),

  resetDailyLog: () => set({
    dailyLog: {
      caloriesConsumed: 0,
      proteinConsumed: 0,
      carbsConsumed: 0,
      fatsConsumed: 0,
      meals: []
    }
  })
}));
