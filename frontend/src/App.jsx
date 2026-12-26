import { useCallback, useEffect, useState } from "react";
import { setUnauthorizedHandler } from "./api/client";
import {
  clearAuth,
  getStoredToken,
  getStoredUser,
  saveAuth
} from "./utils/storage";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import StudentDashboard from "./pages/StudentDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function App() {
  const [page, setPage] = useState("home");
  const [role, setRole] = useState("user");
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [authNotice, setAuthNotice] = useState(null);

  const handleLogout = useCallback((reason = null) => {
    clearAuth();
    setToken("");
    setUser(null);
    setAuthNotice(reason ? { type: "error", text: reason } : null);
    setPage(reason ? "login" : "home");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => handleLogout(msg));
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  const handleAuthSuccess = (nextToken, nextUser, successMessage) => {
    saveAuth(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setAuthNotice({ type: "success", text: successMessage });
    setPage("dashboard");
  };

  if (token && user) {
    return (
      <div className="app-container">
        <Navbar user={user} onLogout={() => handleLogout(null)} />
        <main className="dashboard">
          {user.role === "admin" ? (
            <AdminDashboard initialNotice={authNotice} />
          ) : (
            <StudentDashboard initialNotice={authNotice} />
          )}
        </main>
      </div>
    );
  }

  if (page === "login") {
    return (
      <LoginPage
        role={role}
        initialNotice={authNotice}
        onAuthSuccess={handleAuthSuccess}
        onGoRegister={() => {
          setAuthNotice(null);
          setPage("register");
        }}
        onBack={() => {
          setAuthNotice(null);
          setPage("home");
        }}
      />
    );
  }

  if (page === "register") {
    return (
      <RegisterPage
        onAuthSuccess={handleAuthSuccess}
        onGoLogin={() => {
          setAuthNotice(null);
          setPage("login");
        }}
        onBack={() => {
          setAuthNotice(null);
          setPage("home");
        }}
      />
    );
  }

  return (
    <HomePage
      onSelectRole={(selectedRole) => {
        setRole(selectedRole);
        setAuthNotice(null);
        setPage("login");
      }}
    />
  );
}

export default App;
