import type { JSX, RefObject } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { AppState } from '../state/appState';
import { PAINT_STEP_LABELS } from '../utils/paint/regionPaint';
import type { PaintStep, SharedStepPaint, StepPaint } from '../utils/paint/regionPaint';
import type { SvgRegion } from '../utils/svg/types';
import { EditColorButton } from './EditColorButton';
import { RegionPaintPopup } from './RegionPaintPopup';
import { selectionName } from './selection';

interface StepPaintPopup {
  /** Goes on the element that holds the edit buttons. */
  readonly root: RefObject<HTMLDivElement | null>;
  /** The button that edits a step's paint; `null` when there isn't one paint to edit. */
  readonly editButton: (step: PaintStep) => JSX.Element | null;
  /** The popup of the step being edited, if any. */
  readonly popup: JSX.Element | null;
}

/** The one paint the selected regions share on a step, if they do. */
export function onlyPaint(shared: SharedStepPaint): StepPaint | undefined {
  return shared.mixed ? undefined : shared.paint;
}

/** Lets the user edit the paints of the selected `regions`; `applied` says what a step has. */
export function useStepPaintPopup(
  state: AppState,
  regions: readonly SvgRegion[],
  applied: (step: PaintStep) => SharedStepPaint,
): StepPaintPopup {
  const [editing, setEditing] = useState<PaintStep | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const paint = editing === null ? undefined : onlyPaint(applied(editing));
  if (editing !== null && paint === undefined) {
    // Cleared or undone while its popup was open. Painting it again must not open the popup.
    setEditing(null);
  }
  const ids = regions.map((region) => region.id);
  return {
    root,
    editButton: (step) =>
      onlyPaint(applied(step)) === undefined ? null : (
        <EditColorButton
          name={`${PAINT_STEP_LABELS[step]} paint`}
          isOpen={editing === step}
          onOpen={() => {
            setEditing(step);
          }}
        />
      ),
    popup:
      editing === null || paint === undefined ? null : (
        <RegionPaintPopup
          key={[editing, ...ids].join(' ')}
          state={state}
          title={`${PAINT_STEP_LABELS[editing]} paint of ${selectionName(regions)}`}
          regionIds={ids}
          step={editing}
          paint={paint}
          onClose={() => {
            setEditing(null);
          }}
          container={root}
        />
      ),
  };
}
