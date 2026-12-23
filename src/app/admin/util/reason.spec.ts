import { reason } from './reason';

describe('reason', () => {
  it('should append the Firebase code to the server message', () => {
    const error = { message: 'Denied', code: 'permission-denied' };

    const text = reason(error);

    expect(text).toBe('Denied (permission-denied)');
  });

  it('should not repeat a code that the message already contains', () => {
    const error = { message: 'Error (auth/x).', code: 'auth/x' };

    const text = reason(error);

    expect(text).toBe('Error (auth/x).');
  });

  it('should return the message of a plain Error', () => {
    const text = reason(new Error('boom'));

    expect(text).toBe('boom');
  });

  it('should stringify a value without a message', () => {
    const text = reason('text');

    expect(text).toBe('text');
  });

  it('should stringify null', () => {
    const text = reason(null);

    expect(text).toBe('null');
  });
});
