import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { UiFileUpload } from '@4sh/ui-kit/forms/ui-file-upload';
import { UiFileUploadList } from '@4sh/ui-kit/forms/ui-file-upload';
import {
  storedUploadFile,
  UiStoredFile,
  UiUploadFile,
  UiUploadHandlerEvent,
} from '@4sh/ui-kit/forms/ui-file-upload';

/**
 * Simulated upload: advances each file's progress on a timer, then marks it
 * complete. Stands in for a real endpoint so the progress + spinner are visible
 * in Storybook (a real integration would set `url` or do the work in here).
 */
function simulateUpload(event: UiUploadHandlerEvent): void {
  event.files.forEach((file, index) => {
    let progress = 0;
    const tick = (): void => {
      progress += 12 + Math.random() * 18;
      if (progress >= 100) {
        event.setProgress(file, 100);
        event.markUploaded(file);
      } else {
        event.setProgress(file, progress);
        setTimeout(tick, 260);
      }
    };
    setTimeout(tick, 200 + index * 180);
  });
}

/**
 * Template helpers: the app owns its list (`done`, the files handed over by `uploaded`) and shows
 * it with the zone's queue (`up.files()`) in a `ui-file-upload-list`.
 */
const listHelpers = {
  merge: (a: readonly UiUploadFile[], b: readonly UiUploadFile[]): UiUploadFile[] => [...a, ...b],
  without: (list: readonly UiUploadFile[], file: UiUploadFile): UiUploadFile[] =>
    list.filter((f) => f.id !== file.id),
  sizeOf: (list: readonly UiUploadFile[]): number => list.reduce((sum, f) => sum + f.size, 0),
};

const meta: Meta<UiFileUpload> = {
  title: 'Components/ui/forms/ui-file-upload',
  component: UiFileUpload,
  decorators: [moduleMetadata({ imports: [UiFileUpload, UiFileUploadList] })],
  parameters: {
    layout: 'centered',
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/GZww5hdUA49LB8XWeWP6tl/-Projet----UI-Kit?node-id=155-2535&t=inUHXSiILDu9zvad-1',
    },
  },
  argTypes: {
    mode: {
      control: { type: 'inline-radio' },
      options: ['field', 'drag'],
      description: 'Disposition : champ compact ou zone de glisser-déposer.',
      table: { type: { summary: 'UiFileUploadMode' }, defaultValue: { summary: '"field"' } },
    },
    size: {
      control: { type: 'inline-radio' },
      options: ['default', 'small'],
      table: { type: { summary: 'UiFileUploadSize' }, defaultValue: { summary: '"default"' } },
    },
    multiple: {
      control: { type: 'boolean' },
      description: 'Autorise la sélection de plusieurs fichiers.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    name: {
      control: { type: 'text' },
      description:
        "Nom natif : un `<form>` englobant soumet les fichiers de la file d'attente sous ce nom.",
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    accept: {
      control: { type: 'text' },
      description: 'Filtre natif de type MIME/extension (ex. "image/*,.pdf").',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    auto: {
      control: { type: 'boolean' },
      description: 'Téléverse chaque fichier dès sa sélection.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    customUpload: {
      control: { type: 'boolean' },
      description: 'Délègue le téléversement à la sortie `uploadHandler`.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    disabled: {
      control: { type: 'boolean' },
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    hint: {
      control: { type: 'text' },
      description: 'Petit texte indicatif sous la zone (types acceptés, taille max).',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    ripple: {
      control: false,
      description:
        "Onde de pression sur la zone de dépôt et les actions quand l'effet ripple est activé (`provideUiRipple()` ou `[uiRippleScope]`). `false` la coupe sur ce composant, même en activation globale.",
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    sizeUnit: {
      control: false,
      description:
        'Unité des tailles dans les messages de refus (`maxTotalSize`) : `octet` (o, Ko, Mo) ou `byte` (B, KB, MB).',
      table: { type: { summary: 'UiFileSizeUnit' }, defaultValue: { summary: '"byte"' } },
    },
    maxFileSize: {
      control: false,
      description: 'Taille maximale par fichier, en octets.',
      table: { type: { summary: 'number' }, defaultValue: { summary: 'undefined' } },
    },
    fileLimit: {
      control: false,
      description:
        "Nombre maximal de fichiers : `currentCount` plus la file d'attente, fichiers en échec exclus.",
      table: { type: { summary: 'number' }, defaultValue: { summary: 'undefined' } },
    },
    maxTotalSize: {
      control: false,
      description:
        "Taille maximale de l'ensemble, en octets : `currentTotalSize` plus la file d'attente, fichiers en échec exclus.",
      table: { type: { summary: 'number' }, defaultValue: { summary: 'undefined' } },
    },
    currentCount: {
      control: false,
      description:
        "Nombre de fichiers que l'application détient déjà (enregistrés côté serveur, par exemple), compté par `fileLimit`.",
      table: { type: { summary: 'number' }, defaultValue: { summary: '0' } },
    },
    currentTotalSize: {
      control: false,
      description:
        "Taille des fichiers que l'application détient déjà, en octets, comptée par `maxTotalSize`.",
      table: { type: { summary: 'number' }, defaultValue: { summary: '0' } },
    },
    url: {
      control: false,
      description: "Point d'accès de l'uploader intégré.",
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    method: {
      control: false,
      description: "Méthode HTTP de l'uploader intégré.",
      table: { type: { summary: "'post' | 'put'" }, defaultValue: { summary: '"post"' } },
    },
    fieldName: {
      control: false,
      description: 'Nom du champ utilisé pour chaque fichier dans le corps multipart.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"files"' } },
    },
    withCredentials: {
      control: false,
      description:
        "Envoie les identifiants (cookies) avec la requête d'envoi de l'uploader intégré.",
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    showControls: {
      control: false,
      description: "Affiche les boutons Envoyer/Annuler de la barre d'outils (mode drag).",
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    browseLabel: {
      control: false,
      description: 'Libellé du bouton Parcourir.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Parcourir"' } },
    },
    chooseLabel: {
      control: false,
      description: 'Placeholder affiché en mode champ avant toute sélection.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Choisir un fichier…"' } },
    },
    uploadLabel: {
      control: false,
      description: "Libellé du bouton Envoyer de la barre d'outils (mode drag).",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Téléverser"' } },
    },
    cancelLabel: {
      control: false,
      description: "Libellé du bouton de la barre d'outils qui vide la file d'attente (mode drag).",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Effacer"' } },
    },
    dragLinkLabel: {
      control: false,
      description: 'Lien et invite de la zone de glisser-déposer.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Cliquer pour téléverser"' },
      },
    },
    dragPromptLabel: {
      control: false,
      description: 'Texte après le lien de la zone de glisser-déposer (mode drag).',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"ou glisser-déposer les fichiers ici"' },
      },
    },
    ariaLabel: {
      control: false,
      description: "Nom accessible de l'ensemble du contrôle.",
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Téléversement de fichiers"' },
      },
    },
    filesSummaryLabel: {
      control: false,
      description:
        'Résumé multi-fichiers en mode champ, où `{0}` est remplacé par le nombre de fichiers.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"{0} fichiers"' } },
    },
    invalidTypeMessage: {
      control: false,
      description:
        'Message de rejet : type de fichier non accepté, où `{0}` est le nom du fichier.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Type de fichier non autorisé : {0}"' },
      },
    },
    invalidSizeMessage: {
      control: false,
      description: 'Message de rejet : fichier trop volumineux, où `{0}` est le nom du fichier.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Fichier trop volumineux : {0}"' },
      },
    },
    totalSizeExceededMessage: {
      control: false,
      description:
        'Message de rejet : `maxTotalSize` dépassée, où `{0}` est le nom du fichier et `{1}` la limite.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Taille totale dépassée ({1} max) : {0}"' },
      },
    },
    limitReachedMessage: {
      control: false,
      description: 'Message de rejet : `fileLimit` atteint, où `{0}` est la limite.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Nombre maximum de fichiers atteint ({0})."' },
      },
    },
    uploadErrorMessage: {
      control: false,
      description: 'Erreur affichée quand un envoi échoue sans message du serveur.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Échec du téléversement"' } },
    },
    networkErrorMessage: {
      control: false,
      description: "Erreur affichée quand la requête d'envoi échoue au niveau réseau.",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Erreur réseau"' } },
    },
    httpErrorMessage: {
      control: false,
      description: 'Erreur affichée sur une réponse non 2xx, où `{0}` est le statut HTTP.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Erreur {0}"' } },
    },
    toolbarTemplate: {
      control: false,
      description:
        "Contenu personnalisé de la barre d'outils (contexte : `{ $implicit: UiLocalUploadFile[], choose, upload, clear }`).",
      table: { type: { summary: 'TemplateRef<unknown>' }, defaultValue: { summary: 'undefined' } },
    },
  },
  args: {
    mode: 'field',
    size: 'default',
    multiple: false,
    auto: false,
    customUpload: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<UiFileUpload>;

/**
 * Basic — sélection de fichiers avec prise en charge du glisser-déposer
 * (équivalent du type « Field »). Le champ résume les fichiers choisis.
 */
export const Basic: Story = {
  args: {
    mode: 'field',
    multiple: true,
    accept: 'image/*',
    ariaLabel: 'Téléverser des fichiers',
  },
};

/**
 * Auto — avec `auto`, un fichier est téléversé instantanément après sa sélection. La zone ne
 * dessine pas de liste : l'application montre ses fichiers et la file d'attente de la zone
 * (`files()`) avec `ui-file-upload-list`.
 */
export const Auto: Story = {
  render: (args) => ({
    props: { ...args, ...listHelpers, done: [], onUploadHandler: simulateUpload },
    template: `
      <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          [mode]="mode" [size]="size" [multiple]="multiple" [accept]="accept"
          [auto]="true" [customUpload]="true" [hint]="hint"
          ariaLabel="Téléversement automatique"
          (uploadHandler)="onUploadHandler($event)"
          (uploaded)="done = merge(done, $event.files)"
        />
        <ui-file-upload-list [files]="merge(done, up.files())" [size]="size"
          (removeRequest)="done = without(done, $event); up.remove($event)"
          (cancelRequest)="up.remove($event)" />
      </div>
    `,
  }),
  args: { mode: 'field', multiple: true, accept: 'image/*' },
};

/**
 * Advanced — glisser-déposer, multi-fichiers, suivi de progression et validations
 * (type + taille + nombre). `currentCount` donne à la zone les fichiers déjà détenus par
 * l'application, pour que `fileLimit` les compte.
 */
export const Advanced: Story = {
  render: (args) => ({
    props: { ...args, ...listHelpers, done: [], onUploadHandler: simulateUpload },
    template: `
      <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          [mode]="mode" [size]="size" [multiple]="true" [customUpload]="true"
          accept="image/*,.pdf"
          [maxFileSize]="5242880"
          [fileLimit]="5"
          [currentCount]="done.length"
          hint="JPG, PNG, PDF · 5 fichiers max · 5 Mo par fichier"
          ariaLabel="Téléverser des documents"
          (uploadHandler)="onUploadHandler($event)"
          (uploaded)="done = merge(done, $event.files)"
        />
        <ui-file-upload-list [files]="merge(done, up.files())" [size]="size"
          (removeRequest)="done = without(done, $event); up.remove($event)"
          (cancelRequest)="up.remove($event)" />
      </div>
    `,
  }),
  args: { mode: 'drag', size: 'default' },
};

const STORED_FILES: UiStoredFile[] = [
  { id: 'srv-1', name: 'contrat-signe.pdf', size: 1_258_291, type: 'application/pdf' },
  { id: 'srv-2', name: 'piece-identite.jpg', size: 734_003, type: 'image/jpeg' },
];

/**
 * Fichiers enregistrés — l'application tient la liste des pièces (`storedUploadFile()` en fait
 * des lignes) et y ajoute chaque envoi réussi (`uploaded`). La liste rend le nom des pièces
 * cliquable (`openable` → `openRequest`, pas sur un envoi en cours ou en échec), ajoute une action
 * « Voir » (`fileActionsTemplate`) et affiche le total (`showTotal`, échecs exclus). La zone
 * reçoit la taille déjà occupée (`currentTotalSize`) pour plafonner l'ensemble (`maxTotalSize`).
 */
export const StoredFiles: Story = {
  render: (args) => ({
    props: {
      ...args,
      ...listHelpers,
      saved: STORED_FILES.map(storedUploadFile),
      lastOpened: '',
      onUploadHandler: simulateUpload,
    },
    template: `
      <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          mode="drag" [multiple]="true" [customUpload]="true" [auto]="true"
          accept="image/*,.pdf"
          [maxTotalSize]="5242880"
          [currentTotalSize]="sizeOf(saved)"
          hint="JPG, PNG, PDF · 5 Mo au total"
          ariaLabel="Pièces du dossier"
          (uploadHandler)="onUploadHandler($event)"
          (uploaded)="saved = merge(saved, $event.files)"
        />
        <ui-file-upload-list
          [files]="merge(saved, up.files())"
          [openable]="true"
          [showTotal]="true"
          [fileActionsTemplate]="actions"
          ariaLabel="Pièces du dossier"
          (openRequest)="lastOpened = $event.name"
          (removeRequest)="saved = without(saved, $event); up.remove($event)"
          (cancelRequest)="up.remove($event)"
        />
        <ng-template #actions let-f let-open="openRequest">
          @if (f.status === 'completed') {
            <button type="button" class="sb-see" (click)="open(f)">Voir</button>
          }
        </ng-template>
        <p style="margin: 0; color: var(--global-text-muted)">
          Dernier fichier ouvert : {{ lastOpened || '—' }}
        </p>
        <style>
          .sb-see { padding:2px 8px; border:none; border-radius:6px; background:transparent;
            color:var(--actions-low-content-default); font-weight:700; cursor:pointer; }
        </style>
      </div>
    `,
  }),
  args: {},
};

/**
 * Fichier unique — l'application masque la zone tant qu'une pièce est présente. Le
 * remplacement est explicite (« Remplacer ») et l'ancienne pièce reste en place jusqu'à la
 * réussite du nouvel envoi (`uploaded`, où l'application supprime l'ancienne côté serveur) :
 * un échec ne laisse pas le formulaire sans pièce. La zone est masquée d'après la seule pièce
 * de l'application (`piece`), jamais d'après sa file (`up.files()`), et en `[hidden]` : un
 * `@if` la détruirait avec l'envoi en cours.
 */
export const SingleFile: Story = {
  render: (args) => ({
    props: {
      ...args,
      ...listHelpers,
      piece: [storedUploadFile(STORED_FILES[0])],
      replacing: false,
      onUploadHandler: simulateUpload,
    },
    template: `
      <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload-list [files]="merge(piece, up.files())"
          (removeRequest)="piece = without(piece, $event); up.remove($event)"
          (cancelRequest)="up.remove($event)">
        </ui-file-upload-list>
        @if (piece.length && !replacing) {
          <div>
            <button type="button" class="sb-see" (click)="replacing = true">Remplacer</button>
          </div>
        }
        <ui-file-upload #up
          [hidden]="piece.length > 0 && !replacing"
          mode="drag" [customUpload]="true" [auto]="true"
          accept=".pdf"
          hint="PDF uniquement"
          ariaLabel="Contrat signé"
          (uploadHandler)="onUploadHandler($event)"
          (uploaded)="piece = $event.files; replacing = false"
        />
        <style>
          .sb-see { padding:2px 8px; border:none; border-radius:6px; background:transparent;
            color:var(--actions-low-content-default); font-weight:700; cursor:pointer; }
        </style>
      </div>
    `,
  }),
  args: {},
};

/**
 * Custom Upload — l'implémentation du téléversement peut être remplacée en
 * activant `customUpload` et en fournissant un gestionnaire personnalisé.
 */
export const CustomUpload: Story = {
  render: (args) => ({
    props: {
      ...args,
      ...listHelpers,
      done: [],
      onUploadHandler: (event: UiUploadHandlerEvent) => {
        // Ici : contrôlez puis envoyez `event.files` vers votre propre service / SDK, en
        // signalant la vérification, la progression et l'issue via les callbacks fournis.
        event.files.forEach((file) => event.markChecking(file));
        setTimeout(() => simulateUpload(event), 1200);
      },
    },
    template: `
      <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          mode="drag" [multiple]="true" [customUpload]="true"
          accept="image/*"
          hint="Gestionnaire de téléversement personnalisé"
          ariaLabel="Téléversement personnalisé"
          (uploadHandler)="onUploadHandler($event)"
          (uploaded)="done = merge(done, $event.files)"
        />
        <ui-file-upload-list [files]="merge(done, up.files())"
          (removeRequest)="done = without(done, $event); up.remove($event)"
          (cancelRequest)="up.remove($event)" />
      </div>
    `,
  }),
  args: {},
};

/**
 * Réessayer — un envoi échoue (ici, le premier essai de chaque fichier) : la ligne propose
 * « Réessayer » (`retryable`), et l'application relance l'envoi avec `retry()`, sans faire
 * choisir le fichier de nouveau.
 */
export const RetryFailedUpload: Story = {
  render: (args) => {
    const failedOnce = new Set<string>();
    return {
      props: {
        ...args,
        ...listHelpers,
        done: [],
        onUploadHandler: (event: UiUploadHandlerEvent) => {
          const retried = event.files.filter((f) => failedOnce.has(f.id));
          for (const file of event.files.filter((f) => !failedOnce.has(f.id))) {
            failedOnce.add(file.id);
            event.setProgress(file, 35);
            setTimeout(() => event.markError(file, 'Erreur réseau'), 700);
          }
          if (retried.length) simulateUpload({ ...event, files: retried });
        },
      },
      template: `
        <div style="width: 460px; max-width: 90vw; display: flex; flex-direction: column; gap: 12px">
          <ui-file-upload #up
            mode="drag" [multiple]="true" [customUpload]="true" [auto]="true"
            [showControls]="false"
            hint="Le premier envoi de chaque fichier échoue"
            ariaLabel="Téléverser des pièces"
            (uploadHandler)="onUploadHandler($event)"
            (uploaded)="done = merge(done, $event.files)"
          />
          <ui-file-upload-list [files]="merge(done, up.files())" [retryable]="true"
            (retryRequest)="up.retry($event)"
            (removeRequest)="done = without(done, $event); up.remove($event)"
            (cancelRequest)="up.remove($event)" />
        </div>
      `,
    };
  },
  args: {},
};

/**
 * Image Preview — aperçu en grille avec vignettes + nom / taille, dessiné par l'application à
 * partir de la file d'attente (`files()`, aperçus révoqués par la zone). Au survol d'une image,
 * le bouton de suppression apparaît.
 */
export const ImagePreview: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="width: 520px; max-width: 92vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          mode="drag" [multiple]="true" [showControls]="false"
          accept="image/*"
          hint="Images uniquement"
          ariaLabel="Téléverser des images"
        />
        @if (up.files().length) {
          <ul class="sb-preview-grid" role="list">
            @for (f of up.files(); track f.id) {
              <li class="sb-preview-cell">
                <img [src]="f.objectUrl" [alt]="f.name" />
                <button type="button" class="sb-preview-remove"
                        [attr.aria-label]="'Supprimer ' + f.name" (click)="up.remove(f)">✕</button>
                <span class="sb-preview-name" [title]="f.name">{{ f.name }}</span>
              </li>
            }
          </ul>
        }
        <style>
          .sb-preview-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(120px,1fr));
            gap:12px; margin:0; padding:0; list-style:none; }
          .sb-preview-cell { position:relative; border-radius:8px; overflow:hidden;
            border:1px solid var(--form-high-stroke-default); background:var(--form-high-surface-default); }
          .sb-preview-cell img { display:block; width:100%; height:96px; object-fit:cover; }
          .sb-preview-name { display:block; padding:6px 8px; font-size:12px;
            color:var(--form-high-content-default); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
          .sb-preview-remove { position:absolute; top:6px; right:6px; width:26px; height:26px;
            border:none; border-radius:50%; background:rgba(0,0,0,.55); color:#fff; cursor:pointer;
            opacity:0; transition:opacity .15s; }
          .sb-preview-cell:hover .sb-preview-remove,
          .sb-preview-remove:focus-visible { opacity:1; }
        </style>
      </div>
    `,
  }),
  args: {},
};

/**
 * Template — la barre d'actions se remplace par `toolbarTemplate` (choisir, envoyer, vider la
 * file d'attente), et l'application dessine ses propres lignes à partir de `files()`.
 */
export const Template: Story = {
  render: (args) => ({
    props: { ...args, onUploadHandler: simulateUpload },
    template: `
      <div style="width: 480px; max-width: 92vw; display: flex; flex-direction: column; gap: 12px">
        <ui-file-upload #up
          mode="drag" [multiple]="true" [customUpload]="true"
          accept="image/*,.pdf"
          ariaLabel="Téléverser des fichiers"
          [toolbarTemplate]="toolbar"
          (uploadHandler)="onUploadHandler($event)"
        />

        <ng-template #toolbar let-files let-choose="choose" let-upload="upload" let-clear="clear">
          <div style="display:flex; gap:8px; flex-wrap:wrap">
            <button type="button" class="sb-btn" (click)="choose()">Parcourir</button>
            <button type="button" class="sb-btn" [disabled]="!files.length" (click)="upload()">
              Envoyer ({{ files.length }})
            </button>
            <button type="button" class="sb-btn ghost" [disabled]="!files.length" (click)="clear()">Vider</button>
          </div>
        </ng-template>

        @for (f of up.files(); track f.id) {
          <div class="sb-row">
            <span>📄 {{ f.name }} — {{ f.status }}</span>
            <button type="button" class="sb-btn ghost" [attr.aria-label]="'Retirer ' + f.name" (click)="up.remove(f)">Retirer</button>
          </div>
        }

        <style>
          .sb-btn { padding:8px 14px; border-radius:8px; border:2px solid var(--actions-high-stroke-default);
            background:var(--actions-high-surface-default); color:var(--actions-high-content-default);
            font-weight:700; cursor:pointer; }
          .sb-btn.ghost { background:transparent; color:var(--actions-low-content-default);
            border-color:var(--actions-low-stroke-default); }
          .sb-btn:disabled { opacity:.5; cursor:not-allowed; }
          .sb-row { display:flex; align-items:center; justify-content:space-between; gap:12px;
            padding:8px 12px; border:1px solid var(--form-high-stroke-default); border-radius:8px;
            color:var(--form-high-content-default); }
        </style>
      </div>
    `,
  }),
  args: {},
};

/** Champ compact désactivé. */
export const Disabled: Story = {
  args: { mode: 'field', disabled: true, ariaLabel: 'Téléversement désactivé' },
};
