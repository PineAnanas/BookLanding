/**
 * Generates a placeholder dictaphone recording: tape hiss, a start/stop
 * click, and muffled voice-like murmurs timed to the transcript cues in
 * src/data/book.ts. Swap public/audio/diktofonas.wav for the real
 * recording later — the player UI doesn't care.
 *
 * Run: node scripts/make-placeholder-audio.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";

const RATE = 12000;
const SECONDS = 36;
const N = RATE * SECONDS;

// [start, end, f0] — f0 distinguishes the two "voices"
const SPEECH = [
  [2.0, 7.5, 120], // investigator: opening statement
  [9.0, 13.0, 120], // investigator: question
  [14.0, 19.5, 185], // witness: correction, hesitant
  [21.0, 25.5, 120], // investigator: pointed question
  // 27–30: silence (the pause in the transcript)
  [31.0, 34.5, 120], // investigator: stops the recording
];

const samples = new Float64Array(N);
let rng = 1234567;
const rand = () => {
  // deterministic LCG so the file is reproducible
  rng = (rng * 1103515245 + 12345) & 0x7fffffff;
  return rng / 0x7fffffff - 0.5;
};

// base tape hiss + slow "wow" wobble
for (let i = 0; i < N; i++) {
  const t = i / RATE;
  const wow = 1 + 0.04 * Math.sin(2 * Math.PI * 0.45 * t);
  samples[i] = rand() * 0.018 * wow;
}

// voice murmurs: syllabic bursts of a low buzzy tone + band noise
for (const [start, end, f0] of SPEECH) {
  let t = start;
  while (t < end - 0.1) {
    const sylDur = 0.1 + Math.abs(rand()) * 0.22;
    const gap = 0.03 + Math.abs(rand()) * 0.16;
    const pitch = f0 * (1 + rand() * 0.25);
    const i0 = Math.floor(t * RATE);
    const i1 = Math.min(Math.floor((t + sylDur) * RATE), N - 1);
    for (let i = i0; i < i1; i++) {
      const p = (i - i0) / (i1 - i0);
      const env = Math.sin(Math.PI * p) ** 1.5 * 0.32;
      const tt = i / RATE;
      const buzz =
        Math.sin(2 * Math.PI * pitch * tt) * 0.55 +
        Math.sin(2 * Math.PI * pitch * 2.1 * tt) * 0.2 +
        rand() * 0.5;
      samples[i] += buzz * env;
    }
    t += sylDur + gap;
    // occasional longer pause, like between words
    if (Math.abs(rand()) > 0.42) t += 0.18;
  }
}

// record/stop clicks
for (const at of [0.3, 35.2]) {
  const i0 = Math.floor(at * RATE);
  for (let i = 0; i < RATE * 0.03; i++) {
    samples[i0 + i] += rand() * 1.4 * (1 - i / (RATE * 0.03));
  }
}

// one-pole lowpass to muffle everything ("through a tape" feel)
let y = 0;
for (let i = 0; i < N; i++) {
  y += 0.16 * (samples[i] - y);
  samples[i] = y;
}

// normalize to 16-bit PCM
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(samples[i]));
const pcm = Buffer.alloc(N * 2);
for (let i = 0; i < N; i++) {
  pcm.writeInt16LE(Math.round((samples[i] / peak) * 0.82 * 32767), i * 2);
}

// WAV header (mono, 16-bit)
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(pcm.length, 40);

mkdirSync("public/audio", { recursive: true });
writeFileSync("public/audio/diktofonas.wav", Buffer.concat([header, pcm]));
console.log(`public/audio/diktofonas.wav — ${SECONDS}s @ ${RATE}Hz`);
