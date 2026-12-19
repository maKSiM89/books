import { Component, viewChild } from '@angular/core';
import { Header } from './components/header/header';
import { Hero } from './components/hero/hero';
import { Catalog } from './components/catalog/catalog';
import { Support } from './components/support/support';
import { SiteFooter } from './components/site-footer/site-footer';
import { BuyDialog } from './components/buy-dialog/buy-dialog';
import { Toast } from './components/toast/toast';

@Component({
  selector: 'app-root',
  imports: [Header, Hero, Catalog, Support, SiteFooter, BuyDialog, Toast],
  templateUrl: './app.html',
})
export class App {
  protected readonly dialog = viewChild.required(BuyDialog);
}
