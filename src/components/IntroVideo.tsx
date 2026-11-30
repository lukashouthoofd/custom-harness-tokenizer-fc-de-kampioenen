import { useRef, useState } from 'react';

type VState = 'idle' | 'playing' | 'paused' | 'ended';

/** Startup generiek: original MP4 served locally by the backend. Sound starts only after a click (autoplay policy). */
export function IntroVideo({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<VState>('idle');
  const [error, setError] = useState<string | null>(null);

  const play = async () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    try {
      await v.play();
      setError(null);
      setState('playing');
    } catch {
      setError('Afspelen werd geblokkeerd door de browser. Klik nog eens op play.');
    }
  };

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) play(); else { v.pause(); setState('paused'); }
  };

  const replay = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    play();
  };

  const fullscreen = () => { ref.current?.requestFullscreen?.().catch(() => undefined); };

  const skip = () => {
    ref.current?.pause();
    onDone();
  };

  const showOverlay = state === 'idle' || state === 'ended' || error !== null;

  return (
    <div className="flex h-full flex-col bg-[#171614] text-white">
      <div className="flex h-14 shrink-0 items-center justify-between px-6 md:px-12">
        <span className="text-[11px] font-bold tracking-[0.18em] text-gold">BOMA PROMPTINDUSTRIE NV</span>
        <button type="button" onClick={skip} className="text-sm text-white/90 hover:text-white">
          Generiek overslaan →
        </button>
      </div>

      <div className="relative min-h-0 flex-1 bg-[#21201d]">
        <video
          ref={ref}
          src="/api/intro-video"
          playsInline
          preload="auto"
          onPlay={() => setState('playing')}
          onPause={() => setState((s) => (s === 'ended' ? s : 'paused'))}
          onEnded={() => { setState('ended'); setTimeout(onDone, 900); }}
          onError={() => setError('De video kon niet geladen worden. Controleer INTRO_VIDEO_PATH in .env.')}
          className="absolute inset-0 h-full w-full bg-black object-contain"
        />

        {showOverlay && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#21201d]/85 text-center">
            {state === 'ended' ? (
              <p className="font-serif text-2xl font-bold">En nu naar de chat, copain.</p>
            ) : (
              <>
                <h1 className="font-serif text-5xl font-bold tracking-tight md:text-6xl">F.C. De Kampioenen</h1>
                <p className="mt-3 text-white/60">Originele generiek · lokale MP4</p>
              </>
            )}
            <button
              type="button"
              onClick={state === 'ended' ? replay : play}
              aria-label={state === 'ended' ? 'Opnieuw afspelen' : 'Afspelen'}
              className="mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-burgundy text-2xl shadow-lg transition hover:scale-105"
            >
              {state === 'ended' ? '↺' : '▶'}
            </button>
            <p className="mt-4 text-sm text-white/85">
              {state === 'ended' ? 'Opnieuw afspelen' : 'Klik om met geluid af te spelen'}
            </p>
            {error && <p className="mt-3 max-w-md text-sm text-gold">{error}</p>}
          </div>
        )}
      </div>

      <div className="flex h-12 shrink-0 items-center justify-between px-6 text-xs text-white/70 md:px-12">
        <span>Geluid aan · eenmaal per sessie</span>
        <div className="flex items-center gap-4">
          <button type="button" onClick={toggle} disabled={state === 'idle' || state === 'ended'} className="hover:text-white disabled:opacity-40">
            {state === 'playing' ? 'Pauze' : 'Afspelen'}
          </button>
          <button type="button" onClick={replay} className="hover:text-white">Opnieuw</button>
          <button type="button" onClick={fullscreen} className="hover:text-white">Volledig scherm</button>
        </div>
      </div>
    </div>
  );
}
