import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { renderFrame } from '../canvas/renderFrame';
import {
  buildExportFilename,
  detectRecordingFormat,
  type RecordingFormat,
} from '../lib/videoFormat';
import { getOutputPreset, type StudioSettings } from '../types/studio';

export interface RecordedVideo {
  blobUrl: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  filename: string;
  format: RecordingFormat;
  hadBackgroundTab: boolean;
}

interface StartRecordingOptions {
  image: HTMLImageElement | null;
  settings: StudioSettings;
  pageLabel: string;
  onProgress: (progress: number) => void;
}

export interface CanvasRecorderState {
  format: RecordingFormat | null;
  isRecording: boolean;
  recordingSeconds: number;
  recordedVideo: RecordedVideo | null;
  error: string | null;
  startRecording: (options: StartRecordingOptions) => void;
  stopRecording: () => void;
  clearRecordedVideo: () => void;
  clearError: () => void;
}

const CAPTURE_FPS = 60;

function pickBitrate(width: number, height: number): number {
  const pixels = width * height;
  if (pixels >= 1920 * 1080) return 8_000_000;
  return 6_000_000;
}

/**
 * Records the live preview <canvas> using MediaRecorder, driving exact
 * wall-clock scroll frames for the configured duration.
 */
export function useCanvasRecorder(
  canvasRef: RefObject<HTMLCanvasElement | null>,
): CanvasRecorderState {
  const [format] = useState<RecordingFormat | null>(() => detectRecordingFormat());
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedVideo, setRecordedVideo] = useState<RecordedVideo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const backgroundedRef = useRef(false);

  const cleanupMedia = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
  }, []);

  const revokeCurrentBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupMedia();
      revokeCurrentBlob();
    };
  }, [cleanupMedia, revokeCurrentBlob]);

  // Warn before accidentally closing or refreshing the tab mid-recording
  useEffect(() => {
    if (!isRecording) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        backgroundedRef.current = true;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRecording]);

  const stopRecording = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const recorder = recorderRef.current;
    if (recorder && recorder.state === 'recording') {
      try {
        recorder.requestData();
        recorder.stop();
      } catch {
        cleanupMedia();
        setIsRecording(false);
      }
    }
  }, [cleanupMedia]);

  const startRecording = useCallback(
    ({ image, settings, pageLabel, onProgress }: StartRecordingOptions) => {
      if (isRecording) return;
      setError(null);

      if (!format) {
        setError(
          'Your browser does not support MediaRecorder video export. Try Chrome, Edge, or Firefox.',
        );
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        setError('Preview canvas is not ready yet.');
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setError('Could not access the 2D canvas context.');
        return;
      }

      if (typeof canvas.captureStream !== 'function') {
        setError('This browser does not support recording a canvas stream.');
        return;
      }

      const preset = getOutputPreset(settings.outputSize);
      canvas.width = preset.width;
      canvas.height = preset.height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw initial frame at t=0 before capture starts
      renderFrame({
        ctx,
        canvasWidth: preset.width,
        canvasHeight: preset.height,
        image,
        progress: 0,
        settings,
        pageLabel,
      });
      onProgress(0);

      let stream: MediaStream;
      let recorder: MediaRecorder;
      const chunks: Blob[] = [];

      try {
        stream = canvas.captureStream(CAPTURE_FPS);
        recorder = new MediaRecorder(stream, {
          mimeType: format.mimeType,
          videoBitsPerSecond: pickBitrate(preset.width, preset.height),
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to start recording.';
        setError(`Recording failed to start: ${message}`);
        return;
      }

      streamRef.current = stream;
      recorderRef.current = recorder;
      backgroundedRef.current = document.hidden;

      const startTime = performance.now();
      const targetMs = settings.durationSec * 1000;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onerror = () => {
        cleanupMedia();
        setIsRecording(false);
        setRecordingSeconds(0);
        setError('Recording encountered a browser encoder error.');
      };

      recorder.onstop = () => {
        const elapsedSec = Math.min(
          settings.durationSec,
          Math.max(0.1, (performance.now() - startTime) / 1000),
        );
        const hadBackgroundTab = backgroundedRef.current;
        cleanupMedia();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (chunks.length === 0) {
          setError('No video data was recorded. Please try again.');
          return;
        }

        const blob = new Blob(chunks, { type: format.mimeType });
        revokeCurrentBlob();
        const blobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = blobUrl;

        setRecordedVideo({
          blobUrl,
          sizeBytes: blob.size,
          durationSec: elapsedSec,
          width: preset.width,
          height: preset.height,
          filename: buildExportFilename(
            pageLabel,
            preset.width,
            preset.height,
            format.extension,
          ),
          format,
          hadBackgroundTab,
        });
      };

      try {
        recorder.start(250);
      } catch (err) {
        cleanupMedia();
        const message =
          err instanceof Error ? err.message : 'Unable to start encoder.';
        setError(`Recording failed to start: ${message}`);
        return;
      }

      setIsRecording(true);
      setRecordingSeconds(0);

      const drawLoop = (now: number) => {
        const elapsedMs = Math.max(0, now - startTime);
        const progress = Math.min(1, elapsedMs / targetMs);

        renderFrame({
          ctx,
          canvasWidth: preset.width,
          canvasHeight: preset.height,
          image,
          progress,
          settings,
          pageLabel,
        });

        setRecordingSeconds(Math.min(settings.durationSec, elapsedMs / 1000));
        onProgress(progress);

        if (elapsedMs >= targetMs) {
          stopRecording();
          return;
        }

        rafIdRef.current = requestAnimationFrame(drawLoop);
      };

      rafIdRef.current = requestAnimationFrame(drawLoop);
    },
    [canvasRef, cleanupMedia, format, isRecording, revokeCurrentBlob, stopRecording],
  );

  const clearRecordedVideo = useCallback(() => {
    setRecordedVideo(null);
    revokeCurrentBlob();
  }, [revokeCurrentBlob]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    format,
    isRecording,
    recordingSeconds,
    recordedVideo,
    error,
    startRecording,
    stopRecording,
    clearRecordedVideo,
    clearError,
  };
}
