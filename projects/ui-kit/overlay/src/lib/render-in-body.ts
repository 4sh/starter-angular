import {
  effect,
  inject,
  PLATFORM_ID,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

/**
 * Renders a full-screen overlay's template at the end of `<body>`.
 *
 * Rendered where it is declared, a `position: fixed` overlay stays inside its
 * parent's stacking context: a parent at `z-index: 2` caps it there, and any
 * later element with the same z-index paints over it, whatever the overlay's
 * own z-index. Moved to the end of `<body>`, nothing can cap it.
 *
 * The view is created from the calling component's `ViewContainerRef`, so its
 * bindings, view queries, projected content and DI are the component's own;
 * only its DOM nodes move. It is destroyed with the component, or as soon as
 * `inPlace()` turns true — the component then renders the template where it
 * stands (`contained` overlays, server rendering).
 *
 * Call it in an injection context (constructor or field initializer):
 *
 * ```ts
 * private readonly overlayTpl = viewChild<TemplateRef<unknown>>('overlay');
 * protected readonly renderInPlace = computed(() => this.contained() || !this.isBrowser);
 * constructor() { renderInBody(this.overlayTpl, this.renderInPlace); }
 * ```
 */
export function renderInBody(
  template: () => TemplateRef<unknown> | undefined,
  inPlace: () => boolean = () => false,
): void {
  const viewContainerRef = inject(ViewContainerRef);
  const document = inject(DOCUMENT);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;

  effect((onCleanup) => {
    const tpl = template();
    if (!tpl || inPlace()) return;
    const view = untracked(() => viewContainerRef.createEmbeddedView(tpl));
    for (const node of view.rootNodes) document.body.appendChild(node);
    onCleanup(() => view.destroy());
  });
}
