import { View } from 'react-native';

import { generateMathRushRound } from '@/games/logic/math';
import { fonts, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { OptionGrid, Prompt, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

const SPOKEN: Record<string, string> = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' };

export function MathRushBody({ difficulty, paused, correctSoFar, onAnswer }: GameBodyProps) {
  const { round, roundKey, answer, stateOf } = useChoiceRounds(
    () => generateMathRushRound(difficulty, correctSoFar, Math.random),
    onAnswer,
    paused,
    { bonus: (r) => (r.prompt as { tier: number }).tier * 2 },
  );
  const eq = round.prompt.equation;

  return (
    <View style={{ gap: spacing.lg }}>
      <Prompt>Solve it!</Prompt>
      <Stage roundKey={roundKey}>
        <AppText
          accessibilityLabel={`${eq.a} ${SPOKEN[eq.op]} ${eq.b}`}
          color="#FFFFFF"
          style={{ fontFamily: fonts.black, fontSize: 54, lineHeight: 64 }}
          adjustsFontSizeToFit
          numberOfLines={1}>
          {eq.text} = ?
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
