import { useEffect } from 'preact/hooks';

/** What dismissed a popup. After Escape, the focus belongs back on what opened it. */
export type DismissCause = 'outside' | 'escape';

/** While `open`, calls `dismiss` on a press where `isInside` is false, and on Escape. */
export function useDismiss(
  open: boolean,
  isInside: (target: Node) => boolean,
  dismiss: (cause: DismissCause) => void,
): void {
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const onPointerDown = (event: Event): void => {
      if (event.target instanceof Node && !isInside(event.target)) {
        dismiss('outside');
      }
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        dismiss('escape');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isInside, dismiss]);
}
