import * as DocumentPicker from 'expo-document-picker';

/** In a browser a backup is simply downloaded. */
export async function saveBackupFile(name: string, text: string): Promise<boolean> {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function pickBackupFile(): Promise<string | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: '*/*' });
  if (picked.canceled) return null;
  const file = picked.assets[0].file;
  return file && file.size < 5_000_000 ? file.text() : '';
}
