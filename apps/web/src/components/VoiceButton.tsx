"use client";

import React, { useState } from "react";
import { Mic, MicOff } from "lucide-react";

interface VoiceButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

/**
 * Bonus Voice Ordering input powered by Web Speech API (SpeechRecognition).
 * Captures natural speech (en-IN / Hinglish) directly into the Genie chat box.
 */
export function VoiceButton({ onTranscript, disabled }: VoiceButtonProps) {
  const [listening, setListening] = useState(false);

  const toggleVoice = () => {
    if (disabled) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      alert("Voice ordering requires Chrome/Edge with Web Speech API support.");
      return;
    }

    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript;
      if (text) onTranscript(text);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggleVoice}
      disabled={disabled}
      title={listening ? "Listening..." : "Voice order (en-IN)"}
      aria-label="Voice order"
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
        listening
          ? "animate-pulse border-red-400 bg-red-50 text-red-600"
          : "border-stone-200 bg-white text-stone-500 hover:border-orange-300 hover:text-orange-600"
      } disabled:opacity-40`}
    >
      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </button>
  );
}
