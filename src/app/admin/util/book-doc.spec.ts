import { STATUS } from '../../enum/book-status.enum';
import { toBookDoc } from './book-doc';

describe('toBookDoc', () => {
  it('should trim and normalize every field of a full book', () => {
    const book = {
      id: 'x',
      title: ' Назва ',
      price: '12,5',
      status: STATUS.SOLD,
      photos: ['p'],
      author: ' Автор ',
      date: ' 2020 ',
      pages: '100',
    };

    const doc = toBookDoc(book, 7);

    expect(doc).toStrictEqual({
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

  it('should omit empty optional fields and apply defaults', () => {
    const book = { title: 'Н', price: 1, author: ' ', date: '', pages: '' };

    const doc = toBookDoc(book, 1);

    expect(doc).toStrictEqual({
      title: 'Н',
      price: 1,
      status: 'sell',
      photos: [],
      createdAt: 1,
    });
  });

  it('should keep a non-numeric date as text', () => {
    const book = { title: 'Н', price: 1, date: '2020-2021' };

    const doc = toBookDoc(book, 1);

    expect(doc.date).toBe('2020-2021');
  });
});
