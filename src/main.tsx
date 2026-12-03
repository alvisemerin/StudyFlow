import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';
import MiniTimer from './MiniTimer';

const isMini = window.location.hash.startsWith('#mini');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{isMini ? <MiniTimer /> : <App />}</React.StrictMode>,
);
