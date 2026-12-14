export type CameraView = "close" | "medium" | "full";

const FRAMING: Record<CameraView, { verticalSpan: number; horizontalSpan: number; focusZ: number }> = {
  close: { verticalSpan: 8.9, horizontalSpan: 10.1, focusZ: 2 },
  medium: { verticalSpan: 11.8, horizontalSpan: 13.8, focusZ: 0.65 },
  full: { verticalSpan: 14.4, horizontalSpan: 20.4, focusZ: 0 }
};

/** Fit a chosen area in both portrait and landscape, without coupling framing to game state. */
export function cameraFraming(view: CameraView, width: number, height: number, fov = 38) {
  const { verticalSpan, horizontalSpan, focusZ } = FRAMING[view];
  const aspect = Math.max(1, width) / Math.max(1, height);
  const span = Math.max(verticalSpan, horizontalSpan / aspect);
  const distance = span / (2 * Math.tan((fov * Math.PI) / 360));
  return { distance, focusZ };
}
