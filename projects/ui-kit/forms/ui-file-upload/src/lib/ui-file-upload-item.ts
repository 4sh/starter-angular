import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { UiIcon, UiIconSize } from '@4sh/ui-kit/base/ui-icon';
import { UiProgressBar } from '@4sh/ui-kit/informative/ui-progress-bar';
import { UiSpinner } from '@4sh/ui-kit/informative/ui-spinner';
import { formatFileSize, UiFileSizeUnit, UiUploadFile } from './ui-file-upload.model';
import { formatLabel } from '@4sh/ui-kit/forms';

export type UiFileUploadItemSize = 'default' | 'small';

/**
 * ui-file-upload-item — a single file row, usable alone or stacked by `ui-file-upload-list`.
 *
 * Presentational: shows a leading thumbnail (for images) or file icon, the file
 * name + size/status, and a remove button. With `openable`, the name of a sent or stored file
 * (status `completed`) becomes a button emitting `openRequest` (e.g. to preview the file): a file still
 * pending, uploading or failed has nothing to open yet. Outputs are requests: the row removes or
 * opens nothing itself, the app does. Content projected into the row lands next
 * to the remove button, for extra actions. While the file is uploading it swaps the leading icon
 * for a `ui-spinner` and reveals a slim progress bar (`showProgress`). While the app checks it
 * (`checking`), the row shows `checkingLabel` and an indeterminate bar instead of « 0 % ».
 *
 * Mirrors the Figma file-row component.
 */
@Component({
  selector: 'ui-file-upload-item',
  imports: [UiIcon, UiProgressBar, UiSpinner],
  templateUrl: './ui-file-upload-item.html',
  styleUrl: './ui-file-upload-item.scss',
})
export class UiFileUploadItem {
  /** The file to display (name/size/status/progress/preview). */
  file = input.required<UiUploadFile>();
  /** Size of the file rows. */
  size = input<UiFileUploadItemSize>('default');
  /** Unit of the displayed sizes: `octet` (o, Ko, Mo) or `byte` (B, KB, MB). */
  sizeUnit = input<UiFileSizeUnit>('byte');
  /** FontAwesome icon for non-image files. */
  icon = input<string>('file');
  /** Whether the remove button is shown. */
  removable = input(true, { transform: booleanAttribute });
  /** Makes the file name a button emitting `openRequest` — only once the file is sent or stored (`completed`). */
  openable = input(false, { transform: booleanAttribute });
  /**
   * Whether an uploading row shows its percentage and progress bar. Turn it off when the app
   * cannot report progress (e.g. `HttpClient` on `fetch`, Angular's default since v22, which
   * measures no upload progress): the row keeps its spinner and size.
   */
  showProgress = input(true, { transform: booleanAttribute });
  /** Accessible name of the file name button (`openable`) — `{0}` is the file name. */
  openLabel = input<string>('Ouvrir {0}');
  /** Accessible name of the remove button (raw text — the file name is appended in the template). */
  removeAriaLabel = input<string>('Supprimer le fichier');
  /** Fallback error text when the file carries no message. */
  failedLabel = input<string>('Échec');
  /** Accessible name of the upload spinner — `{0}` is the file name. */
  uploadingLabel = input<string>('Téléversement de {0}');
  /** Status shown while the app checks the file (`checking`); the file name is appended to its accessible names. */
  checkingLabel = input<string>('Vérification du fichier…');
  /** Accessible name of the progress bar — `{0}` is the file name. */
  progressLabel = input<string>('Progression du téléversement de {0}');

  /** The remove button was activated: the app removes the file (nothing is removed yet). */
  removeRequest = output<UiUploadFile>();
  /** The file name was activated (`openable`, completed file only): the app opens the file. */
  openRequest = output<UiUploadFile>();

  /** @ignore Formatted size (e.g. "2.5 MB", "2.5 Mo"). */
  protected readonly sizeLabel = computed(() =>
    formatFileSize(this.file().size, this.sizeUnit()),
  );

  /** @ignore Whether the name is a button: `openable`, and a sent or stored file to open. */
  protected readonly canOpen = computed(
    () => this.openable() && this.file().status === 'completed',
  );

  /** @ignore Accessible name of the file name button (`{0}` filled with the file name). */
  protected readonly openAriaLabel = computed(() =>
    formatLabel(this.openLabel(), this.file().name),
  );

  /** @ignore Accessible name of the upload spinner (`{0}` filled with the file name). */
  protected readonly uploadingAriaLabel = computed(() =>
    formatLabel(this.uploadingLabel(), this.file().name),
  );

  /** @ignore Accessible name of the progress bar (`{0}` filled with the file name). */
  protected readonly progressAriaLabel = computed(() =>
    formatLabel(this.progressLabel(), this.file().name),
  );

  /** @ignore Uploading in progress → show the spinner + progress bar. */
  protected readonly isUploading = computed(() => this.file().status === 'uploading');

  /** @ignore Checked by the app before its upload → spinner + indeterminate bar. */
  protected readonly isChecking = computed(() => this.file().status === 'checking');

  /** @ignore Accessible name of the spinner and the bar while checking (file name appended). */
  protected readonly checkingAriaLabel = computed(
    () => `${this.checkingLabel()} : ${this.file().name}`,
  );

  /** @ignore Uploading and showing its progress (`showProgress`) → percentage + progress bar. */
  protected readonly showsProgress = computed(() => this.isUploading() && this.showProgress());

  /** @ignore Error state → surface the message + error styling. */
  protected readonly isError = computed(() => this.file().status === 'error');

  /** @ignore Image with a usable preview URL → render a thumbnail. */
  protected readonly thumbnail = computed(() => this.file().objectUrl ?? null);

  /** @ignore Secondary line: error message, else size (+ status hint). */
  protected readonly infoLabel = computed(() => {
    const f = this.file();
    if (f.status === 'error') return f.error ?? this.failedLabel();
    if (f.status === 'checking') return `${this.sizeLabel()} · ${this.checkingLabel()}`;
    if (this.showsProgress()) return `${this.sizeLabel()} · ${Math.round(f.progress)} %`;
    return this.sizeLabel();
  });

  /** @ignore */
  protected readonly iconSize = computed<UiIconSize>(() => (this.size() === 'small' ? 'sm' : 'md'));

  /** @ignore */
  protected readonly classes = computed(() => {
    const c = ['ui-file-upload-item'];
    if (this.size() !== 'default') c.push(`_${this.size()}`);
    if (this.isError()) c.push('_error');
    if (this.thumbnail()) c.push('_has-thumb');
    return c.join(' ');
  });

  /** @ignore */
  protected onRemove(): void {
    this.removeRequest.emit(this.file());
  }

  /** @ignore */
  protected onOpen(): void {
    this.openRequest.emit(this.file());
  }
}
