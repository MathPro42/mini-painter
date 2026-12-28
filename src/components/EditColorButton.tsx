import type { JSX, RefObject } from 'preact';
import { useEffect } from 'preact/hooks';
import type { DismissCause } from './useDismiss';

interface EditColorButtonProps {
  /** What the popup edits, for the button's name: "Edit brick red". */
  name: string;
  /** Whether that popup is open now. */
  isOpen: boolean;
  /** Opens it. While it is open, the popup handles the click itself (useOpenButtonCloses). */
  onOpen: () => void;
}

/** The small pencil that opens the ColorPopup of the row it sits in. */
export function EditColorButton({ name, isOpen, onOpen }: EditColorButtonProps): JSX.Element {
  return (
    <button
      type="button"
      class="edit-color"
      aria-label={`Edit ${name}`}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      title="Edit or copy this color"
      onClick={onOpen}
    >
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M2 14l.8-3.6L10.6 2.6l2.8 2.8-7.8 7.8zM9 4.2 11.8 7" />
      </svg>
    </button>
  );
}

/** The button in `container` whose popup is open. Its parent is the row being edited. */
export function openEditButton(container: HTMLElement | null): HTMLElement | null {
  return container?.querySelector<HTMLElement>('.edit-color[aria-expanded="true"]') ?? null;
}

/**
 * Makes a click on the open button close its popup. The popup listens, not
 * the button, because closing has to commit what is still being changed.
 */
export function useOpenButtonCloses(
  container: RefObject<HTMLElement | null>,
  close: (cause: DismissCause) => void,
): void {
  useEffect(() => {
    const onClick = (event: Event): void => {
      const button = openEditButton(container.current);
      if (event.target instanceof Node && button?.contains(event.target) === true) {
        event.stopPropagation();
        close('escape');
      }
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => {
      document.removeEventListener('click', onClick, { capture: true });
    };
  }, [container, close]);
}
