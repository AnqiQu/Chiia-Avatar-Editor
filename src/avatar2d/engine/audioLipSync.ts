export type LipSyncLoop = {
  start: () => void;
  stop: () => void;
};

export type LipSyncOptions = {
  mouthCount: number;
  thresholds?: number[];
  smoothing?: number;
};

const DEFAULT_THRESHOLDS = [0.02, 0.05, 0.09, 0.14];

export function mapLevelToMouthIndex(
  level: number,
  mouthCount: number,
  thresholds = DEFAULT_THRESHOLDS
) {
  const usable = thresholds.slice(0, Math.max(0, mouthCount - 1));
  let index = 0;
  for (const threshold of usable) {
    if (level >= threshold) index += 1;
  }
  return Math.min(index, Math.max(0, mouthCount - 1));
}

export function computeRmsLevel(timeDomainData: Uint8Array) {
  if (timeDomainData.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < timeDomainData.length; i += 1) {
    const centered = (timeDomainData[i] - 128) / 128;
    sum += centered * centered;
  }
  return Math.sqrt(sum / timeDomainData.length);
}

export function createLipSyncLoop(
  analyser: AnalyserNode,
  onMouthIndex: (index: number, level: number) => void,
  options: LipSyncOptions
): LipSyncLoop {
  const data = new Uint8Array(analyser.fftSize);
  const smoothing = options.smoothing ?? 0.6;
  let smoothed = 0;
  let rafId: number | null = null;

  const update = () => {
    analyser.getByteTimeDomainData(data);
    const level = computeRmsLevel(data);
    smoothed = smoothed * smoothing + level * (1 - smoothing);
    const index = mapLevelToMouthIndex(
      smoothed,
      options.mouthCount,
      options.thresholds
    );
    onMouthIndex(index, smoothed);
    rafId = requestAnimationFrame(update);
  };

  return {
    start() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(update);
    },
    stop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      onMouthIndex(0, 0);
    },
  };
}
