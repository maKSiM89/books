import { httpResource } from '@angular/common/http';
import { computed, Injectable } from '@angular/core';
import { Book } from '../models';

interface BooksFile {
  books?: Book[];
}

@Injectable({ providedIn: 'root' })
export class BooksService {
  // `no-store`: the catalog is edited by hand, so never serve a stale copy.
  private readonly resource = httpResource<BooksFile>(() => ({
    url: 'data/books.json',
    cache: 'no-store',
  }));

  readonly books = computed<Book[]>(() => (this.resource.hasValue() ? (this.resource.value().books ?? []) : []));
  readonly loading = this.resource.isLoading;
  readonly error = computed(() => this.resource.error() !== undefined);
}
