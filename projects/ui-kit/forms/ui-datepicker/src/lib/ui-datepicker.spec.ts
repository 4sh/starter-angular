/**
 * TestBed spec for `ui-datepicker`'s keyboard entry (FSHSP-118, FSHSP-289), pattern from
 * `ui-select.spec.ts`: native `input` events dispatched on the trigger's `<input>` — set value +
 * caret, dispatch, flush CD — mirroring a real keystroke.
 *
 * Covers: the three typing rules of `typed-entry.ts` (`single` and `range`), the manual clear,
 * the custom-`dateFormat` field order, which trigger clicks open the panel, the opening keys /
 * `showOnFocus`, and the month an empty field opens on (`defaultViewDate`, bounds). Not covered:
 * `multiple` (plain text) or the format-hint derivation.
 *
 * The panel is rendered through a `cdkConnectedOverlay`, so once opened it lives in the global
 * overlay container under `document.body`, not in `fixture.nativeElement` — as in
 * `ui-select.spec.ts`, assertions on it query `document` directly.
 */
import { Component, signal } from '@angular/core';
import { FocusMonitor } from '@angular/cdk/a11y';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { UiDatepicker } from './ui-datepicker';

@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  // `locale="fr-FR"` pins the field order to day/month/year for deterministic assertions,
  // independent of whatever `LOCALE_ID` the test environment resolves by default.
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [formControl]="control"
  />`,
})
class DatepickerHost {
  readonly control = new FormControl<Date | null>(null);
}

@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Période"
    valueType="date"
    locale="fr-FR"
    selectionMode="range"
    [formControl]="control"
  />`,
})
class DatepickerRangeHost {
  readonly control = new FormControl<Date[] | null>(null);
}

/** `dateFormat` in `fr-FR` (day-first) with NO `locale` and NO `parseDate` — so `LOCALE_ID`
 *  stays whatever the environment resolves (`en-US` here, month-first). The exact shape of the
 *  demo stories that surfaced FSHSP-179. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    [dateFormat]="dateFormat"
    [formControl]="control"
  />`,
})
class DatepickerCustomFormatHost {
  readonly control = new FormControl<Date | null>(null);
  readonly dateFormat = (d: Date): string =>
    new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
}

/** Non-typeable trigger (`allowInput=false`): the field itself is the affordance, so it keeps
 *  opening the panel on click. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [allowInput]="false"
    [formControl]="control"
  />`,
})
class DatepickerReadonlyTriggerHost {
  readonly control = new FormControl<Date | null>(null);
}

/** Typeable but icon-less (`showIcon=false`): nothing else could open the panel with a mouse,
 *  so the click keeps doing it. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [showIcon]="false"
    [formControl]="control"
  />`,
})
class DatepickerNoIconHost {
  readonly control = new FormControl<Date | null>(null);
}

/** `showOnFocus` on an otherwise default (typeable, icon-bearing) field. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [showOnFocus]="true"
    [formControl]="control"
  />`,
})
class DatepickerShowOnFocusHost {
  readonly control = new FormControl<Date | null>(null);
}

/** Inputs settable before the first change detection, to pick the month an empty field opens on. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [inline]="inline"
    [defaultViewDate]="defaultViewDate"
    [minDate]="minDate"
    [maxDate]="maxDate"
    [formControl]="control"
  />`,
})
class DatepickerDefaultViewHost {
  readonly control = new FormControl<Date | null>(null);
  inline = false;
  defaultViewDate: Date | string | null = null;
  minDate: Date | string | null = null;
  maxDate: Date | string | null = null;
}

/** Inline calendar whose lower bound changes after the first render. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [inline]="true"
    defaultViewDate="2000-01-01"
    [minDate]="minDate()"
    [formControl]="control"
  />`,
})
class DatepickerInlineBoundsHost {
  readonly control = new FormControl<Date | null>(null);
  readonly minDate = signal<Date | null>(null);
}

/** Inline calendar whose lower bound is a new `Date` on every change detection. */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Date"
    valueType="date"
    locale="fr-FR"
    [inline]="true"
    defaultViewDate="2000-01-01"
    [minDate]="minDate"
    [formControl]="control"
  />`,
})
class DatepickerInlineFreshBoundHost {
  readonly control = new FormControl<Date | null>(null);
  get minDate(): Date {
    return new Date(1990, 0, 1);
  }
}

/** `timeOnly` alone, without `showTime` — the shape that opened an empty panel (FSHSP-271). */
@Component({
  imports: [ReactiveFormsModule, UiDatepicker],
  template: `<ui-datepicker
    label="Heure"
    valueType="date"
    locale="fr-FR"
    timeOnly
    [formControl]="control"
  />`,
})
class DatepickerTimeOnlyHost {
  readonly control = new FormControl<Date | null>(new Date(2026, 6, 8, 9, 15));
}

async function setup(initial: Date | null = null) {
  await TestBed.configureTestingModule({ imports: [DatepickerHost] }).compileComponents();
  const fixture: ComponentFixture<DatepickerHost> = TestBed.createComponent(DatepickerHost);
  const host = fixture.componentInstance;
  if (initial) host.control.setValue(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  const input = fixture.nativeElement.querySelector(
    '.ui-datepicker-trigger input.ui-input-native',
  ) as HTMLInputElement;
  return { fixture, host, input };
}

/** Same as {@link setup}, for the `range`-mode host (own component: `selectionMode` is a
 *  static template attribute, not reactively settable on the single-mode host). */
async function setupRange(initial: Date[] | null = null) {
  await TestBed.configureTestingModule({ imports: [DatepickerRangeHost] }).compileComponents();
  const fixture: ComponentFixture<DatepickerRangeHost> =
    TestBed.createComponent(DatepickerRangeHost);
  const host = fixture.componentInstance;
  if (initial) host.control.setValue(initial);
  fixture.detectChanges();
  await fixture.whenStable();
  const input = fixture.nativeElement.querySelector(
    '.ui-datepicker-trigger input.ui-input-native',
  ) as HTMLInputElement;
  return { fixture, host, input };
}

/** Same as {@link setup}, for the custom-`dateFormat` host (own component, same reason). */
async function setupCustomFormat() {
  await TestBed.configureTestingModule({
    imports: [DatepickerCustomFormatHost],
  }).compileComponents();
  const fixture: ComponentFixture<DatepickerCustomFormatHost> = TestBed.createComponent(
    DatepickerCustomFormatHost,
  );
  fixture.detectChanges();
  await fixture.whenStable();
  const input = fixture.nativeElement.querySelector(
    '.ui-datepicker-trigger input.ui-input-native',
  ) as HTMLInputElement;
  return { fixture, host: fixture.componentInstance, input };
}

/** Same as {@link setup}, for a host whose only difference is static template inputs. */
async function setupHost<T>(host: new () => T) {
  await TestBed.configureTestingModule({ imports: [host] }).compileComponents();
  const fixture: ComponentFixture<T> = TestBed.createComponent(host);
  fixture.detectChanges();
  await fixture.whenStable();
  const trigger = fixture.nativeElement.querySelector('.ui-datepicker-trigger') as HTMLElement;
  const input = trigger.querySelector('input.ui-input-native') as HTMLInputElement;
  const icon = trigger.querySelector('.ui-input-action') as HTMLButtonElement | null;
  return { fixture, trigger, input, icon };
}

/** Focuses `el` the way a user would (the origin is what `showOnFocus` gates on), flushes CD. */
async function focusVia(
  el: HTMLElement,
  origin: 'keyboard' | 'mouse' | 'program',
  fixture: ComponentFixture<unknown>,
) {
  TestBed.inject(FocusMonitor).focusVia(el, origin);
  fixture.detectChanges();
  await fixture.whenStable();
}

function panel(): HTMLElement | null {
  return document.querySelector('.ui-datepicker-panel');
}
/** Clicks `el` and flushes CD. */
async function click(el: HTMLElement, fixture: ComponentFixture<unknown>) {
  el.click();
  fixture.detectChanges();
  await fixture.whenStable();
}
/** Dispatches a `keydown` on `el`, flushes CD, and hands the event back, whether it was
 *  `preventDefault()`-ed is the only thing that says if a native `<button>` activation survived
 *  the trigger's own handler (jsdom never synthesises the click itself). */
async function keydown(
  el: HTMLElement,
  key: string,
  fixture: ComponentFixture<unknown>,
  init: KeyboardEventInit = {},
) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  el.dispatchEvent(event);
  fixture.detectChanges();
  await fixture.whenStable();
  return event;
}

/** Mirrors a single native keystroke: sets the raw value + caret, dispatches `input`, flushes CD.
 *  A keystroke needs the focus: an `input` on a field without it is a browser fill. */
async function typeInto(
  input: HTMLInputElement,
  value: string,
  caret: number,
  fixture: ComponentFixture<unknown>,
) {
  if (document.activeElement !== input) input.focus();
  input.value = value;
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
  await fixture.whenStable();
}

/** Types `keys` one at a time where the caret is, replacing the selection if any — the way a
 *  keyboard does. The component may reshape the text after each one, so each key starts from
 *  whatever the field shows by then. */
async function typeKeys(input: HTMLInputElement, keys: string, fixture: ComponentFixture<unknown>) {
  for (const key of keys) {
    const v = input.value;
    const start = input.selectionStart ?? v.length;
    const end = input.selectionEnd ?? start;
    await typeInto(input, v.slice(0, start) + key + v.slice(end), start + 1, fixture);
  }
}

/** One Backspace at the caret (or on the selection). */
async function backspace(input: HTMLInputElement, fixture: ComponentFixture<unknown>) {
  const v = input.value;
  const start = input.selectionStart ?? v.length;
  const end = input.selectionEnd ?? start;
  const from = start === end ? Math.max(0, start - 1) : start;
  await typeInto(input, v.slice(0, from) + v.slice(end), from, fixture);
}

async function blur(input: HTMLInputElement, fixture: ComponentFixture<unknown>) {
  input.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('UiDatepicker — keyboard entry (FSHSP-118, FSHSP-289)', () => {
  describe('rule 1: the text is never rewritten, a separator comes with the next digit', () => {
    it('keeps a single digit the day cannot start with', async () => {
      const { input, fixture } = await setup();
      // The old mask dropped it: no day starts with 8 (80 > 31).
      await typeKeys(input, '8', fixture);
      expect(input.value).toBe('8');
    });

    it('keeps the separators the user types, and pads on blur', async () => {
      const { input, fixture, host } = await setup();
      // The old mask dropped the 8 and the slashes, then re-sliced the rest: "12/02/6".
      await typeKeys(input, '8/12/2026', fixture);
      expect(input.value).toBe('8/12/2026');
      await blur(input, fixture);
      expect(input.value).toBe('08/12/2026');
      expect(host.control.value).toEqual(new Date(2026, 11, 8));
    });

    it('adds no separator ahead of the caret', async () => {
      const { input, fixture } = await setup();
      await typeKeys(input, '08', fixture);
      expect(input.value).toBe('08');
      await typeKeys(input, '1', fixture);
      expect(input.value).toBe('08/1');
    });

    it('deletes one character per Backspace, separators included', async () => {
      const { input, fixture } = await setup();
      await typeKeys(input, '08122026', fixture);
      expect(input.value).toBe('08/12/2026');
      // The old mask re-inserted the "/" right after a Backspace removed it: stuck at "08/".
      const expected = ['08/12/202', '08/12/20', '08/12/2', '08/12/', '08/12', '08/1', '08/', '08'];
      for (const value of expected) {
        await backspace(input, fixture);
        expect(input.value).toBe(value);
      }
    });
  });

  describe('rule 2: every field keeps to its width', () => {
    it('refuses a fifth year digit, even once the open panel has read the date', async () => {
      const { input, fixture, host } = await setup();
      await keydown(input, 'ArrowDown', fixture); // the live preview used to switch the mask off
      await typeKeys(input, '081220261', fixture);
      expect(input.value).toBe('08/12/2026');
      expect(host.control.value).toEqual(new Date(2026, 11, 8));
    });

    it('refuses a fifth year digit on a date already committed', async () => {
      const { input, fixture } = await setup(new Date(2026, 6, 8));
      input.focus();
      input.setSelectionRange(10, 10);
      await typeKeys(input, '1', fixture);
      expect(input.value).toBe('08/07/2026');
    });

    it('refuses a digit inside a full field, and leaves the caret where it was', async () => {
      const { input, fixture } = await setup(new Date(2026, 6, 8));
      input.focus();
      input.setSelectionRange(5, 5); // right after the month "07"
      await typeKeys(input, '3', fixture);
      expect(input.value).toBe('08/07/2026');
      expect(input.selectionStart).toBe(5);
    });

    it('replaces a field in place without shifting the others', async () => {
      const { input, fixture, host } = await setup(new Date(2026, 6, 8));
      input.focus();
      input.setSelectionRange(3, 5); // the month "07"
      await typeKeys(input, '1', fixture);
      expect(input.value).toBe('08/1/2026');
      await blur(input, fixture);
      expect(input.value).toBe('08/01/2026');
      expect(host.control.value).toEqual(new Date(2026, 0, 8));
    });

    it('formats a pasted run of digits', async () => {
      const { input, fixture } = await setup();
      await typeInto(input, '08122026', 8, fixture);
      expect(input.value).toBe('08/12/2026');
    });
  });

  describe('rule 3: values are only checked on blur', () => {
    it('keeps an impossible month while typing', async () => {
      const { input, fixture, host } = await setup();
      // The old mask dropped the 3 without a word: "08/1".
      await typeKeys(input, '0813', fixture);
      expect(input.value).toBe('08/13');
      expect(host.control.errors).toBeNull();
    });
  });

  // FSHSP-290: an invalid date used to be reverted without a word, leaving the app with an empty
  // field it couldn't tell from a field never filled.
  describe('a typed text that is not a date is reported to the form', () => {
    it('reports a missing field as incomplete, and keeps the text', async () => {
      const { input, fixture, host } = await setup();
      await typeKeys(input, '0812', fixture);
      await blur(input, fixture);
      expect(input.value).toBe('08/12');
      expect(host.control.value).toBeNull();
      expect(host.control.getError('invalidDate')).toEqual({ reason: 'incomplete', text: '08/12' });
    });

    it('reports a date that does not exist as invalid', async () => {
      const { input, fixture, host } = await setup();
      await typeKeys(input, '31022026', fixture);
      await blur(input, fixture);
      expect(input.value).toBe('31/02/2026');
      expect(host.control.getError('invalidDate')).toEqual({
        reason: 'invalid',
        text: '31/02/2026',
      });
    });

    it('reports a date outside minDate as unavailable', async () => {
      await TestBed.configureTestingModule({
        imports: [DatepickerDefaultViewHost],
      }).compileComponents();
      const fixture = TestBed.createComponent(DatepickerDefaultViewHost);
      fixture.componentInstance.minDate = new Date(2026, 0, 1);
      fixture.detectChanges();
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector(
        'input.ui-input-native',
      ) as HTMLInputElement;
      await typeKeys(input, '08122025', fixture);
      await blur(input, fixture);
      expect(fixture.componentInstance.control.getError('invalidDate')?.reason).toBe('unavailable');
    });

    it('replaces the date it was typed over with null', async () => {
      const { input, fixture, host } = await setup(new Date(2026, 6, 8));
      input.focus();
      input.setSelectionRange(0, input.value.length);
      await typeKeys(input, '0812', fixture);
      await blur(input, fixture);
      expect(host.control.value).toBeNull();
      expect(host.control.hasError('invalidDate')).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('clears the error once the text is fixed and committed', async () => {
      const { input, fixture, host } = await setup();
      await typeKeys(input, '0812', fixture);
      await blur(input, fixture);
      await typeKeys(input, '2026', fixture);
      expect(host.control.hasError('invalidDate')).toBe(true); // still the blur's verdict
      await blur(input, fixture);
      expect(host.control.errors).toBeNull();
      expect(host.control.value).toEqual(new Date(2026, 11, 8));
    });

    it('clears the error when the form writes a value', async () => {
      const { input, fixture, host } = await setup();
      await typeKeys(input, '0812', fixture);
      await blur(input, fixture);
      host.control.setValue(new Date(2026, 6, 8));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(host.control.errors).toBeNull();
      expect(input.value).toBe('08/07/2026');
    });

    it('keeps the text when the field is left before the view refreshed', async () => {
      const { input, fixture, host } = await setup();
      await typeKeys(input, '081', fixture);
      // The last digit, then Tab at once: Chrome sends `change` (focus already gone) before any
      // change detection — the field's text then differs from the one last rendered, which
      // `ui-input` reads as a browser fill, and a fill that isn't a date is reverted.
      input.value = '08/12';
      input.setSelectionRange(5, 5);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const active = Object.getOwnPropertyDescriptor(Document.prototype, 'activeElement')!;
      Object.defineProperty(document, 'activeElement', {
        configurable: true,
        get: () => document.body,
      });
      try {
        input.dispatchEvent(new Event('change', { bubbles: true }));
      } finally {
        delete (document as { activeElement?: Element }).activeElement;
      }
      expect(Object.getOwnPropertyDescriptor(Document.prototype, 'activeElement')).toEqual(active);
      await blur(input, fixture);
      expect(input.value).toBe('08/12');
      expect(host.control.getError('invalidDate')?.reason).toBe('incomplete');
    });

    it('reports a range with a single date as incomplete', async () => {
      const { input, fixture, host } = await setupRange();
      await typeKeys(input, '08072026', fixture);
      await blur(input, fixture);
      expect(host.control.getError('invalidDate')?.reason).toBe('incomplete');
    });
  });

  describe('a manual clear', () => {
    it('clears the value at once, and the next date types the same way', async () => {
      const { input, fixture, host } = await setup(new Date(2026, 6, 8));
      await typeInto(input, '', 0, fixture); // no blur
      expect(host.control.value).toBeNull();
      await typeKeys(input, '20082020', fixture);
      expect(input.value).toBe('20/08/2020');
    });
  });

  describe('a custom dateFormat drives the parsed field order (FSHSP-179)', () => {
    it("reads the typed date back in the order that formatter writes, not the locale's", async () => {
      const { input, fixture, host } = await setupCustomFormat();
      // The placeholder advertises the formatter's own day-first output…
      expect(input.placeholder).toBe('22/11/2023');

      await typeKeys(input, '08072026', fixture);
      expect(input.value).toBe('08/07/2026');
      await blur(input, fixture);

      // …and the parser now agrees with it. Under the resolved `LOCALE_ID` (`en-US`, month-first)
      // this committed 7 August and redisplayed it day-first as "07/08/2026": day and month
      // visibly swapped the moment the entry ended.
      expect(input.value).toBe('08/07/2026');
      expect(host.control.value?.getMonth()).toBe(6); // July
      expect(host.control.value?.getDate()).toBe(8);
    });
  });

  describe('range mode follows the same rules', () => {
    it('joins both dates with " - " as the digits come', async () => {
      const { input, fixture } = await setupRange();
      await typeKeys(input, '0807202618072026', fixture);
      expect(input.value).toBe('08/07/2026 - 18/07/2026');
    });

    it('refuses a fifth year digit on a committed range (en dash display)', async () => {
      const { input, fixture } = await setupRange([new Date(2026, 6, 8), new Date(2026, 6, 18)]);
      expect(input.value).toBe('08/07/2026 – 18/07/2026');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      await typeKeys(input, '1', fixture);
      expect(input.value).toBe('08/07/2026 – 18/07/2026');
    });
  });
  describe('which trigger clicks open the panel (FSHSP-180)', () => {
    it('does not open on a click in a typeable field — the icon and the keyboard do', async () => {
      const { fixture, input } = await setup();
      const trigger = fixture.nativeElement.querySelector('.ui-datepicker-trigger') as HTMLElement;
      // Opening on this click made the field unusable with a mouse: the overlay's permanent
      // backdrop then swallowed every further click, so the caret couldn't be moved — and the
      // panel's live preview disarmed the auto-"/" mask mid-entry.
      await click(trigger, fixture);
      expect(panel()).toBeNull();

      // The calendar toggle still opens it…
      const icon = fixture.nativeElement.querySelector(
        '.ui-datepicker-trigger .ui-input-action',
      ) as HTMLButtonElement;
      await click(icon, fixture);
      expect(panel()).not.toBeNull();
      await keydown(input, 'Escape', fixture);
      expect(panel()).toBeNull();

      // …and so does the keyboard.
      await keydown(input, 'ArrowDown', fixture);
      expect(panel()).not.toBeNull();
    });

    it('still opens on click when the field is not typeable', async () => {
      const { fixture, trigger } = await setupHost(DatepickerReadonlyTriggerHost);
      await click(trigger, fixture);
      expect(panel()).not.toBeNull();
    });

    it('still opens on click when no calendar icon is shown', async () => {
      const { fixture, trigger } = await setupHost(DatepickerNoIconHost);
      await click(trigger, fixture);
      expect(panel()).not.toBeNull();
    });
  });

  describe('opening keys', () => {
    it('leaves Enter to the calendar toggle instead of consuming it', async () => {
      const { fixture, icon, input } = await setupHost(DatepickerHost);
      // The toggle sits inside the wrapper that carries the trigger's keydown handler, so its
      // own keys bubble through it. Consuming Enter there `preventDefault()`-ed the native
      // button activation away, leaving the icon openable by Space (and `↓`) only.
      expect((await keydown(icon!, 'Enter', fixture)).defaultPrevented).toBe(false);
      // On the field itself Enter stays the commit key: it is spoken for (and submits a form),
      // so it is deliberately NOT an opening key there — `↓` / `Alt+↓` are.
      expect((await keydown(input, 'Enter', fixture)).defaultPrevented).toBe(true);
      expect(panel()).toBeNull();
    });

    it('still closes on Escape pressed on the toggle', async () => {
      const { fixture, icon } = await setupHost(DatepickerHost);
      await click(icon!, fixture);
      expect(panel()).not.toBeNull();
      await keydown(icon!, 'Escape', fixture);
      expect(panel()).toBeNull();
    });

    it('consumes Escape only when it actually closes the panel', async () => {
      const { fixture, input } = await setupHost(DatepickerHost);
      let seenByDocument = 0;
      const spy = () => seenByDocument++;
      document.addEventListener('keydown', spy);
      try {
        // Closed: the key belongs to whatever wraps the field (a modal closes on it too).
        await keydown(input, 'Escape', fixture);
        expect(seenByDocument).toBe(1);
        // Open: the panel takes it, so one Escape does not also dismiss that parent.
        await keydown(input, 'ArrowDown', fixture);
        expect(panel()).not.toBeNull();
        await keydown(input, 'Escape', fixture);
        expect(panel()).toBeNull();
        expect(seenByDocument).toBe(2); // the ArrowDown is not counted
      } finally {
        document.removeEventListener('keydown', spy);
      }
    });

    it('closes on Alt+ArrowUp, the APG counterpart of the opening ArrowDown', async () => {
      const { fixture, input } = await setupHost(DatepickerHost);
      await keydown(input, 'ArrowDown', fixture, { altKey: true });
      expect(panel()).not.toBeNull();
      await keydown(input, 'ArrowUp', fixture, { altKey: true });
      expect(panel()).toBeNull();
    });
  });

  describe('showOnFocus', () => {
    it('stays closed on focus by default', async () => {
      const { fixture, input } = await setupHost(DatepickerHost);
      await focusVia(input, 'keyboard', fixture);
      expect(panel()).toBeNull();
    });

    it('opens on a user focus without moving it out of the field (WCAG 3.2.1)', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'keyboard', fixture);
      expect(panel()).not.toBeNull();
      expect(document.activeElement).toBe(input);
    });

    it('opens as a non-modal popup — no aria-modal, no backdrop', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'mouse', fixture);
      // `aria-modal` would hide the very field being typed in from a screen reader's virtual
      // buffer; the backdrop would swallow the next click on it.
      expect(panel()!.getAttribute('aria-modal')).toBeNull();
      expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
    });

    it('keeps the panel non-modal whichever way it was opened', async () => {
      const { fixture, icon } = await setupHost(DatepickerShowOnFocusHost);
      await click(icon!, fixture);
      expect(panel()).not.toBeNull();
      expect(panel()!.getAttribute('aria-modal')).toBeNull();
      expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
    });

    it('is not dismissed by a press that started in the field', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'mouse', fixture);
      expect(panel()).not.toBeNull();
      // Panel opened under the cursor: the release lands on it, so the browser dispatches the
      // click on the common ancestor of both, which the overlay reports as "outside".
      input.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).not.toBeNull();
    });

    it('is dismissed by a press that started outside', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'mouse', fixture);
      expect(panel()).not.toBeNull();
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).toBeNull();
    });

    it('keeps the focus in the field when the panel chrome is pressed', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'mouse', fixture);
      const press = (el: Element) => {
        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        el.dispatchEvent(event);
        return event;
      };
      // Losing the focus to <body> would make the panel dismiss itself through its own focusout.
      expect(press(panel()!).defaultPrevented).toBe(true);
      // Its own controls keep the native behaviour.
      const day = panel()!.querySelector('.ui-datepicker-day')!;
      expect(press(day).defaultPrevented).toBe(false);
    });

    it('drills up to the year picker without dismissing itself', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'mouse', fixture);
      const title = () =>
        panel()!.querySelector('.ui-datepicker-title._button') as HTMLButtonElement;
      await click(title(), fixture); // date -> month
      expect(panel()!.querySelector('.ui-datepicker-picker._month')).not.toBeNull();

      const button = title();
      await click(button, fixture);
      expect(panel()!.querySelector('.ui-datepicker-picker._year')).not.toBeNull();
      expect(button.disabled).toBe(true);
      button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).not.toBeNull();
      expect(panel()!.querySelector('.ui-datepicker-picker._year')).not.toBeNull();
    });

    it('ignores a programmatic focus', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'program', fixture);
      expect(panel()).toBeNull();
    });

    it('ignores the focus event Chrome sends to a field its autofill fills', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      // Chrome's sequence: a keydown on the field it filled before, then a focus event on this
      // one, which never takes the focus.
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
      input.dispatchEvent(new FocusEvent('focus'));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement).not.toBe(input);
      expect(panel()).toBeNull();
    });

    it('does not re-open when closing hands the focus back to the field', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'keyboard', fixture);
      expect(panel()).not.toBeNull();
      // The focus has to genuinely leave the field first: `close()` re-focuses the trigger, and
      // re-focusing an already-focused element fires nothing. Rove into the grid, as `↓` does.
      const cell = panel()!.querySelector('.ui-datepicker-day[tabindex="0"]') as HTMLElement;
      cell.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).not.toBeNull(); // the roving focus is not a dismissal
      // Escaping out of the grid gives the focus back to the field, a focus the monitor still
      // attributes to that very keystroke, so only the explicit guard stops the panel from
      // re-opening the instant it closed.
      await keydown(cell, 'Escape', fixture);
      expect(panel()).toBeNull();
    });

    it('closes when the focus leaves the trigger for good, not on the way to its toggle', async () => {
      const { fixture, input, icon } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'keyboard', fixture);
      expect(panel()).not.toBeNull();
      // `Tab` from the field lands on the calendar toggle, still the trigger, still its popup.
      icon!.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).not.toBeNull();
      // The next one leaves for real. Nothing else would dismiss a panel with no backdrop and
      // no focus trap.
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      outside.focus();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(panel()).toBeNull();
      outside.remove();
    });

    it('closes on the Tab that leaves the trigger, not on the one reaching its toggle', async () => {
      const { fixture, input, icon } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'keyboard', fixture);
      // Field → toggle: still the trigger, the panel is still its popup.
      await keydown(input, 'Tab', fixture);
      expect(panel()).not.toBeNull();
      // Toggle → out. The overlay follows the trigger in the DOM, so leaving it open would send
      // the tabulation through the whole calendar instead of on to the next field.
      await keydown(icon!, 'Tab', fixture);
      expect(panel()).toBeNull();
    });

    it('re-opens on a click, the dismissed field still holding the focus', async () => {
      const { fixture, input } = await setupHost(DatepickerShowOnFocusHost);
      await focusVia(input, 'keyboard', fixture);
      await keydown(input, 'Escape', fixture);
      expect(panel()).toBeNull();
      // No second focus event is coming, without click-to-open the field would be a dead end
      // for a mouse user from here on.
      await click(input, fixture);
      expect(panel()).not.toBeNull();
    });
  });
});

describe('UiDatepicker — month shown while empty (FSHSP-263)', () => {
  async function setupView(configure: (host: DatepickerDefaultViewHost) => void) {
    await TestBed.configureTestingModule({
      imports: [DatepickerDefaultViewHost],
    }).compileComponents();
    const fixture = TestBed.createComponent(DatepickerDefaultViewHost);
    configure(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, host: fixture.componentInstance };
  }

  async function openViaIcon(fixture: ComponentFixture<DatepickerDefaultViewHost>) {
    const icon = fixture.nativeElement.querySelector(
      '.ui-datepicker-trigger .ui-input-action',
    ) as HTMLButtonElement;
    await click(icon, fixture);
  }

  function title(root: ParentNode = document): string {
    return root.querySelector('.ui-datepicker-title')?.textContent?.trim().toLowerCase() ?? '';
  }

  function focusableDay(root: ParentNode = document): string {
    return root.querySelector('.ui-datepicker-day._focusable')?.textContent?.trim() ?? '';
  }

  it('opens an empty field on defaultViewDate', async () => {
    const { fixture } = await setupView((h) => (h.defaultViewDate = '2000-01-01'));
    await openViaIcon(fixture);
    expect(title()).toBe('janvier 2000');
    expect(focusableDay()).toBe('1');
  });

  it('accepts a Date as well as an ISO string', async () => {
    const { fixture } = await setupView((h) => (h.defaultViewDate = new Date(1995, 4, 12)));
    await openViaIcon(fixture);
    expect(title()).toBe('mai 1995');
    expect(focusableDay()).toBe('12');
  });

  it('lets the selected value win over defaultViewDate', async () => {
    const { fixture } = await setupView((h) => {
      h.defaultViewDate = '2000-01-01';
      h.control.setValue(new Date(2026, 6, 8));
    });
    await openViaIcon(fixture);
    expect(title()).toBe('juillet 2026');
  });

  it('comes back to defaultViewDate once the value is cleared', async () => {
    const { fixture, host } = await setupView((h) => {
      h.defaultViewDate = '2000-01-01';
      h.control.setValue(new Date(2026, 6, 8));
    });
    host.control.setValue(null);
    fixture.detectChanges();
    await fixture.whenStable();
    await openViaIcon(fixture);
    expect(title()).toBe('janvier 2000');
  });

  it('keeps defaultViewDate within minDate', async () => {
    const { fixture } = await setupView((h) => {
      h.defaultViewDate = '2000-01-01';
      h.minDate = '2010-03-15';
    });
    await openViaIcon(fixture);
    expect(title()).toBe('mars 2010');
    expect(focusableDay()).toBe('15');
  });

  it('keeps today within maxDate when no defaultViewDate is set', async () => {
    const { fixture } = await setupView((h) => (h.maxDate = '2020-02-10'));
    await openViaIcon(fixture);
    expect(title()).toBe('février 2020');
    expect(focusableDay()).toBe('10');
  });

  it('shows defaultViewDate in an empty inline calendar without opening anything', async () => {
    const { fixture } = await setupView((h) => {
      h.inline = true;
      h.defaultViewDate = '2000-01-01';
    });
    expect(title(fixture.nativeElement)).toBe('janvier 2000');
  });

  async function setupInline<T>(host: new () => T) {
    await TestBed.configureTestingModule({ imports: [host] }).compileComponents();
    const fixture = TestBed.createComponent(host);
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture };
  }

  async function next(fixture: ComponentFixture<unknown>) {
    const nav = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '.ui-datepicker-nav',
    );
    await click(nav[nav.length - 1], fixture);
  }

  it('keeps the inline view where the user took it when the bounds change', async () => {
    const { fixture } = await setupInline(DatepickerInlineBoundsHost);
    await next(fixture);
    expect(title(fixture.nativeElement)).toBe('février 2000');
    fixture.componentInstance.minDate.set(new Date(1999, 0, 1));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(title(fixture.nativeElement)).toBe('février 2000');
  });

  it('keeps navigating an inline calendar whose bound is rebuilt on every check', async () => {
    const { fixture } = await setupInline(DatepickerInlineFreshBoundHost);
    await next(fixture);
    await next(fixture);
    expect(title(fixture.nativeElement)).toBe('mars 2000');
  });

  it('comes back to defaultViewDate once an inline calendar is emptied', async () => {
    const { fixture, host } = await setupView((h) => {
      h.inline = true;
      h.defaultViewDate = '2000-01-01';
      h.control.setValue(new Date(2026, 6, 8));
    });
    expect(title(fixture.nativeElement)).toBe('juillet 2026');
    host.control.setValue(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(title(fixture.nativeElement)).toBe('janvier 2000');
  });

  it('keeps the inline view when an empty value is written again', async () => {
    const { fixture, host } = await setupView((h) => {
      h.inline = true;
      h.defaultViewDate = '2000-01-01';
    });
    await next(fixture);
    host.control.setValue(null);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(title(fixture.nativeElement)).toBe('février 2000');
  });
});

describe('UiDatepicker — browser fill', () => {
  /** Writes `value` the way the browser autofills a field the user is not in. */
  async function fill(input: HTMLInputElement, value: string, fixture: ComponentFixture<unknown>) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('commits a date written without focus, no blur needed', async () => {
    const { input, fixture, host } = await setup();
    await fill(input, '08/07/2026', fixture);
    expect(host.control.value).toEqual(new Date(2026, 6, 8));
    expect(input.value).toBe('08/07/2026');
    expect(panel()).toBeNull();
    expect(document.activeElement).not.toBe(input);
  });

  it('commits a date revealed by a change alone', async () => {
    const { input, fixture, host } = await setup();
    input.value = '08/07/2026';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.control.value).toEqual(new Date(2026, 6, 8));
  });

  it('reverts a fill that is not a date, the text included', async () => {
    const { input, fixture, host } = await setup(new Date(2026, 6, 8));
    await fill(input, 'demain', fixture);
    expect(host.control.value).toEqual(new Date(2026, 6, 8));
    expect(input.value).toBe('08/07/2026');
  });

  it('reverts a fill over an empty field to an empty text', async () => {
    const { input, fixture, host } = await setup();
    await fill(input, 'demain', fixture);
    expect(host.control.value).toBeNull();
    expect(input.value).toBe('');
  });
});

describe('UiDatepicker — timeOnly without showTime (FSHSP-271)', () => {
  it('opens on the time row instead of an empty panel', async () => {
    const { fixture, icon } = await setupHost(DatepickerTimeOnlyHost);
    await click(icon!, fixture);
    expect(panel()).not.toBeNull();
    expect(panel()!.querySelector('.ui-datepicker-time')).not.toBeNull();
    expect(panel()!.querySelector('.ui-datepicker-day')).toBeNull();
  });

  it('commits the time stepped in that row', async () => {
    const { fixture, icon } = await setupHost(DatepickerTimeOnlyHost);
    await click(icon!, fixture);
    const hoursUp = panel()!.querySelector('.ui-datepicker-time-btn') as HTMLButtonElement;
    await click(hoursUp, fixture);
    const value = fixture.componentInstance.control.value!;
    expect([value.getHours(), value.getMinutes()]).toEqual([10, 15]);
  });
});
