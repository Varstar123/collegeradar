'use client';

import { useCallback, useEffect, useRef } from 'react';

export function useChatSound() {
  const context = useRef<AudioContext | null>(null);
  const lastPlayed = useRef(0);

  const unlock = useCallback(() => {
    try {
      context.current ??= new AudioContext();
      if (context.current.state === 'suspended') void context.current.resume().catch(() => {});
    } catch { /* Audio is optional on unsupported browsers. */ }
  }, []);

  useEffect(() => {
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      void context.current?.close().catch(() => {});
      context.current = null;
    };
  }, [unlock]);

  const play = useCallback(() => {
    const audio = context.current;
    if (audio?.state !== 'running' || Date.now() - lastPlayed.current < 1000) return;
    lastPlayed.current = Date.now();
    // A soft two-note chime, generated locally without downloading an audio file.
    [660, 880].forEach((frequency, index) => {
      const start = audio.currentTime + index * 0.09;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start);
      oscillator.stop(start + 0.23);
    });
  }, []);

  return { play };
}
