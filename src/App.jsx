import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './components/common/ThemeContext';
import { ToastProvider } from './components/common/Toast';
import { FingerprintProvider } from './components/common/FingerprintScanner';
import { ResultPopupProvider } from './components/common/ResultPopup';
import { AppRouter } from './routes/AppRouter';
import { useWheelHorizontalScroll } from './hooks/useWheelHorizontalScroll';
import { ROUTER_BASENAME } from './utils/appPath';

export default function App() {
  // Wheel / Shift+wheel / click-drag scroll wide tables sideways on desktop.
  useWheelHorizontalScroll();

  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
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
