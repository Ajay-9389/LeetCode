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

function AdminDelete() {
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchProblems = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await axiosClient.get('/problem/getAllProblem');
        setProblems(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.response?.data?.message || err.response?.data || 'Failed to fetch problems');
        setProblems([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProblems();
  }, []);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    setDeletingId(id);
    setError(null);
    setSuccess(null);
    try {
      await axiosClient.delete(`/problem/delete/${id}`);
      setProblems((prev) => prev.filter((problem) => problem._id !== id));
      setSuccess(`Deleted "${title}" successfully.`);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to delete problem');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProblems = problems.filter((problem) =>
    problem.title?.toLowerCase().includes(search.toLowerCase())
  );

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
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h1 className="text-3xl font-bold">Delete Problem</h1>
          <input
            type="text"
            placeholder="Search problem..."
            className="input input-bordered w-full sm:w-72"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && (
          <div className="alert alert-error mb-6">
            <span>{typeof error === 'string' ? error : 'Something went wrong'}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success mb-6">
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : filteredProblems.length === 0 ? (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body items-center text-center text-base-content/70">
              <p>No problems found.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto bg-base-100 rounded-box shadow-xl">
            <table className="table w-full">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Title</th>
                  <th>Difficulty</th>
                  <th>Tag</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredProblems.map((problem, index) => (
                  <tr key={problem._id}>
                    <th>{index + 1}</th>
                    <td className="font-medium">{problem.title}</td>
                    <td>
                      <span className={`badge ${getDifficultyBadgeColor(problem.difficulty)}`}>
                        {problem.difficulty}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-info">{problem.tags}</span>
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => handleDelete(problem._id, problem.title)}
                        className="btn btn-sm btn-error"
                        disabled={deletingId === problem._id}
                      >
                        {deletingId === problem._id ? 'Deleting...' : 'Delete'}
                      </button>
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
}

export default AdminDelete;
