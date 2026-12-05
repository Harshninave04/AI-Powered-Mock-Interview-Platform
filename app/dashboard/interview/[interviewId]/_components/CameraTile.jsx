'use client';

import { Video, VideoOff } from 'lucide-react';
import Webcam from 'react-webcam';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useWebcam } from './WebcamContext';

export function CameraTile({ className, children }) {
  const { enabled, setEnabled } = useWebcam();

  return (
    <div className={cn('relative overflow-hidden rounded-xl border bg-zinc-950', className)}>
      {enabled ? (
        <Webcam
          audio={false}
          mirrored
          className="h-full w-full object-cover"
          onUserMediaError={() => {
            setEnabled(false);
            toast.error('Camera access was blocked. Allow it in your browser settings to see yourself.');
          }}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-zinc-400">
          <VideoOff className="h-8 w-8" />
          <p className="text-sm">Camera is off</p>
          <p className="max-w-[16rem] text-xs text-zinc-500">
            Only you can see it — video is never recorded or uploaded.
          </p>
        </div>
      )}
      {children}
      <button
        type="button"
        onClick={() => setEnabled((v) => !v)}
        aria-label={enabled ? 'Turn camera off' : 'Turn camera on'}
        className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition-colors hover:bg-black/70">
        {enabled ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
      </button>
    </div>
  );
}
