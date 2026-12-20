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

/** Заглушки для createImageBitmap і canvas; toDataURL спершу повертає `urls` по черзі. */
export function fakeImaging(width = 1800, height = 900, ...urls: string[]) {
  const image = { width, height, close: vi.fn() };
  const createImageBitmap = vi.fn(async (_file: Blob) => image);
  vi.stubGlobal('createImageBitmap', createImageBitmap);
  const context = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
  const toDataURL = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAA');
  for (const url of urls) toDataURL.mockReturnValueOnce(url);
  return { image, context, toDataURL, createImageBitmap };
}
