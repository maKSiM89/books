import { fakeImaging } from '../../testing/dom';
import { toBookDoc } from './book-doc';
import { reason } from './reason';
import { resizeImage } from './resize-image';

describe('toBookDoc', () => {
  it('normalizes all fields', () => {
    expect(
      toBookDoc(
        {
          id: 'x',
          title: ' Назва ',
          price: '12,5',
          status: 'sold',
          photos: ['p'],
          author: ' Автор ',
          date: ' 2020 ',
          pages: '100',
        },
        7,
      ),
    ).toStrictEqual({
      title: 'Назва',
      price: 12.5,
      status: 'sold',
      photos: ['p'],
      createdAt: 7,
      author: 'Автор',
      date: 2020,
      pages: 100,
    });
  });

  it('omits empty optional fields and applies defaults', () => {
    expect(toBookDoc({ title: 'Н', price: 1, author: ' ', date: '', pages: '' }, 1)).toStrictEqual({
      title: 'Н',
      price: 1,
      status: 'sell',
      photos: [],
      createdAt: 1,
    });
  });

  it('keeps a non-numeric date as text', () => {
    expect(toBookDoc({ title: 'Н', price: 1, date: '2020-2021' }, 1).date).toBe('2020-2021');
  });
});

describe('reason', () => {
  it('shows the server message with its code', () => {
    expect(reason({ message: 'Denied', code: 'permission-denied' })).toBe(
      'Denied (permission-denied)',
    );
    expect(reason({ message: 'Error (auth/x).', code: 'auth/x' })).toBe('Error (auth/x).');
    expect(reason(new Error('boom'))).toBe('boom');
    expect(reason('text')).toBe('text');
    expect(reason(null)).toBe('null');
  });
});

describe('resizeImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('scales the longest side down to 900px and returns JPEG', async () => {
    const { image, context, toDataURL } = fakeImaging(1800, 900, 'data:small');
    expect(await resizeImage(new Blob())).toBe('data:small');
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 900, 450);
    expect(toDataURL).toHaveBeenCalledExactlyOnceWith('image/jpeg', 0.8);
    expect(image.close).toHaveBeenCalled();
  });

  it('does not upscale and lowers quality until the photo is small enough', async () => {
    const big = 'x'.repeat(150_001);
    const { image, context, toDataURL } = fakeImaging(300, 400, big, 'ok');
    expect(await resizeImage(new Blob())).toBe('ok');
    expect(context.drawImage).toHaveBeenCalledWith(image, 0, 0, 300, 400);
    expect(toDataURL).toHaveBeenLastCalledWith('image/jpeg', 0.6);
  });

  it('returns the lowest quality if nothing fits', async () => {
    const big = 'x'.repeat(150_001);
    const { toDataURL } = fakeImaging(10, 10, big, big, big);
    expect(await resizeImage(new Blob())).toBe(big);
    expect(toDataURL).toHaveBeenCalledTimes(3);
  });
});
