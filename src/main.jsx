import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import App from './App.jsx';
import Canva from './components/canva.jsx';   // <-- Add this import

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/canva" element={<Canva />} />   {/* <-- Add this route */}
    </Routes>
  </BrowserRouter>
);
