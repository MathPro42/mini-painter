import { fireEvent, render, screen, within } from '@testing-library/preact';
import { act } from 'preact/test-utils';
import { describe, expect, it } from 'vitest';
import { createAppState } from '../state/appState';
import type { AppState } from '../state/appState';
import toneMasksSvg from '../utils/svg/fixtures/tone-masks.svg?raw';
import { RegionPanel } from './RegionPanel';

const PLAIN_SVG = '<svg viewBox="0 0 9 9"><rect id="part" width="9" height="9" fill="#111"/></svg>';
const BRICK = { name: 'brick red', color: '#c8553d' };

const renderPanel = (svg = toneMasksSvg): AppState => {
  const state = createAppState();
  state.addPalette('base coats', [BRICK]);
  state.loadSvg(svg);
  state.selectRegion('region-0');
  render(<RegionPanel state={state} />);
  return state;
};

const editButton = (step: string): HTMLElement =>
  screen.getByRole('button', { name: `Edit ${step} paint` });
const field = (name: string): HTMLElement =>
  within(screen.getByRole('dialog')).getByLabelText(name);

describe('RegionPaintPopup', () => {
  it('edits the paint on the region only, one undo step per change', async () => {
    const state = renderPanel();
    await act(() => {
      state.setRegionsStep(['region-0', 'region-1'], 'shade', { ...BRICK, randomized: true });
    });
    fireEvent.click(editButton('Shade'));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Shade paint of left');

    fireEvent.input(field('Opacity'), { target: { value: '40' } });
    expect(state.regionPaints.value.get('region-0')?.shade?.opacity).toBe(0.4);
    expect(state.paintHistory.value.past).toHaveLength(1);
    fireEvent.change(field('Opacity'), { target: { value: '50' } });
    expect(state.paintHistory.value.past).toHaveLength(2);
    fireEvent.change(field('Name'), { target: { value: '' } });
    fireEvent.click(field('Metallic'));

    expect(state.regionPaints.value.get('region-0')).toEqual({
      shade: { color: '#c8553d', opacity: 0.5, metallic: true },
    });
    expect(state.regionPaints.value.get('region-1')?.shade).toEqual({ ...BRICK, randomized: true });
    expect(state.activePalette.value?.colors).toEqual([BRICK]);
  });

  it('edits a paint several regions share, but not one they differ on', async () => {
    const state = renderPanel();
    await act(() => {
      state.selectAllRegions();
      state.setRegionsStep(['region-0'], 'layer', BRICK);
      state.setRegionsStep(state.selectedRegionIds.value, 'base', BRICK);
    });
    expect(screen.queryByRole('button', { name: 'Edit Layer paint' })).not.toBeInTheDocument();
    fireEvent.click(editButton('Base'));
    fireEvent.change(field('Color'), { target: { value: '#2e8b57' } });
    expect([...state.regionPaints.value.values()].map((paint) => paint.base?.color)).toEqual(
      state.selectedRegionIds.value.map(() => '#2e8b57'),
    );
  });

  it('closes for good when the paint is undone', async () => {
    const state = renderPanel();
    await act(() => {
      state.setRegionsStep(['region-0'], 'base', BRICK);
    });
    fireEvent.click(editButton('Base'));
    await act(() => {
      state.undo();
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await act(() => {
      state.redo();
    });
    expect(editButton('Base')).toHaveAttribute('aria-expanded', 'false');
  });

  it('is offered next to the color picker in drawings without steps, once painted', async () => {
    const state = renderPanel(PLAIN_SVG);
    expect(screen.queryByRole('button', { name: 'Edit Base paint' })).not.toBeInTheDocument();
    await act(() => {
      state.setRegionsStep(['region-0'], 'base', BRICK);
    });
    fireEvent.click(editButton('Base'));
    expect(field('Name')).toHaveValue('brick red');
    fireEvent.input(field('Color'), { target: { value: '#2e8b57' } });
    fireEvent.click(editButton('Base'));
    expect(state.paintHistory.value.present.get('region-0')?.base?.color).toBe('#2e8b57');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
