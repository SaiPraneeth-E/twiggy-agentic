"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

interface VoiceButtonProps {
  onInterim?: (text: string) => void;
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: (ev: {
    resultIndex: number;
    results: ArrayLike<{
      isFinal: boolean;
      [idx: number]: { transcript: string };
    }>;
  }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

const SILENCE_SUBMIT_MS = 2200;

/**
 * Robust Voice Ordering button using Web Speech API.
 * - Streams live words into the input box via onInterim (never spams sends!)
 * - Waits for 2.2s of silence (or manual stop tap) before submitting ONCE
 * - Deduplicates via submittedRef so a single utterance can never send twice
 */
export function VoiceButton({ onInterim, onTranscript, disabled }: VoiceButtonProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const transcriptRef = useRef<string>("");
  const submittedRef = useRef<boolean>(false);

  const clearTimer = () => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  const finalizeAndSubmit = () => {
    clearTimer();
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore if already stopped
      }
    }
    setListening(false);

    const finalText = transcriptRef.current.trim().replace(/\s+/g, " ");
    if (!submittedRef.current && finalText) {
      submittedRef.current = true;
      onTranscript(finalText);
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const toggleVoice = () => {
    if (disabled) return;

    // Clicking while listening stops & sends the accumulated sentence once
    if (listening) {
      finalizeAndSubmit();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      alert("Voice ordering requires Chrome or Edge with Web Speech API support.");
      return;
    }

    transcriptRef.current = "";
    submittedRef.current = false;
    clearTimer();

    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      if (submittedRef.current) return;
      let combinedFinal = "";
      let combinedInterim = "";

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res?.[0]?.transcript || "";
        if (res.isFinal) combinedFinal += piece + " ";
        else combinedInterim += piece;
      }

      const full = (combinedFinal + combinedInterim).trim().replace(/\s+/g, " ");
      if (!full) return;

      transcriptRef.current = full;
      onInterim?.(full);

      // Reset silence timer on every new spoken syllable so user can finish speaking calmly
      clearTimer();
      silenceTimerRef.current = window.setTimeout(() => {
        finalizeAndSubmit();
      }, SILENCE_SUBMIT_MS);
    };

    recognition.onerror = () => {
      clearTimer();
      recognitionRef.current = null;
      setListening(false);
    };

    recognition.onend = () => {
      // Browser ended capture naturally (e.g. after a long pause) — submit once if not already sent
      if (!submittedRef.current && transcriptRef.current.trim()) {
        finalizeAndSubmit();
      } else {
        clearTimer();
        recognitionRef.current = null;
        setListening(false);
      }
    };

    try {
      setListening(true);
      recognition.start();
      // Safety auto-stop if user never speaks at all (8s)
      silenceTimerRef.current = window.setTimeout(() => {
        if (!transcriptRef.current.trim()) {
          finalizeAndSubmit();
        }
      }, 8000);
    } catch {
      setListening(false);
      recognitionRef.current = null;
    }
  };

  return (
    <button
      type="button"
      onClick={toggleVoice}
      disabled={disabled}
      title={listening ? "Listening... pause 2s or click to send" : "Voice order (en-IN)"}
      aria-label={listening ? "Stop listening and send" : "Start voice order"}
      className={`flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-sm border-2 border-[#1D0F19] px-2.5 font-space text-[10px] font-bold uppercase transition ${
        listening
          ? "animate-pulse bg-[#E83E26] text-[#FFF9EF] shadow-[2px_2px_0px_#1D0F19]"
          : "bg-[#FFD44D] text-[#1D0F19] shadow-[2px_2px_0px_#1D0F19] hover:bg-[#FFF9EF]"
      } disabled:opacity-40`}
    >
      {listening ? (
        <>
          <Square className="h-3 w-3 fill-current" />
          <span className="hidden sm:inline">Listening</span>
        </>
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </button>
  );
}
