import type { RefObject } from 'react';
import type { RecordingFormat } from '../lib/videoFormat';
import type { StudioSettings } from '../types/studio';
import { PreviewStage, type StageStatus } from './PreviewStage';
import { SettingsPanel } from './SettingsPanel';
import { StudioHeader } from './StudioHeader';
import { TimelineBar } from './TimelineBar';

interface StudioLayoutProps {
  url: string;
  pageLabel: string;
  imageSrc: string | null;
  image: HTMLImageElement | null;
  stageStatus: StageStatus;
  loadingMessage?: string | null;
  errorMessage?: string | null;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  settings: StudioSettings;
  recordingFormat: RecordingFormat | null;
  progress: number;
  isPlaying: boolean;
  isCapturing: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  statusMessage: string | null;
  statusTone?: 'info' | 'error';
  onUrlChange: (value: string) => void;
  onCaptureSubmit: () => void;
  onFileSelected: (file: File | undefined) => void;
  onLoadSample: () => void;
  onClearSource: () => void;
  onSettingsChange: (patch: Partial<StudioSettings>) => void;
  onResetSettings: () => void;
  onProgressChange: (nextProgress: number) => void;
  onTogglePlay: () => void;
  onJumpToStart: () => void;
  onRecordClick: () => void;
}

export function StudioLayout({
  url,
  pageLabel,
  imageSrc,
  image,
  stageStatus,
  loadingMessage,
  errorMessage,
  canvasRef,
  fileInputRef,
  settings,
  recordingFormat,
  progress,
  isPlaying,
  isCapturing,
  isRecording,
  recordingSeconds,
  statusMessage,
  statusTone = 'info',
  onUrlChange,
  onCaptureSubmit,
  onFileSelected,
  onLoadSample,
  onClearSource,
  onSettingsChange,
  onResetSettings,
  onProgressChange,
  onTogglePlay,
  onJumpToStart,
  onRecordClick,
}: StudioLayoutProps) {
  const canRecord = stageStatus === 'ready' && recordingFormat !== null;
  const timelineDisabled = isRecording || stageStatus !== 'ready';

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink lg:h-dvh lg:overflow-clip">
      <StudioHeader
        url={url}
        onUrlChange={onUrlChange}
        onCaptureSubmit={onCaptureSubmit}
        isCapturing={isCapturing}
        fileInputRef={fileInputRef}
        onFileSelected={onFileSelected}
        isRecording={isRecording}
        canRecord={canRecord}
        recordingSeconds={recordingSeconds}
        onRecordClick={onRecordClick}
      />

      {/* Keep-tab-open banner while recording */}
      {isRecording && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-center gap-2 border-b border-accent/40 bg-accent-soft px-4 py-2 text-center text-xs font-medium text-ink sm:px-5"
        >
          <span
            aria-hidden="true"
            className="inline-block size-2 rounded-full bg-accent animate-pulse"
          />
          <span>
            Recording {recordingFormat?.label ?? 'video'} — keep this tab open
            and visible until it finishes.
          </span>
        </div>
      )}

      {!isRecording && statusMessage && (
        <div
          role={statusTone === 'error' ? 'alert' : 'status'}
          aria-live={statusTone === 'error' ? 'assertive' : 'polite'}
          className={`border-b border-border px-4 py-2 text-center font-mono text-xs sm:px-5 ${
            statusTone === 'error'
              ? 'bg-accent-soft text-ink'
              : 'bg-surface-raised text-ink-muted'
          }`}
        >
          {statusMessage}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <main className="flex min-h-0 min-w-0 flex-col">
          <PreviewStage
            settings={settings}
            progress={progress}
            pageLabel={pageLabel}
            image={image}
            stageStatus={stageStatus}
            loadingMessage={loadingMessage}
            errorMessage={errorMessage}
            canvasRef={canvasRef}
            isRecording={isRecording}
            onRequestUpload={() => fileInputRef.current?.click()}
            onDropFile={(file) => onFileSelected(file)}
            onLoadSample={onLoadSample}
            onClearSource={onClearSource}
          />
          <TimelineBar
            imageSrc={stageStatus === 'ready' ? imageSrc : null}
            progress={progress}
            durationSec={settings.durationSec}
            isPlaying={isPlaying}
            disabled={timelineDisabled}
            onProgressChange={onProgressChange}
            onTogglePlay={onTogglePlay}
            onJumpToStart={onJumpToStart}
          />
        </main>

        <SettingsPanel
          settings={settings}
          recordingFormat={recordingFormat}
          disabled={isRecording}
          onChange={onSettingsChange}
          onReset={onResetSettings}
        />
      </div>
    </div>
  );
}
