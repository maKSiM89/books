import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-photo-slider',
  templateUrl: './photo-slider.html',
  styleUrl: './photo-slider.scss',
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
