import { describe, it, expect, vi } from 'vitest';
import { createClient } from '@/net/client';

describe('client', () => {
  it('sends a join on start', () => {
    const send = vi.fn();
    const c = createClient({ send, me: { id: 'x', name: 'X', avatarColor: '#aaa' } });
    c.start();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'join' }));
  });
});
