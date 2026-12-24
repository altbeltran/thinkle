import { Download, Upload } from 'lucide-react-native';
import { useState } from 'react';

import { readBackup, writeBackup, type BackupData } from '@/backup/backup';
import { collect, restore } from '@/backup/stores';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { LinkRow } from '@/components/ui/LinkRow';
import { pickBackupFile, saveBackupFile } from '@/lib/backupFile';
import { dateKey } from '@/progression/daily';
import { levelFromXp } from '@/progression/levels';

/** Free for everyone: progress belongs to the player. */
export function BackupCard() {
  const [message, setMessage] = useState<string | null>(null);
  const [found, setFound] = useState<{ data: BackupData; savedAt: string | null } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await work());
    } catch {
      setMessage('That didn’t work, and nothing was changed. Please try again.');
    }
    setBusy(false);
  };

  const save = () =>
    run(async () => {
      const now = new Date();
      const saved = await saveBackupFile(`thinkle-backup-${dateKey(now)}.json`, writeBackup(collect(), now));
      return saved ? null : 'This device can’t share files, so no backup was saved.';
    });

  const load = () =>
    run(async () => {
      const text = await pickBackupFile();
      if (text === null) return null;
      const read = readBackup(text);
      if (!read.ok) {
        return read.reason === 'too-new'
          ? 'That backup is from a newer Thinkle. Please update the app, then try again.'
          : 'That file isn’t a Thinkle backup. Nothing was changed.';
      }
      setFound(read);
      return null;
    });

  const when = found?.savedAt
    ? new Date(found.savedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
    : 'an unknown date';

  return (
    <>
      <Card padded={false}>
        <LinkRow
          icon={Download}
          hue="mint"
          title="Save a backup"
          body="Keep your progress in a file, for example when you change phones"
          disabled={busy}
          onPress={() => void save()}
        />
        <LinkRow
          icon={Upload}
          hue="peach"
          title="Load a backup"
          body="Bring your progress back from a file"
          divider
          disabled={busy}
          onPress={() => void load()}
        />
      </Card>
      {message ? (
        <AppText variant="caption" center accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
      <Dialog
        visible={!!found}
        title="Load this backup?"
        message={
          found
            ? `It’s from ${when}: level ${levelFromXp(found.data.progress.xp).level} with ${found.data.progress.totalGames} games played. It replaces the progress on this device now, and that can’t be undone.`
            : undefined
        }
        confirmLabel="Load backup"
        cancelLabel="Keep what I have"
        onCancel={() => setFound(null)}
        onConfirm={() => {
          if (found) restore(found.data);
          setFound(null);
          setMessage('Welcome back! Your progress is loaded.');
        }}
      />
    </>
  );
}
