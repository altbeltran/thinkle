import { useDuel } from '@/store/duel';
import { useHistory } from '@/store/history';
import { pickProfile, useProgress } from '@/store/progress';
import { useStory } from '@/store/story';
import { useWardrobe } from '@/store/wardrobe';
import { useWorkouts } from '@/store/workouts';
import { useWorld } from '@/store/world';
import { startingWallet } from '@/world/rewards';
import { emptyVillage, pickVillage } from '@/world/village';
import type { BackupData } from './backup';

/** Everything that belongs in a backup. Settings and Plus are left out on purpose. */
export function collect(): BackupData {
  const progress = pickProfile(useProgress.getState());
  const { stars, seenIntro } = useStory.getState();
  const { wins, losses, draws } = useDuel.getState();
  const { rounds } = useHistory.getState();
  return {
    progress,
    story: { stars, seenIntro },
    duel: { wins, losses, draws },
    outfit: useWardrobe.getState().outfit,
    workouts: useWorkouts.getState().workouts,
    village: pickVillage(useWorld.getState()),
    // Someone who hasn't played since updating still has only the short history.
    rounds: rounds.length > 0 ? rounds : progress.history,
  };
}

export function restore(data: BackupData) {
  useProgress.setState(data.progress);
  useStory.setState(data.story);
  useDuel.setState(data.duel);
  useWardrobe.setState({ outfit: data.outfit, chosen: true });
  useWorkouts.setState({ workouts: data.workouts });
  useHistory.setState({ rounds: data.rounds });
  if (data.village) {
    useWorld.setState({ ...data.village, founded: true });
  } else if (useWorld.getState().castle === 1) {
    // A backup from before the village: start it from the games in the backup. One already being built is kept.
    useWorld.setState({ ...emptyVillage(), founded: true, wallet: startingWallet(data.progress.stats) });
  }
}
