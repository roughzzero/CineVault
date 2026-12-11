// Parses .srt and .vtt subtitle files into timed cues (ported from the web UI).
export type Cue = { start: number; end: number; text: string };
const toSec = (t: string) => {
  const p = t.trim().replace(',', '.').split(':').map(Number);
  return p.length === 3 ? p[0]! * 3600 + p[1]! * 60 + p[2]! : p[0]! * 60 + (p[1] ?? 0);
};
export function parseSubtitles(raw: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of raw.replace(/^﻿/, '').replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = block.split('\n');
    const i = lines.findIndex((l) => l.includes('-->'));
    if (i < 0) continue;
    const [a, b] = lines[i]!.split('-->');
    const text = lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim();
    const start = toSec(a!), end = toSec(b!.trim().split(/\s+/)[0]!);
    if (text && isFinite(start) && isFinite(end)) cues.push({ start, end, text });
  }
  return cues;
}
export const cueAt = (cues: Cue[], t: number) => cues.find((c) => t >= c.start && t <= c.end)?.text ?? '';
