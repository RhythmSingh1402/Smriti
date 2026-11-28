import { useState, useEffect, useRef, useCallback } from 'react';

export function useSpeechSynthesis({ rate = 0.9, volume = 1.0, language = 'hi' } = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [lastSpoken, setLastSpoken] = useState('');
  const utteranceRef = useRef(null);

  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [supported]);

  const pickVoice = useCallback(
    (lang) => {
      if (!voices.length) return null;
      const preferHi = lang === 'hi' || lang === 'hinglish';
      if (preferHi) {
        return (
          voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
          voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
          voices[0]
        );
      }
      return (
        voices.find((v) => v.lang.toLowerCase().includes('en-in')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
        voices[0]
      );
    },
    [voices]
  );

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text, overrideLang) => {
      if (!supported || !text) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const lang = overrideLang || language;
      const voice = pickVoice(lang);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      }
      utterance.rate = Math.min(1.5, Math.max(0.5, rate));
      utterance.volume = Math.min(1, Math.max(0, volume));

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      utteranceRef.current = utterance;
      setLastSpoken(text);
      window.speechSynthesis.speak(utterance);
    },
    [supported, language, rate, volume, pickVoice]
  );

  const replay = useCallback(() => {
    if (lastSpoken) speak(lastSpoken);
  }, [lastSpoken, speak]);

  return { supported, isSpeaking, speak, stop, replay, lastSpoken };
}
