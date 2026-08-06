import React from 'react';
import htm from 'htm';

// Shared JSX-like tagged-template bound to React.createElement.
// Usage:  html`<div class="foo">${bar}</div>`
export const html = htm.bind(React.createElement);
export { React };
