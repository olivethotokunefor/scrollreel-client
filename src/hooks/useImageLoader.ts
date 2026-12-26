import { useEffect, useState } from 'react';

export type ImageLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface ImageLoadState {
  image: HTMLImageElement | null;
  status: ImageLoadStatus;
}

/**
 * Loads an image URL (data, blob, or same-origin asset) into an
 * HTMLImageElement ready for Canvas2D drawing.
 */
export function useImageLoader(src: string | null): ImageLoadState {
  const [state, setState] = useState<ImageLoadState>({
    image: null,
    status: src ? 'loading' : 'idle',
  });

  useEffect(() => {
    if (!src) {
      setState({ image: null, status: 'idle' });
      return;
    }

    let cancelled = false;
    setState({ image: null, status: 'loading' });

    const img = new Image();
    img.decoding = 'async';

    const handleLoad = () => {
      if (cancelled) return;
      setState({ image: img, status: 'loaded' });
    };

    const handleError = () => {
      if (cancelled) return;
      setState({ image: null, status: 'error' });
    };

    img.addEventListener('load', handleLoad);
    img.addEventListener('error', handleError);
    img.src = src;

    if (img.complete && img.naturalWidth > 0) {
      handleLoad();
    }

    return () => {
      cancelled = true;
      img.removeEventListener('load', handleLoad);
      img.removeEventListener('error', handleError);
    };
  }, [src]);

  return state;
}
