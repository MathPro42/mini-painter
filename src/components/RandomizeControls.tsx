import type { JSX } from 'preact';
import type { AppState } from '../state/appState';
import { hasChosenBase } from '../utils/paint/randomPaint';
import { RANDOMIZER_MODES } from '../utils/paint/randomizerSettings';
import type { RandomizerMode } from '../utils/paint/randomizerSettings';
import { useSignalValue } from './useSignalValue';

interface RandomizeControlsProps {
  state: AppState;
}

const MODE_LABELS: Record<RandomizerMode, string> = {
  smart: 'Match my colors',
  any: 'Any color, on every region',
};

export const SMART_HINT =
  'Keeps the paints you chose and picks similar ones for the other regions. The more colors you choose, the closer it stays. To keep a random paint, pick it again.';

export const NOTHING_TO_RANDOMIZE_HINT =
  'Every region has a Base to keep, so there is nothing left to randomize. Clear one, or allow any color.';

/** The Randomize button and, folded under it, how it picks paints. */
export function RandomizeControls({ state }: RandomizeControlsProps): JSX.Element {
  const svg = useSignalValue(state.svg);
  const paints = useSignalValue(state.regionPaints);
  const palette = useSignalValue(state.activePalette);
  const settings = useSignalValue(state.randomizer);
  const colors = palette?.colors ?? [];
  const smart = settings.mode === 'smart';
  const regions = svg?.regions ?? [];
  const allChosen = smart && regions.every((region) => hasChosenBase(paints.get(region.id)));

  return (
    <div class="randomize">
      <button
        type="button"
        class="button button--small"
        disabled={colors.length === 0 || allChosen}
        title="Give regions a random Base paint from the palette in use"
        onClick={() => {
          state.randomizeRegions(colors, settings);
        }}
      >
        Randomize
      </button>
      <details class="randomize__options">
        <summary>Options</summary>
        <fieldset class="randomize__modes">
          <legend class="visually-hidden">Colors to pick</legend>
          {RANDOMIZER_MODES.map((mode) => (
            <label key={mode} class="randomize__choice">
              <input
                type="radio"
                name="randomizer-mode"
                value={mode}
                checked={settings.mode === mode}
                onChange={() => {
                  state.setRandomizerMode(mode);
                }}
              />
              {MODE_LABELS[mode]}
            </label>
          ))}
        </fieldset>
        {smart && <ReachField state={state} reach={settings.reach} />}
      </details>
      {allChosen && <p class="randomize__hint">{NOTHING_TO_RANDOMIZE_HINT}</p>}
    </div>
  );
}

function ReachField({ state, reach }: { state: AppState; reach: number }): JSX.Element {
  return (
    <>
      <label class="randomize__reach">
        <span>Reach</span>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={reach}
          aria-valuetext={`${String(reach)}%`}
          onInput={(event) => {
            state.setRandomizerReach(event.currentTarget.valueAsNumber);
          }}
        />
        <span aria-hidden="true">{reach}%</span>
      </label>
      <p class="randomize__hint">{SMART_HINT}</p>
    </>
  );
}
