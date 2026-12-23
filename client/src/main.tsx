import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/big-shoulders-display/600';
import '@fontsource/big-shoulders-display/700';
import '@fontsource/big-shoulders-display/800';
import '@fontsource/newsreader/400';
import '@fontsource/newsreader/500';
import '@fontsource/newsreader/400-italic';
import '@fontsource/ibm-plex-mono/400';
import '@fontsource/ibm-plex-mono/500';

import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
