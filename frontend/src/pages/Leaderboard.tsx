import React from 'react';

export const Leaderboard: React.FC = () => {
  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Leaderboard</h1>
        
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Top Performers</h2>
          </div>
          <div className="p-6">
            <p className="text-gray-500 text-center py-8">No leaderboard data yet</p>
          </div>
        </div>
      </div>
    </div>
  );
};
