// Seeded shareable runs — encode/decode seed in URL hash. Framework-free.

/** Encode a seed into a URL hash fragment, e.g. "#seed=42". */
export function encodeSeedHash(seed: number): string {
  const s = Math.floor(Math.abs(seed));
  return `#seed=${s}`;
}

/** Decode a seed from a URL hash ("#seed=42") or query string ("?seed=42"). Returns null if absent/invalid. */
export function decodeSeed(url: string): number | null {
  const m = /[?#&]seed=(\d+)/.exec(url);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Build a shareable URL string for a seed (keeps origin + path, sets hash). */
export function shareUrl(baseUrl: string, seed: number): string {
  const url = new URL(baseUrl);
  url.hash = `seed=${Math.floor(Math.abs(seed))}`;
  return url.toString();
}
