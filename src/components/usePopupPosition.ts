import type { RefObject } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { popupPosition } from '../utils/popupPosition';

interface Position {
  readonly left: number;
  readonly top: number;
}

/**
 * Where to put `popup` (`position: fixed`) next to the element `findAnchor`
 * returns when the popup opens. It stays there while the page changes under
 * it, and moves only when the window is resized.
 */
export function usePopupPosition(
  popup: RefObject<HTMLElement | null>,
  findAnchor: () => HTMLElement | null,
): Position {
  const [position, setPosition] = useState<Position>({ left: 0, top: 0 });
  const place = (): void => {
    const [anchor, element] = [findAnchor(), popup.current];
    if (anchor !== null && element !== null) {
      const view = { width: window.innerWidth, height: window.innerHeight };
      setPosition(
        popupPosition(anchor.getBoundingClientRect(), element.getBoundingClientRect(), view),
      );
    }
  };
  // Before the first paint, so the popup never shows in the corner.
  useLayoutEffect(place, []);
  useEffect(() => {
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('resize', place);
    };
  });
  return position;
}
