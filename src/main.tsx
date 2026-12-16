import React from 'react';
import ReactDOM from 'react-dom/client';
import '@/styles/index.css';
import App from '@/app/App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element #root');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);