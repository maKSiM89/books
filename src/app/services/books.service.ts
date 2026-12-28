import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable, resource, WritableResource } from '@angular/core';
import { FIREBASE_ENABLED } from './firebase/tokens';
import { Book } from '../interfaces/book';
import { BooksFile } from '../interfaces/books-file';
import { BooksRepository } from './books.repository';
import { STATUS } from '../enum/book-status.enum';

@Injectable({ providedIn: 'root' })
export class BooksService {
  private readonly enabled = inject(FIREBASE_ENABLED);
  private readonly repository = inject(BooksRepository);
  private readonly source = this.enabled ? this.fromFirestore() : this.fromFile();

  readonly books = computed<Book[]>(() => (this.source.hasValue() ? this.source.value()! : []));
  readonly loading = this.source.isLoading;
  readonly error = computed(() => this.source.error() !== undefined);

  /** Бронює книгу. Без Firebase (data/books.json) статус міняють лише вручну. */
  async reserve({ id }: Book): Promise<void> {
    if (!this.enabled || !id) return;
    await this.repository.reserve(id);
    this.source.update((list) =>
      list?.map((b) => (b.id === id ? { ...b, status: STATUS.PENDING } : b)),
    );
  }

  private fromFirestore(): WritableResource<Book[] | undefined> {
    return resource({ loader: () => this.repository.list() });
  }

  private fromFile(): WritableResource<Book[] | undefined> {
    // `no-store`: the catalog is edited by hand, so never serve a stale copy.
    return httpResource<Book[]>(() => ({ url: 'data/books.json', cache: 'no-store' }), {
      parse: (raw) => (raw as BooksFile).books ?? [],
    });
  }
}
