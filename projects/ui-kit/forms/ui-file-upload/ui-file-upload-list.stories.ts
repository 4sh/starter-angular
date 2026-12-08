import type { Meta, StoryObj } from '@storybook/angular';
import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular';
import { storedUploadFile, UiFileUploadList, UiUploadFile } from '@4sh/ui-kit/forms/ui-file-upload';

/** An app's files: two stored, one uploading, one being checked, one failed. */
const FILES: UiUploadFile[] = [
  storedUploadFile({
    id: 'srv-1',
    name: 'contrat-signe.pdf',
    size: 1_258_291,
    type: 'application/pdf',
  }),
  storedUploadFile({ id: 'srv-2', name: 'piece-identite.jpg', size: 734_003, type: 'image/jpeg' }),
  {
    id: 'up-1',
    name: 'releve-bancaire.pdf',
    size: 2_097_152,
    type: 'application/pdf',
    status: 'uploading',
    progress: 45,
  },
  {
    id: 'up-3',
    name: 'facture-mars.pdf',
    size: 310_000,
    type: 'application/pdf',
    status: 'checking',
    progress: 0,
  },
  {
    id: 'up-2',
    name: 'archive.zip',
    size: 52_000_000,
    type: 'application/zip',
    status: 'error',
    progress: 0,
    error: 'Erreur 500',
  },
];

const meta: Meta<UiFileUploadList> = {
  title: 'Components/ui/forms/ui-file-upload-list',
  component: UiFileUploadList,
  decorators: [
    moduleMetadata({ imports: [UiFileUploadList] }),
    componentWrapperDecorator(
      (story) => `<div style="width: 400px; max-width: 90vw">${story}</div>`,
    ),
  ],
  parameters: {
    layout: 'centered',
    // No dedicated Figma component: the list stacks the file-row component (ui-file-upload-item).
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/GZww5hdUA49LB8XWeWP6tl/-Projet----UI-Kit?node-id=4263-71634&t=inUHXSiILDu9zvad-1',
    },
  },
  argTypes: {
    files: {
      control: false,
      description:
        "Fichiers à lister, dans l'ordre (enregistrés, envois en cours, échecs). L'application les détient.",
      table: { type: { summary: 'readonly UiUploadFile[]' }, defaultValue: { summary: '[]' } },
    },
    size: {
      control: { type: 'inline-radio' },
      options: ['default', 'small'],
      table: { type: { summary: 'UiFileUploadListSize' }, defaultValue: { summary: '"default"' } },
    },
    sizeUnit: {
      control: { type: 'inline-radio' },
      options: ['octet', 'byte'],
      description:
        'Unité des tailles des lignes et du total : `octet` (o, Ko, Mo) ou `byte` (B, KB, MB). Même valeur, en base 1024.',
      table: { type: { summary: 'UiFileSizeUnit' }, defaultValue: { summary: '"byte"' } },
    },
    removable: {
      control: { type: 'boolean' },
      description: 'Affiche le bouton de suppression de chaque ligne.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    openable: {
      control: { type: 'boolean' },
      description:
        'Rend cliquable le nom de chaque fichier envoyé ou enregistré (`completed`) : il émet `openRequest`. Jamais sur un envoi en cours ou en échec.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    cancelable: {
      control: { type: 'boolean' },
      description:
        'Pendant une vérification ou un envoi, une croix qui émet `cancelRequest` remplace la corbeille de la ligne. À faux, la corbeille reste et émet `removeRequest`.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    retryable: {
      control: { type: 'boolean' },
      description:
        'Sur chaque fichier en échec, un bouton « Réessayer » qui émet `retryRequest`, à côté de la corbeille.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    replaceable: {
      control: { type: 'boolean' },
      description:
        'Sur chaque fichier envoyé ou enregistré (`completed`), un bouton « Remplacer » qui émet `replaceRequest`, à côté de la corbeille.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    icons: {
      control: false,
      description:
        "Icônes FontAwesome par rôle, en carte partielle (le reste garde sa valeur par défaut) : icône de tête par statut (`pending`, `completed` — par défaut `icon` —, `error`) et boutons d'action (`remove`, `cancel`, `retry`, `replace`). Par défaut : `error` = triangle-exclamation, `remove` = trash, `cancel` = xmark, `retry` = rotate-right, `replace` = arrow-right-arrow-left.",
      table: {
        type: { summary: 'Partial<UiFileUploadItemIcons>' },
        defaultValue: { summary: '{}' },
      },
    },
    actionLabels: {
      control: false,
      description:
        "Libellés des boutons d'action autres que la corbeille, par action, en carte partielle : infobulle telle quelle, nom accessible suivi du nom du fichier. Par défaut : `cancel` = « Annuler l'envoi », `retry` = « Réessayer l'envoi », `replace` = « Remplacer le fichier ».",
      table: {
        type: { summary: 'Partial<UiFileUploadItemActionLabels>' },
        defaultValue: { summary: '{}' },
      },
    },
    showProgress: {
      control: { type: 'boolean' },
      description:
        "Affiche le pourcentage et la barre de progression des envois en cours. À désactiver quand l'application ne connaît pas la progression : les lignes gardent leur spinner et leur taille.",
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    showTotal: {
      control: { type: 'boolean' },
      description:
        'Affiche le nombre de fichiers et la taille totale sous la liste, fichiers en échec exclus.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    fileActionsTemplate: {
      control: false,
      description:
        'Actions supplémentaires sur chaque ligne, à côté de la corbeille (contexte : `{ $implicit: UiUploadFile, removeRequest, cancelRequest, retryRequest, replaceRequest, openRequest }`).',
      table: { type: { summary: 'TemplateRef<unknown>' }, defaultValue: { summary: 'undefined' } },
    },
    ariaLabel: {
      control: false,
      description: 'Nom accessible de la liste.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    totalLabel: {
      control: false,
      description:
        'Total sous la liste (`showTotal`), où `{0}` est le nombre de fichiers et `{1}` la taille totale.',
      table: { type: { summary: 'string' }, defaultValue: { summary: '"{0} fichiers · {1}"' } },
    },
    openLabel: {
      control: false,
      description:
        "Nom accessible d'un nom cliquable (`openable`), où `{0}` est le nom du fichier.",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Ouvrir {0}"' } },
    },
    removeAriaLabel: {
      control: false,
      description:
        "Libellé d'un bouton de suppression : infobulle telle quelle, nom accessible suivi du nom du fichier.",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Supprimer le fichier"' } },
    },
    failedLabel: {
      control: false,
      description: "Texte d'erreur de repli quand un fichier en échec ne porte aucun message.",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Échec"' } },
    },
    uploadingLabel: {
      control: false,
      description: "Nom accessible du spinner d'envoi d'une ligne, où `{0}` est le nom du fichier.",
      table: { type: { summary: 'string' }, defaultValue: { summary: '"Téléversement de {0}"' } },
    },
    checkingLabel: {
      control: false,
      description:
        "Statut affiché pendant que l'application vérifie un fichier (`checking`). Le nom du fichier est ajouté à ses noms accessibles.",
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Vérification du fichier…"' },
      },
    },
    progressLabel: {
      control: false,
      description:
        "Nom accessible de la barre de progression d'une ligne, où `{0}` est le nom du fichier.",
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: '"Progression du téléversement de {0}"' },
      },
    },
    openRequest: {
      control: false,
      description:
        "Un nom de fichier a été activé (`openable`, fichier `completed` uniquement) : l'application ouvre le fichier.",
      table: { type: { summary: 'UiUploadFile' } },
    },
    removeRequest: {
      control: false,
      description:
        "Le bouton de suppression d'une ligne a été activé : l'application retire le fichier.",
      table: { type: { summary: 'UiUploadFile' } },
    },
    replaceRequest: {
      control: false,
      description:
        "Le bouton « Remplacer » d'une ligne envoyée ou enregistrée a été activé (`replaceable`) : l'application fait choisir un nouveau fichier (`choose()` de la zone) pour la remplacer.",
      table: { type: { summary: 'UiUploadFile' } },
    },
    retryRequest: {
      control: false,
      description:
        "Le bouton « Réessayer » d'une ligne en échec a été activé (`retryable`) : l'application relance l'envoi (`retry()` de la zone pour un fichier de sa file).",
      table: { type: { summary: 'UiUploadFile' } },
    },
    cancelRequest: {
      control: false,
      description:
        "La croix d'une ligne en vérification ou en envoi a été activée (`cancelable`) : l'application annule l'envoi (`remove()` de la zone pour un fichier de sa file).",
      table: { type: { summary: 'UiUploadFile' } },
    },
  },
  args: { files: FILES, size: 'default', removable: true, openable: true, showTotal: true },
};

export default meta;
type Story = StoryObj<UiFileUploadList>;

/**
 * Pièces enregistrées, envoi en cours et échec. Seuls les fichiers envoyés ou enregistrés ont un
 * nom cliquable, et le total ne compte pas l'échec.
 */
export const Default: Story = {};

export const Small: Story = { args: { size: 'small' } };

/** Tailles en octets (`sizeUnit="octet"`) : o, Ko, Mo, pour les lignes comme pour le total. */
export const Octets: Story = { args: { sizeUnit: 'octet' } };

/**
 * L'application décide de ce que font `openRequest` et `removeRequest` : ici, la liste est retirée localement
 * et une action « Voir » s'ajoute aux fichiers enregistrés (`fileActionsTemplate`).
 */
export const WithActions: Story = {
  render: (args) => ({
    props: {
      ...args,
      lastOpened: '',
      without: (list: UiUploadFile[], file: UiUploadFile) => list.filter((f) => f.id !== file.id),
    },
    template: `
      <ui-file-upload-list [files]="files" [size]="size" [removable]="removable"
        [openable]="openable" [showTotal]="showTotal" [fileActionsTemplate]="actions"
        (openRequest)="lastOpened = $event.name" (removeRequest)="files = without(files, $event)"
        (cancelRequest)="files = without(files, $event)" />
      <ng-template #actions let-f let-open="openRequest">
        @if (f.status === 'completed') {
          <button type="button" class="sb-see" (click)="open(f)">Voir</button>
        }
      </ng-template>
      <p style="margin-top: 8px; color: var(--global-text-muted)">Ouvert : {{ lastOpened || '—' }}</p>
      <style>
        .sb-see { padding:2px 8px; border:none; border-radius:6px; background:transparent;
          color:var(--actions-low-content-default); font-weight:700; cursor:pointer; }
      </style>
    `,
  }),
};

/** Aucun fichier : la liste ne rend rien, sauf le total s'il est demandé. */
export const Empty: Story = { args: { files: [] } };
