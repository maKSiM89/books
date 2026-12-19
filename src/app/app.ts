import { Component, viewChild } from '@angular/core';
import { Header } from './header';
import { Hero } from './hero';
import { Catalog } from './catalog';
import { Support } from './support';
import { SiteFooter } from './site-footer';
import { BuyDialog } from './buy-dialog';
import { Toast } from './toast';

@Component({
  selector: 'app-root',
  imports: [Header, Hero, Catalog, Support, SiteFooter, BuyDialog, Toast],
  templateUrl: './app.html',
})
export class App {
  protected readonly dialog = viewChild.required(BuyDialog);
}
