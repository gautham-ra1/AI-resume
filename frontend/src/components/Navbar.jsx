function Navbar({ user, onLogout }) {
  return (
    <header className="top-header">
      <div>
        <h2>AI Resume Builder</h2>
        <p>
          Welcome, <strong>{user.name}</strong>
          <span className={`role-badge role-${user.role}`}>
            {user.role === "admin" ? "Admin" : "Student"}
          </span>
        </p>
      </div>

      <button type="button" className="logout-btn" onClick={onLogout}>
        Logout
      </button>
    </header>
  );
}

export default Navbar;
