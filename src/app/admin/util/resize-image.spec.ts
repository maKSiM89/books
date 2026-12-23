import { fakeImaging } from '../../testing/fake-imaging.mock';
import { resizeImage } from './resize-image';

describe('resizeImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should return the JPEG data URL produced at the best quality', async () => {
    const { toDataURL } = fakeImaging(1800, 900, 'data:small');

    const url = await resizeImage(new Blob());

    expect(url).toBe('data:small');
    expect(toDataURL).toHaveBeenCalledExactlyOnceWith('image/jpeg', 0.8);
  });

  it('should scale the longest side down to 900px', async () => {
    const { image, context } = fakeImaging(1800, 900, 'data:small');

    await resizeImage(new Blob());

    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 900, 450);
  });

  it('should release the decoded bitmap', async () => {
    const { image } = fakeImaging();

    await resizeImage(new Blob());

    expect(image.close).toHaveBeenCalled();
  });

  it('should not upscale a small photo', async () => {
    const { image, context } = fakeImaging(300, 400);

    await resizeImage(new Blob());

    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 300, 400);
  });

  it('should lower the quality until the photo is small enough', async () => {
    const tooBig = 'x'.repeat(150_001);
    const { toDataURL } = fakeImaging(300, 400, tooBig, 'ok');

    const url = await resizeImage(new Blob());

    expect(url).toBe('ok');
    expect(toDataURL).toHaveBeenLastCalledWith('image/jpeg', 0.6);
  });

  it('should return the lowest quality when nothing fits', async () => {
    const tooBig = 'x'.repeat(150_001);
    const { toDataURL } = fakeImaging(10, 10, tooBig, tooBig, tooBig);

    const url = await resizeImage(new Blob());

    expect(url).toBe(tooBig);
    expect(toDataURL).toHaveBeenCalledTimes(3);
  });
});
