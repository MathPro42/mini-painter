export interface Size {
  readonly width: number;
  readonly height: number;
}

/** A box in window coordinates, such as a DOMRect. */
export interface Box extends Size {
  readonly left: number;
  readonly top: number;
}

/** Space kept between a popup and its anchor, and between a popup and the window's edge. */
export const POPUP_GAP = 8;

/**
 * Where a popup's top left corner goes: beside `anchor`, on the right if it
 * fits there, else on the left, level with the anchor's top. Where neither
 * side has room (phones), below the anchor, else above it. Always kept inside
 * the window as far as its size allows.
 */
export function popupPosition(
  anchor: Box,
  popup: Size,
  view: Size,
): { readonly left: number; readonly top: number } {
  const maxLeft = view.width - popup.width - POPUP_GAP;
  const maxTop = view.height - popup.height - POPUP_GAP;
  const right = anchor.left + anchor.width + POPUP_GAP;
  const left = anchor.left - popup.width - POPUP_GAP;
  if (right <= maxLeft || left >= POPUP_GAP) {
    return { left: right <= maxLeft ? right : left, top: clamp(anchor.top, maxTop) };
  }
  const below = anchor.top + anchor.height + POPUP_GAP;
  const top = below <= maxTop ? below : anchor.top - popup.height - POPUP_GAP;
  return { left: clamp(anchor.left, maxLeft), top: clamp(top, maxTop) };
}

function clamp(value: number, max: number): number {
  return Math.max(POPUP_GAP, Math.min(value, max));
}
