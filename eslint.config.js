// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // An animation is an object, not a number. A browser quietly ignores the NaN; an iPhone draws nothing.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            ':matches(BinaryExpression, UnaryExpression, TemplateLiteral) > CallExpression[callee.name=/^with(Spring|Timing|Delay|Repeat|Sequence|Decay|Clamp)$/]',
          message: 'Give the animation its own shared or derived value, then do sums with that value.',
        },
      ],
    },
  },
  {
    ignores: ['dist/*', 'server/dist/*'],
  },
]);
