import type { ComponentChildren, JSX } from 'preact';
import { useEffect, useId, useRef } from 'preact/hooks';
import { MAX_PALETTE_TEXT_LENGTH } from '../utils/palette/paletteColor';
import { ColorCodes } from './ColorCodes';
import { openEditButton, useOpenButtonCloses } from './EditColorButton';
import { swatchProps } from './swatchProps';
import { useColorEdits } from './useColorEdits';
import type { ColorEdits, ColorEditsOptions, PopupColor, PopupMessage } from './useColorEdits';
import { useDismiss } from './useDismiss';
import { usePopupPosition } from './usePopupPosition';

interface ColorPopupProps extends ColorEditsOptions {
  /** What is being edited, as the popup's heading. */
  title: string;
  /** Settings only this kind of color has. */
  children?: (commit: ColorEdits['commit']) => ComponentChildren;
}

/**
 * The popup next to a color that shows and changes its settings and copies
 * its codes. Changes apply as they are made; there is nothing to confirm.
 */
export function ColorPopup(props: ColorPopupProps): JSX.Element {
  const { title, container, children } = props;
  const root = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const { shown, message, say, preview, commit, close } = useColorEdits(props, root);
  const findRow = (): HTMLElement | null =>
    openEditButton(container.current)?.parentElement ?? null;
  const position = usePopupPosition(root, findRow);
  // The row counts as inside, so its own buttons can close the popup or keep painting.
  useDismiss(
    true,
    (target) => root.current?.contains(target) === true || findRow()?.contains(target) === true,
    close,
  );
  useOpenButtonCloses(container, close);
  useEffect(() => {
    root.current?.querySelector('input')?.focus();
  }, []);

  return (
    <div
      ref={root}
      class="color-popup"
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{ left: `${String(position.left)}px`, top: `${String(position.top)}px` }}
    >
      <PopupHeader
        title={title}
        titleId={titleId}
        shown={shown}
        onClose={() => {
          close('escape');
        }}
      />
      <SharedFields shown={shown} preview={preview} commit={commit} />
      {children?.(commit)}
      <ColorCodes color={shown.color} opacity={shown.opacity} onMessage={say} />
      <PopupMessageLine message={message} />
    </div>
  );
}

interface PopupHeaderProps {
  title: string;
  titleId: string;
  shown: PopupColor;
  onClose: () => void;
}

function PopupHeader({ title, titleId, shown, onClose }: PopupHeaderProps): JSX.Element {
  return (
    <div class="color-popup__header">
      <span
        {...swatchProps(
          shown.opacity < 1
            ? { color: shown.color, opacity: shown.opacity }
            : { color: shown.color },
        )}
        aria-hidden="true"
      />
      <h3 id={titleId} class="color-popup__title">
        {title}
      </h3>
      <button type="button" class="color-popup__close" aria-label="Close" onClick={onClose}>
        ×
      </button>
    </div>
  );
}

/** Last in the popup, with room kept for it: a message must not move the button being pressed. */
function PopupMessageLine({ message }: { message: PopupMessage | null }): JSX.Element {
  return (
    <div class="color-popup__messages">
      {message?.isError === true && (
        <p class="color-popup__message is-error" role="alert">
          {message.text}
        </p>
      )}
      <p class="color-popup__message" role="status">
        {message?.isError === false ? message.text : ''}
      </p>
    </div>
  );
}

type SharedFieldsProps = Pick<ColorEdits, 'shown' | 'preview' | 'commit'>;

function SharedFields({ shown, preview, commit }: SharedFieldsProps): JSX.Element {
  const percent = Math.round(shown.opacity * 100);
  return (
    <>
      <label class="color-popup__field">
        <span>Color</span>
        <input
          type="color"
          class="color-field__input"
          value={shown.color}
          onInput={(event) => {
            preview({ color: event.currentTarget.value });
          }}
          onChange={(event) => {
            commit({ color: event.currentTarget.value });
          }}
        />
      </label>
      <PopupTextField label="Name" value={shown.name} onCommit={(name) => commit({ name })} />
      <label class="color-popup__field">
        <span>Opacity</span>
        <span class="color-popup__range">
          <input
            type="range"
            aria-label="Opacity"
            aria-valuetext={`${String(percent)}%`}
            // 0% would be no paint at all.
            min={1}
            max={100}
            value={percent}
            onInput={(event) => {
              preview({ opacity: event.currentTarget.valueAsNumber / 100 });
            }}
            onChange={(event) => {
              commit({ opacity: event.currentTarget.valueAsNumber / 100 });
            }}
          />
          <span aria-hidden="true">{percent}%</span>
        </span>
      </label>
      <label class="color-popup__field">
        <span>Metallic</span>
        <input
          type="checkbox"
          checked={shown.metallic}
          onChange={(event) => {
            commit({ metallic: event.currentTarget.checked });
          }}
        />
      </label>
    </>
  );
}

interface PopupTextFieldProps {
  label: string;
  value: string;
  /** Applies the text once the user leaves the field. Returns whether it was accepted. */
  onCommit: (text: string) => boolean;
  /** Id of a datalist to suggest values from. */
  list?: string;
}

/** A text setting of the popup. A refused text goes back to what it was. */
export function PopupTextField(props: PopupTextFieldProps): JSX.Element {
  const { label, value, onCommit, list } = props;
  return (
    <label class="color-popup__field">
      <span>{label}</span>
      <input
        type="text"
        class="palette-add__name"
        maxLength={MAX_PALETTE_TEXT_LENGTH}
        value={value}
        {...(list === undefined ? {} : { list })}
        onChange={(event) => {
          const input = event.currentTarget;
          if (!onCommit(input.value)) {
            input.value = value;
          }
        }}
      />
    </label>
  );
}
