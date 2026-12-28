import { fireEvent, render, screen } from '@testing-library/preact';
import { act } from 'preact/test-utils';
import { describe, expect, it } from 'vitest';
import { createAppState } from '../state/appState';
import type { AppState } from '../state/appState';
import { NOTHING_TO_RANDOMIZE_HINT, RandomizeControls } from './RandomizeControls';

const DRAWING =
  '<svg viewBox="0 0 10 10"><rect id="left" width="5" height="10"/><rect id="right" x="5" width="5" height="10"/></svg>';

const renderControls = (): AppState => {
  const state = createAppState();
  state.loadSvg(DRAWING);
  state.addPalette('base coats', [
    { name: 'brick red', color: '#c8553d' },
    { name: 'sea green', color: '#2e8b57' },
  ]);
  render(<RandomizeControls state={state} />);
  return state;
};

const button = (): HTMLElement => screen.getByRole('button', { name: 'Randomize' });

describe('RandomizeControls', () => {
  it('matches the chosen colors by default, and keeps them', () => {
    const state = renderControls();
    state.setRegionsStep(['region-0'], 'base', { color: '#c8553d' });
    fireEvent.click(button());
    expect(state.regionPaints.value.get('region-0')?.base).toEqual({ color: '#c8553d' });
    expect(state.regionPaints.value.get('region-1')?.base?.name).toBe('brick red');
  });

  it('explains why there is nothing to randomize, until any color is allowed', async () => {
    const state = renderControls();
    await act(() => {
      state.setRegionsStep(['region-0', 'region-1'], 'base', { color: '#123456' });
    });
    expect(button()).toBeDisabled();
    expect(screen.getByText(NOTHING_TO_RANDOMIZE_HINT)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Any color, on every region'));
    expect(state.randomizer.value.mode).toBe('any');
    expect(screen.queryByText(NOTHING_TO_RANDOMIZE_HINT)).not.toBeInTheDocument();
    fireEvent.click(button());
    expect(state.regionPaints.value.get('region-0')?.base?.randomized).toBe(true);
  });

  it('sets the reach, which only matching uses', () => {
    const state = renderControls();
    fireEvent.input(screen.getByRole('slider', { name: 'Reach' }), { target: { value: '20' } });
    expect(state.randomizer.value).toEqual({ mode: 'smart', reach: 20 });
    fireEvent.click(screen.getByLabelText('Any color, on every region'));
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });
});
