import { Component, viewChild } from '@angular/core';
import { BooksService } from '../../services/books.service';
import { BuyDialog } from '../buy-dialog/buy-dialog';
import { Catalog } from '../catalog/catalog';
import { Header } from '../header/header';
import { Hero } from '../hero/hero';
import { SiteFooter } from '../site-footer/site-footer';
import { Support } from '../support/support';
import { Toast } from '../toast/toast';

@Component({
  selector: 'app-shop',
  imports: [Header, Hero, Catalog, Support, SiteFooter, BuyDialog, Toast],
  templateUrl: './shop.html',
  // Свіжий список на кожне відкриття магазину (наприклад, після змін в адмінці).
  providers: [BooksService],
})
export class Shop {
  protected readonly dialog = viewChild.required(BuyDialog);
}
