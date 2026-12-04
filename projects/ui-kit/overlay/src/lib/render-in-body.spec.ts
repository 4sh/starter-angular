/**
 * `renderInBody` moves an overlay's template to the end of <body> so that no
 * ancestor's stacking context can cap it (FSHSP-272). Used by ui-modal,
 * ui-drawer, ui-bottom-sheet and the ui-image preview.
 */
import { Component, computed, input, signal, TemplateRef, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { renderInBody } from './render-in-body';

@Component({
  selector: 'demo-overlay',
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #overlay>
      @if (open()) {
        <div class="test-overlay" [attr.data-label]="label()"><ng-content /></div>
      }
    </ng-template>
    @if (inPlace()) {
      <ng-container [ngTemplateOutlet]="overlay" />
    }
  `,
})
class TestOverlay {
  readonly open = input(true);
  readonly label = input('');
  readonly contained = input(false);
  protected readonly inPlace = computed(() => this.contained());
  private readonly overlayTpl = viewChild<TemplateRef<unknown>>('overlay');

  constructor() {
    renderInBody(this.overlayTpl, this.inPlace);
  }
}

@Component({
  imports: [TestOverlay],
  template: `
    @if (mounted()) {
      <section class="parent" style="position: relative; z-index: 2">
        <demo-overlay [open]="open()" [label]="label()" [contained]="contained()">
          <span class="projected">Contenu</span>
        </demo-overlay>
      </section>
    }
  `,
})
class Host {
  readonly mounted = signal(true);
  readonly open = signal(true);
  readonly label = signal('a');
  readonly contained = signal(false);
}

const attached: HTMLElement[] = [];
afterEach(() => {
  for (const el of attached.splice(0)) el.remove();
});

async function setup() {
  await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  attached.push(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  const parent = () => fixture.nativeElement.querySelector('.parent') as HTMLElement;
  const overlays = () => document.querySelectorAll<HTMLElement>('.test-overlay');
  return { fixture, host: fixture.componentInstance, settle, parent, overlays };
}

describe('renderInBody', () => {
  it('renders the template at the end of <body>, out of the declaring parent', async () => {
    const { parent, overlays } = await setup();
    expect(overlays().length).toBe(1);
    expect(overlays()[0].parentElement).toBe(document.body);
    expect(parent().contains(overlays()[0])).toBe(false);
    // Projected content comes along.
    expect(overlays()[0].querySelector('.projected')?.textContent).toBe('Contenu');
  });

  it("keeps the view bound to the component: bindings and @if follow the host's signals", async () => {
    const { host, settle, overlays } = await setup();
    host.label.set('b');
    await settle();
    expect(overlays()[0].dataset['label']).toBe('b');

    host.open.set(false);
    await settle();
    expect(overlays().length).toBe(0);

    host.open.set(true);
    await settle();
    expect(overlays().length).toBe(1);
    expect(overlays()[0].parentElement).toBe(document.body);
  });

  it('hands the template back to the component when inPlace() turns true', async () => {
    const { host, settle, parent, overlays } = await setup();
    host.contained.set(true);
    await settle();
    expect(overlays().length).toBe(1);
    expect(parent().contains(overlays()[0])).toBe(true);

    host.contained.set(false);
    await settle();
    expect(overlays().length).toBe(1);
    expect(overlays()[0].parentElement).toBe(document.body);
  });

  it('removes the moved nodes when the component is destroyed', async () => {
    const { host, settle, overlays } = await setup();
    host.mounted.set(false);
    await settle();
    expect(overlays().length).toBe(0);
  });
});
