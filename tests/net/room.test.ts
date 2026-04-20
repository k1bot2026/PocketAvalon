import { describe, it, expect } from 'vitest';
import { joinAvalonRoom, generateRoomCode } from '@/net/room';

describe('joinAvalonRoom', () => {
  it('exports a function (live Trystero is integration-tested separately)', () => {
    expect(typeof joinAvalonRoom).toBe('function');
  });
});

describe('generateRoomCode', () => {
  it('returns 6 characters from unambiguous alphabet', () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
