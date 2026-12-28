import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { AppState } from '../state/appState';
import type { AppUpdater } from '../state/appUpdater';
import type { Distribution } from '../state/browserUpdates';
import type { InstallPrompt } from '../state/installPrompt';
import { InstallOptions } from './InstallOptions';
import { UpdateSettings } from './UpdateSettings';
import { useDismiss } from './useDismiss';
import { useSignalValue } from './useSignalValue';

export interface SettingsMenuProps {
  state: AppState;
  distribution: Distribution;
  updater: AppUpdater | null;
  install: InstallPrompt | null;
}

const PANEL_ID = 'settings-panel';

/** The app title, which opens the settings: offline use and updates. */
export function SettingsMenu(props: SettingsMenuProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useDismiss(
    open,
    (target) => root.current?.contains(target) === true,
    (cause) => {
      setOpen(false);
      if (cause === 'escape') {
        root.current?.querySelector<HTMLElement>('.settings__toggle')?.focus();
      }
    },
  );
  // A keyboard user lands in the panel, not back on the title.
  useEffect(() => {
    if (open) {
      panel.current?.querySelector<HTMLElement>('button, a[href], input:checked')?.focus();
    }
  }, [open]);

  return (
    <div class="settings" ref={root}>
      <h1 class="app__title">
        <button
          type="button"
          class="settings__toggle"
          aria-expanded={open}
          aria-controls={PANEL_ID}
          title="Settings"
          onClick={() => {
            setOpen(!open);
          }}
        >
          Mini Painter
          {props.updater !== null && <UpdateBadge updater={props.updater} />}
        </button>
      </h1>
      {open && (
        <div id={PANEL_ID} ref={panel} class="settings__panel" role="dialog" aria-label="Settings">
          <InstallOptions distribution={props.distribution} install={props.install} />
          <UpdateSettings state={props.state} updater={props.updater} />
          <p class="settings__version">Version {__APP_VERSION__}</p>
        </div>
      )}
    </div>
  );
}

/** A dot on the title while an update waits; the panel says so in words. */
function UpdateBadge({ updater }: { updater: AppUpdater }): JSX.Element | null {
  const status = useSignalValue(updater.status);
  return status === 'available' ? <span class="settings__badge" aria-hidden="true" /> : null;
}
