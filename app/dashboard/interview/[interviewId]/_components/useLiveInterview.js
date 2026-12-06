'use client';

import { GoogleGenAI, Modality } from '@google/genai';
import { useMotionValue } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { finalizeLiveInterview, startLiveInterview } from '@/app/actions/live';
import { INPUT_MIME, matchPlannedQuestion } from '@/lib/live-shared';

const KICKOFF = 'The candidate has joined the call and can hear you. Please begin the interview now.';
const SPEAKING_THRESHOLD = 0.035;
const MODEL_STORAGE_KEY = 'mock-interview:live-model';

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function base64ToFloat32(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const pcm = new Int16Array(bytes.buffer, 0, Math.floor(bytes.length / 2));
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 0x8000;
  return out;
}

/**
 * Runs a real-time voice interview against the Gemini Live API.
 *
 * status: idle → connecting → live (⇄ reconnecting) → ending → done | error
 */
export function useLiveInterview({ mockId, questions }) {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [muted, setMuted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(-1);
  const [transcript, setTranscript] = useState([]);
  const [speaker, setSpeaker] = useState(null); // 'interviewer' | 'candidate' | null
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState(null);

  const inputLevel = useMotionValue(0);
  const outputLevel = useMotionValue(0);

  const r = useRef({}).current; // mutable session state that must not trigger renders

  const setStatusBoth = useCallback((s) => {
    r.status = s;
    setStatus(s);
  }, [r]);

  // ---------- audio output ----------
  const stopPlayback = useCallback(() => {
    r.sources?.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    r.sources?.clear();
    r.nextTime = 0;
  }, [r]);

  const isPlaying = useCallback(() => Boolean(r.playCtx && r.nextTime > r.playCtx.currentTime), [r]);

  const enqueueAudio = useCallback(
    (b64, mimeType) => {
      const ctx = r.playCtx;
      if (!ctx) return;
      const rate = Number(mimeType?.match(/rate=(\d+)/)?.[1]) || 24000;
      const samples = base64ToFloat32(b64);
      if (samples.length === 0) return;
      const buffer = ctx.createBuffer(1, samples.length, rate);
      buffer.copyToChannel(samples, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(r.analyser);
      const startAt = Math.max(r.nextTime || 0, ctx.currentTime + 0.05);
      source.start(startAt);
      r.nextTime = startAt + buffer.duration;
      r.sources.add(source);
      source.onended = () => r.sources.delete(source);
    },
    [r],
  );

  // ---------- transcript ----------
  const appendTranscript = useCallback(
    (role, text) => {
      if (!text) return;
      const list = r.transcript;
      const last = list[list.length - 1];
      // Continue the current line unless the turn ended, was interrupted or a new question began.
      if (last && last.role === role && !r.breakLine) last.text += text;
      else list.push({ role, text: text.trimStart(), questionIndex: r.questionIndex ?? -1 });
      r.breakLine = false;
      setTranscript(list.map((t) => ({ ...t })));
    },
    [r],
  );

  // ---------- teardown ----------
  const teardown = useCallback(() => {
    r.intentionalClose = true;
    clearInterval(r.timer);
    clearInterval(r.endPoll);
    cancelAnimationFrame(r.raf);
    try {
      r.session?.close();
    } catch {}
    r.session = null;
    r.micStream?.getTracks().forEach((t) => t.stop());
    r.worklet?.disconnect();
    stopPlayback();
    r.captureCtx?.close().catch(() => {});
    r.playCtx?.close().catch(() => {});
    r.captureCtx = r.playCtx = null;
    inputLevel.set(0);
    outputLevel.set(0);
    setSpeaker(null);
  }, [r, stopPlayback, inputLevel, outputLevel]);

  const finalize = useCallback(async () => {
    setStatusBoth('ending');
    setError('');
    const res = await finalizeLiveInterview({
      mockId,
      transcript: r.transcript.filter((t) => t.text.trim()).map(({ role, text, questionIndex: q }) => ({ role, text, questionIndex: q })),
    });
    if (!res.ok) {
      setError(res.error);
      setStatusBoth('finalize-error');
      return;
    }
    setResult(res);
    setStatusBoth('done');
  }, [mockId, r, setStatusBoth]);

  const end = useCallback(async () => {
    if (r.status === 'ending' || r.status === 'done') return;
    teardown();
    await finalize();
  }, [r, teardown, finalize]);

  // ---------- messages from Gemini ----------
  const handleMessage = useCallback(
    (msg) => {
      if (msg.sessionResumptionUpdate?.resumable && msg.sessionResumptionUpdate.newHandle) {
        r.handle = msg.sessionResumptionUpdate.newHandle;
      }

      // end_interview is deliberately never answered: a function response would be
      // scheduled "when idle" and make Maya start talking again.
      if (msg.toolCall?.functionCalls?.some((call) => call.name === 'end_interview') && !r.endRequested) {
        r.endRequested = true;
        r.endTurnDone = !r.turnOpen; // goodbye may already be complete, or still streaming
        const started = Date.now();
        let quietSince = 0;
        clearInterval(r.endPoll);
        r.endPoll = setInterval(() => {
          // Hang up once the goodbye turn has finished and finished playing.
          if (!r.endTurnDone || isPlaying()) quietSince = 0;
          else quietSince ||= Date.now();
          if ((quietSince && Date.now() - quietSince > 700) || Date.now() - started > 20000) {
            clearInterval(r.endPoll);
            end();
          }
        }, 200);
      }

      const content = msg.serverContent;
      if (!content) return;
      if (content.interrupted) {
        stopPlayback();
        r.breakLine = true;
      }
      for (const part of content.modelTurn?.parts ?? []) {
        if (part.inlineData?.data && part.inlineData.mimeType?.startsWith('audio/')) {
          r.turnOpen = true;
          enqueueAudio(part.inlineData.data, part.inlineData.mimeType);
        }
      }
      if (content.outputTranscription?.text) {
        r.turnOpen = true;
        appendTranscript('interviewer', content.outputTranscription.text);
      }
      if (content.inputTranscription?.text) appendTranscript('candidate', content.inputTranscription.text);
      if (content.turnComplete || content.interrupted) {
        r.turnOpen = false;
        if (r.endRequested) r.endTurnDone = true;
        // Did Maya just ask the next planned question? Advance progress and tag that line.
        const lastInterviewer = [...r.transcript].reverse().find((t) => t.role === 'interviewer');
        if (lastInterviewer && !lastInterviewer.checked) {
          lastInterviewer.checked = true;
          const idx = matchPlannedQuestion(lastInterviewer.text, questions, r.questionIndex ?? -1);
          if (idx >= 0) {
            r.questionIndex = idx;
            lastInterviewer.questionIndex = idx;
            setQuestionIndex(idx);
          }
        }
      }
      if (content.turnComplete) r.breakLine = true;
    },
    [r, questions, isPlaying, end, stopPlayback, enqueueAudio, appendTranscript],
  );

  // ---------- connection ----------
  const connect = useCallback(
    async (resumeHandle) => {
      const ai = new GoogleGenAI({ apiKey: r.token, httpOptions: { apiVersion: 'v1alpha' } });
      r.intentionalClose = false;
      r.session = await ai.live.connect({
        model: r.model,
        config: {
          responseModalities: [Modality.AUDIO],
          sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
        },
        callbacks: {
          onmessage: handleMessage,
          onerror: (e) => console.error('[live] socket error', e),
          onclose: (e) => {
            // While connecting, the rejected connect() promise handles failures (and may retry another model).
            if (r.intentionalClose || r.status === 'connecting') return;
            console.warn('[live] closed', e.code, e.reason);
            r.session = null;
            if ((r.status === 'live' || r.status === 'reconnecting') && r.handle && (r.retries ?? 0) < 3) {
              r.retries = (r.retries ?? 0) + 1;
              setStatusBoth('reconnecting');
              stopPlayback();
              connect(r.handle)
                .then(() => setStatusBoth('live'))
                .catch(() => {
                  setError('The connection to the interviewer was lost.');
                  setStatusBoth('error');
                });
              return;
            }
            setError(e.reason ? `The interviewer disconnected: ${e.reason}` : 'The connection to the interviewer was lost.');
            setStatusBoth('error');
          },
        },
      });
    },
    [r, handleMessage, setStatusBoth, stopPlayback],
  );

  const start = useCallback(async () => {
    if (r.status === 'connecting' || r.status === 'live') return;
    setError('');
    setStatusBoth('connecting');
    Object.assign(r, { transcript: [], questionIndex: -1, breakLine: false, turnOpen: false, endTurnDone: false, handle: null, retries: 0, endRequested: false, sources: new Set(), nextTime: 0 });
    setTranscript([]);
    setQuestionIndex(-1);
    setElapsed(0);

    // Create audio contexts synchronously inside the click so browsers allow playback.
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    r.playCtx = new AudioCtx();
    r.captureCtx = new AudioCtx();
    r.analyser = r.playCtx.createAnalyser();
    r.analyser.fftSize = 512;
    r.analyser.connect(r.playCtx.destination);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
      r.micStream = stream;

      await r.captureCtx.audioWorklet.addModule('/worklets/pcm-capture.js');
      const source = r.captureCtx.createMediaStreamSource(stream);
      r.worklet = new AudioWorkletNode(r.captureCtx, 'pcm-capture');
      const sink = r.captureCtx.createGain();
      sink.gain.value = 0; // keep the graph pulling audio without playing the mic back
      source.connect(r.worklet).connect(sink).connect(r.captureCtx.destination);
      r.worklet.port.onmessage = ({ data }) => {
        inputLevel.set(r.muted ? 0 : data.level);
        if (r.muted || !r.session || r.status !== 'live') return;
        try {
          r.session.sendRealtimeInput({ audio: { data: bytesToBase64(new Uint8Array(data.pcm)), mimeType: INPUT_MIME } });
        } catch {}
      };

      // Live model names change often: if Google rejects a model, try the next candidate.
      const preferred = window.localStorage.getItem(MODEL_STORAGE_KEY) || undefined;
      for (let attempt = 0; ; attempt++) {
        const res = await startLiveInterview(mockId, { attempt, preferred });
        if (!res.ok) throw new Error(res.error);
        r.token = res.token;
        r.model = res.model;
        try {
          await connect(null);
          window.localStorage.setItem(MODEL_STORAGE_KEY, res.model);
          break;
        } catch (e) {
          const modelRejected = /not found|not supported|unsupported|invalid|model|1007|1008/i.test(e?.message ?? '');
          console.warn(`[live] ${res.model} failed: ${e?.message}`);
          if (!modelRejected || res.remaining <= 0) throw e;
          if (window.localStorage.getItem(MODEL_STORAGE_KEY) === res.model) window.localStorage.removeItem(MODEL_STORAGE_KEY);
        }
      }
      setStatusBoth('live');
      r.session.sendRealtimeInput({ text: KICKOFF });

      const startedAt = Date.now();
      r.timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);

      const samples = new Float32Array(r.analyser.fftSize);
      const loop = () => {
        if (!r.playCtx) return;
        r.analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
        outputLevel.set(Math.sqrt(sum / samples.length));
        const next = isPlaying() ? 'interviewer' : inputLevel.get() > SPEAKING_THRESHOLD ? 'candidate' : null;
        if (next !== r.speaker) {
          r.speaker = next;
          setSpeaker(next);
        }
        r.raf = requestAnimationFrame(loop);
      };
      r.raf = requestAnimationFrame(loop);
    } catch (e) {
      teardown();
      const denied = e?.name === 'NotAllowedError' || e?.name === 'NotFoundError';
      setError(denied ? 'Microphone access is required for the live interview. Allow it in your browser and try again.' : e?.message || 'Could not connect to the interviewer.');
      setStatusBoth('error');
    }
  }, [r, mockId, connect, setStatusBoth, teardown, inputLevel, outputLevel, isPlaying]);

  const toggleMute = useCallback(() => {
    r.muted = !r.muted;
    setMuted(r.muted);
    if (r.muted) {
      try {
        r.session?.sendRealtimeInput({ audioStreamEnd: true });
      } catch {}
    }
  }, [r]);

  // Warn before leaving mid-interview; always release the mic on unmount.
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (r.status === 'live' || r.status === 'reconnecting') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      teardown();
    };
  }, [r, teardown]);

  return {
    status,
    error,
    muted,
    questionIndex,
    transcript,
    speaker,
    elapsed,
    result,
    inputLevel,
    outputLevel,
    start,
    end,
    retryFinalize: finalize,
    toggleMute,
  };
}
