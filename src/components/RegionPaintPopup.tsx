import type { JSX, RefObject } from 'preact';
import type { AppState } from '../state/appState';
import type { PaintStep, StepPaint } from '../utils/paint/regionPaint';
import { ColorPopup } from './ColorPopup';
import type { PopupColor } from './useColorEdits';

interface RegionPaintPopupProps {
  state: AppState;
  title: string;
  /** The regions whose `step` is painted with `paint`. */
  regionIds: readonly string[];
  step: PaintStep;
  paint: StepPaint;
  onClose: () => void;
  /** Holds the button that opened the popup. */
  container: RefObject<HTMLElement | null>;
}

/** Edits one paint on the drawing. The palette color it came from stays as it is. */
export function RegionPaintPopup(props: RegionPaintPopupProps): JSX.Element {
  const { state, title, regionIds, step, paint, onClose, container } = props;
  const metallic = paint.metallic ?? false;
  // Leaves out `randomized`: an edited paint is the user's choice.
  const value = {
    color: paint.color,
    name: paint.name ?? '',
    opacity: paint.opacity ?? 1,
    metallic,
  };
  return (
    <ColorPopup
      title={title}
      value={value}
      onPreview={(next: PopupColor) => {
        state.previewRegionsStep(regionIds, step, next);
      }}
      onCommit={(next: PopupColor) => {
        state.setRegionsStep(regionIds, step, next);
        return null;
      }}
      onClose={onClose}
      container={container}
    >
      {(commit) => (
        <label class="color-popup__field">
          <span>Metallic</span>
          <input
            type="checkbox"
            checked={metallic}
            onChange={(event) => {
              commit({ metallic: event.currentTarget.checked });
            }}
          />
        </label>
      )}
    </ColorPopup>
  );
}
