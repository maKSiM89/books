/** jsdom не вміє відкривати <dialog>. */
export function polyfillDialog(): void {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
  };
}

export function type(root: Element, selector: string, value: string): void {
  const input = root.querySelector(selector) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('change'));
}

export function click(root: Element, selector: string): void {
  (root.querySelector(selector) as HTMLElement).click();
}

export function submitForm(root: Element): void {
  root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
}
