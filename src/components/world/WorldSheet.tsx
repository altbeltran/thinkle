import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { Sheet } from '@/components/ui/Sheet';
import type { GameId } from '@/games/types';
import { useWorld } from '@/store/world';
import type { BuildingId } from '@/world/buildings';
import type { ResourceId } from '@/world/resources';
import type { UpgradeId } from '@/world/upgrades';
import { pickVillage } from '@/world/village';
import type { DecorationId } from '@/world/workshop';
import { CastlePanel, UpgradePanel } from './panels/BuildPanels';
import { FogPanel, ResourcePanel } from './panels/InfoPanels';
import { LabPanel, type LabPanelProps } from './panels/LabPanel';
import { MarketPanel } from './panels/MarketPanel';
import { QuestPanel, type QuestPanelProps } from './panels/QuestPanel';
import { WorkshopPanel, type WorkshopPanelProps } from './panels/WorkshopPanel';

export type SheetTopic =
  | { kind: 'castle' }
  | { kind: 'upgrade'; id: UpgradeId }
  | { kind: 'workshop'; id?: DecorationId }
  | { kind: 'market' }
  | { kind: 'lab' }
  | { kind: 'quests' }
  | { kind: 'resource'; id: ResourceId }
  | { kind: 'fog'; id: BuildingId };

export interface WorldSheetProps
  extends
    Pick<QuestPanelProps, 'onCollect' | 'onSwapQuest' | 'onGo'>,
    Pick<WorkshopPanelProps, 'onMake' | 'onPlace' | 'onPutAway'>,
    Pick<LabPanelProps, 'onStudy' | 'playerLevel'> {
  open: boolean;
  topic: SheetTopic;
  onTopic: (topic: SheetTopic) => void;
  onBuild: () => void;
  onUpgrade: (id: UpgradeId) => void;
  onSwap: (from: ResourceId, to: ResourceId, get: number) => boolean;
  onGames: () => void;
  onPlay: (game: GameId) => void;
  onClose: () => void;
}

/** A closer look at something in the village, in a panel over the map. */
export function WorldSheet({ open, topic, onClose, ...on }: WorldSheetProps) {
  const now = useWorld(useShallow(pickVillage));
  // While the panel closes it keeps showing what it showed, so it doesn't jump to the next level.
  const [village, setVillage] = useState(now);
  if (open && village !== now) setVillage(now);
  const { onTopic } = on;
  const base = { village: open ? now : village, onTopic };

  return (
    <Sheet visible={open} onClose={onClose}>
      {topic.kind === 'castle' ? <CastlePanel {...base} onBuild={on.onBuild} /> : null}
      {topic.kind === 'upgrade' ? (
        <UpgradePanel {...base} id={topic.id} onUpgrade={on.onUpgrade} onGames={on.onGames} />
      ) : null}
      {topic.kind === 'workshop' ? (
        <WorkshopPanel {...base} first={topic.id} onMake={on.onMake} onPlace={on.onPlace} onPutAway={on.onPutAway} />
      ) : null}
      {topic.kind === 'market' ? <MarketPanel village={base.village} onSwap={on.onSwap} /> : null}
      {topic.kind === 'lab' ? <LabPanel {...base} playerLevel={on.playerLevel} onStudy={on.onStudy} /> : null}
      {topic.kind === 'quests' ? (
        <QuestPanel village={base.village} onCollect={on.onCollect} onSwapQuest={on.onSwapQuest} onGo={on.onGo} />
      ) : null}
      {topic.kind === 'resource' ? <ResourcePanel village={base.village} id={topic.id} onPlay={on.onPlay} /> : null}
      {topic.kind === 'fog' ? <FogPanel id={topic.id} onCastle={() => onTopic({ kind: 'castle' })} /> : null}
    </Sheet>
  );
}
