import { Component, computed, input, output } from '@angular/core';
import { Book, STATUS } from './models';
import { norm, num } from './util/format';
import { SITE_CONFIG } from './config';
import { PhotoSlider } from './photo-slider';

const COVER_COLORS = [['#0B4A85', '#00A0E3'], ['#D23A2E', '#F08A3C'], ['#1E7F5C', '#5CC28F'], ['#5B3FA0', '#9B7BE0']];

@Component({
  selector: 'app-book-card',
  imports: [PhotoSlider],
  host: { style: 'display: contents' },
  template: `
    <article class="card" [class.card--reserved]="reserved()">
      <div class="card__img">
        @if (photos().length) {
          <app-photo-slider [photos]="photos()" [title]="book().title" />
        } @else {
          <div class="cover" [style.--c1]="colors()[0]" [style.--c2]="colors()[1]">{{ book().title }}</div>
        }
        @if (reserved()) { <span class="badge">Заброньовано</span> }
      </div>
      <div class="card__body">
        <h3 class="card__title">{{ book().title }}</h3>
        @if (book().author) { <p class="card__author">{{ book().author }}</p> }
        <p class="card__meta">
          @if (book().pages) { <span>📖 {{ book().pages }} с.</span> }
          @if (book().date) { <span>📅 {{ book().date }}</span> }
        </p>
        <div class="card__foot">
          <span class="price">{{ price() }} {{ currency }}</span>
          @if (reserved()) {
            <button class="btn btn--gold" disabled>Заброньовано</button>
          } @else {
            <button class="btn btn--gold" (click)="buy.emit()">Придбати</button>
          }
        </div>
      </div>
    </article>`,
})
export class BookCard {
  readonly book = input.required<Book>();
  readonly index = input.required<number>();
  readonly buy = output<void>();
  protected readonly currency = SITE_CONFIG.CURRENCY;
  protected readonly reserved = computed(() => norm(this.book().status) === STATUS.PENDING);
  protected readonly price = computed(() => num(this.book().price));
  protected readonly photos = computed(() => (this.book().photos ?? []).filter(Boolean));
  protected readonly colors = computed(() => COVER_COLORS[this.index() % COVER_COLORS.length]);
}
