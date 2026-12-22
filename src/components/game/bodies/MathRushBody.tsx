import { useWindowDimensions, View } from 'react-native';

import { displayText, generateMathRushRound } from '@/games/logic/math';
import { fonts, maxContentWidth, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { OptionGrid, Prompt, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

/**
 * Shrink long problems to fit the screen (adjustsFontSizeToFit does nothing
 * on web). Very long ones may still wrap to a second line, which is fine.
 */
function problemFontSize(text: string, screenWidth: number): number {
  const n = text.length + 4; // + " = ?"
  const step = n <= 12 ? 54 : n <= 16 ? 44 : n <= 21 ? 36 : 30;
  const fitsOneLine = Math.floor((Math.min(screenWidth, maxContentWidth) - 80) / (n * 0.6));
  return Math.max(26, Math.min(step, fitsOneLine));
}

export function MathRushBody({ difficulty, paused, correctSoFar, onAnswer }: GameBodyProps) {
  const { width } = useWindowDimensions();
  const { round, roundKey, answer, stateOf } = useChoiceRounds(
    () => generateMathRushRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    {
      // Longer problems are worth a little more.
      bonus: (r) => {
        const p = r.prompt as { tier: number; terms: number };
        return p.tier * 2 + (p.terms - 2) * 3;
      },
    },
  );
  const eq = round.prompt.equation;
  const fontSize = problemFontSize(eq.text, width);

  return (
    <View style={{ gap: spacing.lg }}>
      <Prompt>Solve it!</Prompt>
      <Stage roundKey={roundKey}>
        <AppText
          accessibilityLabel={eq.spoken}
          color="#FFFFFF"
          style={{ fontFamily: fonts.black, fontSize, lineHeight: Math.round(fontSize * 1.18), textAlign: 'center' }}
          adjustsFontSizeToFit
          numberOfLines={2}>
          {displayText(`${eq.text} = ?`)}
        </AppText>
      </Stage>
      <OptionGrid>
        {round.options.map((o) => (
          <AnswerButton
            key={`${eq.text}-${o.id}`}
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
