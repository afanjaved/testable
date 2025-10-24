import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', path: '/dashboard' },
    { id: 'applicants', label: 'Applicants', icon: '👥', path: '/applicants' },
    { id: 'job-roles', label: 'Job Roles', icon: '💼', path: '/job-roles' },
    { id: 'questions', label: 'Questions', icon: '❓', path: '/questions' },
    { id: 'tests', label: 'Tests', icon: '🧪', path: '/tests' },
    { id: 'scores', label: 'Scores', icon: '📈', path: '/scores' },
    { id: 'leaderboard', label: 'Leaderboard', icon: '🏆', path: '/leaderboard' },
  ];

  const handlePageChange = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 bg-gray-50 border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-900">Testable Platform</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handlePageChange(item.path)}
                className={`w-full flex items-center px-4 py-3 text-left rounded-lg transition-colors cursor-pointer ${
                  location.pathname === item.path
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="text-lg mr-3">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Footer */}
          <div className="px-4 py-4 border-t border-gray-200">
            <div className="text-sm text-gray-500 text-center">
              Version 1.0.0
            </div>
          </div>
        </div>
      </div>
    </>
  );
};