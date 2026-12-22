import { View } from 'react-native';

import { getColor } from '@/games/colors';
import { generateColorMathRound } from '@/games/logic/colorMath';
import { displayText } from '@/games/logic/math';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { ColorSymbol } from '../ColorSymbol';
import { OptionGrid, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

export function ColorMathBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const { round, roundKey, answer, stateOf, answered } = useChoiceRounds(
    () => generateColorMathRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    { wrongDelayMs: 1300 },
  );
  const target = getColor(round.prompt.targetColorKey);
  const optionKey = round.prompt.equations.map((e) => e.text).join('|');
  const longest = Math.max(...round.prompt.equations.map((e) => e.text.length));
  const cardFont = longest <= 9 ? 26 : longest <= 14 ? 22 : 19;

  return (
    <View style={{ gap: spacing.lg }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}
        accessibilityLiveRegion="polite">
        <AppText variant="heading">Solve the</AppText>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: target.hex,
            borderRadius: radius.pill,
            paddingHorizontal: 14,
            paddingVertical: 4,
          }}>
          {colorHelper ? <ColorSymbol symbol={target.symbol} size={18} /> : null}
          <AppText variant="heading" color={colors.stage} style={{ fontFamily: fonts.black }}>
            {target.name.toUpperCase()}
          </AppText>
        </View>
        <AppText variant="heading">sum</AppText>
      </View>
      <Stage roundKey={roundKey} style={{ gap: spacing.sm, alignItems: 'stretch' }}>
        {round.prompt.equations.map((e) => {
          const c = getColor(e.colorKey);
          const isTarget = e.colorKey === round.prompt.targetColorKey;
          return (
            <View
              key={e.colorKey}
              accessible
              accessibilityLabel={`${c.name} card: ${e.spoken}${answered ? ` equals ${e.answer}` : ''}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: c.hex,
                borderRadius: radius.md,
                paddingVertical: 10,
                paddingHorizontal: 14,
                gap: 10,
                opacity: answered && !isTarget ? 0.55 : 1,
                borderWidth: answered && isTarget ? 3 : 0,
                borderColor: '#FFFFFF',
              }}>
              <View style={{ minWidth: 70, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                {colorHelper ? <ColorSymbol symbol={c.symbol} size={16} /> : null}
                <AppText variant="caption" color={colors.stage} style={{ fontFamily: fonts.heavy }}>
                  {c.name}
                </AppText>
              </View>
              <AppText
                color={colors.stage}
                style={{
                  flex: 1,
                  fontFamily: fonts.black,
                  fontSize: cardFont,
                  lineHeight: Math.round(cardFont * 1.25),
                }}>
                {displayText(answered ? `${e.text} = ${e.answer}` : e.text)}
              </AppText>
            </View>
          );
        })}
      </Stage>
      <OptionGrid>
        {round.options.map((o) => (
          <AnswerButton
            key={`${optionKey}-${o.id}`}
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
