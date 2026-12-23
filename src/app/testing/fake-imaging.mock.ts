/** Заглушки для createImageBitmap і canvas; toDataURL спершу повертає `urls` по черзі. */
export function fakeImaging(width = 1800, height = 900, ...urls: string[]) {
  const image = { width, height, close: vi.fn() };
  const createImageBitmap = vi.fn(async () => image);
  vi.stubGlobal('createImageBitmap', createImageBitmap);
  const context = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
  const toDataURL = vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/jpeg;base64,AAA');
  for (const url of urls) toDataURL.mockReturnValueOnce(url);
  return { image, context, toDataURL, createImageBitmap };
}
