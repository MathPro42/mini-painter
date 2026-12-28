import type { RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { PaletteRecipe } from '../utils/palette/paletteColor';
import { openEditButton } from './EditColorButton';
import type { DismissCause } from './useDismiss';

/** The settings of a palette color or a region's paint. */
export interface PopupColor {
  /** `#rrggbb`. */
  readonly color: string;
  /** Blank for a paint without a name. */
  readonly name: string;
  /** 1 when opaque. */
  readonly opacity: number;
  /** Palette colors only; blank without a group. */
  readonly group?: string;
  /** Palette colors only. A blank entry is no paint. */
  readonly recipe?: PaletteRecipe;
  /** Region paints only: a palette color is metallic by its group. */
  readonly metallic?: boolean;
}

/** The last thing the popup has to say. */
export interface PopupMessage {
  readonly text: string;
  readonly isError: boolean;
}

export interface ColorEditsOptions {
  value: PopupColor;
  /** Applies a finished change. Returns why it was refused, or `null` when it was not. */
  onCommit: (next: PopupColor) => string | null;
  /** Shows a change that is still being dragged. */
  onPreview?: (next: PopupColor) => void;
  onClose: () => void;
  /** Holds the EditColorButton that opened the popup. */
  container: RefObject<HTMLElement | null>;
}

type Changes = Partial<PopupColor>;

export interface ColorEdits {
  /** The color with the change being dragged, if any. */
  readonly shown: PopupColor;
  /** Why the last change was refused, or how a copy went. */
  readonly message: PopupMessage | null;
  /** Shows a message that is not an error, in place of the last one. */
  readonly say: (text: string) => void;
  readonly preview: (changes: Changes) => void;
  /** Returns whether the change was accepted. */
  readonly commit: (changes: Changes) => boolean;
  readonly close: (cause: DismissCause) => void;
}

/**
 * The changes made in a color popup (`root`): previews while a control is
 * dragged, then a commit. Closing commits what is left, and is called off
 * when that is refused, so the user sees why.
 */
export function useColorEdits(
  { value, onCommit, onPreview, onClose, container }: ColorEditsOptions,
  root: RefObject<HTMLElement | null>,
): ColorEdits {
  const [draft, setDraft] = useState<Changes | null>(null);
  const [message, setMessage] = useState<PopupMessage | null>(null);
  // Refs, because closing has to see what a blur just before it did.
  const pendingRef = useRef<Changes | null>(null);
  const refusalsRef = useRef(0);
  const closedRef = useRef(false);

  const commit = (changes: Changes): boolean => {
    // Some browsers report a color picker's last change once the popup is gone.
    if (closedRef.current) {
      return true;
    }
    const problem = onCommit({ ...value, ...changes });
    pendingRef.current = null;
    refusalsRef.current += problem === null ? 0 : 1;
    setDraft(null);
    setMessage(problem === null ? null : { text: problem, isError: true });
    return problem === null;
  };
  const close = (cause: DismissCause): void => {
    const refusals = refusalsRef.current;
    // Leaving a text field is what commits it.
    const active = document.activeElement;
    if (active instanceof HTMLElement && root.current?.contains(active) === true) {
      active.blur();
    }
    if (pendingRef.current !== null) {
      commit(pendingRef.current);
    }
    // Stay open to say why the last change was refused.
    if (refusalsRef.current > refusals) {
      root.current?.focus();
      return;
    }
    closedRef.current = true;
    if (cause === 'escape') {
      openEditButton(container.current)?.focus();
    }
    onClose();
  };
  return {
    shown: { ...value, ...draft },
    message,
    say: (text) => {
      setMessage({ text, isError: false });
    },
    preview: (changes) => {
      pendingRef.current = changes;
      setDraft(changes);
      onPreview?.({ ...value, ...changes });
    },
    commit,
    close,
  };
}
