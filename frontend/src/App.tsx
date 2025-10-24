import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Applicants } from './pages/Applicants';
import { JobRoles } from './pages/JobRoles';
import { Questions } from './pages/Questions';
import { Tests } from './pages/Tests';
import { Scores } from './pages/Scores';
import { Leaderboard } from './pages/Leaderboard';
import { TestPage } from './pages/TestPage';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleMenuToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <Router>
      <Routes>
        <Route path="/test" element={<TestPage />} />
        <Route path="/*" element={
          <div className="min-h-screen bg-gray-50">
            <Header onMenuToggle={handleMenuToggle} />
            <Sidebar 
              isOpen={sidebarOpen} 
              onClose={() => setSidebarOpen(false)}
            />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/applicants" element={<Applicants />} />
                <Route path="/job-roles" element={<JobRoles />} />
                <Route path="/questions" element={<Questions />} />
                <Route path="/tests" element={<Tests />} />
                <Route path="/scores" element={<Scores />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
              </Routes>
            </main>
          </div>
        } />
      </Routes>
    </Router>
  );
}

export default App;