import type { JSX } from 'preact';
import type { AppState } from '../state/appState';
import { rgbaText } from '../utils/color';
import type { RecipeBook } from '../utils/paint/recipePaint';
import { PAINT_STEP_LABELS, stepPaintFromPalette, TONE_STEPS } from '../utils/paint/regionPaint';
import type { PaintStep } from '../utils/paint/regionPaint';
import { paletteColorKey } from '../utils/palette/paletteColor';
import type { PaletteColor } from '../utils/palette/paletteColor';
import { EditColorButton } from './EditColorButton';
import { memo } from './memo';
import { swatchProps } from './swatchProps';

interface PaletteItemProps {
  state: AppState;
  color: PaletteColor;
  /** The regions a click paints; with none, a click edits the color instead. */
  regionIds: readonly string[];
  step: PaintStep;
  /** Follows the palette's recipes. */
  book: RecipeBook;
  /** Whether a Base pick also paints the tones of the color's recipe. */
  useRecipes: boolean;
  /** Whether every selected region's step already has this paint. */
  isCurrent: boolean;
  /** Whether the color's popup is open. */
  isEditing: boolean;
  /** Opens the popup of the color with this paletteColorKey. */
  onEdit: (key: string) => void;
}

/** One color of the palette; it renders again only when one of its props changes. */
export const PaletteItem = memo(function PaletteItem(props: PaletteItemProps): JSX.Element {
  const { state, color, regionIds, step, book, isCurrent, isEditing, onEdit } = props;
  const edit = (): void => {
    onEdit(paletteColorKey(color));
  };
  return (
    <li class="palette-item">
      <button
        type="button"
        class="palette-item__paint"
        title={colorTitle(color, book)}
        aria-current={isCurrent}
        onClick={() => {
          if (regionIds.length === 0) {
            edit();
            return;
          }
          // A recipe replaces the whole region, so tones from an earlier Base don't linger.
          if (step === 'base' && props.useRecipes && color.recipe !== undefined) {
            state.setRegionsPaint(regionIds, book(color));
          } else {
            state.setRegionsStep(regionIds, step, stepPaintFromPalette(color));
          }
        }}
      >
        <span {...swatchProps(color)} aria-hidden="true" />
        <span class="palette-item__name">{color.name}</span>
      </button>
      <EditColorButton name={color.name} isOpen={isEditing} onOpen={edit} />
      <button
        type="button"
        class="palette-item__remove"
        aria-label={`Remove ${color.name}`}
        title="Remove from palette"
        onClick={() => {
          state.removePaletteColor(color);
        }}
      >
        ×
      </button>
    </li>
  );
});

/**
 * A color's tooltip: its value (with alpha for washes), whether it is
 * metallic, then the tones of its recipe.
 */
function colorTitle(color: PaletteColor, book: RecipeBook): string {
  const value = color.opacity === undefined ? color.color : rgbaText(color.color, color.opacity);
  const paint = color.recipe === undefined ? {} : book(color);
  const tones = TONE_STEPS.flatMap((tone) => {
    const name = paint[tone]?.name;
    return name === undefined ? [] : [`${PAINT_STEP_LABELS[tone]}: ${name}`];
  });
  return [value, ...(color.metallic === true ? ['Metallic'] : []), ...tones].join('\n');
}
