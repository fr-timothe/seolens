// ==============================================================
// Name:    ui/files
// Goal:    Save an export to the user's device without the downloads
//          permission (a Blob URL and an <a download>), and copy text.
// Exports: downloadFile, copyText
// Depends: export
// ==============================================================
import type { ExportFile } from '../export';

/** Starts the download of `file` from a temporary Blob URL. */
export function downloadFile(file: ExportFile): void {
  const url = URL.createObjectURL(new Blob([file.content], { type: file.mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  // Revoke later: some browsers read the URL after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Copies `text` to the clipboard. Resolves false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
