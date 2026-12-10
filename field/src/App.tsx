import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { FieldProvider } from './i18n/useI18n';
import { PhoneFrame } from './components/PhoneFrame';

import { PersonaPicker } from './pages/PersonaPicker';
import { Tasks } from './pages/Tasks';
import { JobDetail } from './pages/JobDetail';
import { AlertsCentre } from './pages/AlertsCentre';
import { Profile } from './pages/Profile';
import { SupervisorOverview } from './pages/SupervisorOverview';
import { SupervisorJobs } from './pages/SupervisorJobs';
import { SupervisorTeam } from './pages/SupervisorTeam';
import { QRSheet } from './pages/QRSheet';

const AppRoutes: React.FC = () => {
  const location = useLocation();
  if (location.pathname === '/qr') {
    return (
      <Routes>
        <Route path="/qr" element={<QRSheet />} />
      </Routes>
    );
  }

  return (
    <PhoneFrame>
      <Routes>
        <Route path="/" element={<PersonaPicker />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/alerts" element={<AlertsCentre />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/supervisor" element={<SupervisorOverview />} />
        <Route path="/supervisor/jobs" element={<SupervisorJobs />} />
        <Route path="/supervisor/team" element={<SupervisorTeam />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </PhoneFrame>
  );
};

export const App: React.FC = () => {
  return (
    <FieldProvider>
      <AppRoutes />
    </FieldProvider>
  );
};

export default App;
