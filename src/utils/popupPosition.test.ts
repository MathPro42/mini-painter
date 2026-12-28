import { describe, expect, it } from 'vitest';
import { popupPosition } from './popupPosition';

const POPUP = { width: 200, height: 300 };
const DESKTOP = { width: 1000, height: 600 };
const PHONE = { width: 300, height: 800 };

describe('popupPosition', () => {
  it('goes to the right of its anchor', () => {
    const anchor = { left: 10, top: 100, width: 100, height: 20 };
    expect(popupPosition(anchor, POPUP, DESKTOP)).toEqual({ left: 118, top: 100 });
  });

  it('goes to the left when the right has no room', () => {
    const anchor = { left: 850, top: 100, width: 140, height: 20 };
    expect(popupPosition(anchor, POPUP, DESKTOP)).toEqual({ left: 642, top: 100 });
  });

  it('moves up to stay inside the window', () => {
    const anchor = { left: 10, top: 580, width: 100, height: 20 };
    expect(popupPosition(anchor, POPUP, DESKTOP)).toEqual({ left: 118, top: 292 });
  });

  it('goes below its anchor when neither side has room', () => {
    const anchor = { left: 0, top: 100, width: 300, height: 20 };
    expect(popupPosition(anchor, POPUP, PHONE)).toEqual({ left: 8, top: 128 });
  });

  it('goes above when there is no room below either', () => {
    const anchor = { left: 0, top: 700, width: 300, height: 20 };
    expect(popupPosition(anchor, POPUP, PHONE)).toEqual({ left: 8, top: 392 });
  });

  it('keeps the top left corner visible when the window is too small', () => {
    const anchor = { left: 0, top: 50, width: 100, height: 20 };
    expect(popupPosition(anchor, POPUP, { width: 100, height: 100 })).toEqual({ left: 8, top: 8 });
  });
});
