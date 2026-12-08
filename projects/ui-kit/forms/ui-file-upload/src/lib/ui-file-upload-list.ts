import { booleanAttribute, Component, computed, input, output, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { formatLabel } from '@4sh/ui-kit/forms';
import { UiFileUploadItem } from './ui-file-upload-item';
import {
  formatFileSize,
  UiFileSizeUnit,
  UiFileUploadItemActionLabels,
  UiFileUploadItemIcons,
  UiUploadFile,
} from './ui-file-upload.model';

export type UiFileUploadListSize = 'default' | 'small';

/**
 * ui-file-upload-list — the list of an app's files: stored ones, uploads in progress, failures.
 *
 * Presentational and stateless: the app owns `files` and decides what `openRequest` and `removeRequest` do
 * (preview, server deletion, `ui-file-upload`'s `remove()` for a queued file…). One
 * `ui-file-upload-item` per file; only a sent or stored file (`completed`) has an openable name.
 * The optional total counts the files that take room, failed ones left out — the same scope as
 * `ui-file-upload`'s `maxTotalSize`.
 */
@Component({
  selector: 'ui-file-upload-list',
  imports: [NgTemplateOutlet, UiFileUploadItem],
  templateUrl: './ui-file-upload-list.html',
  styleUrl: './ui-file-upload-list.scss',
})
export class UiFileUploadList {
  /** The files to list, in order (stored, uploading, failed…). */
  files = input<readonly UiUploadFile[]>([]);
  /** Size of the rows. */
  size = input<UiFileUploadListSize>('default');
  /** Unit of the rows' sizes and of the total: `octet` (o, Ko, Mo) or `byte` (B, KB, MB). */
  sizeUnit = input<UiFileSizeUnit>('byte');
  /** Whether each row shows its remove button (while uploading, only if rows are not `cancelable`). */
  removable = input(true, { transform: booleanAttribute });
  /** While a file is checked or uploaded, a cancel button emitting `cancelRequest` stands in for its remove button. */
  cancelable = input(true, { transform: booleanAttribute });
  /** On each failed file, a retry button emitting `retryRequest` (next to the remove button). */
  retryable = input(false, { transform: booleanAttribute });
  /** On each sent or stored file (`completed`), a replace button emitting `replaceRequest`. */
  replaceable = input(false, { transform: booleanAttribute });
  /** Icons of the rows by role (leading icon per status, action buttons): a partial map. */
  icons = input<Partial<UiFileUploadItemIcons>>({});
  /** Makes the name of each sent or stored file (`completed`) a button emitting `openRequest`. */
  openable = input(false, { transform: booleanAttribute });
  /** Whether uploading rows show their percentage and progress bar (off when the app has no progress to report). */
  showProgress = input(true, { transform: booleanAttribute });
  /** Show the file count and total size under the list, failed files left out. */
  showTotal = input(false, { transform: booleanAttribute });
  /** Extra actions on each row, next to its remove button (context: `{ $implicit: UiUploadFile, removeRequest, cancelRequest, retryRequest, replaceRequest, openRequest }`). */
  fileActionsTemplate = input<TemplateRef<unknown>>();

  /** Accessible name of the list. */
  ariaLabel = input<string>();
  /** Total under the list (`showTotal`) — `{0}` is the file count, `{1}` the total size. */
  totalLabel = input<string>('{0} fichiers · {1}');
  /** Accessible name of a file name button (`openable`) — `{0}` is the file name. */
  openLabel = input<string>('Ouvrir {0}');
  /** Tooltip of a remove button, and its accessible name with the file name appended. */
  removeAriaLabel = input<string>('Supprimer le fichier');
  /** Tooltips of the rows' other action buttons, by action, and their accessible names with the file name appended. */
  actionLabels = input<Partial<UiFileUploadItemActionLabels>>({});
  /** Fallback error text when a failed file carries no message. */
  failedLabel = input<string>('Échec');
  /** Accessible name of a row's upload spinner — `{0}` is the file name. */
  uploadingLabel = input<string>('Téléversement de {0}');
  /** Status shown on a row the app is checking (`checking`); the file name is appended to its accessible names. */
  checkingLabel = input<string>('Vérification du fichier…');
  /** Accessible name of a row's progress bar — `{0}` is the file name. */
  progressLabel = input<string>('Progression du téléversement de {0}');

  /** A file name was activated (`openable`, completed file only): the app opens the file. */
  openRequest = output<UiUploadFile>();
  /** A row's remove button was activated: the app removes the file (nothing is removed yet). */
  removeRequest = output<UiUploadFile>();
  /** A row's cancel button was activated (file checked or uploaded): the app cancels the upload. */
  cancelRequest = output<UiUploadFile>();
  /** A failed row's retry button was activated (`retryable`): the app uploads the file again. */
  retryRequest = output<UiUploadFile>();
  /** A completed row's replace button was activated (`replaceable`): the app has a new file picked to replace it. */
  replaceRequest = output<UiUploadFile>();

  /** @ignore File count and total size, failed files left out (they are stored nowhere). */
  protected readonly totalSummary = computed(() => {
    const counted = this.files().filter((f) => f.status !== 'error');
    const size = counted.reduce((sum, f) => sum + f.size, 0);
    return formatLabel(this.totalLabel(), counted.length, formatFileSize(size, this.sizeUnit()));
  });

  /** @ignore */
  protected readonly classes = computed(() => {
    const c = ['ui-file-upload-list'];
    if (this.size() !== 'default') c.push(`_${this.size()}`);
    return c.join(' ');
  });

  // --- Bound refs for the actions template (stable identities) ---------
  /** @ignore */ protected readonly removeRequestFn = (f: UiUploadFile): void =>
    this.removeRequest.emit(f);
  /** @ignore */ protected readonly cancelRequestFn = (f: UiUploadFile): void =>
    this.cancelRequest.emit(f);
  /** @ignore */ protected readonly retryRequestFn = (f: UiUploadFile): void =>
    this.retryRequest.emit(f);
  /** @ignore */ protected readonly replaceRequestFn = (f: UiUploadFile): void =>
    this.replaceRequest.emit(f);
  /** @ignore */ protected readonly openRequestFn = (f: UiUploadFile): void =>
    this.openRequest.emit(f);
}
