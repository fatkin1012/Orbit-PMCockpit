import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import createMockContext from './mockContext';
import { PLUGIN_ROOT_ID } from './types';
import './styles.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

rootElement.id = PLUGIN_ROOT_ID;

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App context={createMockContext()} />
  </React.StrictMode>
);
