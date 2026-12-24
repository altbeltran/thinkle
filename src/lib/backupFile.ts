import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Opens the phone's share sheet so the player can keep the file in Files, Drive, email… False if it can't. */
export async function saveBackupFile(name: string, text: string): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Keep your Thinkle backup',
  });
  return true;
}

/** Lets the player choose a file. Null when they change their mind. */
export async function pickBackupFile(): Promise<string | null> {
  // Any type: some file apps don't recognise .json and would gray the backup out.
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const file = new File(picked.assets[0].uri);
  if (file.size > MAX_BACKUP_BYTES) return '';
  return file.text();
}

/** A full backup is well under 200 KB, so anything huge is some other file. */
const MAX_BACKUP_BYTES = 5_000_000;
