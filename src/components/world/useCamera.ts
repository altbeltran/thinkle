import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { cancelAnimation, clamp, Easing, useSharedValue, withDecay, withTiming } from 'react-native-reanimated';

import { MAP, START_VIEW, VIEW_WIDTH, type Spot } from '@/world/map';

export interface CameraView {
  width: number;
  /** The part of the screen between the top row and the buttons at the bottom. */
  top: number;
  bottom: number;
}

/** Lets the back islands slide a little further down, clear of the top row. */
const HEADROOM = 48;

/** How far the map can slide one way. When all of it fits, it stays in the middle. */
function range(size: number, from: number, to: number): [number, number] {
  const room = to - from;
  return size <= room ? [from + (room - size) / 2, from + (room - size) / 2] : [to - size, from];
}

/**
 * Moves the village map. Dragging runs entirely on the UI thread: React draws the map once and
 * never again while it slides.
 */
export function useCamera({ width, top, bottom }: CameraView, reduceMotion: boolean) {
  const scale = Math.min(Math.max(width / VIEW_WIDTH, 0.68), 1.25);
  const [minX, maxX] = range(MAP.width * scale, 0, width);
  const [minY, maxY] = range(MAP.height * scale, top + HEADROOM, bottom);
  const lookAt = (spot: Spot) => ({
    x: Math.min(Math.max(width / 2 - spot.x * scale, minX), maxX),
    y: Math.min(Math.max((top + bottom) / 2 - spot.y * scale, minY), maxY),
  });

  const start = lookAt(START_VIEW);
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  /** Set while a finger slides the map, so letting go over a building doesn't open it. */
  const dragged = useSharedValue(false);

  // A different screen size (a tablet turning, a resized window) starts from the home view again.
  const { x: startX, y: startY } = start;
  useEffect(() => {
    x.set(startX);
    y.set(startY);
  }, [startX, startY, x, y]);

  const gesture = usePanGesture({
    minDistance: 8,
    onBegin: () => {
      'worklet';
      dragged.set(false);
      cancelAnimation(x);
      cancelAnimation(y);
    },
    onActivate: () => {
      'worklet';
      dragged.set(true);
    },
    onUpdate: (e) => {
      'worklet';
      x.set(clamp(x.get() + e.changeX, minX, maxX));
      y.set(clamp(y.get() + e.changeY, minY, maxY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (reduceMotion) return;
      x.set(withDecay({ velocity: e.velocityX, clamp: [minX, maxX] }));
      y.set(withDecay({ velocity: e.velocityY, clamp: [minY, maxY] }));
    },
  });

  const goTo = (spot: Spot) => {
    const to = lookAt(spot);
    const move = { duration: 700, easing: Easing.inOut(Easing.cubic) };
    x.set(reduceMotion ? to.x : withTiming(to.x, move));
    y.set(reduceMotion ? to.y : withTiming(to.y, move));
  };

  return { x, y, scale, dragged, gesture, goTo };
}

export type Camera = ReturnType<typeof useCamera>;
