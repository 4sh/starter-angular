/**
 * TestBed spec for the `ui-file-upload` split (FSHSP-274): the drop zone only keeps the files it
 * has not handed over (its queue) and hands an uploaded file to the app; `ui-file-upload-list`
 * lists the app's files, with an openable name only on completed files and a total that leaves
 * failures out. Files are non-images, so no object URL is needed under jsdom.
 */
import { Component, reflectComponentType, signal, Type, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UiTooltip } from '@4sh/ui-kit/informative/ui-tooltip';
import { describe, expect, it } from 'vitest';
import { UiFileUpload } from './ui-file-upload';
import { UiFileUploadItem } from './ui-file-upload-item';
import { UiFileUploadList } from './ui-file-upload-list';
import {
  formatFileSize,
  storedUploadFile,
  UiFileSizeUnit,
  UiFileUploadItemActionLabels,
  UiFileUploadItemIcons,
  UiStoredFile,
  UiUploadErrorEvent,
  UiUploadEvent,
  UiUploadFile,
  UiUploadHandlerEvent,
} from './ui-file-upload.model';

/** Drop zone with a custom, automatic upload, and the limits fed by the app. */
@Component({
  imports: [UiFileUpload],
  template: `<ui-file-upload
    ariaLabel="Pièces"
    mode="drag"
    accept=".pdf,.txt"
    [multiple]="multiple()"
    [showControls]="false"
    [customUpload]="true"
    [auto]="true"
    [maxFileSize]="1000"
    [maxTotalSize]="300"
    [fileLimit]="3"
    [currentCount]="currentCount()"
    [currentTotalSize]="currentTotalSize()"
    (uploadHandler)="handled.push($event)"
    (uploaded)="uploaded.push($event)"
    (uploadError)="errors.push($event)"
    (removed)="removed.push($event)"
  />`,
})
class UploadHost {
  readonly upload = viewChild.required(UiFileUpload);
  readonly multiple = signal(true);
  readonly currentCount = signal(0);
  readonly currentTotalSize = signal(0);
  readonly handled: UiUploadHandlerEvent[] = [];
  readonly uploaded: UiUploadEvent[] = [];
  readonly errors: UiUploadErrorEvent[] = [];
  readonly removed: UiUploadFile[] = [];
}

/** The list, fed by the app. */
@Component({
  imports: [UiFileUploadList],
  template: `<ui-file-upload-list
      [files]="files()"
      [openable]="true"
      [showTotal]="true"
      [showProgress]="showProgress()"
      [sizeUnit]="sizeUnit()"
      [cancelable]="cancelable()"
      [retryable]="retryable()"
      [replaceable]="replaceable()"
      [icons]="icons()"
      [actionLabels]="actionLabels()"
      [removeAriaLabel]="removeAriaLabel()"
      [fileActionsTemplate]="actions"
      (openRequest)="opened.push($event)"
      (removeRequest)="removed.push($event)"
      (cancelRequest)="canceled.push($event)"
      (retryRequest)="retried.push($event)"
      (replaceRequest)="replaced.push($event)"
    />
    <ng-template #actions let-file>
      <button type="button" class="see">Voir {{ file.name }}</button>
    </ng-template>`,
})
class ListHost {
  readonly files = signal<UiUploadFile[]>([]);
  readonly showProgress = signal(true);
  readonly sizeUnit = signal<UiFileSizeUnit>('byte');
  readonly cancelable = signal(true);
  readonly icons = signal<Partial<UiFileUploadItemIcons>>({});
  readonly actionLabels = signal<Partial<UiFileUploadItemActionLabels>>({});
  readonly removeAriaLabel = signal('Supprimer le fichier');
  readonly canceled: UiUploadFile[] = [];
  readonly retryable = signal(false);
  readonly retried: UiUploadFile[] = [];
  readonly replaceable = signal(false);
  readonly replaced: UiUploadFile[] = [];
  readonly opened: UiUploadFile[] = [];
  readonly removed: UiUploadFile[] = [];
}

const CONTRACT: UiStoredFile = {
  id: 'srv-1',
  name: 'contrat.pdf',
  size: 200,
  type: 'application/pdf',
};

function pdf(name: string, size: number): File {
  return new File(['x'.repeat(size)], name, { type: 'application/pdf' });
}

async function flush(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
}

function query<T extends Element>(fixture: ComponentFixture<unknown>, selector: string): T[] {
  return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));
}

async function setupUpload() {
  await TestBed.configureTestingModule({ imports: [UploadHost] }).compileComponents();
  const fixture = TestBed.createComponent(UploadHost);
  await flush(fixture);
  const host = fixture.componentInstance;
  return { fixture, host, upload: host.upload() };
}

async function setupList(files: UiUploadFile[]) {
  await TestBed.configureTestingModule({ imports: [ListHost] }).compileComponents();
  const fixture = TestBed.createComponent(ListHost);
  fixture.componentInstance.files.set(files);
  await flush(fixture);
  return { fixture, host: fixture.componentInstance };
}

function names(files: readonly UiUploadFile[]): string[] {
  return files.map((f) => f.name);
}

describe('UiFileUpload — a drop zone keeping only its queue (FSHSP-274)', () => {
  it('queues a file from add() and hands it to uploadHandler, without drawing any list', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('photo.pdf', 50)]);
    await flush(fixture);

    expect(names(upload.files())).toEqual(['photo.pdf']);
    expect(upload.files()[0].status).toBe('uploading');
    expect(host.handled[0].files[0].file).toBeInstanceOf(File);
    expect(query(fixture, 'ui-file-upload-item, ui-file-upload-list')).toHaveLength(0);
  });

  it('hands an uploaded file over: it leaves the queue and comes out through uploaded', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('photo.pdf', 50)]);
    await flush(fixture);
    host.handled[0].markUploaded(host.handled[0].files[0]);
    await flush(fixture);

    expect(upload.files()).toEqual([]);
    expect(host.uploaded).toHaveLength(1);
    expect(host.uploaded[0].files[0]).toMatchObject({
      name: 'photo.pdf',
      status: 'completed',
      progress: 100,
    });
    expect(host.uploaded[0].files[0].file).toBeInstanceOf(File);
  });

  it('shows a file the handler checks before sending it (FSHSP-281)', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('photo.pdf', 50)]);
    await flush(fixture);
    const [file] = host.handled[0].files;
    host.handled[0].markChecking(file);
    expect(upload.files()[0].status).toBe('checking');
    host.handled[0].setProgress(file, 20);
    expect(upload.files()[0]).toMatchObject({ status: 'uploading', progress: 20 });
  });

  it('uploads a failed file again on retry(), without picking it anew (FSHSP-285)', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('rate.pdf', 50)]);
    await flush(fixture);
    host.handled[0].markError(host.handled[0].files[0], 'Erreur réseau');
    await flush(fixture);

    upload.retry(upload.files()[0]);
    await flush(fixture);
    expect(host.handled).toHaveLength(2);
    expect(host.handled[1].files[0].file).toBe(host.handled[0].files[0].file);
    expect(upload.files()[0]).toMatchObject({ status: 'uploading', error: undefined });
  });

  it('checks the limits again on retry(): a refusal keeps the file failed (FSHSP-285)', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('rate.pdf', 200)]);
    await flush(fixture);
    host.handled[0].markError(host.handled[0].files[0]);
    upload.add([pdf('ok.pdf', 200)]);
    await flush(fixture);

    upload.retry(upload.files()[0]);
    await flush(fixture);
    expect(upload.files()[0].status).toBe('error');
    expect(host.errors.at(-1)?.reason).toBe('total-size');
    expect(host.handled).toHaveLength(2);
  });

  it('keeps a failed upload in the queue, outside maxTotalSize', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('rate.pdf', 200)]);
    await flush(fixture);
    host.handled[0].markError(host.handled[0].files[0]);
    await flush(fixture);

    upload.add([pdf('nouveau.pdf', 200)]);
    await flush(fixture);
    expect(upload.files().map((f) => [f.name, f.status])).toEqual([
      ['rate.pdf', 'error'],
      ['nouveau.pdf', 'uploading'],
    ]);
    expect(host.errors.map((e) => e.reason)).toEqual(['upload']);
  });

  it('validates add() like a selection, refusal messages included', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([new File(['x'], 'image.png', { type: 'image/png' }), pdf('big.pdf', 2000)]);
    await flush(fixture);

    expect(upload.files()).toEqual([]);
    expect(host.errors.map((e) => e.reason)).toEqual(['type', 'size']);
    expect(query(fixture, '.ui-file-upload-message')).toHaveLength(2);
  });

  it('counts the app files (currentTotalSize) in maxTotalSize', async () => {
    const { fixture, host, upload } = await setupUpload();
    host.currentTotalSize.set(200);
    await flush(fixture);
    upload.add([pdf('trop.pdf', 150), pdf('ok.pdf', 80)]);
    await flush(fixture);

    expect(names(upload.files())).toEqual(['ok.pdf']);
    expect(host.errors.map((e) => e.reason)).toEqual(['total-size']);
    expect(host.errors[0].message).toBe('Taille totale dépassée (300 B max) : trop.pdf');
  });

  it('counts the app files (currentCount) in fileLimit', async () => {
    const { fixture, host, upload } = await setupUpload();
    host.currentCount.set(2);
    await flush(fixture);
    upload.add([pdf('a.pdf', 10), pdf('b.pdf', 10)]);
    await flush(fixture);

    expect(names(upload.files())).toEqual(['a.pdf']);
    expect(host.errors.map((e) => e.reason)).toEqual(['limit']);
  });

  it('removes a queued file, and ignores a file it does not hold', async () => {
    const { fixture, host, upload } = await setupUpload();
    upload.add([pdf('photo.pdf', 50)]);
    await flush(fixture);

    upload.remove(storedUploadFile(CONTRACT));
    expect(host.removed).toEqual([]);
    upload.remove(upload.files()[0]);
    await flush(fixture);
    expect(upload.files()).toEqual([]);
    expect(names(host.removed)).toEqual(['photo.pdf']);
  });

  it('empties the queue on clear()', async () => {
    const { fixture, upload } = await setupUpload();
    upload.add([pdf('a.pdf', 10), pdf('b.pdf', 10)]);
    await flush(fixture);

    upload.clear();
    await flush(fixture);
    expect(upload.files()).toEqual([]);
  });

  it('replaces the queued file in single-file mode', async () => {
    const { fixture, host, upload } = await setupUpload();
    host.multiple.set(false);
    await flush(fixture);
    upload.add([pdf('a.pdf', 10)]);
    await flush(fixture);
    upload.add([pdf('b.pdf', 10)]);
    await flush(fixture);

    expect(names(upload.files())).toEqual(['b.pdf']);
    expect(names(host.removed)).toEqual(['a.pdf']);
  });
});

describe('UiFileUploadList — the app list (FSHSP-274)', () => {
  const uploading: UiUploadFile = {
    id: 'up-1',
    name: 'envoi.pdf',
    size: 40,
    type: '',
    status: 'uploading',
    progress: 30,
  };
  const failed: UiUploadFile = {
    id: 'up-2',
    name: 'rate.pdf',
    size: 500,
    type: '',
    status: 'error',
    progress: 0,
    error: 'Erreur 500',
  };

  it('lists the files it is given, in order', async () => {
    const { fixture } = await setupList([storedUploadFile(CONTRACT), uploading, failed]);
    const rows = query(fixture, '.ui-file-upload-item-name').map((el) => el.textContent?.trim());
    expect(rows).toEqual(['contrat.pdf', 'envoi.pdf', 'rate.pdf']);
  });

  it('makes only the completed file name openable', async () => {
    const { fixture, host } = await setupList([storedUploadFile(CONTRACT), uploading, failed]);
    const buttons = query<HTMLButtonElement>(fixture, 'button.ui-file-upload-item-name');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Ouvrir contrat.pdf']);

    buttons[0].click();
    await flush(fixture);
    expect(host.opened.map((f) => f.id)).toEqual(['srv-1']);
  });

  it('leaves the failed files out of the total', async () => {
    const { fixture } = await setupList([storedUploadFile(CONTRACT), uploading, failed]);
    const total = query(fixture, '.ui-file-upload-list-total')[0];
    expect(total.textContent?.trim()).toBe('2 fichiers · 240 B');
  });

  it('shows an upload percentage and progress bar by default', async () => {
    const { fixture } = await setupList([uploading]);
    expect(query(fixture, '.ui-file-upload-item-meta')[0].textContent?.trim()).toBe('40 B · 30 %');
    expect(query(fixture, '[role="progressbar"]')).toHaveLength(1);
  });

  it('hides them with showProgress off, keeping the spinner and the size (FSHSP-278)', async () => {
    const { fixture, host } = await setupList([uploading]);
    host.showProgress.set(false);
    await flush(fixture);
    expect(query(fixture, '.ui-file-upload-item-meta')[0].textContent?.trim()).toBe('40 B');
    expect(query(fixture, '[role="progressbar"]')).toHaveLength(0);
    expect(query(fixture, 'ui-spinner')).toHaveLength(1);
  });

  it('shows a checked file with its status and an indeterminate bar (FSHSP-281)', async () => {
    const checking: UiUploadFile = { ...uploading, status: 'checking', progress: 0 };
    const { fixture } = await setupList([checking]);
    expect(query(fixture, '.ui-file-upload-item-meta')[0].textContent?.trim()).toBe(
      '40 B · Vérification du fichier…',
    );
    const bars = query(fixture, '[role="progressbar"]');
    expect(bars).toHaveLength(1);
    expect(bars[0].hasAttribute('aria-valuenow')).toBe(false);
    expect(bars[0].getAttribute('aria-label')).toBe('Vérification du fichier… : envoi.pdf');
  });

  it('shows the sizes and the total in octets with sizeUnit="octet" (FSHSP-283)', async () => {
    const { fixture, host } = await setupList([storedUploadFile(CONTRACT), uploading]);
    host.sizeUnit.set('octet');
    await flush(fixture);
    const metas = query(fixture, '.ui-file-upload-item-meta').map((el) => el.textContent?.trim());
    expect(metas).toEqual(['200 o', '40 o · 30 %']);
    expect(query(fixture, '.ui-file-upload-list-total')[0].textContent?.trim()).toBe(
      '2 fichiers · 240 o',
    );
  });

  it('emits removeRequest with the file, and renders the row actions', async () => {
    const { fixture, host } = await setupList([storedUploadFile(CONTRACT)]);
    expect(query(fixture, '.see').map((el) => el.textContent?.trim())).toEqual([
      'Voir contrat.pdf',
    ]);

    query<HTMLButtonElement>(fixture, '.ui-file-upload-item-action._remove')[0].click();
    await flush(fixture);
    expect(host.removed.map((f) => f.id)).toEqual(['srv-1']);
  });
});

// --- The action of each stage (FSHSP-282) ---------------------------------
describe('UiFileUploadItem — an action per stage (FSHSP-282)', () => {
  const uploading: UiUploadFile = {
    id: 'up-1',
    name: 'envoi.pdf',
    size: 40,
    type: '',
    status: 'uploading',
    progress: 30,
  };
  const actions = (fixture: ComponentFixture<unknown>) =>
    query<HTMLButtonElement>(fixture, '.ui-file-upload-item-action').map((b) =>
      b.getAttribute('aria-label'),
    );

  it('offers a cancel button instead of the trash while uploading, and emits cancelRequest', async () => {
    const { fixture, host } = await setupList([uploading, storedUploadFile(CONTRACT)]);
    expect(actions(fixture)).toEqual([
      "Annuler l'envoi : envoi.pdf",
      'Supprimer le fichier : contrat.pdf',
    ]);

    query<HTMLButtonElement>(fixture, '.ui-file-upload-item-action._cancel')[0].click();
    await flush(fixture);
    expect(host.canceled.map((f) => f.id)).toEqual(['up-1']);
    expect(host.removed).toEqual([]);
  });

  it('offers retry on a failed file when retryable, and emits retryRequest', async () => {
    const failed: UiUploadFile = { ...uploading, status: 'error', error: 'Erreur réseau' };
    const { fixture, host } = await setupList([failed]);
    expect(actions(fixture)).toEqual(['Supprimer le fichier : envoi.pdf']);

    host.retryable.set(true);
    await flush(fixture);
    expect(actions(fixture)).toEqual([
      "Réessayer l'envoi : envoi.pdf",
      'Supprimer le fichier : envoi.pdf',
    ]);
    query<HTMLButtonElement>(fixture, '.ui-file-upload-item-action._retry')[0].click();
    await flush(fixture);
    expect(host.retried.map((f) => f.id)).toEqual(['up-1']);
  });

  it('offers replace on a completed file only when replaceable, and emits replaceRequest', async () => {
    const failed: UiUploadFile = { ...uploading, id: 'up-2', status: 'error' };
    const { fixture, host } = await setupList([storedUploadFile(CONTRACT), uploading, failed]);
    host.replaceable.set(true);
    await flush(fixture);
    const replace = query<HTMLButtonElement>(fixture, '.ui-file-upload-item-action._replace');
    expect(replace.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Remplacer le fichier : contrat.pdf',
    ]);

    replace[0].click();
    await flush(fixture);
    expect(host.replaced.map((f) => f.id)).toEqual(['srv-1']);
  });

  it('keeps the trash while uploading when not cancelable', async () => {
    const { fixture, host } = await setupList([uploading]);
    host.cancelable.set(false);
    await flush(fixture);
    expect(actions(fixture)).toEqual(['Supprimer le fichier : envoi.pdf']);
  });

  it('takes its icons from a partial map, by status and by action', async () => {
    const { fixture, host } = await setupList([storedUploadFile(CONTRACT)]);
    host.icons.set({ completed: 'file-circle-check', remove: 'xmark' });
    await flush(fixture);
    const names = query(fixture, 'ui-icon i').map((el) => el.className);
    expect(names.some((c) => c.includes('fa-file-circle-check'))).toBe(true);
    expect(names.some((c) => c.includes('fa-xmark'))).toBe(true);
    expect(names.some((c) => c.includes('fa-trash'))).toBe(false);
  });
});

// --- Tooltips of the row actions (FSHSP-291) -------------------------------
describe('UiFileUploadItem — a tooltip on each action (FSHSP-291)', () => {
  const uploading: UiUploadFile = {
    id: 'up-1',
    name: 'envoi.pdf',
    size: 40,
    type: '',
    status: 'uploading',
    progress: 30,
  };
  const failed: UiUploadFile = { ...uploading, id: 'up-2', status: 'error' };
  /** Tooltip text of every action button, in DOM order. */
  const tooltips = (fixture: ComponentFixture<unknown>) =>
    fixture.debugElement
      .queryAll(By.directive(UiTooltip))
      .filter((de) => de.nativeElement.classList.contains('ui-file-upload-item-action'))
      .map((de) => de.injector.get(UiTooltip).content());

  it('shows the label of each action, without the file name', async () => {
    const { fixture, host } = await setupList([uploading, failed, storedUploadFile(CONTRACT)]);
    host.retryable.set(true);
    host.replaceable.set(true);
    await flush(fixture);
    expect(tooltips(fixture)).toEqual([
      "Annuler l'envoi",
      "Réessayer l'envoi",
      'Supprimer le fichier',
      'Remplacer le fichier',
      'Supprimer le fichier',
    ]);
  });

  it('takes its text from actionLabels and removeAriaLabel, like the accessible names', async () => {
    const { fixture, host } = await setupList([failed]);
    host.retryable.set(true);
    host.actionLabels.set({ retry: 'Relancer' });
    host.removeAriaLabel.set('Retirer');
    await flush(fixture);
    expect(tooltips(fixture)).toEqual(['Relancer', 'Retirer']);
    expect(
      query(fixture, '.ui-file-upload-item-action').map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Relancer : envoi.pdf', 'Retirer : envoi.pdf']);
  });
});

// --- Requests vs orders (FSHSP-277) --------------------------------------
//
// Angular treats an unknown output as a native DOM event: `(remove)` written on the zone
// instead of `(removed)` compiled silently and was never called. The list and the row
// therefore share no name with the zone: their outputs are requests (`…Request`).
describe('UiFileUploadList / UiFileUploadItem — outputs named as requests (FSHSP-277)', () => {
  const outputs = (type: Type<unknown>): string[] =>
    reflectComponentType(type)!.outputs.map((o) => o.templateName);
  const zoneNames = [
    ...outputs(UiFileUpload),
    ...Object.getOwnPropertyNames(UiFileUpload.prototype).filter((n) => n !== 'constructor'),
  ];

  it('gives the list and the row no output named like a zone output or method', () => {
    for (const type of [UiFileUploadList, UiFileUploadItem]) {
      expect(outputs(type).filter((name) => zoneNames.includes(name))).toEqual([]);
    }
  });

  it('names every list and row output as a request', () => {
    for (const type of [UiFileUploadList, UiFileUploadItem]) {
      expect(outputs(type).every((name) => name.endsWith('Request'))).toBe(true);
    }
  });
});

describe('formatFileSize — octet or byte (FSHSP-283)', () => {
  it('keeps the value and changes the symbol', () => {
    expect(formatFileSize(2_621_440)).toBe('2.5 MB');
    expect(formatFileSize(2_621_440, 'octet')).toBe('2.5 Mo');
    expect(formatFileSize(1536, 'octet')).toBe('1.5 Ko');
    expect(formatFileSize(0, 'octet')).toBe('0 o');
  });
});
