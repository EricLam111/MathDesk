import React from 'react';
import ReactDOM from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles.css';
import App from './App';
import { DailyQuestDrawer } from './daily';

const params = new URLSearchParams(window.location.search);
const isQuestOverlay = params.get('window') === 'quest';

if (isQuestOverlay) {
  document.documentElement.classList.add('quest-overlay-root');
  document.body.classList.add('quest-overlay-root');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isQuestOverlay ? <DailyQuestDrawer mode="electron" /> : <App />}
  </React.StrictMode>,
);
