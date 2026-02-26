import { Routes, Route, Navigate, Link } from "react-router-dom";
import useAuth from "./context/AuthContext";

import Auth from "./pages/auth";
import Dashboard from "./pages/Dashboard";
import UploadArt from "./pages/UploadArt";

import CreateProject from "./pages/CreateProject";
import ProjectChat from "./pages/ProjectChat";

import AISuggestions from "./pages/AISuggestions";
import FindCollaborators from "./pages/FindCollaborators";

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/" />;
}

export default function App() {
  const { user } = useAuth();

  const userId = user?.id || user?.user_metadata?.id || null;
  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Anonymous";

  return (
    <div className="flex h-screen">

      {/* Sidebar */}
      {user && (
        <aside className="w-64 bg-gray-900 text-white p-5">
          <h1 className="text-2xl font-bold mb-6">ArtCollab</h1>

          <nav className="flex flex-col space-y-3">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/upload">Upload Art</Link>
            <Link to="/create-project">Create Project</Link>
            <Link to="/chat">Project Chat</Link>
            
            <Link to="/ai">AI Ideas</Link>
            <Link to="/match">Find Collaborators</Link>
          </nav>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 bg-gray-100">
        <Routes>
          {/* Public Auth Route */}
          <Route path="/" element={!user ? <Auth /> : <Navigate to="/dashboard" />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={<ProtectedRoute><Dashboard /></ProtectedRoute>}
          />
          <Route
            path="/upload"
            element={<ProtectedRoute><UploadArt /></ProtectedRoute>}
          />
          
          <Route
            path="/create-project"
            element={<ProtectedRoute><CreateProject /></ProtectedRoute>}
          />
          <Route
  path="/chat"
  element={
    <ProtectedRoute>
      {user ? (
        <ProjectChat
          projectId="demo123"
                    userName={userName}
                    userId={userId}
        />
      ) : (
        <div>Loading...</div>
      )}
    </ProtectedRoute>
  }
/>
          <Route
            path="/ai"
            element={<ProtectedRoute><AISuggestions userId={userId}/></ProtectedRoute>}
          />
          <Route
            path="/match"
            element={<ProtectedRoute>
             
                  <FindCollaborators projectId="123e4567-e89b-12d3-a456-426614174000"
                  />
                
                  <div>Loading...</div>
                 </ProtectedRoute>}
          />

          {/* Catch all → redirect to dashboard if logged in, else auth */}
          <Route
            path="*"
            element={user ? <Navigate to="/dashboard" /> : <Navigate to="/" />}
          />
        </Routes>
      </main>

    </div>
  );
}