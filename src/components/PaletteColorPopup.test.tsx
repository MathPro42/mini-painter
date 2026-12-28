import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAppState } from '../state/appState';
import type { AppState } from '../state/appState';
import type { PaletteColor } from '../utils/palette/paletteColor';
import { COPY_FAILED_TEXT } from './ColorCodes';
import { DUPLICATE_COLOR_TEXT, NAME_NEEDED_TEXT } from './PaletteColorPopup';
import { PalettePanel } from './PalettePanel';

const DRAWING =
  '<svg viewBox="0 0 10 10"><rect id="left" width="5" height="10"/><rect id="right" x="5" width="5" height="10"/></svg>';

const COLORS = [
  { name: 'brick red', color: '#c8553d', group: 'base' },
  { name: 'coral', color: '#e07a5f', group: 'layer', recipe: { shade: 'brick red #c8553d' } },
];

const renderPanel = (): AppState => {
  const state = createAppState();
  state.addPalette('base coats', COLORS);
  state.loadSvg(DRAWING);
  render(<PalettePanel state={state} />);
  return state;
};

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const popup = (): HTMLElement => screen.getByRole('dialog');
const field = (name: string): HTMLElement => within(popup()).getByLabelText(name);
const change = (name: string, value: string): void => {
  fireEvent.change(field(name), { target: { value } });
};
const colorAt = (state: AppState, index: number): PaletteColor | undefined =>
  state.activePalette.value?.colors[index];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PaletteColorPopup', () => {
  it('opens from the small button and shows the settings', () => {
    renderPanel();
    fireEvent.click(button('Edit coral'));
    expect(button('Edit coral')).toHaveAttribute('aria-expanded', 'true');
    expect(popup()).toHaveAccessibleName('coral');
    expect(field('Color')).toHaveValue('#e07a5f');
    expect(field('Color')).toHaveFocus();
    expect(field('Name')).toHaveValue('coral');
    expect(field('Group')).toHaveValue('layer');
    expect(field('Opacity')).toHaveValue('100');
    expect(field('Shade')).toHaveDisplayValue('brick red');
    expect(field('Layer')).toHaveDisplayValue('None');

    fireEvent.click(button('Edit coral'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens from the color itself only while no region is selected', async () => {
    const state = renderPanel();
    fireEvent.click(button('coral'));
    expect(popup()).toHaveAccessibleName('coral');
    fireEvent.click(button('Edit coral'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(() => {
      state.selectRegion('region-0');
    });
    fireEvent.click(button('coral'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(state.regionPaints.value.get('region-0')?.base?.name).toBe('coral');
  });

  it('changes every setting, staying open, and leaves painted regions alone', () => {
    const state = renderPanel();
    const paint = { color: '#c8553d', name: 'brick red' };
    state.setRegionsStep(['region-0'], 'base', paint);
    fireEvent.click(button('Edit brick red'));
    change('Name', 'rust');
    change('Color', '#8b3a1e');
    change('Group', 'metals');
    change('Opacity', '60');
    fireEvent.click(field('Metallic'));
    change('Highlight', 'coral #e07a5f');

    expect(popup()).toHaveAccessibleName('rust');
    expect(colorAt(state, 0)).toEqual({
      name: 'rust',
      color: '#8b3a1e',
      group: 'metals',
      metallic: true,
      opacity: 0.6,
      recipe: { highlight: 'coral #e07a5f' },
    });
    expect(colorAt(state, 1)?.recipe).toEqual({ shade: 'rust #8b3a1e' });
    expect(state.regionPaints.value.get('region-0')?.base).toEqual(paint);

    fireEvent.click(field('Metallic'));
    expect(colorAt(state, 0)).not.toHaveProperty('metallic');
    change('Group', '');
    change('Opacity', '100');
    change('Highlight', '');
    expect(colorAt(state, 0)).toEqual({ name: 'rust', color: '#8b3a1e' });
  });

  it('refuses a blank name and a color that is already there, and says why', () => {
    const state = renderPanel();
    fireEvent.click(button('Edit brick red'));
    change('Name', '  ');
    expect(screen.getByRole('alert')).toHaveTextContent(NAME_NEEDED_TEXT);
    expect(field('Name')).toHaveValue('brick red');

    change('Name', 'Coral');
    change('Color', '#e07a5f');
    expect(screen.getByRole('alert')).toHaveTextContent(DUPLICATE_COLOR_TEXT);
    expect(field('Color')).toHaveValue('#c8553d');
    expect(colorAt(state, 0)?.color).toBe('#c8553d');
  });

  it('closes on Escape and gives the focus back, and on a press outside', () => {
    renderPanel();
    fireEvent.click(button('Edit coral'));
    fireEvent.pointerDown(field('Name'));
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(button('Edit coral')).toHaveFocus();

    fireEvent.click(button('Edit coral'));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(['Close', 'Edit coral'])('keeps a color still being picked on “%s”', (closer) => {
    const state = renderPanel();
    fireEvent.click(button('Edit coral'));
    fireEvent.input(field('Color'), { target: { value: '#2e8b57' } });
    expect(colorAt(state, 1)?.color).toBe('#e07a5f');
    fireEvent.click(button(closer));
    expect(colorAt(state, 1)?.color).toBe('#2e8b57');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays open when closing would lose a refused change', () => {
    renderPanel();
    fireEvent.click(button('Edit coral'));
    const name = field('Name');
    // Browsers fire `change` when an edited text field loses the focus; jsdom doesn't.
    name.addEventListener('blur', () => {
      fireEvent.change(name, { target: { value: '' } });
    });
    name.focus();
    fireEvent.pointerDown(document.body);
    expect(screen.getByRole('alert')).toHaveTextContent(NAME_NEEDED_TEXT);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes for good when its color is removed', async () => {
    const state = renderPanel();
    fireEvent.click(button('Edit coral'));
    fireEvent.click(button('Remove coral'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await act(() => {
      state.addPaletteColors(COLORS);
    });
    expect(button('coral')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('copies a code, following the color being dragged', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    renderPanel();
    fireEvent.click(button('Edit coral'));
    fireEvent.input(field('Color'), { target: { value: '#2e8b57' } });
    fireEvent.click(button('Copy RGB code'));
    expect(writeText).toHaveBeenCalledWith('rgb(46, 139, 87)');
    expect(await screen.findByText('RGB code copied.')).toBeInTheDocument();
  });

  it('replaces an error with the next message, or by the next accepted change', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.resolve() } });
    renderPanel();
    fireEvent.click(button('Edit coral'));
    change('Name', '');
    fireEvent.click(button('Copy Hex code'));
    expect(await screen.findByText('Hex code copied.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    change('Name', '');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    change('Group', 'wash');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('starts afresh when another color is opened from the keyboard', () => {
    renderPanel();
    fireEvent.click(button('Edit coral'));
    change('Name', '');
    fireEvent.click(button('Edit brick red'));
    expect(popup()).toHaveAccessibleName('brick red');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(field('Color')).toHaveFocus();
  });

  it('tells recipe paints of the same name apart by their color', async () => {
    const state = renderPanel();
    await act(() => {
      state.addPaletteColors([{ name: 'Brick red', color: '#8b3a1e' }]);
    });
    fireEvent.click(button('Edit coral'));
    expect(
      within(field('Layer'))
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['None', 'brick red #c8553d', 'Brick red #8b3a1e']);
  });

  it('says when copying is not possible', async () => {
    vi.stubGlobal('navigator', {});
    renderPanel();
    fireEvent.click(button('Edit coral'));
    fireEvent.click(button('Copy HTML code'));
    await waitFor(() => {
      expect(screen.getByText(COPY_FAILED_TEXT)).toBeInTheDocument();
    });
  });
});
