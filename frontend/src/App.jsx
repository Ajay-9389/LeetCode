import { Routes, Route, Navigate } from "react-router";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Homepage from "./pages/HomePage";
import { useDispatch, useSelector } from 'react-redux';
import { checkAuth } from "./authSlice";
import { useEffect } from "react";
import Admin from "./pages/Admin";
import AdminPanel from "./pages/AdminPanel";
import AdminUpdate from "./pages/AdminUpdate";
import AdminUpdateForm from "./pages/AdminUpdateForm";
import AdminDelete from "./pages/AdminDelete";
import AdminVideo from "./pages/AdminVideo";
import AdminUpload from "./pages/AdminUpload";
import ProblemPage from "./pages/ProblemPage";

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);

  // check initial authentication
  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/" element={isAuthenticated ? <Homepage /> : <Navigate to="/signup" />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
        <Route path="/signup" element={isAuthenticated ? <Navigate to="/" /> : <Signup />} />
        <Route
          path="/problem/:problemId"
          element={isAuthenticated ? <ProblemPage /> : <Navigate to="/login" />}
        />
        <Route
          path="/admin"
          element={isAuthenticated && user?.role === 'admin' ? <Admin /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/create"
          element={isAuthenticated && user?.role === 'admin' ? <AdminPanel /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/update"
          element={isAuthenticated && user?.role === 'admin' ? <AdminUpdate /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/update/:id"
          element={isAuthenticated && user?.role === 'admin' ? <AdminUpdateForm /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/delete"
          element={isAuthenticated && user?.role === 'admin' ? <AdminDelete /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/video"
          element={isAuthenticated && user?.role === 'admin' ? <AdminVideo /> : <Navigate to="/" />}
        />
        <Route
          path="/admin/upload/:problemId"
          element={isAuthenticated && user?.role === 'admin' ? <AdminUpload /> : <Navigate to="/" />}
        />
      </Routes>
    </>
  );
}

export default App;
