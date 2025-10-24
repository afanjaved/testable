import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface Question {
  id: string;
  applicant_id: string;
  job_role_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'written' | 'coding';
  weight: number;
  meta_data?: any;
  created_at: string;
  options?: QuestionOption[];
}

interface QuestionOption {
  id: string;
  option_text: string;
  option_order: number;
}

interface GenerateQuestionsRequest {
  applicant_id: string;
  job_role_id: string;
}

interface GenerateQuestionsResponse {
  message: string;
  total_questions: number;
  mcq_count: number;
  written_count: number;
  questions: Question[];
}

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

export const Questions: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<string>('');
  const [selectedJobRole, setSelectedJobRole] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [generateForm, setGenerateForm] = useState<GenerateQuestionsRequest>({
    applicant_id: '',
    job_role_id: ''
  });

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

  const loadQuestionsForApplicant = async (applicantId: string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/questions/applicant/${applicantId}`);
      setQuestions(response.data);
    } catch (error: any) {
      console.error('Error loading questions:', error);
      setError(error.response?.data?.detail || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.post(`${API_BASE_URL}/api/questions/generate`, generateForm);
      const result: GenerateQuestionsResponse = response.data;
      
      console.log('Questions generated:', result);
      setGenerateForm({ applicant_id: '', job_role_id: '' });
      setShowGenerateForm(false);
      setSelectedApplicant('');
      setSelectedJobRole('');
      
      // Load the generated questions
      await loadQuestionsForApplicant(generateForm.applicant_id);
      
      alert(`Successfully generated ${result.total_questions} questions (${result.mcq_count} MCQ, ${result.written_count} written)!`);
    } catch (error: any) {
      console.error('Error generating questions:', error);
      setError(error.response?.data?.detail || 'Failed to generate questions');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuestions = async (applicantId: string) => {
    if (!confirm('Are you sure you want to delete all questions for this applicant?')) return;

    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.delete(`${API_BASE_URL}/api/questions/applicant/${applicantId}`);
      console.log('Questions deleted:', response.data);
      
      // Clear questions if we're viewing this applicant
      if (selectedApplicant === applicantId) {
        setQuestions([]);
      }
      
      alert(`Deleted ${response.data.deleted_count} questions successfully!`);
    } catch (error: any) {
      console.error('Error deleting questions:', error);
      setError(error.response?.data?.detail || 'Failed to delete questions');
    } finally {
      setLoading(false);
    }
  };

  const handleApplicantChange = (applicantId: string) => {
    setSelectedApplicant(applicantId);
    if (applicantId) {
      loadQuestionsForApplicant(applicantId);
    } else {
      setQuestions([]);
    }
  };

  const getQuestionTypeIcon = (type: string) => {
    switch (type) {
      case 'multiple_choice':
        return '🔘';
      case 'written':
        return '✍️';
      case 'coding':
        return '💻';
      default:
        return '❓';
    }
  };

  const getQuestionTypeColor = (type: string) => {
    switch (type) {
      case 'multiple_choice':
        return 'bg-blue-100 text-blue-800';
      case 'written':
        return 'bg-green-100 text-green-800';
      case 'coding':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredQuestions = questions.filter(question =>
    question.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    question.question_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getApplicantName = (applicantId: string) => {
    const applicant = applicants.find(a => a.id === applicantId);
    return applicant ? applicant.full_name : 'Unknown Applicant';
  };

  const getJobRoleTitle = (jobRoleId: string) => {
    const jobRole = jobRoles.find(j => j.id === jobRoleId);
    return jobRole ? jobRole.title : 'Unknown Job Role';
  };

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Questions</h1>
          <button
            onClick={() => setShowGenerateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            + Generate Questions
          </button>
        </div>

        {/* Applicant Selection */}
        <div className="mb-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label htmlFor="applicant-select" className="block text-sm font-medium text-gray-700 mb-2">
                Select Applicant to View Questions
              </label>
              <select
                id="applicant-select"
                value={selectedApplicant}
                onChange={(e) => handleApplicantChange(e.target.value)}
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
            {selectedApplicant && (
              <button
                onClick={() => handleDeleteQuestions(selectedApplicant)}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
              >
                Delete All Questions
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        {selectedApplicant && (
          <div className="mb-6">
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Search questions..."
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
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        )}

        {/* Questions List */}
        {!loading && selectedApplicant && (
          <div className="space-y-4">
            {filteredQuestions.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-500 text-lg mb-2">No questions found</div>
                <p className="text-gray-400">Generate questions for this applicant to get started</p>
              </div>
            ) : (
              filteredQuestions.map((question, index) => (
                <div key={question.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{getQuestionTypeIcon(question.question_type)}</span>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            Question {index + 1}
                          </h3>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getQuestionTypeColor(question.question_type)}`}>
                            {question.question_type.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">
                          Weight: {question.weight} points
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-gray-800 text-base leading-relaxed">
                      {question.question_text}
                    </p>
                  </div>

                  {/* Options for MCQ */}
                  {question.question_type === 'multiple_choice' && question.options && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-700 mb-2">Options:</p>
                      <div className="grid gap-2">
                        {question.options
                          .sort((a, b) => a.option_order - b.option_order)
                          .map((option, optionIndex) => (
                          <div key={option.id} className="flex items-center space-x-3 p-2 bg-gray-50 rounded-md">
                            <span className="text-sm font-medium text-gray-600 w-6">
                              {String.fromCharCode(65 + optionIndex)}.
                            </span>
                            <span className="text-sm text-gray-800">{option.option_text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Metadata */}
                  {question.meta_data && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="text-xs text-gray-500">
                        <p>Difficulty: {question.meta_data.difficulty || 'Not specified'}</p>
                        <p>Created: {new Date(question.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {!loading && !selectedApplicant && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">Select an Applicant</div>
            <p className="text-gray-400">Choose an applicant from the dropdown to view their questions</p>
          </div>
        )}

        {/* Generate Questions Modal */}
        {showGenerateForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Generate AI Questions</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Generate 15 AI-powered questions (10 MCQ + 5 Written) for an applicant
                </p>
              </div>
              
              <form onSubmit={handleGenerateQuestions} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="applicant-select-form" className="block text-sm font-medium text-gray-700">
                      Select Applicant
                    </label>
                    <select
                      id="applicant-select-form"
                      required
                      value={generateForm.applicant_id}
                      onChange={(e) => {
                        setGenerateForm(prev => ({ ...prev, applicant_id: e.target.value }));
                        setSelectedApplicant(e.target.value);
                      }}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    >
                      <option value="">Choose an applicant...</option>
                      {applicants.filter(a => a.resume_text).map((applicant) => (
                        <option key={applicant.id} value={applicant.id}>
                          {applicant.full_name} ({applicant.email})
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Only applicants with uploaded resumes are shown
                    </p>
                  </div>

                  <div>
                    <label htmlFor="job-role-select" className="block text-sm font-medium text-gray-700">
                      Select Job Role
                    </label>
                    <select
                      id="job-role-select"
                      required
                      value={generateForm.job_role_id}
                      onChange={(e) => {
                        setGenerateForm(prev => ({ ...prev, job_role_id: e.target.value }));
                        setSelectedJobRole(e.target.value);
                      }}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    >
                      <option value="">Choose a job role...</option>
                      {jobRoles.map((jobRole) => (
                        <option key={jobRole.id} value={jobRole.id}>
                          {jobRole.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Preview */}
                  {generateForm.applicant_id && generateForm.job_role_id && (
                    <div className="bg-blue-50 p-4 rounded-md">
                      <h4 className="text-sm font-medium text-blue-900 mb-2">Preview:</h4>
                      <p className="text-sm text-blue-800">
                        Generate questions for <strong>{getApplicantName(generateForm.applicant_id)}</strong> 
                        applying for <strong>{getJobRoleTitle(generateForm.job_role_id)}</strong>
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowGenerateForm(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !generateForm.applicant_id || !generateForm.job_role_id}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {loading ? 'Generating...' : 'Generate Questions'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};