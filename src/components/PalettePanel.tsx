import type { JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { AppState } from '../state/appState';
import { createRecipeBook } from '../utils/paint/recipePaint';
import { PAINT_STEP_LABELS, regionStepPaint, sharedStepPaint } from '../utils/paint/regionPaint';
import type { PaintStep, StepPaint } from '../utils/paint/regionPaint';
import { paletteColorKey } from '../utils/palette/paletteColor';
import type { PaletteColor } from '../utils/palette/paletteColor';
import { filterPalette, groupPalette } from '../utils/palette/paletteList';
import type { SvgRegion } from '../utils/svg/types';
import { PaletteAddForm } from './PaletteAddForm';
import { PaletteColorPopup } from './PaletteColorPopup';
import { PaletteControls } from './PaletteControls';
import { PaletteItem } from './PaletteItem';
import { selectedRegions, selectionName } from './selection';
import { useSignalValue } from './useSignalValue';

interface PalettePanelProps {
  state: AppState;
}

/** Heading for colors without a group, shown when other colors have one. */
export const UNGROUPED_HEADING = 'Other';
export const NO_PALETTE_HINT =
  'Import a palette spreadsheet (.xlsx, .xls or .csv) or add colors below.';
export const EMPTY_PALETTE_HINT = 'This palette is empty. Add colors below.';
export const NO_SELECTION_HINT =
  'Select a region to paint it, or click a color to edit or copy it.';
export const NOT_SAVED_WARNING =
  'This browser is not keeping your palettes, so they will be gone when you leave.';

/**
 * The user's palettes: choose, import, export and delete them, filter the
 * one in use by name, add and edit colors, and click one to paint the
 * selected regions.
 */
export function PalettePanel({ state }: PalettePanelProps): JSX.Element {
  const palettes = useSignalValue(state.palettes);
  const active = useSignalValue(state.activePalette);
  const saved = useSignalValue(state.palettesSaved);
  const svg = useSignalValue(state.svg);
  const selectedIds = useSignalValue(state.selectedRegionIds);
  const paints = useSignalValue(state.regionPaints);
  const step = useSignalValue(state.activeStep);
  const regions = selectedRegions(svg, selectedIds);
  const shared = sharedStepPaint(
    regions.map((region) => regionStepPaint(region, paints.get(region.id), step)),
  );

  return (
    <aside class="panel panel--start" aria-labelledby="palette-panel-title">
      <h2 id="palette-panel-title" class="panel__title">
        Palettes <span class="panel__count">{palettes.length}</span>
      </h2>
      <PaletteControls state={state} />
      {!saved && palettes.length > 0 && (
        <p class="panel__hint is-warning" role="note">
          {NOT_SAVED_WARNING}
        </p>
      )}
      {active === null || active.colors.length === 0 ? (
        <p class="panel__hint">{active === null ? NO_PALETTE_HINT : EMPTY_PALETTE_HINT}</p>
      ) : (
        <PaletteBrowser
          state={state}
          palette={active.colors}
          regions={regions}
          regionIds={selectedIds}
          step={step}
          current={shared.mixed ? undefined : shared.paint}
        />
      )}
      <PaletteAddForm state={state} />
    </aside>
  );
}

interface PaletteBrowserProps {
  state: AppState;
  palette: readonly PaletteColor[];
  /** The selected regions, which a click paints. */
  regions: readonly SvgRegion[];
  /** Their ids, the same array until the selection changes, so items can skip renders. */
  regionIds: readonly string[];
  /** The step a click paints. */
  step: PaintStep;
  /** What that step of every selected region is painted with now; none when they differ. */
  current: StepPaint | undefined;
}

/** Whether a palette color is what a step is painted with. Unnamed paints match by color. */
function isCurrentColor(color: PaletteColor, current: StepPaint | undefined): boolean {
  return (
    current?.color === color.color && (current.name === undefined || current.name === color.name)
  );
}

/** The filter box, the grouped list of colors, and the popup of the one being edited. */
function PaletteBrowser(props: PaletteBrowserProps): JSX.Element {
  const { state, palette, regions, step } = props;
  const [query, setQuery] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const editing = palette.find((color) => paletteColorKey(color) === editingKey);
  if (editingKey !== null && editing === undefined) {
    // Removed while its popup was open. Adding it again must not open the popup.
    setEditingKey(null);
  }

  return (
    <>
      <input
        type="search"
        class="palette-filter"
        aria-label="Filter colors by name"
        placeholder="Filter by name"
        value={query}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
        }}
      />
      <p class="panel__hint">
        {regions.length === 0
          ? NO_SELECTION_HINT
          : `Pick a ${PAINT_STEP_LABELS[step]} paint for ${selectionName(regions)}.`}
      </p>
      <div class="palette-list" ref={list}>
        <PaletteGroups {...props} query={query} editingKey={editingKey} onEdit={setEditingKey} />
      </div>
      {editing !== undefined && (
        <PaletteColorPopup
          // Its place, not its name: a rename must not reopen the popup.
          key={palette.indexOf(editing)}
          state={state}
          color={editing}
          palette={palette}
          onEdit={setEditingKey}
          container={list}
        />
      )}
    </>
  );
}

interface PaletteGroupsProps extends PaletteBrowserProps {
  query: string;
  /** The paletteColorKey of the color whose popup is open. */
  editingKey: string | null;
  onEdit: (key: string) => void;
}

/** The colors that match the filter, under their group headings. */
function PaletteGroups(props: PaletteGroupsProps): JSX.Element {
  const { state, palette, regionIds, step, current, query, editingKey, onEdit } = props;
  const useRecipes = useSignalValue(state.useRecipes);
  const book = useMemo(() => createRecipeBook(palette), [palette]);
  // By place, so a color that is renamed keeps its row, and with it the focus.
  const places = useMemo(() => new Map(palette.map((color, index) => [color, index])), [palette]);
  // Painting re-renders the browser; the list only changes with the palette or the filter.
  const visible = useMemo(() => filterPalette(palette, query), [palette, query]);
  const groups = useMemo(() => groupPalette(visible), [visible]);
  const showHeadings = groups.some((group) => group.group !== null);

  return (
    <>
      {groups.map(({ group, colors }) => (
        <section key={group ?? ''} class="palette-group">
          {showHeadings && <h3 class="palette-group__title">{group ?? UNGROUPED_HEADING}</h3>}
          <ul class="palette-group__colors">
            {colors.map((color) => (
              <PaletteItem
                key={places.get(color)}
                state={state}
                color={color}
                regionIds={regionIds}
                step={step}
                book={book}
                useRecipes={useRecipes}
                isCurrent={isCurrentColor(color, current)}
                isEditing={paletteColorKey(color) === editingKey}
                onEdit={onEdit}
              />
            ))}
          </ul>
        </section>
      ))}
      {visible.length === 0 && <p class="panel__hint">No color names match “{query}”.</p>}
    </>
  );
}
