import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface LeaderboardEntry {
  rank: number;
  applicant_name: string;
  applicant_email: string;
  total_score: number;
  max_score: number;
  percentage: number;
}

interface LeaderboardResponse {
  job_role_id: string;
  job_role_title: string;
  total_candidates: number;
  leaderboard: LeaderboardEntry[];
}

interface JobRole {
  id: string;
  title: string;
  description: string;
}

export const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(null);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedJobRole, setSelectedJobRole] = useState<string>('');
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    loadJobRoles();
  }, []);

  const loadJobRoles = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/job-roles/`);
      setJobRoles(response.data);
    } catch (error: any) {
      console.error('Error loading job roles:', error);
    }
  };

  const loadLeaderboard = async (jobRoleId: string, limitCount: number = 10) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/test/leaderboard/job-role/${jobRoleId}?limit=${limitCount}`);
      setLeaderboard(response.data);
    } catch (error: any) {
      console.error('Error loading leaderboard:', error);
      setError(error.response?.data?.detail || 'Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const handleJobRoleChange = (jobRoleId: string) => {
    setSelectedJobRole(jobRoleId);
    if (jobRoleId) {
      loadLeaderboard(jobRoleId, limit);
    } else {
      setLeaderboard(null);
    }
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    if (selectedJobRole) {
      loadLeaderboard(selectedJobRole, newLimit);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return `#${rank}`;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 2:
        return 'bg-gray-100 text-gray-800 border-gray-200';
      case 3:
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-white text-gray-800 border-gray-200';
    }
  };

  const getPerformanceColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 80) return 'text-blue-600';
    if (percentage >= 70) return 'text-yellow-600';
    if (percentage >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Leaderboard</h1>
        </div>

        {/* Job Role Selection */}
        <div className="mb-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label htmlFor="job-role-select" className="block text-sm font-medium text-gray-700 mb-2">
                Select Job Role
              </label>
              <select
                id="job-role-select"
                value={selectedJobRole}
                onChange={(e) => handleJobRoleChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Choose a job role...</option>
                {jobRoles.map((jobRole) => (
                  <option key={jobRole.id} value={jobRole.id}>
                    {jobRole.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="limit-select" className="block text-sm font-medium text-gray-700 mb-2">
                Show Top
              </label>
              <select
                id="limit-select"
                value={limit}
                onChange={(e) => handleLimitChange(parseInt(e.target.value))}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value={5}>Top 5</option>
                <option value={10}>Top 10</option>
                <option value={20}>Top 20</option>
                <option value={50}>Top 50</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="text-sm text-red-600">{error}</div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading leaderboard...</p>
          </div>
        )}

        {/* Leaderboard */}
        {!loading && leaderboard && (
          <div className="space-y-4">
            {/* Header Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-blue-900 mb-2">
                {leaderboard.job_role_title} Leaderboard
              </h2>
              <p className="text-blue-800">
                Showing top {leaderboard.total_candidates} candidates out of all applicants
              </p>
            </div>

            {/* Leaderboard Entries */}
            {leaderboard.leaderboard.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-500 text-lg mb-2">No candidates found</div>
                <p className="text-gray-400">No applicants have completed tests for this job role yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.leaderboard.map((entry, index) => (
                  <div
                    key={entry.rank}
                    className={`rounded-lg border-2 p-6 transition-all hover:shadow-md ${getRankColor(entry.rank)}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="text-2xl font-bold">
                          {getRankIcon(entry.rank)}
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {entry.applicant_name}
                          </h3>
                          <p className="text-sm text-gray-600">{entry.applicant_email}</p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="flex items-center space-x-4">
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Score</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {entry.total_score.toFixed(1)} / {entry.max_score.toFixed(1)}
                            </p>
                          </div>
                          <div className="text-center">
                            <p className="text-sm text-gray-600">Percentage</p>
                            <p className={`text-xl font-bold ${getPerformanceColor(entry.percentage)}`}>
                              {entry.percentage.toFixed(1)}%
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Summary Stats */}
            {leaderboard.leaderboard.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary Statistics</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {leaderboard.leaderboard.length}
                    </p>
                    <p className="text-sm text-gray-600">Total Candidates</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {leaderboard.leaderboard.length > 0 
                        ? (leaderboard.leaderboard.reduce((sum, entry) => sum + entry.percentage, 0) / leaderboard.leaderboard.length).toFixed(1)
                        : 0}%
                    </p>
                    <p className="text-sm text-gray-600">Average Score</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {leaderboard.leaderboard.length > 0 
                        ? Math.max(...leaderboard.leaderboard.map(entry => entry.percentage)).toFixed(1)
                        : 0}%
                    </p>
                    <p className="text-sm text-gray-600">Highest Score</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !selectedJobRole && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">Select a Job Role</div>
            <p className="text-gray-400">Choose a job role from the dropdown to view the leaderboard</p>
          </div>
        )}
      </div>
    </div>
  );
};