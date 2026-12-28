import type { JSX } from 'preact';
import { colorCodes } from '../utils/colorCodes';

interface ColorCodesProps {
  /** `#rrggbb`. */
  color: string;
  /** 1 when opaque. */
  opacity: number;
  /** Told how a copy went. */
  onMessage: (text: string) => void;
}

export const COPY_FAILED_TEXT = 'Could not copy. Select the code and copy it instead.';

/** A color written as each code, with a button to copy it. */
export function ColorCodes({ color, opacity, onMessage }: ColorCodesProps): JSX.Element {
  const copy = async (label: string, code: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      onMessage(`${label} code copied.`);
    } catch {
      // The browser refused, or has no clipboard access on an insecure page.
      onMessage(COPY_FAILED_TEXT);
    }
  };
  return (
    <div class="color-codes" role="group" aria-label="Color codes">
      {colorCodes(color, opacity).map(({ label, code }) => (
        <div key={label} class="color-codes__row">
          <span class="color-codes__label">{label}</span>
          <code class="color-codes__code">{code}</code>
          <button
            type="button"
            class="button button--small"
            aria-label={`Copy ${label} code`}
            onClick={() => {
              void copy(label, code);
            }}
          >
            Copy
          </button>
        </div>
      ))}
    </div>
  );
}
