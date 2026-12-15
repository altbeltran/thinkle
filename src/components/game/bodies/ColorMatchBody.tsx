import { useRef } from 'react';
import { View } from 'react-native';

import { getColor } from '@/games/colors';
import { generateColorMatchRound } from '@/games/logic/colorMatch';
import { colors, fonts, spacing } from '@/theme/tokens';
import { AppText } from '../../ui/AppText';
import { AnswerButton } from '../AnswerButton';
import { ColorSymbol } from '../ColorSymbol';
import { OptionGrid, Prompt, Stage } from '../Layout';
import type { GameBodyProps } from '../types';
import { useChoiceRounds } from '../useChoiceRounds';

export function ColorMatchBody({ difficulty, paused, correctSoFar, colorHelper, onAnswer }: GameBodyProps) {
  const prev = useRef<string | undefined>(undefined);
  const { round, roundKey, answer, stateOf } = useChoiceRounds(
    () => {
      const r = generateColorMatchRound(difficulty, Math.random, prev.current, correctSoFar);
      prev.current = r.prompt.colorKey;
      return r;
    },
    onAnswer,
    paused,
  );
  const target = getColor(round.prompt.colorKey);
  const swatchMode = round.prompt.variant === 'swatch';

  return (
    <View style={{ gap: spacing.lg }}>
      <Prompt>{swatchMode ? 'What color is this?' : `Tap the ${target.name.toLowerCase()} swatch`}</Prompt>
      <Stage roundKey={roundKey}>
        {swatchMode ? (
          <View
            accessible
            accessibilityLabel={colorHelper ? `A color blob with a ${target.symbol} symbol` : 'A color blob'}
            style={{
              width: 128,
              height: 128,
              borderRadius: 48,
              backgroundColor: target.hex,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ rotate: '-8deg' }],
              borderWidth: 6,
              borderColor: 'rgba(255,255,255,0.25)',
            }}>
            {colorHelper ? <ColorSymbol symbol={target.symbol} size={44} /> : null}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {colorHelper ? <ColorSymbol symbol={target.symbol} size={34} /> : null}
            <AppText
              variant="display"
              color="#FFFFFF"
              style={{ fontFamily: fonts.black, fontSize: 48, lineHeight: 56 }}>
              {target.name}
            </AppText>
          </View>
        )}
      </Stage>
      <OptionGrid columns={round.options.length > 4 ? 3 : 2}>
        {round.options.map((o) => (
          <AnswerButton
            key={`${round.prompt.colorKey}-${o.id}`}
            option={o}
            state={stateOf(o.id)}
            onPress={() => answer(o.id)}
            display={swatchMode ? 'text' : 'swatch'}
            showDot={colorHelper}
            colorHelper={colorHelper}
            disabled={paused}
          />
        ))}
      </OptionGrid>
      {!swatchMode && !colorHelper ? (
        <AppText variant="caption" center color={colors.textMuted}>
          Tip: turn on Color helper symbols in Settings for shapes on every color.
        </AppText>
      ) : null}
    </View>
  );
}
