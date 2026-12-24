import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { saveWorkout, type MyWorkout } from '@/progression/myWorkouts';

interface WorkoutsStore {
  workouts: MyWorkout[];
  save: (w: MyWorkout) => void;
  remove: (id: string) => void;
}

export const useWorkouts = create<WorkoutsStore>()(
  persist(
    (set) => ({
      workouts: [],
      save: (w) => set((s) => ({ workouts: saveWorkout(s.workouts, w) })),
      remove: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
    }),
    {
      name: 'thinkle.workouts',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ workouts: s.workouts }),
    },
  ),
);

/** The workout being played right now. Not saved: leaving part-way simply ends it. */
interface RunStore {
  run: { workout: MyWorkout; index: number } | null;
  start: (workout: MyWorkout) => void;
  advance: () => void;
  stop: () => void;
}

export const useWorkoutRun = create<RunStore>()((set) => ({
  run: null,
  start: (workout) => set({ run: { workout, index: 0 } }),
  advance: () => set((s) => (s.run ? { run: { ...s.run, index: s.run.index + 1 } } : s)),
  stop: () => set({ run: null }),
}));
