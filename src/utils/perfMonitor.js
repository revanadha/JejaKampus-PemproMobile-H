import React, { Profiler } from 'react';

const PERF_ENABLED = typeof __DEV__ !== 'undefined' && __DEV__;
const SLOW_RENDER_MS = 16;

const stats = new Map();

const record = (id, phase, actualDuration) => {
  const entry = stats.get(id) || { renders: 0, mounts: 0, updates: 0, totalMs: 0, slowRenders: 0, maxMs: 0 };
  entry.renders += 1;
  if (phase === 'mount') entry.mounts += 1;
  else entry.updates += 1;
  entry.totalMs += actualDuration;
  entry.maxMs = Math.max(entry.maxMs, actualDuration);
  if (actualDuration > SLOW_RENDER_MS) entry.slowRenders += 1;
  stats.set(id, entry);
  return entry;
};

export function PerfProfiler({ id, children, logEvery = 10 }) {
  if (!PERF_ENABLED) return children;

  const onRender = (_id, phase, actualDuration) => {
    const entry = record(id, phase, actualDuration);
    if (phase === 'mount' || entry.renders % logEvery === 0) {
      console.log(
        `[perf] ${id} ${phase} ${actualDuration.toFixed(1)}ms | renders=${entry.renders} ` +
        `avg=${(entry.totalMs / entry.renders).toFixed(1)}ms max=${entry.maxMs.toFixed(1)}ms slow=${entry.slowRenders}`
      );
    }
  };

  return <Profiler id={id} onRender={onRender}>{children}</Profiler>;
}

export const getPerfReport = () =>
  Array.from(stats.entries()).map(([id, entry]) => ({
    id,
    ...entry,
    avgMs: entry.renders ? entry.totalMs / entry.renders : 0,
  }));

export const measureAsync = async (label, fn) => {
  if (!PERF_ENABLED) return fn();
  const start = Date.now();
  try {
    return await fn();
  } finally {
    console.log(`[perf] ${label} took ${Date.now() - start}ms`);
  }
};

export const logMemory = (label) => {
  if (!PERF_ENABLED) return;
  const mem = globalThis.performance?.memory;
  if (mem) {
    console.log(`[perf] ${label} heap=${(mem.usedJSHeapSize / 1048576).toFixed(1)}MB`);
  }
};
