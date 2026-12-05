export interface DecodedAudio {
  samples: Float32Array;
  sampleRate: number;
}
export interface Frame {
  t: number;
  f0: number;
  rms: number;
}
export interface Utterance {
  t0: number;
  t1: number;
  frames: { t: number; f0: number }[];
}
export interface UtteranceSummary {
  t0: number;
  t1: number;
  duration: number;
  frames: number;
  frameList: { t: number; f0: number }[];
  head: number;
  tail: number;
  median: number;
  min: number;
  max: number;
  spread: number;
  semitones: number;
  gaps: number[];
}
export interface CharPart {
  median: number;
  head: number;
  tail: number;
  spread: number;
  semitones: number;
}
export interface ToneVerdict {
  ok: boolean;
  issues: string[];
}
export interface ToneReport extends ToneVerdict {
  parts: CharPart[];
  tones: number[];
  text: string;
}
export interface Fix {
  code: string;
  label: string;
  detail: string;
}
export interface InspectionResult {
  level: 'pass' | 'warn' | 'fail';
  failures: string[];
  warnings: string[];
  detail: {
    utterances: UtteranceSummary[];
    voicedRatio: number;
    zh: UtteranceSummary | null;
    en: UtteranceSummary | null;
    tones: ToneReport | null;
    totalDuration?: number;
  };
  fixes: Fix[];
}
export declare const HOP_SEC: number;
export declare const WIN_SEC: number;
export declare const LEVEL: { PASS: 'pass'; WARN: 'warn'; FAIL: 'fail' };
export declare const MEASURED: {
  zhDuration: { min: number; max: number };
  enDuration: { min: number; max: number };
  enMinF0Spread: number;
  zhSecPerChar: number;
  minVoicedRatio: number;
  maxInternalGap: number;
  levelToneMaxSemitones: number;
  risingToneMinSemitones: number;
  lowStartMinDrop: number;
};
export declare const TONE_TABLE: Readonly<Record<string, number>>;
export declare const FAILURE_TEXT: Readonly<Record<string, string>>;
export declare const WARNING_TEXT: Readonly<Record<string, string>>;
export declare function trackFrames(audio: DecodedAudio): Frame[];
export declare function splitUtterances(frames: Frame[], options?: { gapSec?: number; minFrames?: number }): Utterance[];
export declare function findZhEnBoundary(utterances: Utterance[], options?: { minGap?: number }): { splitIndex: number; gap: number } | null;
export declare function groupByBoundary(utterances: Utterance[], boundary: { splitIndex: number; gap: number } | null): { zh: Utterance[]; en: Utterance[] };
export declare function mergeUtterances(list: Utterance[]): Utterance | null;
export declare function summarizeUtterance(utterance: Utterance): UtteranceSummary;
export declare function judgeTones(parts: CharPart[], tones: number[]): ToneVerdict;
export declare function measureChars(zh: UtteranceSummary, charCount: number): CharPart[] | null;
export declare function suggestFixes(codes: string[], ctx?: { animalId?: string; zhVoice?: string; hasVoiceOverride?: boolean }): Fix[];
export declare function inspectNameAudio(audio: DecodedAudio, options?: { animalId?: string; requireEnglish?: boolean; checkTones?: boolean; expectedChars?: number; charText?: string }): InspectionResult;
