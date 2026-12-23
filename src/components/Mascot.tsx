import { useEffect, useId } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';

import { useReduceMotion } from '@/hooks/useMotion';
import { Sparkle } from './ui/Backdrop';

export type MascotMood = 'happy' | 'excited' | 'encouraging' | 'curious';

const BODY = '#FFB8CB';
const OUTLINE = '#E0718F';
const FOLD = '#EE8FAB';
const INK = '#303047';
const BLUSH = '#FF809F';
const SHOE = '#A78BFA';
const SHOE_DEEP = '#7C5CE0';

/** Builds a bumpy, cloud-like brain silhouette. */
function brainPath(cx: number, cy: number, rx: number, ry: number, bumps: number, bulge: number): string {
  const step = (Math.PI * 2) / bumps;
  const point = (a: number, k = 1) => [cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)];
  const start = point(-Math.PI / 2);
  let d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  for (let i = 0; i < bumps; i++) {
    const a1 = -Math.PI / 2 + (i + 1) * step;
    const am = -Math.PI / 2 + (i + 0.5) * step;
    const c = point(am, bulge);
    const p = point(a1);
    d += ` Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }
  return `${d} Z`;
}

const BRAIN = brainPath(100, 92, 70, 56, 12, 1.24);

const LABELS: Record<MascotMood, string> = {
  happy: 'Mo the brain mascot, smiling',
  excited: 'Mo the brain mascot, cheering with arms up',
  encouraging: 'Mo the brain mascot, winking and giving a thumbs up',
  curious: 'Mo the brain mascot, looking curious',
};

export interface MascotProps {
  mood?: MascotMood;
  size?: number;
  /** Gentle idle bounce; automatically disabled for reduced motion. */
  animated?: boolean;
  /** Makes Mo tappable: he hops and squishes, then this runs. */
  onPress?: () => void;
}

/** Mo's drawing has more empty space around it than a monster badge; multiply by this to look the same size. */
export const MO_MATCH_MONSTER = 1.08;

export function Mascot({ mood = 'happy', size = 140, animated = true, onPress }: MascotProps) {
  const reduceMotion = useReduceMotion();
  const bob = useSharedValue(0);
  const jump = useSharedValue(0);
  const squash = useSharedValue(0);

  useEffect(() => {
    if (!animated || reduceMotion) {
      cancelAnimation(bob);
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
    );
    return () => cancelAnimation(bob);
  }, [animated, reduceMotion, bob]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value + jump.value }, { scaleX: 1 + squash.value }, { scaleY: 1 - squash.value }],
  }));

  const boop = () => {
    if (!reduceMotion) {
      // Squat, spring up, land with a little wobble.
      squash.value = withSequence(
        withTiming(0.14, { duration: 90 }),
        withTiming(-0.1, { duration: 150 }),
        withSpring(0, { damping: 5, stiffness: 300 }),
      );
      jump.value = withSequence(
        withTiming(0, { duration: 90 }),
        withTiming(-size * 0.2, { duration: 170, easing: Easing.out(Easing.quad) }),
        withSpring(0, { damping: 7, stiffness: 260 }),
      );
    }
    onPress?.();
  };
  const clipId = `mo${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <Pressable
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={LABELS[mood]}
      accessibilityHint={onPress ? 'Tap Mo to say hi' : undefined}
      onPress={boop}
      hitSlop={8}
      style={{ width: size, height: size }}>
      <Animated.View style={[{ width: size, height: size }, style]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          {/* ground shadow */}
          <Ellipse cx={100} cy={186} rx={46} ry={7} fill="#303047" opacity={0.08} />
          {/* legs + feet */}
          <Path d="M82 150 L80 172" stroke={OUTLINE} strokeWidth={7} strokeLinecap="round" />
          <Path d="M118 150 L120 172" stroke={OUTLINE} strokeWidth={7} strokeLinecap="round" />
          {/* little lavender sneakers */}
          <Path
            d="M64 178 Q64 166 78 166 Q90 166 90 176 Q90 180 86 180 L68 180 Q64 180 64 178 Z"
            fill={SHOE}
            stroke={SHOE_DEEP}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path
            d={`M136 178 Q136 166 122 166 Q110 166 110 176 Q110 180 114 180 L132 180 Q136 180 136 178 Z`}
            fill={SHOE}
            stroke={SHOE_DEEP}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Path d="M66 176 L88 176 M134 176 L112 176" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
          <Arms mood={mood} />
          {/* body */}
          <Defs>
            <ClipPath id={clipId}>
              <Path d={BRAIN} />
            </ClipPath>
          </Defs>
          <Path d={BRAIN} fill={BODY} />
          {/* soft shading: darker underside, lighter top */}
          <G clipPath={`url(#${clipId})`}>
            <Ellipse cx={100} cy={160} rx={96} ry={38} fill={OUTLINE} opacity={0.18} />
            <Ellipse cx={86} cy={44} rx={52} ry={22} fill="#FFFFFF" opacity={0.22} />
          </G>
          <Path d={BRAIN} fill="none" stroke={OUTLINE} strokeWidth={4.5} strokeLinejoin="round" />
          {/* centre fold and folds */}
          <Path
            d="M100 40 Q93 52 101 62 Q108 72 100 82"
            stroke={FOLD}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M52 70 Q62 62 70 70" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Path d="M130 66 Q140 58 150 68" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Path d="M66 50 Q74 46 80 52" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Path d="M122 50 Q128 44 136 48" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Path d="M146 100 Q156 104 158 114" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <Path d="M44 104 Q42 114 50 120" stroke={FOLD} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          {/* highlight */}
          <Path
            d="M58 58 Q66 44 84 40"
            stroke="#FFFFFF"
            strokeWidth={5}
            opacity={0.6}
            fill="none"
            strokeLinecap="round"
          />
          <Face mood={mood} />
          {mood === 'excited' ? (
            <G>
              <Sparkle x={24} y={40} size={10} color="#FCD34D" />
              <Sparkle x={178} y={34} size={8} color="#A78BFA" />
              <Sparkle x={184} y={86} size={6} color="#60A5FA" />
            </G>
          ) : null}
          {mood === 'curious' ? (
            <Path
              d="M168 34 Q168 22 178 22 Q188 22 188 32 Q188 40 179 43 L179 50 M179 58 L179 59"
              stroke="#A78BFA"
              strokeWidth={4.5}
              fill="none"
              strokeLinecap="round"
            />
          ) : null}
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

function Eye({ x, y, look = 0 }: { x: number; y: number; look?: number }) {
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={13} ry={15} fill="#FFFFFF" />
      <Circle cx={x + look} cy={y + 2} r={8.5} fill={INK} />
      <Circle cx={x + look + 3} cy={y - 2} r={3.2} fill="#FFFFFF" />
      <Circle cx={x + look - 3} cy={y + 6} r={1.6} fill="#FFFFFF" />
    </G>
  );
}

function Face({ mood }: { mood: MascotMood }) {
  return (
    <G>
      <Circle cx={62} cy={118} r={9} fill={BLUSH} opacity={0.45} />
      <Circle cx={138} cy={118} r={9} fill={BLUSH} opacity={0.45} />
      <Brows mood={mood} />
      {mood === 'encouraging' ? (
        <Path d="M68 102 Q78 92 88 102" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
      ) : (
        <Eye x={78} y={100} look={mood === 'curious' ? 3 : 0} />
      )}
      <Eye x={122} y={100} look={mood === 'curious' ? 3 : 0} />
      {mood === 'curious' ? (
        <>
          <Path d="M110 78 Q122 70 134 76" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
          <Circle cx={100} cy={126} r={5} fill={INK} />
        </>
      ) : mood === 'excited' ? (
        <>
          <Path d="M84 118 Q100 142 116 118 Z" fill={INK} />
          <Path d="M92 128 Q100 136 108 128 Q100 124 92 128 Z" fill="#FF7A93" />
        </>
      ) : (
        <Path d="M86 120 Q100 134 114 120" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
      )}
    </G>
  );
}

/** Small eyebrows carry most of Mo's expression. */
function Brows({ mood }: { mood: MascotMood }) {
  const brow = { stroke: INK, strokeWidth: 4, fill: 'none', strokeLinecap: 'round' as const };
  switch (mood) {
    case 'excited':
      return (
        <G>
          <Path d="M66 76 Q76 68 86 74" {...brow} />
          <Path d="M114 74 Q124 68 134 76" {...brow} />
        </G>
      );
    case 'encouraging':
      return (
        <G>
          <Path d="M68 86 Q78 82 88 86" {...brow} />
          <Path d="M112 78 Q122 72 132 78" {...brow} />
        </G>
      );
    case 'curious':
      // the right brow is drawn by Face (raised and quizzical)
      return <Path d="M68 82 Q78 80 88 82" {...brow} />;
    default:
      return (
        <G>
          <Path d="M68 80 Q78 74 88 79" {...brow} />
          <Path d="M112 79 Q122 74 132 80" {...brow} />
        </G>
      );
  }
}

function Arms({ mood }: { mood: MascotMood }) {
  const arm = { stroke: OUTLINE, strokeWidth: 7, fill: 'none', strokeLinecap: 'round' as const };
  switch (mood) {
    case 'excited':
      return (
        <G>
          <Path d="M42 100 Q22 80 26 56" {...arm} />
          <Circle cx={26} cy={52} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
          <Path d="M158 100 Q178 80 174 56" {...arm} />
          <Circle cx={174} cy={52} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
        </G>
      );
    case 'encouraging':
      return (
        <G>
          <Path d="M42 112 Q26 124 30 140" {...arm} />
          <Circle cx={31} cy={143} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
          <Path d="M158 104 Q178 100 180 80" {...arm} />
          <Circle cx={180} cy={76} r={9} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
          <Path d="M180 67 L180 58" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
        </G>
      );
    case 'curious':
      return (
        <G>
          <Path d="M42 112 Q26 124 30 140" {...arm} />
          <Circle cx={31} cy={143} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
          <Path d="M156 118 Q170 132 150 140" {...arm} />
          <Circle cx={146} cy={140} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
        </G>
      );
    default:
      return (
        <G>
          <Path d="M42 112 Q24 120 28 138" {...arm} />
          <Circle cx={29} cy={141} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
          <Path d="M158 112 Q176 120 172 138" {...arm} />
          <Circle cx={171} cy={141} r={8} fill={BODY} stroke={OUTLINE} strokeWidth={4} />
        </G>
      );
  }
}
