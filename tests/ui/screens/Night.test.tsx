import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { Night } from '@/ui/screens/Night';

describe('Night', () => {
  beforeEach(() => {
    class FakeUtterance {
      text: string;
      rate = 1;
      volume = 1;
      constructor(text: string) { this.text = text; }
    }
    (window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance;
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance;
    (window as unknown as { speechSynthesis: SpeechSynthesis }).speechSynthesis = {
      speak: vi.fn(),
      cancel: vi.fn(),
    } as unknown as SpeechSynthesis;
  });

  it('speaks the script text for the current beat on mount', () => {
    const speak = window.speechSynthesis.speak as unknown as ReturnType<typeof vi.fn>;
    render(
      <Night
        beat="NIGHT_ALL_CLOSE"
        beatTimerSeconds={6}
        revealTimerSeconds={10}
        ttsEnabled={true}
        hapticsOnly={false}
        visiblePlayerIds={[]}
        players={[]}
        isHost={true}
        onAdvance={() => {}}
      />
    );
    expect(speak).toHaveBeenCalled();
    const utterance = speak.mock.calls[0]?.[0] as SpeechSynthesisUtterance;
    expect(utterance?.text).toMatch(/close your eyes/i);
  });
});
