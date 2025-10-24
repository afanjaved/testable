import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface Score {
  id: string;
  applicant_id: string;
  test_id?: string;
  job_role_id: string;
  grader: string;
  total_score: number;
  max_score: number;
  percentage: number;
  breakdown?: any;
  llm_feedback?: string;
  created_at: string;
}

interface Applicant {
  id: string;
  email: string;
  full_name: string;
}

interface JobRole {
  id: string;
  title: string;
  description: string;
}

interface ScoreWithDetails extends Score {
  applicant_name: string;
  applicant_email: string;
  job_role_title: string;
}

export const Scores: React.FC = () => {
  const [scores, setScores] = useState<ScoreWithDetails[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobRole, setSelectedJobRole] = useState<string>('');
  const [selectedApplicant, setSelectedApplicant] = useState<string>('');
  const [viewMode, setViewMode] = useState<'job-role' | 'applicant'>('job-role');

  useEffect(() => {
    loadApplicants();
    loadJobRoles();
  }, []);

  const loadApplicants = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/applicants/`);
      setApplicants(response.data);
    } catch (error: any) {
      console.error('Error loading applicants:', error);
    }
  };

  const loadJobRoles = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/job-roles/`);
      setJobRoles(response.data);
    } catch (error: any) {
      console.error('Error loading job roles:', error);
    }
  };

  const loadScoresForJobRole = async (jobRoleId: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/test/scores/job-role/${jobRoleId}`);
      const scoresData = response.data;
      
      // Enrich scores with applicant and job role details
      const enrichedScores: ScoreWithDetails[] = scoresData.map((score: Score) => {
        const applicant = applicants.find(a => a.id === score.applicant_id);
        const jobRole = jobRoles.find(jr => jr.id === score.job_role_id);
        
        return {
          ...score,
          applicant_name: applicant?.full_name || 'Unknown Applicant',
          applicant_email: applicant?.email || 'Unknown Email',
          job_role_title: jobRole?.title || 'Unknown Job Role'
        };
      });
      
      setScores(enrichedScores);
    } catch (error: any) {
      console.error('Error loading scores:', error);
      setError(error.response?.data?.detail || 'Failed to load scores');
    } finally {
      setLoading(false);
    }
  };

  const loadScoreForApplicant = async (applicantId: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/test/score/${applicantId}`);
      const scoreData = response.data;
      
      // Enrich score with applicant and job role details
      const applicant = applicants.find(a => a.id === scoreData.applicant_id);
      const jobRole = jobRoles.find(jr => jr.id === scoreData.job_role_id);
      
      const enrichedScore: ScoreWithDetails = {
        ...scoreData,
        applicant_name: applicant?.full_name || 'Unknown Applicant',
        applicant_email: applicant?.email || 'Unknown Email',
        job_role_title: jobRole?.title || 'Unknown Job Role'
      };
      
      setScores([enrichedScore]);
    } catch (error: any) {
      console.error('Error loading score:', error);
      setError(error.response?.data?.detail || 'Failed to load score');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteScore = async (applicantId: string) => {
    if (!confirm('Are you sure you want to delete this score?')) return;

    try {
      setLoading(true);
      setError(null);
      
      await axios.delete(`${API_BASE_URL}/api/test/score/${applicantId}`);
      console.log('Score deleted');
      
      if (viewMode === 'job-role' && selectedJobRole) {
        loadScoresForJobRole(selectedJobRole);
      } else if (viewMode === 'applicant' && selectedApplicant) {
        loadScoreForApplicant(selectedApplicant);
      }
    } catch (error: any) {
      console.error('Error deleting score:', error);
      setError(error.response?.data?.detail || 'Failed to delete score');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600 bg-green-100';
    if (percentage >= 80) return 'text-blue-600 bg-blue-100';
    if (percentage >= 70) return 'text-yellow-600 bg-yellow-100';
    if (percentage >= 60) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  const getPerformanceLevel = (percentage: number) => {
    if (percentage >= 90) return 'Excellent';
    if (percentage >= 80) return 'Very Good';
    if (percentage >= 70) return 'Good';
    if (percentage >= 60) return 'Average';
    return 'Below Average';
  };

  const filteredScores = scores.filter(score =>
    score.applicant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    score.applicant_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    score.job_role_title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Scores</h1>
        </div>

        {/* View Mode Selection */}
        <div className="mb-6">
          <div className="flex gap-4 items-center mb-4">
            <label className="block text-sm font-medium text-gray-700">View Mode:</label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="viewMode"
                  value="job-role"
                  checked={viewMode === 'job-role'}
                  onChange={(e) => {
                    setViewMode('job-role');
                    setSelectedApplicant('');
                    setScores([]);
                  }}
                  className="mr-2"
                />
                By Job Role
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="viewMode"
                  value="applicant"
                  checked={viewMode === 'applicant'}
                  onChange={(e) => {
                    setViewMode('applicant');
                    setSelectedJobRole('');
                    setScores([]);
                  }}
                  className="mr-2"
                />
                By Applicant
              </label>
            </div>
          </div>

          {viewMode === 'job-role' ? (
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label htmlFor="job-role-select" className="block text-sm font-medium text-gray-700 mb-2">
                  Select Job Role to View Scores
                </label>
                <select
                  id="job-role-select"
                  value={selectedJobRole}
                  onChange={(e) => {
                    setSelectedJobRole(e.target.value);
                    if (e.target.value) {
                      loadScoresForJobRole(e.target.value);
                    } else {
                      setScores([]);
                    }
                  }}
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
            </div>
          ) : (
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label htmlFor="applicant-select" className="block text-sm font-medium text-gray-700 mb-2">
                  Select Applicant to View Score
                </label>
                <select
                  id="applicant-select"
                  value={selectedApplicant}
                  onChange={(e) => {
                    setSelectedApplicant(e.target.value);
                    if (e.target.value) {
                      loadScoreForApplicant(e.target.value);
                    } else {
                      setScores([]);
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Choose an applicant...</option>
                  {applicants.map((applicant) => (
                    <option key={applicant.id} value={applicant.id}>
                      {applicant.full_name} ({applicant.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Search */}
        {(selectedJobRole || selectedApplicant) && (
          <div className="mb-6">
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Search scores..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={() => setSearchQuery('')}
                className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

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
            <p className="mt-2 text-gray-600">Loading scores...</p>
          </div>
        )}

        {/* Scores List */}
        {!loading && (selectedJobRole || selectedApplicant) && (
          <div className="space-y-4">
            {filteredScores.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-gray-500 text-lg mb-2">No scores found</div>
                  <p className="text-gray-400">
                    {viewMode === 'job-role' 
                      ? 'No applicants have completed tests for this job role yet'
                      : 'This applicant has not completed any tests yet'
                    }
                  </p>
                </div>
            ) : (
              filteredScores.map((score) => (
                <div key={score.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{score.applicant_name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{score.applicant_email}</p>
                      <p className="text-sm text-gray-500 mt-1">Job Role: {score.job_role_title}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getScoreColor(score.percentage)}`}>
                        {score.percentage.toFixed(1)}%
                      </span>
                      <button
                        onClick={() => handleDeleteScore(score.applicant_id)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm text-gray-600">Total Score</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {score.total_score.toFixed(1)} / {score.max_score.toFixed(1)}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm text-gray-600">Percentage</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {score.percentage.toFixed(1)}%
                      </p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm text-gray-600">Performance</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {getPerformanceLevel(score.percentage)}
                      </p>
                    </div>
                  </div>

                  {/* Breakdown */}
                  {score.breakdown && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Score Breakdown:</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                        {Object.entries(score.breakdown).map(([key, value]) => (
                          <div key={key} className="bg-gray-50 p-2 rounded">
                            <span className="font-medium">{key}:</span> {String(value)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* LLM Feedback */}
                  {score.llm_feedback && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">AI Feedback:</h4>
                      <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-md">
                        {score.llm_feedback}
                      </p>
                    </div>
                  )}

                  <div className="text-xs text-gray-500 pt-4 border-t border-gray-200">
                    <p>Evaluated: {new Date(score.created_at).toLocaleDateString()}</p>
                    <p>Grader: {score.grader}</p>
                    <p>Score ID: {score.id}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {!loading && !selectedJobRole && !selectedApplicant && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">
              {viewMode === 'job-role' ? 'Select a Job Role' : 'Select an Applicant'}
            </div>
            <p className="text-gray-400">
              {viewMode === 'job-role' 
                ? 'Choose a job role from the dropdown to view scores'
                : 'Choose an applicant from the dropdown to view their score'
              }
            </p>
          </div>
        )}
      </div>
    </div>
  );
};