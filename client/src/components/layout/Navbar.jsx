// src/components/layout/Navbar.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link to="/" className="nav-logo">
          DRIVEX
        </Link>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          {user && <Link to="/dashboard">My Bookings</Link>}
          {user?.role === 'admin' && <Link to="/admin">Admin</Link>}
          <Link to="/admin/payment-settings" className="admin-menu-item">
            ตั้งค่าการชำระเงิน
          </Link>
        </nav>
        <div className="nav-auth">
          {user ? (
            <>
              <span className="nav-user">Hi, {user.fullName || user.email}</span>
              <button className="btn btn-outline" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
