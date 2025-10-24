import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_Backend_Url || 'http://0.0.0.0:8000';

interface JobRole {
  id: string;
  title: string;
  description: string;
  created_by: string;
  meta_data?: any;
  created_at: string;
}

interface JobRoleCreate {
  title: string;
  description: string;
  created_by: string;
}

interface JobRoleUpdate {
  title?: string;
  description?: string;
}

export const JobRoles: React.FC = () => {
  const [jobRoles, setJobRoles] = useState<JobRole[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingJobRole, setEditingJobRole] = useState<JobRole | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [createForm, setCreateForm] = useState<JobRoleCreate>({
    title: '',
    description: '',
    created_by: ''
  });

  const [updateForm, setUpdateForm] = useState<JobRoleUpdate>({
    title: '',
    description: ''
  });

  useEffect(() => {
    loadJobRoles();
  }, []);

  const loadJobRoles = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/job-roles/`);
      setJobRoles(response.data);
    } catch (error: any) {
      console.error('Error loading job roles:', error);
      setError(error.response?.data?.detail || 'Failed to load job roles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJobRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.post(`${API_BASE_URL}/api/job-roles/`, createForm);
      console.log('Job role created:', response.data);
      
      setCreateForm({ title: '', description: '', created_by: '' });
      setShowCreateForm(false);
      loadJobRoles();
    } catch (error: any) {
      console.error('Error creating job role:', error);
      setError(error.response?.data?.detail || 'Failed to create job role');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateJobRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJobRole) return;

    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.put(
        `${API_BASE_URL}/api/job-roles/${editingJobRole.id}`, 
        updateForm
      );
      console.log('Job role updated:', response.data);
      
      setEditingJobRole(null);
      setUpdateForm({ title: '', description: '' });
      loadJobRoles();
    } catch (error: any) {
      console.error('Error updating job role:', error);
      setError(error.response?.data?.detail || 'Failed to update job role');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteJobRole = async (jobRoleId: string) => {
    if (!confirm('Are you sure you want to delete this job role?')) return;

    try {
      setLoading(true);
      setError(null);
      
      await axios.delete(`${API_BASE_URL}/api/job-roles/${jobRoleId}`);
      console.log('Job role deleted');
      
      loadJobRoles();
    } catch (error: any) {
      console.error('Error deleting job role:', error);
      setError(error.response?.data?.detail || 'Failed to delete job role');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadJobRoles();
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`${API_BASE_URL}/api/job-roles/search?q=${encodeURIComponent(searchQuery)}`);
      setJobRoles(response.data);
    } catch (error: any) {
      console.error('Error searching job roles:', error);
      setError(error.response?.data?.detail || 'Failed to search job roles');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (jobRole: JobRole) => {
    setEditingJobRole(jobRole);
    setUpdateForm({
      title: jobRole.title,
      description: jobRole.description
    });
  };

  const cancelEdit = () => {
    setEditingJobRole(null);
    setUpdateForm({ title: '', description: '' });
  };

  const filteredJobRoles = jobRoles.filter(jobRole =>
    jobRole.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    jobRole.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Job Roles</h1>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            + Add Job Role
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Search job roles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button
              onClick={handleSearch}
              className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              onClick={loadJobRoles}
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

        {/* Job Roles List */}
        {!loading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredJobRoles.map((jobRole) => (
              <div key={jobRole.id} className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">{jobRole.title}</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => startEdit(jobRole)}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteJobRole(jobRole.id)}
                      className="text-red-600 hover:text-red-800 text-sm font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {jobRole.description}
                </p>
                
                <div className="text-xs text-gray-500">
                  <p>Created: {new Date(jobRole.created_at).toLocaleDateString()}</p>
                  <p>Admin ID: {jobRole.created_by}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && filteredJobRoles.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-2">No job roles found</div>
            <p className="text-gray-400">Create your first job role to get started</p>
          </div>
        )}

        {/* Create Job Role Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Create New Job Role</h2>
              </div>
              
              <form onSubmit={handleCreateJobRole} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                      Job Title
                    </label>
                    <input
                      type="text"
                      id="title"
                      required
                      value={createForm.title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="e.g., Senior Software Engineer"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                      Job Description
                    </label>
                    <textarea
                      id="description"
                      required
                      rows={4}
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="Describe the role, requirements, and responsibilities..."
                    />
                  </div>

                  <div>
                    <label htmlFor="created_by" className="block text-sm font-medium text-gray-700">
                      Created By (Admin ID)
                    </label>
                    <input
                      type="text"
                      id="created_by"
                      required
                      value={createForm.created_by}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, created_by: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      placeholder="Admin UUID"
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
                    {loading ? 'Creating...' : 'Create Job Role'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Job Role Modal */}
        {editingJobRole && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900">Edit Job Role</h2>
              </div>
              
              <form onSubmit={handleUpdateJobRole} className="p-6">
                <div className="space-y-4">
                  <div>
                    <label htmlFor="edit-title" className="block text-sm font-medium text-gray-700">
                      Job Title
                    </label>
                    <input
                      type="text"
                      id="edit-title"
                      required
                      value={updateForm.title}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, title: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="edit-description" className="block text-sm font-medium text-gray-700">
                      Job Description
                    </label>
                    <textarea
                      id="edit-description"
                      required
                      rows={4}
                      value={updateForm.description}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, description: e.target.value }))}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {loading ? 'Updating...' : 'Update Job Role'}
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