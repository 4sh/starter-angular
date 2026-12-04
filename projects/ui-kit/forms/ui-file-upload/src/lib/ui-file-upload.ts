import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { UiIcon } from '@4sh/ui-kit/base/ui-icon';
import { UiButton } from '@4sh/ui-kit/actions/ui-button';
import { formatLabel } from '@4sh/ui-kit/forms';
import {
  formatFileSize,
  isFileTypeAccepted,
  isImageFile,
  UiFileSizeUnit,
  UiLocalUploadFile,
  UiUploadErrorEvent,
  UiUploadEvent,
  UiUploadFile,
  UiUploadHandlerEvent,
} from './ui-file-upload.model';

export type UiFileUploadMode = 'field' | 'drag';
export type UiFileUploadSize = 'default' | 'small';

let nextUploadId = 0;
let nextInstanceId = 0;

/**
 * ui-file-upload — headless file uploader (field + drag-and-drop).
 *
 * A native `<input type="file">` (visually hidden) drives selection, so the OS
 * picker, keyboard and screen readers work natively; the whole component is also
 * a drop target. Selection is validated client-side (type / size / count) and
 * files can be uploaded automatically (`auto`), on demand, or via a custom
 * handler (`customUpload`). Progress is tracked with `XMLHttpRequest` so no
 * global HTTP provider is required.
 *
 * It is a drop zone and a picker, not a list: it only keeps the files it has not handed to the
 * app yet (its queue: waiting for a manual upload, uploading, or failed), exposed as `files()`.
 * A file leaves the queue once uploaded (`uploaded`); the app owns the list of its files and
 * shows them, queue included, with `ui-file-upload-list`. `add()` feeds files obtained outside
 * the picker (e.g. a camera capture) through the same validation and upload as a selection.
 *
 * Security notes: client-side validation is a UX convenience — always re-validate
 * server-side. Image previews use object URLs that are revoked on removal/clear.
 */
@Component({
  selector: 'ui-file-upload',
  imports: [NgTemplateOutlet, UiIcon, UiButton],
  templateUrl: './ui-file-upload.html',
  styleUrl: './ui-file-upload.scss',
})
export class UiFileUpload {
  // --- Layout ----------------------------------------------------------
  /** `field` = compact input + Browse button; `drag` = full drop zone. */
  mode = input<UiFileUploadMode>('field');
  /** Size of the control and its buttons. */
  size = input<UiFileUploadSize>('default');

  // --- Selection -------------------------------------------------------
  /** Native `name`: a surrounding `<form>` submits the queued files under it. */
  name = input<string>();
  /** Allow selecting more than one file. */
  multiple = input(false, { transform: booleanAttribute });
  /** Ripple Effect */
  ripple = input(true, { transform: booleanAttribute });
  /** Native `accept` filter, e.g. "image/*,.pdf". Also enforced on drop. */
  accept = input<string>();
  /** Max size per file, in bytes. */
  maxFileSize = input<number, unknown>(undefined, { transform: numberAttribute });
  /** Max size of all the files, in bytes: `currentTotalSize` plus the queue, failed files left out. */
  maxTotalSize = input<number, unknown>(undefined, { transform: numberAttribute });
  /** Max number of files: `currentCount` plus the queue, failed files left out. */
  fileLimit = input<number, unknown>(undefined, { transform: numberAttribute });
  /** Number of files the app already holds (e.g. stored server-side), counted by `fileLimit`. */
  currentCount = input<number, unknown>(0, { transform: numberAttribute });
  /** Size of the files the app already holds, in bytes, counted by `maxTotalSize`. */
  currentTotalSize = input<number, unknown>(0, { transform: numberAttribute });
  /** Unit of the sizes in the rejection messages (`maxTotalSize`): `octet` (o, Ko, Mo) or `byte` (B, KB, MB). */
  sizeUnit = input<UiFileSizeUnit>('byte');
  /** Disables selection, drop and upload. */
  disabled = input(false, { transform: booleanAttribute });

  // --- Upload behaviour ------------------------------------------------
  /** Upload each file as soon as it is selected. */
  auto = input(false, { transform: booleanAttribute });
  /** Delegate uploading to the `uploadHandler` output instead of the built-in XHR. */
  customUpload = input(false, { transform: booleanAttribute });
  /** Endpoint for the built-in uploader. */
  url = input<string>();
  /** HTTP method for the built-in uploader. */
  method = input<'post' | 'put'>('post');
  /** Field name used for each file in the multipart body. */
  fieldName = input<string>('files');
  /** Send credentials (cookies) with the built-in upload request. */
  withCredentials = input(false, { transform: booleanAttribute });

  // --- Presentation / labels ------------------------------------------
  /** Show the Upload/Cancel toolbar buttons (drag mode). */
  showControls = input(true, { transform: booleanAttribute });
  /** Label of the Browse button. */
  browseLabel = input<string>('Parcourir');
  /** Placeholder shown in field mode before any selection. */
  chooseLabel = input<string>('Choisir un fichier…');
  /** Label of the Upload toolbar button (drag mode). */
  uploadLabel = input<string>('Téléverser');
  /** Label of the toolbar button that clears the queue (drag mode). */
  cancelLabel = input<string>('Effacer');
  /** Drag-zone link + prompt. */
  dragLinkLabel = input<string>('Cliquer pour téléverser');
  /** Text after the drag-zone link (drag mode). */
  dragPromptLabel = input<string>('ou glisser-déposer les fichiers ici');
  /** Small hint under the drag prompt (e.g. "JPG, PNG (max 5 MB)"). */
  hint = input<string>();
  /** Accessible name for the whole control. */
  // Composite widget (dropzone + upload queue), not a single-value CVA control: unlike the other
  // form components it doesn't extend BaseFieldControl, so it redeclares its own `ariaLabel`
  // here — with a non-undefined default, since the dropzone always needs an accessible name.
  ariaLabel = input<string>('Téléversement de fichiers');
  /** Multi-file summary in field mode — `{0}` is replaced by the file count. */
  filesSummaryLabel = input<string>('{0} fichiers');
  /** Rejection message: file type not accepted — `{0}` is the file name. */
  invalidTypeMessage = input<string>('Type de fichier non autorisé : {0}');
  /** Rejection message: file too large — `{0}` is the file name. */
  invalidSizeMessage = input<string>('Fichier trop volumineux : {0}');
  /** Rejection message: `maxTotalSize` exceeded — `{0}` is the file name, `{1}` the limit. */
  totalSizeExceededMessage = input<string>('Taille totale dépassée ({1} max) : {0}');
  /** Rejection message: `fileLimit` reached — `{0}` is the limit. */
  limitReachedMessage = input<string>('Nombre maximum de fichiers atteint ({0}).');
  /** Error shown when an upload fails without a server message. */
  uploadErrorMessage = input<string>('Échec du téléversement');
  /** Error shown when the upload request fails at the network level. */
  networkErrorMessage = input<string>('Erreur réseau');
  /** Error shown on a non-2xx response — `{0}` is the HTTP status. */
  httpErrorMessage = input<string>('Erreur {0}');

  // --- Templates (drag mode) ------------------------------------------
  /** Custom toolbar content (context: `{ $implicit: UiLocalUploadFile[], choose, upload, clear }`). */
  toolbarTemplate = input<TemplateRef<unknown>>();

  // --- Outputs ---------------------------------------------------------
  /** Files added to the queue (validated). */
  selected = output<UiLocalUploadFile[]>();
  /** The queue changed (files added, removed, cleared or handed over). */
  filesChange = output<UiLocalUploadFile[]>();
  /** A custom upload was requested (customUpload = true). */
  uploadHandler = output<UiUploadHandlerEvent>();
  /** A file was uploaded (built-in or custom upload) and leaves the queue: the app takes it over. */
  uploaded = output<UiUploadEvent>();
  /** A file failed validation or upload. */
  uploadError = output<UiUploadErrorEvent>();
  /** A queued file was removed (`remove()`, or replaced in single-file mode). */
  removed = output<UiLocalUploadFile>();
  /** The queue was cleared. */
  cleared = output<void>();

  /** @ignore Stable id linking the visible label(s) to the native input. */
  protected readonly inputId = `ui-file-upload-${nextInstanceId++}`;

  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly formValueInput = viewChild<ElementRef<HTMLInputElement>>('formValue');

  /** In-flight requests, keyed by file id, so we can abort. */
  private readonly requests = new Map<string, XMLHttpRequest>();

  /** @ignore Files not handed to the app yet: pending, checking, uploading or failed. */
  private readonly queue = signal<UiLocalUploadFile[]>([]);
  /**
   * The queue, read-only: the files not handed to the app yet (pending, checking, uploading, failed).
   *
   * It lives in this instance: removing the zone from the DOM (`@if`) while it holds files drops
   * them — the row leaves the list, a built-in upload is aborted, a custom upload's `markError`
   * reaches nobody. Hide the zone from the app's own files only (never from this queue), or with
   * `[hidden]`, which keeps the instance; with `auto=false`, wait for an empty queue.
   */
  readonly files = this.queue.asReadonly();

  /** @ignore Drop-zone highlight while dragging over. */
  protected readonly dragging = signal(false);
  /** @ignore Transient validation messages (rendered in a live region). */
  protected readonly messages = signal<string[]>([]);

  constructor() {
    // Revoke every object URL when the component is destroyed (no leaks).
    this.destroyRef.onDestroy(() => {
      for (const f of this.queue()) this.revoke(f);
      for (const xhr of this.requests.values()) xhr.abort();
    });

    // The picker is emptied after each choice: the hidden field carries the queue.
    effect(() => {
      const el = this.formValueInput()?.nativeElement;
      const files = this.queue();
      if (!el || typeof DataTransfer === 'undefined') return;
      const data = new DataTransfer();
      for (const f of files) data.items.add(f.file);
      el.files = data.files;
    });

    // A11y safeguard: the control needs an accessible name.
    if (isDevMode()) {
      effect(() => {
        if (!this.ariaLabel()) {
          console.warn('[ui-file-upload] Provide `ariaLabel` to name the control.');
        }
      });
    }
  }

  /** @ignore */
  protected readonly hasFiles = computed(() => this.queue().length > 0);
  /** @ignore */
  protected readonly pending = computed(() => this.queue().filter((f) => f.status === 'pending'));
  /** @ignore Summary shown in field mode: the queued files. */
  protected readonly fieldSummary = computed(() => {
    const files = this.queue();
    if (!files.length) return this.chooseLabel();
    if (files.length === 1) return files[0].name;
    return formatLabel(this.filesSummaryLabel(), files.length);
  });
  /** @ignore */
  protected readonly canUpload = computed(
    () => !this.disabled() && this.pending().length > 0 && (this.customUpload() || !!this.url()),
  );

  /** @ignore */
  protected readonly classes = computed(() => {
    const c = ['ui-file-upload', `_${this.mode()}`];
    if (this.size() !== 'default') c.push(`_${this.size()}`);
    if (this.dragging()) c.push('_dragging');
    if (this.disabled()) c.push('_disabled');
    return c.join(' ');
  });

  // --- Bound refs for custom templates (stable identities) -------------
  /** @ignore */ protected readonly clearFn = (): void => this.clear();
  /** @ignore */ protected readonly chooseFn = (): void => this.choose();
  /** @ignore */ protected readonly uploadFn = (): void => this.upload();

  // --- Public API ------------------------------------------------------

  /** Opens the native file picker. */
  choose(): void {
    if (this.disabled()) return;
    this.fileInput().nativeElement.click();
  }

  /**
   * Adds files obtained outside the picker (e.g. a camera capture) exactly like a selection or a
   * drop: validation and its messages, queue, then upload when `auto`.
   */
  add(files: FileList | readonly File[]): void {
    this.ingest(files);
  }

  /** Uploads all pending files (built-in XHR, or emits `uploadHandler`). */
  upload(): void {
    const pending = this.pending();
    if (!pending.length) return;

    if (this.customUpload()) {
      this.emitCustomUpload(pending);
      return;
    }
    const endpoint = this.url();
    if (!endpoint) return;
    for (const f of pending) this.xhrUpload(f, endpoint);
  }

  /**
   * Uploads a failed file again, without picking it anew: the queue still holds its `File`.
   * A failed file takes no room, so `fileLimit` and `maxTotalSize` are checked again (a refusal
   * keeps it failed, with its message). Ignores a file the queue does not hold or that has not
   * failed. Without `url` or `customUpload`, the file goes back to pending.
   */
  retry(target: UiUploadFile): void {
    const file = this.queue().find((f) => f.id === target.id);
    if (!file || file.status !== 'error' || this.disabled()) return;

    const others = this.queue().filter((f) => f.id !== file.id && f.status !== 'error');
    const limit = this.fileLimit();
    const maxTotal = this.maxTotalSize();
    let refusal: Pick<UiUploadErrorEvent, 'reason' | 'message'> | null = null;
    if (limit != null && this.currentCount() + others.length >= limit) {
      refusal = { reason: 'limit', message: formatLabel(this.limitReachedMessage(), limit) };
    } else if (
      maxTotal != null &&
      this.currentTotalSize() + totalSize(others) + file.size > maxTotal
    ) {
      const max = formatFileSize(maxTotal, this.sizeUnit());
      refusal = {
        reason: 'total-size',
        message: formatLabel(this.totalSizeExceededMessage(), file.name, max),
      };
    }
    if (refusal) {
      this.messages.set([refusal.message]);
      this.uploadError.emit({ file, ...refusal });
      return;
    }

    const retried: UiLocalUploadFile = {
      ...file,
      status: 'pending',
      progress: 0,
      error: undefined,
    };
    this.queue.update((files) => files.map((f) => (f.id === file.id ? retried : f)));
    this.messages.set([]);
    this.filesChange.emit(this.queue());

    const endpoint = this.url();
    if (this.customUpload()) this.emitCustomUpload([retried]);
    else if (endpoint) this.xhrUpload(retried, endpoint);
  }

  /**
   * Removes a queued file (aborts its upload, revokes its preview). A file the queue does not
   * hold (already handed over, or one of the app's) is ignored: the app removes those.
   */
  remove(target: UiUploadFile): void {
    const file = this.queue().find((f) => f.id === target.id);
    if (!file) return;
    this.drop(file);
    this.queue.update((files) => files.filter((f) => f.id !== file.id));
    this.removed.emit(file);
    this.filesChange.emit(this.queue());
  }

  /** Empties the queue (aborts the uploads in progress). The app's files are not touched. */
  clear(): void {
    for (const f of this.queue()) this.drop(f);
    this.queue.set([]);
    this.messages.set([]);
    this.resetInput();
    this.cleared.emit();
    this.filesChange.emit(this.queue());
  }

  // --- Native input / drop --------------------------------------------

  /** @ignore */
  protected onInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.ingest(input.files);
    // Reset so selecting the same file again re-triggers `change`.
    this.resetInput();
  }

  /** @ignore */
  protected onDragOver(event: DragEvent): void {
    if (this.disabled()) return;
    event.preventDefault();
    event.stopPropagation();
    this.dragging.set(true);
  }

  /** @ignore */
  protected onDragLeave(event: DragEvent): void {
    if (this.disabled()) return;
    event.preventDefault();
    // Ignore leave events bubbling from children still inside the zone.
    if (this.host.nativeElement.contains(event.relatedTarget as Node)) return;
    this.dragging.set(false);
  }

  /** @ignore */
  protected onDrop(event: DragEvent): void {
    if (this.disabled()) return;
    event.preventDefault();
    event.stopPropagation();
    this.dragging.set(false);
    this.ingest(event.dataTransfer?.files ?? null);
  }

  // --- Internals -------------------------------------------------------

  /** Validate + add files to the queue. */
  private ingest(list: FileList | readonly File[] | null): void {
    if (!list || !list.length || this.disabled()) return;

    const incoming = Array.from(list);
    const added: UiLocalUploadFile[] = [];
    const newMessages: string[] = [];
    const limit = this.fileLimit();
    const maxSize = this.maxFileSize();
    const maxTotal = this.maxTotalSize();
    // Room already taken: the app's files, plus the queue — except in single-file mode, where the
    // incoming file replaces the queued one. A failed upload is not stored anywhere: it takes none.
    const kept = this.multiple() ? this.queue().filter((f) => f.status !== 'error') : [];
    const keptCount = this.currentCount() + kept.length;
    const keptSize = this.currentTotalSize() + totalSize(kept);

    for (const file of incoming) {
      // Single-file mode: the new file replaces the current one, so only cap the incoming batch.
      if (!this.multiple() && added.length >= 1) break;

      const item = this.toUploadFile(file);

      if (!isFileTypeAccepted(file, this.accept())) {
        this.fail(item, 'type', formatLabel(this.invalidTypeMessage(), file.name), newMessages);
        continue;
      }
      if (maxSize != null && file.size > maxSize) {
        this.fail(item, 'size', formatLabel(this.invalidSizeMessage(), file.name), newMessages);
        continue;
      }
      if (maxTotal != null && keptSize + totalSize(added) + file.size > maxTotal) {
        const message = formatLabel(
          this.totalSizeExceededMessage(),
          file.name,
          formatFileSize(maxTotal, this.sizeUnit()),
        );
        this.fail(item, 'total-size', message, newMessages);
        continue;
      }
      if (limit != null && keptCount + added.length >= limit) {
        this.fail(item, 'limit', formatLabel(this.limitReachedMessage(), limit), newMessages);
        continue;
      }
      added.push(item);
    }

    this.messages.set(newMessages);
    if (!added.length) return;

    // Single-file mode: the new file replaces the queued one. The app's files are its own: hide
    // the zone, or replace explicitly once the new file is uploaded (see the docs).
    const replaced = this.multiple() ? [] : this.queue();
    for (const previous of replaced) this.drop(previous);
    this.queue.update((files) => (this.multiple() ? [...files, ...added] : added));
    for (const previous of replaced) this.removed.emit(previous);
    this.selected.emit(added);
    this.filesChange.emit(this.queue());

    if (this.auto()) this.upload();
  }

  private toUploadFile(file: File): UiLocalUploadFile {
    return {
      id: `uifu-${nextUploadId++}`,
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'pending',
      progress: 0,
      objectUrl: isImageFile(file) ? URL.createObjectURL(file) : undefined,
    };
  }

  private fail(
    item: UiLocalUploadFile,
    reason: UiUploadErrorEvent['reason'],
    message: string,
    sink: string[],
  ): void {
    this.revoke(item);
    sink.push(message);
    this.uploadError.emit({ file: { ...item, status: 'error', error: message }, reason, message });
  }

  /** Mutates one queued file (immutably) and pushes a new array reference. */
  private patch(id: string, changes: Partial<UiUploadFile>): void {
    this.queue.update((files) => files.map((f) => (f.id === id ? { ...f, ...changes } : f)));
  }

  /**
   * Hands an uploaded file over to the app: it leaves the queue and is emitted through
   * `uploaded`, completed, its preview URL revoked (the queue owned it; the `File` stays).
   */
  private handOver(id: string, xhr?: XMLHttpRequest): void {
    const file = this.queue().find((f) => f.id === id);
    if (!file) return;
    this.revoke(file);
    const done: UiLocalUploadFile = {
      ...file,
      status: 'completed',
      progress: 100,
      objectUrl: undefined,
    };
    this.queue.update((files) => files.filter((f) => f.id !== id));
    this.uploaded.emit({ files: [done], xhr });
    this.filesChange.emit(this.queue());
  }

  /** Aborts a queued file's upload and revokes its preview. */
  private drop(file: UiUploadFile): void {
    this.requests.get(file.id)?.abort();
    this.requests.delete(file.id);
    this.revoke(file);
  }

  private emitCustomUpload(pending: UiLocalUploadFile[]): void {
    for (const f of pending) this.patch(f.id, { status: 'uploading', progress: 0 });
    this.uploadHandler.emit({
      files: pending,
      setProgress: (file, progress) =>
        this.patch(file.id, {
          status: 'uploading',
          progress: Math.max(0, Math.min(100, progress)),
        }),
      markChecking: (file) => this.patch(file.id, { status: 'checking', progress: 0 }),
      markUploaded: (file) => this.handOver(file.id),
      markError: (file, msg) => {
        this.patch(file.id, { status: 'error', error: msg ?? this.uploadErrorMessage() });
        this.uploadError.emit({
          file,
          reason: 'upload',
          message: msg ?? this.uploadErrorMessage(),
        });
      },
    });
  }

  private xhrUpload(item: UiLocalUploadFile, endpoint: string): void {
    const xhr = new XMLHttpRequest();
    this.requests.set(item.id, xhr);
    this.patch(item.id, { status: 'uploading', progress: 0 });

    const body = new FormData();
    body.append(this.fieldName(), item.file, item.name);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable)
        this.patch(item.id, { progress: Math.round((e.loaded / e.total) * 100) });
    });
    xhr.addEventListener('load', () => {
      this.requests.delete(item.id);
      if (xhr.status >= 200 && xhr.status < 300) {
        this.handOver(item.id, xhr);
      } else {
        this.uploadFailed(item, formatLabel(this.httpErrorMessage(), xhr.status));
      }
    });
    xhr.addEventListener('error', () => this.uploadFailed(item, this.networkErrorMessage()));
    xhr.addEventListener('abort', () => this.requests.delete(item.id));

    xhr.open(this.method().toUpperCase(), endpoint, true);
    xhr.withCredentials = this.withCredentials();
    xhr.send(body);
  }

  private uploadFailed(item: UiUploadFile, message: string): void {
    this.requests.delete(item.id);
    this.patch(item.id, { status: 'error', error: message });
    this.uploadError.emit({ file: item, reason: 'upload', message });
  }

  private revoke(file: UiUploadFile): void {
    if (file.objectUrl) URL.revokeObjectURL(file.objectUrl);
  }

  private resetInput(): void {
    const el = this.fileInput().nativeElement;
    if (el) el.value = '';
  }
}

function totalSize(files: readonly UiUploadFile[]): number {
  return files.reduce((sum, f) => sum + f.size, 0);
}
