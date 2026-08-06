import React from 'react';
import { createRoot } from 'react-dom/client';
import { html } from './html.js';
import { App } from './App.js';

const rootEl = document.getElementById('root');
const root = createRoot(rootEl);
root.render(html`<${App} />`);
