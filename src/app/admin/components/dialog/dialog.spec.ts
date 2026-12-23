import { TestBed } from '@angular/core/testing';
import { polyfillDialog, click } from '../../../testing/dom';
import { DialogService } from '../../services/dialog.service';
import { AdminDialog } from './dialog';

function setup() {
  const fixture = TestBed.createComponent(AdminDialog);
  const service = TestBed.inject(DialogService);
  const el = fixture.nativeElement as HTMLElement;
  const dialog = el.querySelector('dialog')!;
  const show = (open: () => void) => {
    open();
    fixture.detectChanges();
  };
  fixture.detectChanges();
  return { service, el, dialog, show, fixture };
}

describe('AdminDialog', () => {
  beforeAll(polyfillDialog);

  it('should stay closed while the service has no dialog', () => {
    const { dialog } = setup();

    expect(dialog.open).toBe(false);
  });

  it('should open with the title and message of an alert', () => {
    const { service, show, dialog } = setup();

    show(() => void service.alert('Заголовок', 'Текст'));

    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Заголовок');
    expect(dialog.textContent).toContain('Текст');
  });

  it('should offer only the OK button for an alert', () => {
    const { service, show, dialog } = setup();

    show(() => void service.alert('Заголовок', 'Текст'));

    expect(dialog.querySelectorAll('button').length).toBe(1);
  });

  it('should resolve an alert with true when OK is pressed', async () => {
    const { service, show, el } = setup();
    let answer!: Promise<boolean>;
    show(() => (answer = service.alert('Заголовок', 'Текст')));

    click(el, 'button');

    expect(await answer).toBe(true);
  });

  it('should show the cancel and confirm buttons for a confirmation', () => {
    const { service, show, dialog } = setup();

    show(() => void service.confirm('Видалити?', 'Назавжди', 'Видалити'));

    expect([...dialog.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual([
      'Скасувати',
      'Видалити',
    ]);
  });

  it('should resolve a confirmation with false when cancelled', async () => {
    const { service, show, el } = setup();
    let answer!: Promise<boolean>;
    show(() => (answer = service.confirm('Видалити?', 'Назавжди', 'Видалити')));

    click(el, '.btn--line');

    expect(await answer).toBe(false);
  });

  it('should resolve a confirmation with true when confirmed', async () => {
    const { service, show, el } = setup();
    let answer!: Promise<boolean>;
    show(() => (answer = service.confirm('Видалити?', 'Назавжди', 'Видалити')));

    click(el, '.btn--danger');

    expect(await answer).toBe(true);
  });

  it('should close the native dialog once the service clears it', () => {
    const { service, show, dialog } = setup();
    show(() => void service.alert('Заголовок', 'Текст'));

    show(() => service.close(true));

    expect(dialog.open).toBe(false);
  });

  it('should answer false through the service when Escape is pressed', async () => {
    const { service, show, dialog, fixture } = setup();
    let answer!: Promise<boolean>;
    show(() => (answer = service.confirm('Видалити?', 'Назавжди', 'Видалити')));
    const cancel = new Event('cancel', { cancelable: true });

    dialog.dispatchEvent(cancel);
    fixture.detectChanges();

    expect(await answer).toBe(false);
    expect(cancel.defaultPrevented).toBe(true);
  });
});
