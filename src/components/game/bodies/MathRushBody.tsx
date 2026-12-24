import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { generateMarketRound } from '@/games/logic/market';
import {
  GAP,
  generateMathRushRound,
  mathRushBonus,
  pairId,
  type MathRushPrompt,
  type SprintVariant,
} from '@/games/logic/math';
import { useReduceMotion } from '@/hooks/useMotion';
import { playSound } from '@/lib/feedback';
import { fonts, maxContentWidth, palette, radius } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { OptionGrid, Prompt, Round, Stage, useStageHeight } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds, type OptionState } from '../useChoiceRounds';

const ASK: Record<SprintVariant, string> = {
  solve: 'Solve it!',
  missing: 'Which number is missing?',
  sign: 'Which sign is missing?',
  make: '',
};

/** How big the numbers on the board can be: on one row if that is easy to read, else on two. */
function boardFont(line: string, screenWidth: number, stageHeight: number): number {
  const room = Math.min(screenWidth, maxContentWidth) - 88;
  const fit = (letters: number) => Math.floor(room / (letters * 0.6));
  const tall = stageHeight >= 240;
  const oneRow = Math.min(fit(line.length), tall ? 60 : 40);
  if (oneRow >= (tall ? 36 : 28)) return oneRow;
  return Math.max(26, Math.min(fit(line.length / 2 + 4), tall ? 44 : 32));
}

/**
 * Sum Sprint: the sum is on the stadium board with an empty spot, and the right number tile
 * jumps into it. Some boards miss a number or a sign, and some ask for two tiles that make a total.
 */
export function MathRushBody({ difficulty, paused, correctSoFar, puzzle, onAnswer }: GameBodyProps) {
  const { width } = useWindowDimensions();
  const [stageHeight, onStage] = useStageHeight();
  const { round, roundKey, answer, stateOf, answered, picked } = useChoiceRounds<
    MathRushPrompt & { question?: string }
  >(
    () =>
      puzzle
        ? generateMarketRound(puzzle, difficulty, correctSoFar, Math.random)
        : generateMathRushRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    {
      bonus: (r) => mathRushBonus(r.prompt as MathRushPrompt),
      taps: (r) => ((r.prompt as MathRushPrompt).variant === 'make' ? 2 : 1),
    },
  );
  const { variant, line, spoken, question, tiles, target } = round.prompt;

  // "Make 12": the first tile waits in its spot until a second one joins it.
  const [first, setFirst] = useState<{ key: number; tile: number } | null>(null);
  const held = first?.key === roundKey && picked === null ? first.tile : null;
  const chosen = picked?.includes('-') && tiles ? picked.split('-').map(Number) : null;
  const right = answered && tiles ? round.correctId.split('-').map(Number) : null;

  const tapTile = (tile: number) => {
    if (held === tile) return setFirst(null);
    if (held === null) {
      playSound('tap');
      return setFirst({ key: roundKey, tile });
    }
    answer(pairId(held, tile));
  };
  const tileState = (tile: number): OptionState => {
    if (!answered) return tile === held || chosen?.includes(tile) ? 'picked' : 'idle';
    const isRight = right!.includes(tile);
    if (chosen?.includes(tile)) return isRight ? 'correct' : 'wrong';
    return isRight ? 'reveal' : 'dimmed';
  };

  // What fills the empty spots, in order.
  const answerLabel = round.options.find((o) => o.id === round.correctId)?.label ?? '';
  const inSpots = tiles
    ? answered
      ? right!.map((t) => String(tiles[t]))
      : [held, null].map((t) => (t === null ? null : String(tiles[t])))
    : [answered ? answerLabel : null];

  return (
    <Round>
      <Prompt>{question ?? (variant === 'make' ? `Make ${target} with two numbers!` : ASK[variant])}</Prompt>
      <Stage scene="stadium" roundKey={roundKey} onLayout={onStage}>
        <Board
          key={roundKey}
          line={line}
          spoken={spoken}
          inSpots={inSpots}
          fontSize={boardFont(line, width, stageHeight)}
          sign={variant === 'sign'}
        />
      </Stage>
      <OptionGrid columns={tiles && tiles.length > 4 ? tiles.length : undefined}>
        {tiles
          ? tiles.map((n, i) => (
              <AnswerButton
                key={`${roundKey}-${i}`}
                option={{ id: String(i), label: String(n) }}
                state={tileState(i)}
                onPress={() => tapTile(i)}
                toggle={picked === null}
                big={tiles.length < 5}
                disabled={paused}
              />
            ))
          : round.options.map((o) => (
              <AnswerButton
                key={`${roundKey}-${o.id}`}
                option={o}
                state={stateOf(o.id)}
                onPress={() => answer(o.id)}
                big
                disabled={paused}
              />
            ))}
      </OptionGrid>
    </Round>
  );
}

/** The sum in big numbers, with a dashed box for every empty spot. */
function Board({
  line,
  spoken,
  inSpots,
  fontSize,
  sign,
}: {
  line: string;
  spoken: string;
  inSpots: (string | null)[];
  fontSize: number;
  sign: boolean;
}) {
  const reduceMotion = useReduceMotion();
  // A sign and the number after it stay together when a long sum wraps.
  const words = line.split(' ');
  const groups: string[][] = [];
  words.forEach((word, i) => {
    if (i % 2 === 1 && !sign) groups.push([word]);
    else if (groups.length && (sign || groups[groups.length - 1].length === 1) && i > 0)
      groups[groups.length - 1].push(word);
    else groups.push([word]);
  });
  const text = { fontFamily: fonts.black, fontSize, lineHeight: Math.round(fontSize * 1.25) };
  let spot = 0;
  return (
    <View style={styles.board} accessible accessibilityLabel={spoken}>
      {groups.map((group, g) => (
        <View key={g} style={styles.group}>
          {group.map((word, i) => {
            if (word !== GAP) {
              return (
                <AppText key={i} color="#FFFFFF" style={text}>
                  {word}
                </AppText>
              );
            }
            const value = inSpots[spot++] ?? null;
            return (
              <View
                key={i}
                style={[
                  styles.spot,
                  { minWidth: fontSize * 1.25, height: Math.round(fontSize * 1.3) },
                  value !== null && styles.spotFull,
                ]}>
                {value === null ? (
                  <AppText color={palette.sunshine.base} style={text}>
                    ?
                  </AppText>
                ) : (
                  <Animated.View entering={reduceMotion ? undefined : FadeInUp.duration(160)}>
                    <AppText color={palette.sunshine.deep} style={text}>
                      {value}
                    </AppText>
                  </Animated.View>
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 10,
    rowGap: 4,
  },
  group: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  spot: {
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: palette.sunshine.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotFull: { borderStyle: 'solid', backgroundColor: palette.sunshine.base },
});
