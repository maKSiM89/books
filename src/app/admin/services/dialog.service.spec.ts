import { TestBed } from '@angular/core/testing';
import { DialogService } from './dialog.service';

describe('DialogService', () => {
  it('should publish an alert without a confirm label', () => {
    const service = TestBed.inject(DialogService);

    void service.alert('Заголовок', 'Текст');

    expect(service.data()).toEqual({ title: 'Заголовок', message: 'Текст' });
  });

  it('should publish a confirmation with its confirm label', () => {
    const service = TestBed.inject(DialogService);

    void service.confirm('Видалити?', 'Назавжди', 'Видалити');

    expect(service.data()).toEqual({
      title: 'Видалити?',
      message: 'Назавжди',
      confirmLabel: 'Видалити',
    });
  });

  it('should resolve with true and hide the dialog when closed with ok', async () => {
    const service = TestBed.inject(DialogService);
    const answer = service.confirm('Видалити?', 'Назавжди', 'Видалити');

    service.close(true);

    expect(await answer).toBe(true);
    expect(service.data()).toBeNull();
  });

  it('should resolve the previous dialog with false when a new one opens', async () => {
    const service = TestBed.inject(DialogService);
    const first = service.alert('Перший', 'a');

    void service.alert('Другий', 'b');

    expect(await first).toBe(false);
    expect(service.data()?.title).toBe('Другий');
  });

  it('should ignore close when nothing is open', () => {
    const service = TestBed.inject(DialogService);

    service.close(true);

    expect(service.data()).toBeNull();
  });
});
