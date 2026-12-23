export interface DialogData {
  title: string;
  message: string;
  /** Якщо задано — це запит підтвердження з кнопкою «Скасувати». */
  confirmLabel?: string;
}
