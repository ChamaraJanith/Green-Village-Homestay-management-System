// src/App.jsx - FULLY FIXED with user state management
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Home from './pages/Home';
import Room from './pages/Room';
import BookingForm from './pages/BookingForm';
import BookingConfirmation from './pages/BookingConfirmation';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import UserMenu from './components/UserMenu';
import Bookings from './pages/Bookings';
import RoomImageUploader from './components/RoomImageUploader';
import Unauthorized from './pages/Unauthorized';
// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = localStorage.getItem("isAuthenticated");
  const user = localStorage.getItem("user");

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" />;
  }

  try {
    const userData = JSON.parse(user);
    if (userData.role !== "admin") {
      return <Navigate to="/" />;
    }
  } catch (err) {
    return <Navigate to="/login" />;
  }

  return children;
};

function App() {
  // ✅ FIX: User state management
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on component mount
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        console.log("✅ User loaded in App.jsx:", userData);
      } catch (err) {
        console.error("❌ Error parsing user:", err);
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  // Listen for storage changes (login/logout from other tabs)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === "user") {
        if (e.newValue) {
          try {
            setUser(JSON.parse(e.newValue));
            console.log("✅ User updated from storage:", JSON.parse(e.newValue));
          } catch (err) {
            setUser(null);
          }
        } else {
          setUser(null);
          console.log("✅ User logged out");
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-slate-900">
        {/* Navigation - Pass user to UserMenu */}
        <UserMenu user={user} />

        {/* Routes - Pass user to all components */}
        <Routes>
          {/* Public Routes - ✅ All pass user prop */}
          <Route path="/" element={<Home user={user} />} />
          <Route path="/rooms" element={<Room user={user} />} />
          <Route path="/booking" element={<BookingForm user={user} />} />
          <Route path="/booking-confirmation" element={<BookingConfirmation user={user} />} />
          <Route path="/bookings" element={<Bookings user={user} />} />
          <Route path="/upload-images" element={<RoomImageUploader user={user} />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          

          {/* Auth Routes - no user needed */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected User Routes - ✅ Pass user */}
          <Route path="/profile" element={<Profile user={user} />} />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard user={user} />
              </ProtectedRoute>
            }
          />

          {/* Fallback Route - 404 Page */}
          <Route
            path="*"
            element={
              <div className="text-white text-center py-20">
                <h1 className="text-3xl font-bold mb-4">404 - Page Not Found</h1>
                <p className="text-slate-400">The page you're looking for doesn't exist.</p>
              </div>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;