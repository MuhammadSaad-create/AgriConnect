import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { BrowserRouter } from 'react-router-dom';

// Bootstrap CSS
import 'bootstrap/dist/css/bootstrap.min.css';

// Bootstrap JavaScript
import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// AgriConnect global styling
import './styles/global.css';

// Main application
import App from './App.jsx';

// Render React application
createRoot(document.getElementById('root')).render(
  <StrictMode>

    <BrowserRouter>

      <App />

    </BrowserRouter>

  </StrictMode>
);