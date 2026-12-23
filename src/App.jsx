import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './components/common/ThemeContext';
import { ToastProvider } from './components/common/Toast';
import { FingerprintProvider } from './components/common/FingerprintScanner';
import { ResultPopupProvider } from './components/common/ResultPopup';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <FingerprintProvider>
            <ResultPopupProvider>
              <AppRouter />
            </ResultPopupProvider>
          </FingerprintProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
