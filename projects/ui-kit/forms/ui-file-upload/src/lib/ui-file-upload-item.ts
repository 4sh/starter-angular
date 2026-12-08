import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { UiIcon, UiIconSize } from '@4sh/ui-kit/base/ui-icon';
import { UiProgressBar } from '@4sh/ui-kit/informative/ui-progress-bar';
import { UiSpinner } from '@4sh/ui-kit/informative/ui-spinner';
import { UiTooltip } from '@4sh/ui-kit/informative/ui-tooltip';
import {
  formatFileSize,
  UI_FILE_UPLOAD_ITEM_ACTION_LABELS,
  UI_FILE_UPLOAD_ITEM_ICONS,
  UiFileSizeUnit,
  UiFileUploadItemActionLabels,
  UiFileUploadItemIcons,
  UiUploadFile,
} from './ui-file-upload.model';
import { formatLabel } from '@4sh/ui-kit/forms';

export type UiFileUploadItemSize = 'default' | 'small';

/**
 * ui-file-upload-item — a single file row, usable alone or stacked by `ui-file-upload-list`.
 *
 * Presentational: shows a leading thumbnail (for images) or file icon, the file
 * name + size/status, and the action of its stage: a cancel button while the file is checked or
 * uploaded (`cancelable`), the remove button otherwise — plus a retry button on a failed file
 * (`retryable`) and a replace button on a sent or stored one (`replaceable`). With `openable`, the name of a sent or stored file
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
  imports: [UiIcon, UiProgressBar, UiSpinner, UiTooltip],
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
  /** Icons by role (leading icon per status, action buttons): a partial map, the rest keeps its default. */
  icons = input<Partial<UiFileUploadItemIcons>>({});
  /** Whether the remove button is shown (while uploading, only if the row is not `cancelable`). */
  removable = input(true, { transform: booleanAttribute });
  /** While the file is checked or uploaded, a cancel button emitting `cancelRequest` stands in for the remove button. */
  cancelable = input(true, { transform: booleanAttribute });
  /** On a failed file, a retry button emitting `retryRequest` (next to the remove button). */
  retryable = input(false, { transform: booleanAttribute });
  /** On a sent or stored file (`completed`), a replace button emitting `replaceRequest` (next to the remove button). */
  replaceable = input(false, { transform: booleanAttribute });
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
  /** Tooltip of the remove button, and its accessible name with the file name appended. */
  removeAriaLabel = input<string>('Supprimer le fichier');
  /** Tooltips of the other action buttons, by action, and their accessible names with the file name appended: a partial map. */
  actionLabels = input<Partial<UiFileUploadItemActionLabels>>({});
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
  /** The cancel button was activated (file checked or uploaded): the app cancels the upload. */
  cancelRequest = output<UiUploadFile>();
  /** The retry button was activated (failed file, `retryable`): the app uploads the file again. */
  retryRequest = output<UiUploadFile>();
  /** The replace button was activated (completed file, `replaceable`): the app has a new file picked to replace it. */
  replaceRequest = output<UiUploadFile>();
  /** The file name was activated (`openable`, completed file only): the app opens the file. */
  openRequest = output<UiUploadFile>();

  /** @ignore Formatted size (e.g. "2.5 MB", "2.5 Mo"). */
  protected readonly sizeLabel = computed(() => formatFileSize(this.file().size, this.sizeUnit()));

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

  /** @ignore Checked or uploaded: the stage whose action is to cancel. */
  protected readonly isBusy = computed(() => this.isChecking() || this.isUploading());

  /** @ignore Icons, defaults filled in. */
  protected readonly resolvedIcons = computed(() => ({
    ...UI_FILE_UPLOAD_ITEM_ICONS,
    ...this.icons(),
  }));

  /** @ignore Leading icon of a file that is not busy and has no thumbnail, by status. */
  protected readonly fileIcon = computed(() => {
    const icons = this.resolvedIcons();
    switch (this.file().status) {
      case 'error':
        return icons.error;
      case 'completed':
        return icons.completed ?? this.icon();
      default:
        return icons.pending ?? this.icon();
    }
  });

  /** @ignore Tooltips of the action buttons: the action alone, the file name is on the row. */
  protected readonly actionTooltips = computed(() => ({
    ...UI_FILE_UPLOAD_ITEM_ACTION_LABELS,
    ...this.actionLabels(),
    remove: this.removeAriaLabel(),
  }));

  /** @ignore Accessible names of the action buttons, file name appended. */
  protected readonly actionAriaLabels = computed(() => {
    const labels = this.actionTooltips();
    const name = this.file().name;
    return {
      remove: `${labels.remove} : ${name}`,
      cancel: `${labels.cancel} : ${name}`,
      retry: `${labels.retry} : ${name}`,
      replace: `${labels.replace} : ${name}`,
    };
  });

  /** @ignore The cancel button stands in for the remove button while the file is busy. */
  protected readonly showCancel = computed(() => this.cancelable() && this.isBusy());

  /** @ignore */
  protected readonly showRetry = computed(() => this.retryable() && this.isError());

  /** @ignore */
  protected readonly showReplace = computed(
    () => this.replaceable() && this.file().status === 'completed',
  );

  /** @ignore */
  protected readonly showRemove = computed(() => this.removable() && !this.showCancel());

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
  protected onRetry(): void {
    this.retryRequest.emit(this.file());
  }

  /** @ignore */
  protected onReplace(): void {
    this.replaceRequest.emit(this.file());
  }

  /** @ignore */
  protected onCancel(): void {
    this.cancelRequest.emit(this.file());
  }

  /** @ignore */
  protected onOpen(): void {
    this.openRequest.emit(this.file());
  }
}
