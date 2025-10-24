import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';
const FRONTEND_BASE_URL = import.meta.env.VITE_FRONT_END_URL || 'http://localhost:5173';

interface Applicant {
  id: string;
  email: string;
  full_name: string;
  resume_text?: string;
}

interface JobRole {
  id: string;
  title: string;
  description: string;
}

interface Question {
  id: string;
  applicant_id: string;
  job_role_id: string;
  question_text: string;
  question_type: string;
}

interface TestLink {
  applicant_id: string;
  applicant_name: string;
  job_role_title: string;
  has_questions: boolean;
  test_url: string;
}

export const Tests: React.FC = () => {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [testLinks, setTestLinks] = useState<TestLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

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

  const checkApplicantQuestions = async (applicantId: string) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/questions/applicant/${applicantId}`);
      return response.data.length > 0;
    } catch (error) {
      return false;
    }
  };

  const generateTestLinks = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const links: TestLink[] = [];
      
      for (const applicant of applicants) {
        if (applicant.resume_text) {
          const hasQuestions = await checkApplicantQuestions(applicant.id);
          const applicantJobRole = jobRoles.find(jr => 
            // You might want to add logic here to determine which job role this applicant is for
            // For now, we'll use the first job role as an example
            true
          );
          
          const testUrl = `${FRONTEND_BASE_URL}test?applicantId=${applicant.id}`;
          
          links.push({
            applicant_id: applicant.id,
            applicant_name: applicant.full_name,
            job_role_title: applicantJobRole?.title || 'Unknown Role',
            has_questions: hasQuestions,
            test_url: testUrl
          });
        }
      }
      
      setTestLinks(links);
    } catch (error: any) {
      console.error('Error generating test links:', error);
      setError('Failed to generate test links');
    } finally {
      setLoading(false);
    }
  };

  const copyTestLink = (url: string) => {
    navigator.clipboard.writeText(url);
    alert('Test link copied to clipboard!');
  };

  const getJobRoleTitle = (applicantId: string) => {
    // This is a simplified version - you might want to store job role associations
    return jobRoles[0]?.title || 'Unknown Role';
  };

  const filteredTestLinks = testLinks.filter(link =>
    link.applicant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    link.job_role_title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Test Links</h1>
          <button
            onClick={generateTestLinks}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Generate Test Links'}
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Search test links..."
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
            <p className="mt-2 text-gray-600">Generating test links...</p>
          </div>
        )}

        {/* Test Links List */}
        {!loading && (
          <div className="space-y-4">
            {filteredTestLinks.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-500 text-lg mb-2">No test links generated</div>
                <p className="text-gray-400">Click "Generate Test Links" to create test links for applicants</p>
              </div>
            ) : (
              filteredTestLinks.map((link) => (
                <div key={link.applicant_id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{link.applicant_name}</h3>
                      <p className="text-sm text-gray-600 mt-1">Job Role: {link.job_role_title}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      {link.has_questions ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Questions Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          No Questions
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Test Link:
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={link.test_url}
                        readOnly
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-sm"
                      />
                      <button
                        onClick={() => copyTestLink(link.test_url)}
                        className="bg-gray-600 text-white px-3 py-2 rounded-md hover:bg-gray-700 transition-colors cursor-pointer text-sm"
                      >
                        Copy
                      </button>
                      <a
                        href={link.test_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 transition-colors cursor-pointer text-sm"
                      >
                        Open
                      </a>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500">
                    <p>Applicant ID: {link.applicant_id}</p>
                    <p>Status: {link.has_questions ? 'Ready for testing' : 'Generate questions first'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">How to Use Test Links</h3>
          <div className="text-sm text-blue-800 space-y-2">
            <p>1. <strong>Generate Questions:</strong> First, go to the Questions page and generate questions for applicants</p>
            <p>2. <strong>Generate Test Links:</strong> Click the "Generate Test Links" button above</p>
            <p>3. <strong>Share Links:</strong> Copy and share the test links with applicants</p>
            <p>4. <strong>Monitor Progress:</strong> Check the Scores and Leaderboard pages for results</p>
          </div>
        </div>
      </div>
    </div>
  );
};