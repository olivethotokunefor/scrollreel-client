import { useEffect } from 'react';

interface StudioShortcutHandlers {
  enabled?: boolean;
  onTogglePlay: () => void;
  onJumpToStart: () => void;
  onJumpToEnd: () => void;
  onNudgeBySeconds: (deltaSeconds: number) => void;
}

function isEditableOrNativeControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return false;
}

function isInteractiveButtonOrLink(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest('button, a[href], summary, [role="button"]'));
}

/**
 * Registers studio playback keyboard shortcuts without overriding
 * native controls (inputs, sliders, buttons, or links).
 */
export function useStudioShortcuts({
  enabled = true,
  onTogglePlay,
  onJumpToStart,
  onJumpToEnd,
  onNudgeBySeconds,
}: StudioShortcutHandlers): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) {
        return;
      }
      if (isEditableOrNativeControl(event.target)) {
        return;
      }

      if (event.code === 'Space') {
        if (isInteractiveButtonOrLink(event.target)) return;
        event.preventDefault();
        onTogglePlay();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onNudgeBySeconds(event.shiftKey ? -1 : -0.25);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNudgeBySeconds(event.shiftKey ? 1 : 0.25);
        return;
      }

      if (event.key === 'Home') {
        event.preventDefault();
        onJumpToStart();
        return;
      }

      if (event.key === 'End') {
        event.preventDefault();
        onJumpToEnd();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onJumpToEnd, onJumpToStart, onNudgeBySeconds, onTogglePlay]);
}
