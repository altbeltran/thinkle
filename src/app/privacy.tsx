import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Screen } from '@/components/ui/Screen';
import { MATCH_URL } from '@/online/config';
import { colors, fonts, spacing } from '@/theme/tokens';

/** Keep in step with docs/PRIVACY_POLICY.md, which is the version for the store listing. */
const SECTIONS: [title: string, body: string][] = [
  [
    'What we collect',
    MATCH_URL
      ? 'We keep nothing about you. Thinkle has no accounts, no ads and no tracking. Only playing a friend online uses our server, and only after you turn it on.'
      : 'Nothing. Thinkle has no accounts, no ads, no tracking and no server of ours. We never receive your name, your scores or how you play.',
  ],
  ...(MATCH_URL
    ? ([
        [
          'Playing a friend online',
          'While you’re connected, our server handles your made-up name, your student’s look, your answers and your internet address, so it can run the match and stop misuse. The other player sees the made-up name, your student, your rank and your results. In a quick match, that is someone you don’t know. All of it is forgotten soon after you leave. Your MMR is saved on your device, next to a random number that says nothing about you. After a match, the server remembers that number and MMR for up to two days, so nobody can undo a loss. There is no chat. You can turn this off in “Play a friend” or “Quick match”.',
        ],
      ] as [string, string][])
    : []),
  [
    'What stays on your device',
    'Your progress, village, settings, workouts and how your student looks are saved on this device only. “Reset” in Settings clears your progress, and removing the app removes the rest. If you’ve turned on your phone’s own cloud backup, it may keep a copy for you.',
  ],
  [
    'If you buy Thinkle Plus',
    'Google Play or the App Store handles the payment. Thinkle never sees your card or your name. It only asks the store whether this account owns Plus. The store’s own privacy policy covers the payment.',
  ],
  [
    'Backups and sharing',
    'A backup file is made only when you ask for one, and it goes where you send it. It holds your progress and nothing about a purchase. Sharing a score opens your phone’s own share menu.',
  ],
  [
    'Children',
    MATCH_URL
      ? 'Thinkle never asks anyone for a name, age or contact details, children included. Online names are made up by the app, and players can’t message each other. Purchases are always confirmed by the app store.'
      : 'Thinkle collects nothing from anyone, children included. Purchases are always confirmed by the app store.',
  ],
  ['Questions', 'You can reach Momentra Labs through the contact details on Thinkle’s app store page.'],
];

export default function Privacy() {
  return (
    <Screen contentStyle={{ gap: spacing.md }}>
      <PageHeader title="Privacy" backTo="/settings" />
      <Card style={{ gap: spacing.md }}>
        {SECTIONS.map(([title, body]) => (
          <AppText key={title} color={colors.textMuted}>
            <AppText style={{ fontFamily: fonts.black }}>{`${title}\n`}</AppText>
            {body}
          </AppText>
        ))}
      </Card>
    </Screen>
  );
}
