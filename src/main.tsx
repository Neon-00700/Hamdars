import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/vazirmatn';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/domain.css';
import './styles/pages.css';
import './styles/print.css';
import { App } from './App';
import { AppProvider } from './store/AppContext';
import { GlobalConfirm, Toaster } from './components/ui';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
        <Toaster />
        <GlobalConfirm />
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
