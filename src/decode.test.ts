import { describe, expect, test } from 'vitest';
import { decode } from './decode.ts';

describe('decode', () => {
  test('should decode strings', () => {
    const formData = new FormData();
    formData.append('string', 'hello');
    expect(decode(formData)).toStrictEqual({ string: 'hello' });
  });

  test('should decode boolens', () => {
    const formData = new FormData();
    formData.append('true', 'true');
    expect(decode(formData, { booleans: ['true', 'false'] })).toStrictEqual({
      true: true,
      false: false,
    });
  });

  test('should decode numbers', () => {
    const formData = new FormData();
    formData.append('integer', '123');
    formData.append('integer_2', '123');
    formData.append('float', '0.123');
    formData.append('signed', '-123');
    expect(
      decode(formData, {
        numbers: ['integer', 'integer_2', 'float', 'signed'],
      })
    ).toStrictEqual({
      integer: 123,
      integer_2: 123,
      float: 0.123,
      signed: -123,
    });
  });

  test('should decode dates', () => {
    const formData = new FormData();
    formData.append('date', '2023-10-04');
    formData.append('datetime', '2023-10-04T02:52');
    formData.append('week', '2023-W40');
    formData.append('time', '02:52');
    formData.append('timeseconds', '02:52:12');
    formData.append('iso', '2023-10-04T02:52:12.358Z');
    expect(
      decode(formData, {
        dates: ['date', 'datetime', 'week', 'time', 'timeseconds', 'iso'],
      })
    ).toStrictEqual({
      date: new Date('2023-10-04T00:00:00.000Z'),
      datetime: new Date('2023-10-04T02:52:00.000Z'),
      week: new Date('2023-10-01T00:00:00.000Z'),
      time: new Date('1970-01-01T02:52:00.000Z'),
      timeseconds: new Date('1970-01-01T02:52:12.000Z'),
      iso: new Date('2023-10-04T02:52:12.358Z'),
    });
  });

  test('should decode files', () => {
    const formData = new FormData();
    const file = new File(['hello'], 'hello.txt');
    formData.append('file', file);
    expect(decode(formData, { files: ['file'] })).toStrictEqual({ file });
  });

  test('should decode indexed arrays with dot notation', () => {
    const formData = new FormData();
    formData.append('array.0', 'index_0');
    formData.append('array.1', 'index_1');
    formData.append('array.2', 'index_2');
    expect(decode(formData, { arrays: ['array'] })).toStrictEqual({
      array: ['index_0', 'index_1', 'index_2'],
    });
  });

  test('should decode indexed arrays with bracket notation', () => {
    const formData = new FormData();
    formData.append('array[0]', 'index_0');
    formData.append('array[1]', 'index_1');
    formData.append('array[2]', 'index_2');
    expect(decode(formData, { arrays: ['array'] })).toStrictEqual({
      array: ['index_0', 'index_1', 'index_2'],
    });
  });

  test('should decode non-indexed arrays', () => {
    const formData = new FormData();
    formData.append('array', 'index_0');
    formData.append('array', 'index_1');
    formData.append('array', 'index_2');
    expect(
      decode(formData, {
        arrays: ['array'],
      })
    ).toStrictEqual({
      array: ['index_0', 'index_1', 'index_2'],
    });
  });

  test('should decode numbers in array with dot notation', () => {
    const formData = new FormData();
    formData.append('array.0', '111');
    formData.append('array.1', '222');
    formData.append('array.2', '333');
    expect(
      decode(formData, { arrays: ['array'], numbers: ['array.$'] })
    ).toStrictEqual({
      array: [111, 222, 333],
    });
  });

  test('should decode numbers in array with bracket notation', () => {
    const formData = new FormData();
    formData.append('array[0]', '111');
    formData.append('array[1]', '222');
    formData.append('array[2]', '333');
    expect(
      decode(formData, { arrays: ['array'], numbers: ['array[$]'] })
    ).toStrictEqual({
      array: [111, 222, 333],
    });
  });

  test('should decode objects', () => {
    const formData = new FormData();
    formData.append('nested.string', 'hello');
    expect(decode(formData)).toStrictEqual({
      nested: { string: 'hello' },
    });
  });

  test('should decode nested arrays with dot notation', () => {
    const formData = new FormData();
    formData.append('nested.0.array.0', 'index_0');
    formData.append('nested.0.array.1', 'index_1');
    formData.append('nested.0.array.2', 'index_2');
    expect(
      decode(formData, {
        arrays: ['nested.$.array', 'empty.array'],
      })
    ).toStrictEqual({
      nested: [{ array: ['index_0', 'index_1', 'index_2'] }],
      empty: { array: [] },
    });
  });

  test('should decode nested arrays with bracket notation', () => {
    const formData = new FormData();
    formData.append('nested[0].array[0]', 'index_0');
    formData.append('nested[0].array[1]', 'index_1');
    formData.append('nested[0].array[2]', 'index_2');
    expect(
      decode(formData, {
        arrays: ['nested[$].array', 'empty.array'],
      })
    ).toStrictEqual({
      nested: [{ array: ['index_0', 'index_1', 'index_2'] }],
      empty: { array: [] },
    });
  });

  test('should prevent prototype pollution', () => {
    const formData = new FormData();
    formData.append('__proto__.polluted', 'foo');
    formData.append('constructor.polluted', 'bar');
    formData.append('prototype.polluted', 'baz');
    expect(decode(formData)).toStrictEqual({});
  });

  test('should transform value', () => {
    const formData = new FormData();
    formData.append('string', 'hello');
    expect(decode(formData, ({ input }) => input + '123')).toStrictEqual({
      string: 'hello123',
    });
  });

  test('should compact arrays with a large index', () => {
    const formData = new FormData();
    formData.append('array[10000000]', 'index_10000000');
    formData.append('array[5]', 'index_5');
    expect(decode(formData, { arrays: ['array'] })).toStrictEqual({
      array: ['index_5', 'index_10000000'],
    });
  });

  test('should compact nested arrays with a large index', () => {
    const formData = new FormData();
    formData.append('nested.10000000.string', 'hello');
    expect(
      decode(formData, {
        arrays: ['nested.$.array'],
        booleans: ['nested.$.boolean'],
      })
    ).toStrictEqual({
      nested: [{ string: 'hello', array: [], boolean: false }],
    });
  });

  test('should limit empty slots across many arrays', () => {
    const formData = new FormData();
    for (let index = 0; index < 1000; index++) {
      formData.append(`nested${index}.999.string`, 'hello');
    }
    const values = decode(formData);
    let length = 0;
    for (const value of Object.values(values)) {
      length += (value as unknown[]).length;
    }
    expect(length).toBeLessThanOrEqual(2000);
  });

  test('should compact non-indexed arrays that get a large index', () => {
    const formData = new FormData();
    formData.append('array', 'value_1');
    formData.append('array.10000000', 'value_2');
    expect(decode(formData, { arrays: ['array'] })).toStrictEqual({
      array: ['value_1', 'value_2'],
    });
  });

  test('should ignore keys of arrays that are not an index', () => {
    const formData = new FormData();
    formData.append('array.0', 'value');
    formData.append('array.length', '10000000');
    formData.append('array.foo', 'bar');
    expect(decode(formData, { arrays: ['array'] })).toStrictEqual({
      array: ['value'],
    });
  });

  test('should keep small gaps in indexed arrays', () => {
    const formData = new FormData();
    formData.append('string', 'hello');
    formData.append('array[1]', 'index_1');
    const values = decode(formData, { arrays: ['array'] });
    expect(values.array).toHaveLength(2);
    expect(0 in (values.array as unknown[])).toBe(false);
    expect((values.array as unknown[])[1]).toBe('index_1');
  });
});
