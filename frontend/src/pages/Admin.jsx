import { NavLink } from 'react-router';

const adminOptions = [
  {
    id: 'create',
    title: 'Create Problem',
    description: 'Add a new coding problem with test cases, starter code, and reference solutions.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
    ),
    color: 'btn-success',
    bgColor: 'bg-success/10 text-success',
    route: '/admin/create',
    buttonText: 'Create Problem'
  },
  {
    id: 'update',
    title: 'Update Problem',
    description: 'Edit existing problems, descriptions, difficulty, tags, test cases, and code templates.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
    color: 'btn-warning',
    bgColor: 'bg-warning/10 text-warning',
    route: '/admin/update',
    buttonText: 'Update Problem'
  },
  {
    id: 'delete',
    title: 'Delete Problem',
    description: 'Remove unwanted or outdated problems from the platform permanently.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    ),
    color: 'btn-error',
    bgColor: 'bg-error/10 text-error',
    route: '/admin/delete',
    buttonText: 'Delete Problem'
  },
  {
    id: 'video',
    title: 'Video Problem',
    description: 'Upload and delete editorial solution videos for coding problems.',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
    color: 'btn-info',
    bgColor: 'bg-info/10 text-info',
    route: '/admin/video',
    buttonText: 'Manage Videos'
  }
];

function Admin() {
  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg px-4">
        <div className="flex-1">
          <NavLink to="/" className="btn btn-ghost text-xl">LeetCode</NavLink>
        </div>
        <div className="flex-none">
          <NavLink to="/" className="btn btn-ghost btn-sm">Back to Home</NavLink>
        </div>
      </div>

      <div className="container mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3">Admin Panel</h1>
          <p className="text-base-content/70 text-lg">
            Manage problems and solution videos on your platform
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {adminOptions.map((option) => (
            <div
              key={option.id}
              className="card bg-base-100 shadow-xl hover:shadow-2xl transition-all duration-200"
            >
              <div className="card-body items-center text-center p-8">
                <div className={`p-4 rounded-full mb-4 ${option.bgColor}`}>
                  {option.icon}
                </div>
                <h2 className="card-title text-xl mb-2">{option.title}</h2>
                <p className="text-base-content/70 mb-6">{option.description}</p>
                <div className="card-actions w-full">
                  <NavLink to={option.route} className={`btn ${option.color} w-full`}>
                    {option.buttonText}
                  </NavLink>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Admin;
