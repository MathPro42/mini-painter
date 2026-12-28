import type { JSX, RefObject } from 'preact';
import { useId } from 'preact/hooks';
import type { AppState } from '../state/appState';
import { PAINT_STEP_LABELS, TONE_STEPS } from '../utils/paint/paintSteps';
import type { ToneStep } from '../utils/paint/paintSteps';
import { cleanPaletteText, paletteColorKey } from '../utils/palette/paletteColor';
import type { PaletteColor } from '../utils/palette/paletteColor';
import { ColorPopup, PopupTextField } from './ColorPopup';
import { memo } from './memo';
import type { ColorEdits, PopupColor } from './useColorEdits';

interface PaletteColorPopupProps {
  state: AppState;
  color: PaletteColor;
  /** The palette `color` is in. */
  palette: readonly PaletteColor[];
  /** Follows the color when an edit changes its paletteColorKey; `null` closes the popup. */
  onEdit: (key: string | null) => void;
  /** Holds the button that opened the popup. */
  container: RefObject<HTMLElement | null>;
}

export const NAME_NEEDED_TEXT = 'A palette color needs a name.';
export const DUPLICATE_COLOR_TEXT = 'Another color in this palette has that name and color.';

/** Edits one color of the palette in use. Regions already painted with it keep their paint. */
export function PaletteColorPopup(props: PaletteColorPopupProps): JSX.Element {
  const { state, color, palette, onEdit, container } = props;
  const update = (next: PopupColor): string | null => {
    if (cleanPaletteText(next.name) === '') {
      return NAME_NEEDED_TEXT;
    }
    const stored = state.updatePaletteColor(color, next);
    if (stored === null) {
      return DUPLICATE_COLOR_TEXT;
    }
    onEdit(paletteColorKey(stored));
    return null;
  };
  return (
    <ColorPopup
      title={color.name}
      value={{
        color: color.color,
        name: color.name,
        opacity: color.opacity ?? 1,
        group: color.group ?? '',
        recipe: color.recipe ?? {},
      }}
      onCommit={update}
      onClose={() => {
        onEdit(null);
      }}
      container={container}
    >
      {(commit) => (
        <>
          <GroupField color={color} palette={palette} commit={commit} />
          <fieldset class="color-popup__recipe">
            <legend>Recipe: paints that go with it</legend>
            {TONE_STEPS.map((step) => (
              <RecipeField key={step} step={step} color={color} palette={palette} commit={commit} />
            ))}
          </fieldset>
        </>
      )}
    </ColorPopup>
  );
}

interface FieldProps {
  color: PaletteColor;
  palette: readonly PaletteColor[];
  commit: ColorEdits['commit'];
}

function GroupField({ color, palette, commit }: FieldProps): JSX.Element {
  const listId = useId();
  const groups = new Set(palette.flatMap(({ group }) => (group === undefined ? [] : [group])));
  return (
    <>
      <PopupTextField
        label="Group"
        value={color.group ?? ''}
        onCommit={(group) => commit({ group })}
        list={listId}
      />
      <datalist id={listId}>
        {[...groups].map((group) => (
          <option key={group} value={group} />
        ))}
      </datalist>
      <p class="color-popup__message">A group with “metal” in its name makes the paint metallic.</p>
    </>
  );
}

function RecipeField({
  step,
  color,
  palette,
  commit,
}: FieldProps & { step: ToneStep }): JSX.Element {
  const key = color.recipe?.[step];
  // A recipe may name a color that was removed since; that paints nothing.
  const current = palette.some((other) => paletteColorKey(other) === key) ? key : '';
  return (
    <label class="color-popup__field">
      <span>{PAINT_STEP_LABELS[step]}</span>
      <select
        class="palette-select"
        value={current}
        onChange={(event) => {
          commit({ recipe: { ...color.recipe, [step]: event.currentTarget.value } });
        }}
      >
        <RecipeOptions color={color} palette={palette} />
      </select>
    </label>
  );
}

/** Every other color of the palette. Memoized: dragging a control renders the popup each time. */
const RecipeOptions = memo(function RecipeOptions({
  color,
  palette,
}: Pick<FieldProps, 'color' | 'palette'>): JSX.Element {
  const names = palette.map(({ name }) => name.toLowerCase());
  const repeated = new Set(names.filter((name, index) => names.indexOf(name) !== index));
  return (
    <>
      <option value="">None</option>
      {palette
        .filter((other) => other !== color)
        .map((other) => (
          <option key={paletteColorKey(other)} value={paletteColorKey(other)}>
            {repeated.has(other.name.toLowerCase()) ? `${other.name} ${other.color}` : other.name}
          </option>
        ))}
    </>
  );
});
