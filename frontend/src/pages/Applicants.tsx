import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface Applicant {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  storage_url?: string;
  file_name?: string;
  file_mime?: string;
  resume_text?: string;
  version: number;
  uploaded_at?: string;
}

interface ApplicantCreate {
  email: string;
  full_name: string;
  resume?: File;
}

export const Applicants: React.FC = () => {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingApplicant, setEditingApplicant] = useState<Applicant | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState<ApplicantCreate>({
    email: '',
    full_name: '',
    resume: undefined
  });

  const [resumeForm, setResumeForm] = useState({
    resume: null as File | null
  });

  useEffect(() => {
    loadApplicants();
  }, []);

  const loadApplicants = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/applicants/`);
      setApplicants(response.data);
    } catch (error: any) {
      console.error('Error loading applicants:', error);
      setError(error.response?.data?.detail || 'Failed to load applicants');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      const formData = new FormData();
      formData.append('email', createForm.email);
      formData.append('full_name', createForm.full_name);
      if (createForm.resume) {
        formData.append('resume', createForm.resume);
      }

      const response = await axios.post(`${API_BASE_URL}/api/applicants/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      console.log('Applicant created:', response.data);
      setCreateForm({ email: '', full_name: '', resume: undefined });
      setShowCreateForm(false);
      loadApplicants();
    } catch (error: any) {
      console.error('Error creating applicant:', error);
      setError(error.response?.data?.detail || 'Failed to create applicant');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplicant || !resumeForm.resume) return;

    try {
      setLoading(true);
      setError(null);
      
      const formData = new FormData();
      formData.append('resume', resumeForm.resume);

      const response = await axios.put(
        `${API_BASE_URL}/api/applicants/${selectedApplicant.id}/resume`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      
      console.log('Resume updated:', response.data);
      setSelectedApplicant(null);
      setResumeForm({ resume: null });
      loadApplicants();
    } catch (error: any) {
      console.error('Error updating resume:', error);
      setError(error.response?.data?.detail || 'Failed to update resume');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchByEmail = async () => {
    if (!searchQuery.trim()) {
      loadApplicants();
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/applicants/email/${encodeURIComponent(searchQuery)}`);
      setApplicants([response.data]);
    } catch (error: any) {
      console.error('Error searching applicant:', error);
      setError(error.response?.data?.detail || 'Applicant not found');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setCreateForm(prev => ({ ...prev, resume: file }));
  };

  const handleResumeFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setResumeForm(prev => ({ ...prev, resume: file }));
  };

  const startResumeUpdate = (applicant: Applicant) => {
    setSelectedApplicant(applicant);
    setResumeForm({ resume: null });
  };

  const cancelResumeUpdate = () => {
    setSelectedApplicant(null);
    setResumeForm({ resume: null });
  };

  const filteredApplicants = applicants.filter(applicant =>
    applicant.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    applicant.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Applicants</h1>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            + Add Applicant
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Search applicants by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button
              onClick={handleSearchByEmail}
              className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              onClick={loadApplicants}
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
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        )}

        {/* Applicants List */}
        {!loading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredApplicants.map((applicant) => (
              <div key={applicant.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{applicant.full_name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{applicant.email}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => startResumeUpdate(applicant)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium cursor-pointer"
                    >
                      Update Resume
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Resume Status:</span>
                    {applicant.resume_text ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Uploaded
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        No Resume
                      </span>
                    )}
                  </div>
                  
                  {applicant.file_name && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">File:</span>
                      <span className="text-sm text-gray-700 truncate max-w-32">{applicant.file_name}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Version:</span>
                    <span className="text-sm text-gray-700">{applicant.version}</span>
                  </div>
                  
                  {applicant.uploaded_at && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-500">Uploaded:</span>
                      <span className="text-sm text-gray-700">
                        {new Date(applicant.uploaded_at).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="text-xs text-gray-500">
                    <p>Created: {new Date(applicant.created_at).toLocaleDateString()}</p>
                    <p>ID: {applicant.id}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && filteredApplicants.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">No applicants found</div>
            <p className="text-gray-400">Create your first applicant to get started</p>
          </div>
        )}

        {/* Create Applicant Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Add New Applicant</h2>
              </div>
              
              <form onSubmit={handleCreateApplicant} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      required
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="applicant@example.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="full_name" className="block text-sm font-medium text-gray-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      id="full_name"
                      required
                      value={createForm.full_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, full_name: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label htmlFor="resume" className="block text-sm font-medium text-gray-700">
                      Resume (Optional)
                    </label>
                    <input
                      type="file"
                      id="resume"
                      accept=".pdf,.txt,.doc,.docx"
                      onChange={handleFileChange}
                      className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating...' : 'Create Applicant'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Update Resume Modal */}
        {selectedApplicant && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">
                  Update Resume for {selectedApplicant.full_name}
                </h2>
              </div>
              
              <form onSubmit={handleUpdateResume} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="resume-update" className="block text-sm font-medium text-gray-700">
                      New Resume File
                    </label>
                    <input
                      type="file"
                      id="resume-update"
                      required
                      accept=".pdf,.txt,.doc,.docx"
                      onChange={handleResumeFileChange}
                      className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                  
                  {selectedApplicant.file_name && (
                    <div className="bg-gray-50 p-3 rounded-md">
                      <p className="text-sm text-gray-600">
                        <strong>Current file:</strong> {selectedApplicant.file_name}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={cancelResumeUpdate}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !resumeForm.resume}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {loading ? 'Updating...' : 'Update Resume'}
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