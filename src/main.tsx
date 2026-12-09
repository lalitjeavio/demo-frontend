import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { createCalculationsApi } from './api/calculationsApi';
import './index.css';

const api = createCalculationsApi();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App api={api} />
  </StrictMode>,
);
