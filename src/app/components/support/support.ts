import { Component } from '@angular/core';
import { SITE_CONFIG } from '../../config';

@Component({ selector: 'app-support', templateUrl: './support.html', styleUrl: './support.scss' })
export class Support {
  protected readonly jarUrl = SITE_CONFIG.MONO_JAR_URL;
  protected readonly jarTitle = SITE_CONFIG.MONO_JAR_TITLE;
  protected readonly card = SITE_CONFIG.CARD_NUMBER.replace(/\D/g, '')
    .replace(/(.{4})/g, '$1 ')
    .trim();
}
