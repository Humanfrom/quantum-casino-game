// Round zero is a separate guided simulation. The generator continues after the story.
export const STORY_LEVELS = 20;

export function difficulty(round: number) {
  const stage = Math.max(0, Math.min(3, Math.floor((round - 1) / 5)));
  const width = Math.max(1, 6 - Math.floor(round / 4));
  return { stage, width };
}

// Colours describe the plasma. The magnetic shield keeps its own blue emission.
const spectra = [
  ["K", "#ff8228"],
  ["B", "#81baff"],
  ["M", "#ff4934"],
  ["F", "#fff3c7"],
  ["O", "#6394ff"],
  ["G", "#ffc641"],
  ["A", "#d9e7ff"]
] as const;

export function starFor(round: number) {
  const [spectrum, color] = spectra[round % spectra.length];
  return { code: `QF-${137 + round * 37}${spectrum}`, color };
}
