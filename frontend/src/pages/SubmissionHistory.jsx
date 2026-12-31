import { useState, useEffect } from 'react';
import axiosClient from '../utils/axiosClient';

const SubmissionHistory = ({ problemId, refreshKey = 0 }) => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchSubmissions = async () => {
      if (!problemId) {
        if (!cancelled) {
          setSubmissions([]);
          setError(null);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        const response = await axiosClient.get(`/problem/submittedProblem/${problemId}`);
        if (cancelled) return;
        setSubmissions(Array.isArray(response.data) ? response.data : []);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        const message =
          typeof err.response?.data === 'string'
            ? err.response.data
            : err.response?.data?.message || 'Failed to fetch submission history';
        setError(message);
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSubmissions();
    return () => {
      cancelled = true;
    };
  }, [problemId, refreshKey]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted': return 'badge-success';
      case 'wrong': return 'badge-error';
      case 'error': return 'badge-warning';
      case 'pending': return 'badge-info';
      default: return 'badge-neutral';
    }
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatLanguage = (language) => {
    if (!language) return '-';
    switch (language.toLowerCase()) {
      case 'cpp':
      case 'c++':
        return 'C++';
      case 'javascript':
        return 'JavaScript';
      case 'java':
        return 'Java';
      default:
        return language;
    }
  };

  const formatMemory = (memory) => {
    const value = Number(memory);
    if (memory == null || Number.isNaN(value)) return '0 kB';
    if (value < 1024) return `${value} kB`;
    return `${(value / 1024).toFixed(2)} MB`;
  };

  const formatRuntime = (runtime) => {
    const value = Number(runtime);
    if (runtime == null || Number.isNaN(value)) return '0 sec';
    return `${Number(value.toFixed(3))} sec`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error shadow-lg my-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="w-full py-2">
      <h2 className="text-xl font-bold mb-4 text-center">Submission History</h2>

      {submissions.length === 0 ? (
        <div className="alert alert-info shadow-lg">
          <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>No submissions found for this problem</span>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Language</th>
                  <th>Status</th>
                  <th>Runtime</th>
                  <th>Memory</th>
                  <th>Test Cases</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((sub, index) => (
                  <tr key={sub._id || index}>
                    <td>{index + 1}</td>
                    <td className="font-mono whitespace-nowrap">{formatLanguage(sub.language)}</td>
                    <td>
                      <span className={`badge ${getStatusColor(sub.status)}`}>
                        {formatStatus(sub.status)}
                      </span>
                    </td>
                    <td className="font-mono whitespace-nowrap">{formatRuntime(sub.runtime)}</td>
                    <td className="font-mono whitespace-nowrap">{formatMemory(sub.memory)}</td>
                    <td className="font-mono whitespace-nowrap">{sub.testCasesPassed ?? 0}/{sub.testCasesTotal ?? 0}</td>
                    <td className="whitespace-nowrap">{formatDate(sub.createdAt)}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => setSelectedSubmission(sub)}
                      >
                        Code
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-sm text-base-content/70">
            Showing {submissions.length} submission{submissions.length === 1 ? '' : 's'}
          </p>
        </>
      )}

      {/* Code View Modal */}
      {selectedSubmission && (
        <div
          className="modal modal-open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedSubmission(null);
          }}
        >
          <div className="modal-box w-11/12 max-w-5xl">
            <h3 className="font-bold text-lg mb-4">
              Submission Details: {formatLanguage(selectedSubmission.language)}
            </h3>

            <div className="mb-4">
              <div className="flex flex-wrap gap-2 mb-2">
                <span className={`badge ${getStatusColor(selectedSubmission.status)}`}>
                  {formatStatus(selectedSubmission.status)}
                </span>
                <span className="badge badge-outline">
                  Runtime: {formatRuntime(selectedSubmission.runtime)}
                </span>
                <span className="badge badge-outline">
                  Memory: {formatMemory(selectedSubmission.memory)}
                </span>
                <span className="badge badge-outline">
                  Passed: {selectedSubmission.testCasesPassed ?? 0}/{selectedSubmission.testCasesTotal ?? 0}
                </span>
              </div>

              {selectedSubmission.errorMessage && (
                <div className="alert alert-error mt-2">
                  <span className="whitespace-pre-wrap font-mono text-xs">{selectedSubmission.errorMessage}</span>
                </div>
              )}
            </div>

            <pre className="p-4 bg-gray-900 text-gray-100 rounded overflow-x-auto text-sm">
              <code>{selectedSubmission.code}</code>
            </pre>

            <div className="modal-action">
              <button
                className="btn"
                onClick={() => setSelectedSubmission(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmissionHistory;
