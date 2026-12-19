import { Component, signal } from '@angular/core';

@Component({ selector: 'app-header', templateUrl: './header.html', styleUrl: './header.scss' })
export class Header {
  protected readonly open = signal(false);
}
