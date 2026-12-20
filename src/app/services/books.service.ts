import { httpResource } from '@angular/common/http';
import { computed, inject, Injectable, Resource, resource } from '@angular/core';
import { FIREBASE_ENABLED } from '../firebase/tokens';
import { Book } from '../models';
import { BooksRepository } from './books.repository';

interface BooksFile {
  books?: Book[];
}

@Injectable({ providedIn: 'root' })
export class BooksService {
  private readonly source = inject(FIREBASE_ENABLED) ? this.fromFirestore() : this.fromFile();

  readonly books = computed<Book[]>(() => (this.source.hasValue() ? this.source.value()! : []));
  readonly loading = this.source.isLoading;
  readonly error = computed(() => this.source.error() !== undefined);

  private fromFirestore(): Resource<Book[] | undefined> {
    const repository = inject(BooksRepository);
    return resource({ loader: () => repository.list() });
  }

  private fromFile(): Resource<Book[] | undefined> {
    // `no-store`: the catalog is edited by hand, so never serve a stale copy.
    return httpResource<Book[]>(() => ({ url: 'data/books.json', cache: 'no-store' }), {
      parse: (raw) => (raw as BooksFile).books ?? [],
    });
  }
}
