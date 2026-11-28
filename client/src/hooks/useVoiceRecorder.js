import { useState, useRef, useCallback, useEffect } from 'react';
import { api } from '../services/api';

/**
 * Elderly-friendly adaptive voice recorder:
 * - Uses MediaRecorder + Groq Whisper when sttMode === 'groq'
 * - Falls back to Web Speech API (SpeechRecognition) with extended silence timeout
 * - Requests noiseSuppression, echoCancellation, autoGainControl
 */
export function useVoiceRecorder({
  sttMode = 'browser',
  language = 'hi',
  listeningDuration = 10,
  isSpeaking = false,
  onTranscript,
  onError
}) {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const finalBufferRef = useRef('');
  const interimBufferRef = useRef('');

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const speechApiSupported = !!SpeechRecognition;
  const mediaRecorderSupported =
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined';

  const clearTimers = () => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const stopListening = useCallback(() => {
    clearTimers();
    setIsListening(false);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
  }, []);

  // Anti-echo: automatically stop listening if Smriti starts speaking
  useEffect(() => {
    if (isSpeaking && isListening) {
      stopListening();
    }
  }, [isSpeaking, isListening, stopListening]);

  const startGroqRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        noiseSuppression: true,
        echoCancellation: true,
        autoGainControl: true
      }
    });
    streamRef.current = stream;
    chunksRef.current = [];

    const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    const supportedType = preferredTypes.find((t) => MediaRecorder.isTypeSupported?.(t));
    const recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size < 800) {
        onError?.('Recording was too short. Please hold or speak a little longer.');
        return;
      }
      try {
        const res = await api.transcribeAudio(blob, language === 'en' ? 'en' : '');
        if (res.success && res.data?.text?.trim()) {
          onTranscript?.(res.data.text.trim());
        } else {
          onError?.(res.data?.message || 'Could not transcribe audio. Please try again or type below.');
        }
      } catch (err) {
        onError?.(err.message);
      }
    };

    recorder.start(250);
    setIsListening(true);

    // Extended listening interval for elderly users
    silenceTimerRef.current = setTimeout(() => {
      stopListening();
    }, listeningDuration * 1000);
  };

  const startBrowserRecognition = () => {
    if (!SpeechRecognition) {
      onError?.('Voice recognition is not supported in this browser. Please use the text box below.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language === 'en' ? 'en-IN' : 'hi-IN';

    finalBufferRef.current = '';
    interimBufferRef.current = '';
    setInterimText('');

    const resetSilenceTimer = () => {
      clearTimers();
      silenceTimerRef.current = setTimeout(() => {
        stopListening();
      }, Math.max(4, listeningDuration) * 1000);
    };

    recognition.onstart = () => {
      setIsListening(true);
      resetSilenceTimer();
    };

    recognition.onresult = (event) => {
      resetSilenceTimer();
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalBufferRef.current += (finalBufferRef.current ? ' ' : '') + piece.trim();
        } else {
          interim += piece;
        }
      }
      const combined = (finalBufferRef.current + ' ' + interim).trim();
      interimBufferRef.current = combined;
      setInterimText(combined);
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        onError?.(`Microphone error: ${e.error}`);
      }
      stopListening();
    };

    recognition.onend = () => {
      clearTimers();
      setIsListening(false);
      const finalText = finalBufferRef.current.trim() || interimBufferRef.current.trim();
      interimBufferRef.current = '';
      setInterimText('');
      if (finalText) {
        onTranscript?.(finalText);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const startListening = useCallback(async () => {
    if (isSpeaking || isListening) return;
    try {
      if (sttMode === 'groq' && mediaRecorderSupported) {
        await startGroqRecording();
      } else {
        startBrowserRecognition();
      }
    } catch (err) {
      setIsListening(false);
      onError?.(err.message || 'Microphone access denied.');
    }
  }, [isSpeaking, isListening, sttMode, mediaRecorderSupported, language, listeningDuration]);

  return {
    isListening,
    interimText,
    speechApiSupported,
    mediaRecorderSupported,
    startListening,
    stopListening
  };
}
