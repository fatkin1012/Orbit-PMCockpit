import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { IAppContext, IPlugin } from '@toolbox/sdk';
import App from './App';
import { PLUGIN_ID, PLUGIN_ROOT_ID } from './types';
import styles from './styles.css?inline';
import pkg from '../package.json';

let root: Root | null = null;
let mountedContainer: HTMLElement | null = null;
let styleTag: HTMLStyleElement | null = null;

const ensureContainer = (host: HTMLElement): HTMLElement => {
  const existing = host.querySelector<HTMLElement>(`#${PLUGIN_ROOT_ID}`);
  if (existing) return existing;
  const el = document.createElement('div');
  el.id = PLUGIN_ROOT_ID;
  host.appendChild(el);
  return el;
};

const ensureStyles = (host: HTMLElement) => {
  if (styleTag) return;
  styleTag = document.createElement('style');
  styleTag.id = `${PLUGIN_ROOT_ID}-style`;
  styleTag.textContent = styles;
  const rootNode = host.getRootNode();
  const target = rootNode instanceof ShadowRoot ? rootNode : document.head;
  target.appendChild(styleTag);
};

const plugin: IPlugin = {
  id: PLUGIN_ID,
  name: 'PM Cockpit',
  version: pkg.version,
  mount(container: HTMLElement, context: IAppContext) {
    ensureStyles(container);
    const target = ensureContainer(container);
    mountedContainer = target;

    if (root) {
      root.unmount();
    }

    root = createRoot(target);
    root.render(
      <React.StrictMode>
        <App context={context} />
      </React.StrictMode>
    );
  },
  unmount(container: HTMLElement) {
    if (root) {
      root.unmount();
      root = null;
    }
    if (mountedContainer) {
      mountedContainer.replaceChildren();
      mountedContainer = null;
    }
    const orphan = container.querySelector(`#${PLUGIN_ROOT_ID}`);
    if (orphan) {
      orphan.replaceChildren();
    }
    if (styleTag) {
      styleTag.remove();
      styleTag = null;
    }
  }
};

export default plugin;
