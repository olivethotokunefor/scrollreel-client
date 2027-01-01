import { useEffect, useRef, useState } from 'react';
import samplePageUrl from './assets/sample-page.svg';
import { ExportDialog } from './components/ExportDialog';
import type { StageStatus } from './components/PreviewStage';
import { StudioLayout } from './components/StudioLayout';
import { useCanvasRecorder } from './hooks/useCanvasRecorder';
import { useImageLoader } from './hooks/useImageLoader';
import { useStudioShortcuts } from './hooks/useStudioShortcuts';
import { useTimelinePlayback } from './hooks/useTimelinePlayback';
import {
  CaptureApiError,
  captureWebsiteScreenshot,
} from './lib/captureApi';
import { computeRecommendedDurationSec } from './lib/captureDuration';
import { validateScreenshotFile } from './lib/screenshotFile';
import { loadSettings, saveSettings } from './lib/settingsStorage';
import { DEFAULT_SETTINGS, type StudioSettings } from './types/studio';

const SAMPLE_LABEL = 'kinohouse.studio (sample)';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const captureAbortRef = useRef<AbortController | null>(null);

  const [url, setUrl] = useState('');
  const [imageSrc, setImageSrc] = useState<string | null>(samplePageUrl);
  const [pageLabel, setPageLabel] = useState(SAMPLE_LABEL);
  const [isCapturing, setIsCapturing] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [settings, setSettings] = useState<StudioSettings>(loadSettings);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { image, status: imageStatus } = useImageLoader(imageSrc);
  const playback = useTimelinePlayback(settings.durationSec);
  const recorder = useCanvasRecorder(canvasRef);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Cancel pending captures and revoke any active object URL on unmount.
  useEffect(() => {
    return () => {
      captureAbortRef.current?.abort();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  function abortActiveCapture() {
    if (captureAbortRef.current) {
      captureAbortRef.current.abort();
      captureAbortRef.current = null;
    }
    setIsCapturing(false);
    setLoadingMessage(null);
  }

  function revokeObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  let stageStatus: StageStatus = 'empty';
  let errorMessage: string | null = sourceError;

  if (isCapturing) {
    stageStatus = 'loading';
  } else if (sourceError) {
    stageStatus = 'error';
  } else if (!imageSrc) {
    stageStatus = 'empty';
  } else if (imageStatus === 'loading' || imageStatus === 'idle') {
    stageStatus = 'loading';
  } else if (imageStatus === 'error') {
    stageStatus = 'error';
    errorMessage =
      'The image file could not be decoded. Try a different PNG, JPG, or WebP screenshot.';
  } else {
    stageStatus = 'ready';
  }

  useStudioShortcuts({
    enabled:
      !recorder.isRecording &&
      !recorder.recordedVideo &&
      stageStatus === 'ready',
    onTogglePlay: playback.togglePlay,
    onJumpToStart: playback.jumpToStart,
    onJumpToEnd: playback.jumpToEnd,
    onNudgeBySeconds: playback.nudgeBySeconds,
  });

  function handleSettingsChange(patch: Partial<StudioSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
  }

  function handleResetSettings() {
    setSettings(DEFAULT_SETTINGS);
  }

  function handleFileSelected(file: File | undefined) {
    abortActiveCapture();
    setStatusMessage(null);
    recorder.clearError();

    const validation = validateScreenshotFile(file);
    if (!validation.ok) {
      setSourceError(validation.error);
      playback.jumpToStart();
      return;
    }

    revokeObjectUrl();
    const nextUrl = URL.createObjectURL(validation.file);
    objectUrlRef.current = nextUrl;

    setSourceError(null);
    setImageSrc(nextUrl);
    setPageLabel(validation.file.name);
    playback.jumpToStart();
  }

  function handleLoadSample() {
    abortActiveCapture();
    revokeObjectUrl();
    setSourceError(null);
    setStatusMessage(null);
    recorder.clearError();
    setImageSrc(samplePageUrl);
    setPageLabel(SAMPLE_LABEL);
    playback.jumpToStart();
  }

  function handleClearSource() {
    abortActiveCapture();
    revokeObjectUrl();
    setSourceError(null);
    setStatusMessage(null);
    recorder.clearError();
    setImageSrc(null);
    setPageLabel('');
    playback.jumpToStart();
  }

  async function handleCaptureSubmit() {
    if (recorder.isRecording) return;

    abortActiveCapture();
    playback.pause();
    recorder.clearError();
    setStatusMessage(null);
    setSourceError(null);

    const controller = new AbortController();
    captureAbortRef.current = controller;
    setIsCapturing(true);
    setLoadingMessage('Capturing website…');

    try {
      const result = await captureWebsiteScreenshot({
        url,
        device: settings.device,
        hidePopups: settings.hidePopups,
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      revokeObjectUrl();
      const blobUrl = URL.createObjectURL(result.blob);
      objectUrlRef.current = blobUrl;

      setUrl(result.normalizedUrl);
      setImageSrc(blobUrl);
      setPageLabel(result.displayLabel);
      if (result.width > 0 && result.height > 0) {
        const recommendedSec = computeRecommendedDurationSec(
          result.width,
          result.height,
          settings.device,
        );
        setSettings((prev) => ({ ...prev, durationSec: recommendedSec }));
      }
      playback.jumpToStart();

      if (result.innerScroll === 'fallback') {
        setStatusMessage(
          "This site scrolls inside an inner container that couldn't be expanded cleanly, so only the first screen was captured.",
        );
      } else if (result.truncated) {
        setStatusMessage(
          'Page exceeded 10,000px and was capped to keep playback smooth.',
        );
      }
    } catch (err) {
      if (controller.signal.aborted) return;

      const message =
        err instanceof CaptureApiError
          ? err.message
          : 'Could not capture that website. Please try again.';
      setSourceError(message);
    } finally {
      if (captureAbortRef.current === controller) {
        captureAbortRef.current = null;
        setIsCapturing(false);
        setLoadingMessage(null);
      }
    }
  }

  function handleRecordClick() {
    setStatusMessage(null);
    recorder.clearError();

    if (recorder.isRecording) {
      recorder.stopRecording();
      return;
    }

    if (stageStatus !== 'ready' || !image) return;

    playback.pause();
    recorder.startRecording({
      image,
      settings,
      pageLabel,
      onProgress: playback.scrubTo,
    });
  }

  const activeMessage = recorder.error ?? statusMessage;
  const activeTone = recorder.error ? 'error' : 'info';

  return (
    <>
      <StudioLayout
        url={url}
        pageLabel={pageLabel}
        imageSrc={imageSrc}
        image={image}
        stageStatus={stageStatus}
        loadingMessage={loadingMessage}
        errorMessage={errorMessage}
        canvasRef={canvasRef}
        fileInputRef={fileInputRef}
        settings={settings}
        recordingFormat={recorder.format}
        progress={playback.progress}
        isPlaying={playback.isPlaying}
        isCapturing={isCapturing}
        isRecording={recorder.isRecording}
        recordingSeconds={recorder.recordingSeconds}
        statusMessage={activeMessage}
        statusTone={activeTone}
        onUrlChange={setUrl}
        onCaptureSubmit={handleCaptureSubmit}
        onFileSelected={handleFileSelected}
        onLoadSample={handleLoadSample}
        onClearSource={handleClearSource}
        onSettingsChange={handleSettingsChange}
        onResetSettings={handleResetSettings}
        onProgressChange={playback.scrubTo}
        onTogglePlay={playback.togglePlay}
        onJumpToStart={playback.jumpToStart}
        onRecordClick={handleRecordClick}
      />

      <ExportDialog
        video={recorder.recordedVideo}
        onClose={recorder.clearRecordedVideo}
      />
    </>
  );
}
