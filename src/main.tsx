import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ensureSeeded } from './db/db';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root')!);

ensureSeeded()
  .catch((err) => console.error('初始化失败', err))
  .finally(() => {
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  });
