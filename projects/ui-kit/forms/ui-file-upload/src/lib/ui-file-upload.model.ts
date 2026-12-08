// =====================================================================
// Shared model for ui-file-upload (drop zone), ui-file-upload-list and ui-file-upload-item.
// =====================================================================

/**
 * Lifecycle of a selected file: `pending` → (`checking`) → `uploading` → `completed` | `error`.
 * `checking` is optional: the app checks the file before sending it (format, virus scan…).
 */
export type UiUploadStatus = 'pending' | 'checking' | 'uploading' | 'completed' | 'error';

/** A file and its upload state: picked in the uploader, or stored server-side and listed by the app. */
export interface UiUploadFile {
  /** Stable id for tracking (kept across re-renders); the server id for a stored file. */
  readonly id: string;
  /** The underlying browser File; absent for a file already stored server-side (`storedUploadFile()`). */
  readonly file?: File;
  /** File name (from the File, exposed for template convenience). */
  readonly name: string;
  /** Size in bytes. */
  readonly size: number;
  /** MIME type reported by the browser. */
  readonly type: string;
  /** Current lifecycle state. */
  status: UiUploadStatus;
  /** Upload progress, 0–100 (meaningful while `status === 'uploading'`). */
  progress: number;
  /** Object URL for image previews — MUST be revoked when the file is removed. */
  objectUrl?: string;
  /** Validation or upload error message, when `status === 'error'`. */
  error?: string;
}

/**
 * Icons of a file row (`ui-file-upload-item`), by role — FontAwesome names. An input takes a
 * partial map: a role left out keeps its default (`UI_FILE_UPLOAD_ITEM_ICONS`).
 */
export interface UiFileUploadItemIcons {
  /** Leading icon of a file waiting for its upload; defaults to the row's `icon`. */
  pending?: string;
  /** Leading icon of a sent or stored file; defaults to the row's `icon`. */
  completed?: string;
  /** Leading icon of a failed file. */
  error: string;
  /** Remove button. */
  remove: string;
  /** Cancel button, while the file is checked or uploaded. */
  cancel: string;
  /** Retry button, on a failed file. */
  retry: string;
  /** Replace button, on a sent or stored file. */
  replace: string;
}

/** Default icons of a file row. */
export const UI_FILE_UPLOAD_ITEM_ICONS: UiFileUploadItemIcons = {
  error: 'triangle-exclamation',
  remove: 'trash',
  cancel: 'xmark',
  retry: 'rotate-right',
  replace: 'arrow-right-arrow-left',
};

/**
 * Labels of a row's action buttons, by action: the tooltip as is, the accessible name with the
 * file name appended (as with `removeAriaLabel`). An input takes a partial map: an action left out
 * keeps its default.
 */
export interface UiFileUploadItemActionLabels {
  /** Cancel button, while the file is checked or uploaded. */
  cancel: string;
  /** Retry button, on a failed file. */
  retry: string;
  /** Replace button, on a sent or stored file. */
  replace: string;
}

/** Default labels of a row's action buttons. */
export const UI_FILE_UPLOAD_ITEM_ACTION_LABELS: UiFileUploadItemActionLabels = {
  cancel: "Annuler l'envoi",
  retry: "Réessayer l'envoi",
  replace: 'Remplacer le fichier',
};

/** A file picked in the browser (selector, drop or `add()`): it always carries its `File`. */
export type UiLocalUploadFile = UiUploadFile & { readonly file: File };

/** A file already stored server-side, as the app knows it; `storedUploadFile()` makes it a list row. */
export interface UiStoredFile {
  /** Server id, kept as the row id: the list's `openRequest` and `removeRequest` hand it back. */
  readonly id: string;
  /** File name. */
  readonly name: string;
  /** Size in bytes. */
  readonly size: number;
  /** MIME type, when known. */
  readonly type?: string;
}

/** A stored file as a list row: status `completed`, no `File`, the server id as row id. */
export function storedUploadFile(stored: UiStoredFile): UiUploadFile {
  return {
    id: stored.id,
    name: stored.name,
    size: stored.size,
    type: stored.type ?? '',
    status: 'completed',
    progress: 100,
  };
}

/** Whether a file was picked in the browser, as opposed to stored server-side. */
export function isLocalUploadFile(file: UiUploadFile): file is UiLocalUploadFile {
  return file.file !== undefined;
}

/** Payload for the custom upload handler (customUpload = true). */
export interface UiUploadHandlerEvent {
  /** Files awaiting upload (status `pending`), all picked in the browser. */
  files: UiLocalUploadFile[];
  /** Marks a file as uploaded: it leaves the uploader's queue and is handed over through `uploaded`. */
  markUploaded: (file: UiUploadFile) => void;
  /** Marks a file as failed with an optional message. */
  markError: (file: UiUploadFile, message?: string) => void;
  /** Marks a file as being checked before its upload: the row shows `checkingLabel` and an indeterminate bar. */
  markChecking: (file: UiUploadFile) => void;
  /** Updates a file's progress (0–100), and marks it uploading. */
  setProgress: (file: UiUploadFile, progress: number) => void;
}

/** Emitted when files finish uploading and leave the uploader's queue (built-in or custom upload). */
export interface UiUploadEvent {
  /** The uploaded files: status `completed`, `File` kept, preview URL already revoked. */
  files: UiLocalUploadFile[];
  /** Raw XHR of the last request (built-in uploader only). */
  xhr?: XMLHttpRequest;
}

/** Emitted on a validation or upload error. */
export interface UiUploadErrorEvent {
  file: UiUploadFile;
  /** 'type' | 'size' | 'total-size' | 'limit' | 'upload'. */
  reason: 'type' | 'size' | 'total-size' | 'limit' | 'upload';
  message: string;
}

/** Unit of the displayed sizes: `octet` (o, Ko, Mo…) or `byte` (B, KB, MB…). Same value, base 1024. */
export type UiFileSizeUnit = 'octet' | 'byte';

const SIZE_UNITS: Record<UiFileSizeUnit, readonly string[]> = {
  octet: ['o', 'Ko', 'Mo', 'Go', 'To'],
  byte: ['B', 'KB', 'MB', 'GB', 'TB'],
};

/** Human-readable file size (e.g. "2.5 MB", or "2.5 Mo" in `octet`). Base-1024. */
export function formatFileSize(bytes: number, unit: UiFileSizeUnit = 'byte'): string {
  const units = SIZE_UNITS[unit];
  if (!bytes || bytes < 0) return `0 ${units[0]}`;
  const k = 1024;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  const rounded = Math.round(value * 10) / 10;
  return `${rounded} ${units[i]}`;
}

/**
 * Whether a File matches an `accept` string (e.g. "image/*,.pdf").
 * Empty/absent accept means everything is allowed.
 */
export function isFileTypeAccepted(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  const patterns = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (!patterns.length) return true;

  const name = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();

  return patterns.some((pattern) => {
    if (pattern.startsWith('.')) return name.endsWith(pattern); // extension
    if (pattern.endsWith('/*')) return mime.startsWith(pattern.slice(0, -1)); // "image/"
    return mime === pattern; // exact mime
  });
}

/** Whether a File is a previewable image. */
export function isImageFile(file: File): boolean {
  return /^image\//.test(file.type);
}
