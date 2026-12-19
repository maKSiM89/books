import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-photo-slider',
  template: `
    <div class="slider">
      <div class="slider__viewport" (touchstart)="onStart($event)" (touchend)="onEnd($event)">
        <div class="slider__track" [style.transform]="'translateX(-' + idx() * 100 + '%)'">
          @for (p of photos(); track $index) {
            <img [src]="p" [alt]="title() + ' — фото ' + ($index + 1)" [attr.loading]="$index ? 'lazy' : null">
          }
        </div>
      </div>
      @if (photos().length > 1) {
        <div class="slider__bar">
          <button type="button" class="slider__btn" aria-label="Попереднє фото" (click)="go(idx() - 1)">‹</button>
          <div class="slider__dots">
            @for (p of photos(); track $index) {
              <button type="button" class="slider__dot" [class.is-active]="$index === idx()"
                [attr.aria-label]="'Фото ' + ($index + 1)" (click)="go($index)"></button>
            }
          </div>
          <button type="button" class="slider__btn" aria-label="Наступне фото" (click)="go(idx() + 1)">›</button>
        </div>
      }
    </div>`,
})
export class PhotoSlider {
  readonly photos = input.required<string[]>();
  readonly title = input('');
  protected readonly idx = signal(0);
  private x0: number | null = null;
  private readonly count = computed(() => this.photos().length);

  protected go(i: number): void {
    const n = this.count();
    this.idx.set(((i % n) + n) % n);
  }

  protected onStart(e: TouchEvent): void {
    this.x0 = e.touches[0].clientX;
  }

  protected onEnd(e: TouchEvent): void {
    if (this.x0 === null || this.count() < 2) return;
    const dx = e.changedTouches[0].clientX - this.x0;
    if (Math.abs(dx) > 40) this.go(this.idx() + (dx < 0 ? 1 : -1));
    this.x0 = null;
  }
}
