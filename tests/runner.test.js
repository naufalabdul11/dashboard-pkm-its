import { test, sama, benar } from './runner.js';

test('runner: sama membandingkan objek dalam', () => {
  sama({ a: [1, 2], b: { c: 'x' } }, { a: [1, 2], b: { c: 'x' } });
});

test('runner: benar menerima kondisi true', () => {
  benar(1 + 1 === 2);
});
