// src/App.jsx
import React from 'react';
import Navbar from './components/layout/Navbar.jsx';
import AppRouter from './router/AppRouter.jsx';

function App() {
  return (
    <div className="app-root">
      <Navbar />
      <main className="app-main">
        <AppRouter />
      </main>
    </div>
  );
}

export default App;
