import { useState, useRef } from 'react';

const formatTime = (seconds) => {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const mins = Math.floor(safeSeconds / 60);
  const secs = Math.floor(safeSeconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const Editorial = ({ secureUrl, thumbnailUrl, duration }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(
    Number.isFinite(duration) && duration > 0 ? duration : 0
  );
  const [isHovering, setIsHovering] = useState(false);
  const [playbackError, setPlaybackError] = useState(null);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      setPlaybackError(null);
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
          setPlaybackError('Unable to play this video. Please try again.');
        });
      }
    } else {
      video.pause();
    }
  };

  if (!secureUrl) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/70">
        No video editorial is available for this problem yet.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden shadow-lg bg-black"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {/* Video Element */}
        <video
          ref={videoRef}
          src={secureUrl}
          poster={thumbnailUrl}
          preload="metadata"
          playsInline
          onClick={togglePlayPause}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const loadedDuration = e.currentTarget.duration;
            if (Number.isFinite(loadedDuration) && loadedDuration > 0) {
              setVideoDuration(loadedDuration);
            }
          }}
          onError={() => {
            setIsPlaying(false);
            setPlaybackError('Failed to load the editorial video.');
          }}
          className="w-full aspect-video bg-black cursor-pointer"
        />

        {/* Video Controls Overlay */}
        <div
          className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 transition-opacity ${
            isHovering || !isPlaying ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-3">
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={togglePlayPause}
              className="btn btn-circle btn-sm btn-primary shrink-0"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5.14v14l11-7-11-7z" />
                </svg>
              )}
            </button>

            {/* Progress Bar */}
            <span className="text-white text-xs font-mono tabular-nums">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min="0"
              max={videoDuration || 0}
              step="0.1"
              value={Math.min(currentTime, videoDuration || 0)}
              disabled={videoDuration <= 0}
              onChange={(e) => {
                const nextTime = Number(e.target.value);
                setCurrentTime(nextTime);
                if (videoRef.current) {
                  videoRef.current.currentTime = nextTime;
                }
              }}
              aria-label="Seek video"
              className="range range-primary range-xs flex-1"
            />
            <span className="text-white text-xs font-mono tabular-nums">
              {formatTime(videoDuration)}
            </span>
          </div>
        </div>
      </div>

      {playbackError && (
        <div className="alert alert-error text-sm max-w-2xl mx-auto">
          <span>{playbackError}</span>
        </div>
      )}
    </div>
  );
};

export default Editorial;
