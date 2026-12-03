import { useState } from 'react';
import { Server } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  videoSrc?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
  label?: string;
}

export function MediaFrame({
  src,
  alt,
  videoSrc,
  className = '',
  imgClassName = '',
  loading = 'lazy',
  label,
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#081426] ${className}`.trim()}>
      {videoSrc && !hasError ? (
        <video
          className={`h-full w-full object-cover ${imgClassName}`.trim()}
          autoPlay
          loop
          muted
          playsInline
          poster={src}
          onError={() => setHasError(true)}
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      ) : !hasError ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover ${imgClassName}`.trim()}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0A1930] to-[#112647] p-6 text-center text-slate-300"
          role="img"
          aria-label={alt}
        >
          <Server className="h-8 w-8 text-sky-400" aria-hidden="true" />
          <p className="text-sm font-medium text-white">{label ?? alt}</p>
        </div>
      )}
    </div>
  );
}
