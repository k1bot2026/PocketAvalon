import { useCallback, useEffect } from 'react';

export function useTTS(enabled: boolean) {
  const speak = useCallback((text: string, opts?: { rate?: number; volume?: number }) => {
    if (!enabled) return;
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts?.rate ?? 0.95;
    u.volume = opts?.volume ?? 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [enabled]);

  const cancel = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => () => cancel(), [cancel]);
  return { speak, cancel };
}
