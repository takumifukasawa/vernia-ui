import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/geist/400.css';
import '@fontsource/geist/500.css';
import '@fontsource/geist/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/700.css';
import 'vernia-ui/styles.css';
import './ui.css';
import './lab.css';
import './guidelines/headings.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('playground: #root is missing in index.html');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
