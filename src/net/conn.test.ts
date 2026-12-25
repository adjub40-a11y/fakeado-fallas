import { describe, it, expect } from 'vitest';
import { randomCode, ROOM_CODE_LENGTH } from './conn';

describe('códigos de sala', () => {
  it('son de 4 letras mayúsculas, sin I ni O', () => {
    expect(ROOM_CODE_LENGTH).toBe(4);
    for (let i = 0; i < 500; i++) {
      const c = randomCode();
      expect(c).toMatch(/^[A-HJ-NP-Z]{4}$/);
    }
  });
});
