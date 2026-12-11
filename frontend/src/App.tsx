import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';

// New simplified pages
import { Today } from './pages/Today';
import { Buildings } from './pages/Buildings';
import { Problems } from './pages/Problems';
import { Savings } from './pages/Savings';
import { Learn } from './pages/Learn';
import { Practice } from './pages/Practice';
import { CheckData } from './pages/CheckData';

export const App: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-ink">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Today />} />
          <Route path="/buildings" element={<Buildings />} />
          <Route path="/problems" element={<Problems />} />
          <Route path="/savings" element={<Savings />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/check-data" element={<CheckData />} />

          {/* Legacy route redirects */}
          <Route path="/dashboard" element={<Navigate to="/buildings" replace />} />
          <Route path="/lab" element={<Navigate to="/practice" replace />} />
          <Route path="/alerts" element={<Navigate to="/problems" replace />} />
          <Route path="/data-quality" element={<Navigate to="/check-data" replace />} />
          <Route path="/impact" element={<Navigate to="/savings" replace />} />
          <Route path="/research" element={<Navigate to="/learn" replace />} />
          <Route path="/validation" element={<Navigate to="/learn" replace />} />
          <Route path="/story" element={<Navigate to="/learn" replace />} />
          <Route path="/about" element={<Navigate to="/learn" replace />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

export default App;

