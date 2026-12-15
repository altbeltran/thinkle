import { Lightbulb } from 'lucide-react-native';
import { View } from 'react-native';

import { generatePatternRound } from '@/games/logic/patternLogic';
import { useCompactLayout } from '@/hooks/useCompactLayout';
import { colors, fonts, palette, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { OptionGrid, Prompt, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

export function PatternBody({ difficulty, paused, correctSoFar, onAnswer, practice }: GameBodyProps) {
  const { round, roundKey, answer, stateOf, answered } = useChoiceRounds(
    () => generatePatternRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    // Leave time to read the rule — a little longer in practice.
    { correctDelayMs: practice ? 1600 : 1000, wrongDelayMs: practice ? 2600 : 1900 },
  );
  const { items, rule } = round.prompt;
  const key = items.join(',');
  const { short, compact } = useCompactLayout();
  const digits = Math.max(...items.map((v) => String(v ?? round.correctId).length), round.correctId.length);

  return (
    <View style={{ gap: short ? spacing.sm : compact ? spacing.md : spacing.lg }}>
      <Prompt>Which number is missing?</Prompt>
      <Stage roundKey={roundKey}>
        <View
          accessible
          accessibilityLabel={`Sequence: ${items.map((v) => (v === null ? 'blank' : v)).join(', ')}`}
          style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'center', gap: 6 }}>
          {items.map((v, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                maxWidth: 64,
                height: 56,
                paddingHorizontal: 2,
                borderRadius: radius.md,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: v === null ? 'transparent' : colors.stageSoft,
                borderWidth: v === null ? 3 : 0,
                borderStyle: 'dashed',
                borderColor: palette.sunshine.base,
              }}>
              <AppText
                color={v === null ? palette.sunshine.base : '#FFFFFF'}
                style={{ fontFamily: fonts.black, fontSize: digits >= 3 ? 18 : 22, lineHeight: 28 }}
                adjustsFontSizeToFit
                numberOfLines={1}>
                {v === null ? (answered ? round.correctId : '?') : v}
              </AppText>
            </View>
          ))}
        </View>
      </Stage>
      <View
        accessibilityLiveRegion="polite"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          minHeight: 44,
          paddingHorizontal: 14,
          borderRadius: radius.md,
          backgroundColor: answered ? palette.grape.soft : 'transparent',
        }}>
        {answered ? (
          <>
            <Lightbulb size={20} color={palette.grape.deep} />
            <AppText variant="label" color={palette.grape.deep} style={{ flex: 1 }}>
              The rule: {rule}
            </AppText>
          </>
        ) : null}
      </View>
      <OptionGrid>
        {round.options.map((o) => (
          <AnswerButton
            key={`${key}-${o.id}`}
            option={o}
            state={stateOf(o.id)}
            onPress={() => answer(o.id)}
            big
            disabled={paused}
          />
        ))}
      </OptionGrid>
    </View>
  );
}
