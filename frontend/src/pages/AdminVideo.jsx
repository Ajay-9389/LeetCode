import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import axiosClient from '../utils/axiosClient';

const getDifficultyBadgeColor = (difficulty) => {
  switch (difficulty?.toLowerCase()) {
    case 'easy': return 'badge-success';
    case 'medium': return 'badge-warning';
    case 'hard': return 'badge-error';
    default: return 'badge-neutral';
  }
};

const getErrorMessage = (err, fallback) => {
  if (typeof err === 'string') return err;
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.error) return data.error;
  if (data?.message) return data.message;
  return err?.message || fallback;
};

const AdminVideo = () => {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchProblems = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await axiosClient.get('/problem/getAllProblem');
        setProblems(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to fetch problems'));
        setProblems([]);
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProblems();
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete the video for "${title}"?`)) return;

    setDeletingId(id);
    setError(null);
    setSuccess(null);
    try {
      await axiosClient.delete(`/video/delete/${id}`);
      setSuccess(`Video for "${title}" deleted successfully.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete video'));
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg px-4">
        <div className="flex-1">
          <NavLink to="/admin" className="btn btn-ghost text-xl">Admin Panel</NavLink>
        </div>
        <div className="flex-none gap-2">
          <NavLink to="/admin" className="btn btn-ghost btn-sm">Back to Admin</NavLink>
          <NavLink to="/" className="btn btn-ghost btn-sm">Home</NavLink>
        </div>
      </div>

      <div className="container mx-auto p-6 max-w-5xl">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Video Upload and Delete</h1>
        </div>

        {error && (
          <div className="alert alert-error shadow-lg mb-4">
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success shadow-lg mb-4">
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : problems.length === 0 ? (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center text-base-content/70">
              <p>No problems found.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto bg-base-100 rounded-box shadow-xl">
            <table className="table table-zebra w-full">
              <thead>
                <tr>
                  <th className="w-1/12">#</th>
                  <th className="w-4/12">Title</th>
                  <th className="w-2/12">Difficulty</th>
                  <th className="w-2/12">Tags</th>
                  <th className="w-3/12 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {problems.map((problem, index) => (
                  <tr key={problem._id}>
                    <th>{index + 1}</th>
                    <td className="font-medium">{problem.title}</td>
                    <td>
                      <span className={`badge ${getDifficultyBadgeColor(problem.difficulty)}`}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-outline">
                        {problem.tags}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <NavLink
                          to={`/admin/upload/${problem._id}`}
                          className="btn btn-sm btn-primary"
                        >
                          Upload
                        </NavLink>
                        <button
                          onClick={() => handleDelete(problem._id, problem.title)}
                          disabled={deletingId === problem._id}
                          className="btn btn-sm btn-error"
                        >
                          {deletingId === problem._id ? 'Deleting...' : 'Delete Video'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminVideo;
