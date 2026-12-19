import { Component, signal } from '@angular/core';

@Component({ selector: 'app-header', templateUrl: './header.html' })
export class Header {
  protected readonly open = signal(false);
}
