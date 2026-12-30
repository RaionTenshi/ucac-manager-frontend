import {
  InvalidResponseError,
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from './response-reader';

describe('response reader', () => {
  const item = { name: 'Douala', id: 3, open: false, email: null };

  it('should return the fields that have the expected type', () => {
    expect(readString(item, 'name')).toBe('Douala');
    expect(readNumber(item, 'id')).toBe(3);
    expect(readBoolean(item, 'open')).toBe(false);
    expect(readList([1, 2], (one) => Number(one) * 2)).toEqual([2, 4]);
  });

  it('should refuse a missing field or another type', () => {
    expect(() => readString(item, 'id')).toThrow(InvalidResponseError);
    expect(() => readNumber(item, 'name')).toThrow(InvalidResponseError);
    expect(() => readBoolean(item, 'absent')).toThrow(InvalidResponseError);
    expect(() => readList(item, readItem)).toThrow(InvalidResponseError);
    for (const value of [null, 'texte', [item]]) {
      expect(() => readItem(value)).toThrow(InvalidResponseError);
    }
  });

  it('should accept an empty or absent field only when it is optional', () => {
    expect(readOptional(item, 'email', readString)).toBeNull();
    expect(readOptional(item, 'absent', readString)).toBeNull();
    expect(readOptional(item, 'name', readString)).toBe('Douala');
    expect(() => readOptional(item, 'id', readString)).toThrow(InvalidResponseError);
  });

  it('should never write a value in the error, as it may be personal', () => {
    expect(() => readNumber(item, 'name')).toThrow(/^(?!.*Douala).*name/);
  });
});
