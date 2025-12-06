import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../backend/src/lib/supabase.js';

// Format currency
const formatCurrency = (amount) => {
  if (!amount) return 'LKR 0';
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

// Format date
const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Get days until check-in
const getDaysUntilCheckIn = (checkInDate) => {
  if (!checkInDate) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkIn = new Date(checkInDate);
  checkIn.setHours(0, 0, 0, 0);
  const diffTime = checkIn - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Check if booking is upcoming
const isUpcomingBooking = (booking) => {
  const daysUntilCheckIn = getDaysUntilCheckIn(booking.check_in);
  return daysUntilCheckIn > 0 && booking.status === 'confirmed';
};

// Check if booking is past
const isPastBooking = (booking) => {
  const daysUntilCheckIn = getDaysUntilCheckIn(booking.check_in);
  return daysUntilCheckIn < -(booking.nights || 0) && booking.status !== 'cancelled';
};

// Get status badge color
const getStatusColor = (status) => {
  if (!status) return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  switch (status.toLowerCase()) {
    case 'confirmed':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    case 'pending':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'cancelled':
      return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'completed':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    default:
      return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
};

// Main Bookings Component
function Bookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Filter states
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    upcoming: 0,
    past: 0,
    cancelled: 0,
    confirmed: 0
  });

  // ✅ FIX: Check authentication - Allow regular users, no admin check
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedUser = localStorage.getItem('user');
        
        if (!storedUser) {
          // No authenticated user - redirect to login
          navigate('/login');
          return;
        }

        // Just verify user exists - don't check for admin role
        const user = JSON.parse(storedUser);
        if (!user || !user.id) {
          navigate('/login');
          return;
        }

        // User is authenticated, proceed to load bookings
        setLoading(false);
      } catch (err) {
        console.error('Auth check error:', err);
        navigate('/login');
      }
    };

    checkAuth();
  }, [navigate]);

  // Fetch user bookings
  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError('');

      // Get current user from localStorage
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        navigate('/login');
        return;
      }

      const user = JSON.parse(storedUser);
      const userEmail = user.email;

      console.log('Fetching bookings for user:', userEmail);

      // Query Supabase for user's bookings
      const { data, error: fetchError } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_email', userEmail)
        .order('check_in', { ascending: false });

      if (fetchError) {
        console.error('Error fetching bookings:', fetchError);
        setError('Failed to load bookings. Please try again.');
        setBookings([]);
      } else {
        console.log('Bookings loaded:', data?.length || 0);
        setBookings(data || []);
        setFilteredBookings(data || []);
        calculateStats(data || []);
      }
    } catch (err) {
      console.error('Error in fetchBookings:', err);
      setError('Failed to load bookings. Please try again.');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics
  const calculateStats = (bookingsList) => {
    const stats = {
      total: bookingsList.length,
      upcoming: 0,
      past: 0,
      cancelled: 0,
      confirmed: 0
    };

    bookingsList.forEach((booking) => {
      if (booking.status === 'cancelled') {
        stats.cancelled++;
      } else if (booking.status === 'confirmed') {
        stats.confirmed++;
      }

      const daysUntilCheckIn = getDaysUntilCheckIn(booking.check_in);
      if (daysUntilCheckIn > 0 && booking.status === 'confirmed') {
        stats.upcoming++;
      } else if (daysUntilCheckIn < -(booking.nights || 0)) {
        stats.past++;
      }
    });

    setStats(stats);
  };

  // Apply filters
  const applyFilters = () => {
    let filtered = [...bookings];

    // Apply status filter
    if (activeFilter !== 'all') {
      filtered = filtered.filter((booking) => {
        if (activeFilter === 'upcoming') {
          return booking.status === 'confirmed' && isUpcomingBooking(booking);
        } else if (activeFilter === 'past') {
          return isPastBooking(booking);
        } else if (activeFilter === 'confirmed') {
          return booking.status === 'confirmed';
        } else if (activeFilter === 'cancelled') {
          return booking.status === 'cancelled';
        }
        return booking.status === activeFilter;
      });
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((booking) =>
        booking.booking_reference?.toLowerCase().includes(query) ||
        booking.room_name?.toLowerCase().includes(query) ||
        booking.room_type?.toLowerCase().includes(query)
      );
    }

    setFilteredBookings(filtered);
    calculateStats(filtered);
  };

  // Handle cancel booking
  const handleCancelConfirm = async (bookingId) => {
    try {
      console.log('Cancelling booking ID:', bookingId);

      const { data, error: updateError } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString()
        })
        .eq('id', bookingId)
        .select();

      if (updateError) {
        console.error('Supabase error:', updateError.message);
        setError('Failed to cancel booking: ' + updateError.message);
        return;
      }

      console.log('Booking cancelled:', data);

      // Update local state
      setBookings((prevBookings) =>
        prevBookings.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: 'cancelled' }
            : booking
        )
      );

      setSuccessMessage('Booking cancelled successfully!');
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error('Catch error:', err);
      setError('Failed to cancel booking. Please try again.');
    }
  };

  // Initial load
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      fetchBookings();
    }
  }, []);

  // Apply filters when data changes
  useEffect(() => {
    applyFilters();
  }, [bookings, activeFilter, searchQuery]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300 text-lg">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pt-20">
      {/* Header */}
      <div className="bg-gradient-to-b from-emerald-900/20 to-transparent border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <h1 className="text-4xl md:text-5xl font-bold text-emerald-300 mb-3">
            My Bookings
          </h1>
          <p className="text-lg text-slate-300">
            Manage and track your reservations
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Success Message */}
        {successMessage && (
          <div className="mb-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 p-4">
            <div className="flex items-center gap-3">
              <svg
                className="w-5 h-5 text-emerald-400"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M5 13l4 4L19 7"></path>
              </svg>
              <p className="font-medium text-emerald-300">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-8 rounded-xl bg-red-500/10 border border-red-500/30 p-4">
            <div className="flex items-center gap-3">
              <svg
                className="w-5 h-5 text-red-400"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <p className="font-medium text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: 'Total Bookings', value: stats.total },
            { label: 'Upcoming', value: stats.upcoming },
            { label: 'Confirmed', value: stats.confirmed },
            { label: 'Past Stays', value: stats.past },
            { label: 'Cancelled', value: stats.cancelled }
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-slate-900/60 border-2 border-emerald-500/30 p-5"
            >
              <p className="text-sm text-slate-400 mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-100">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="Search by booking reference, room name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900/60 border-2 border-emerald-500/40 rounded-xl px-12 py-3.5 text-slate-100 text-base focus:outline-none focus:border-emerald-500 transition-all duration-200"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'All Bookings' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'confirmed', label: 'Confirmed' },
              { key: 'past', label: 'Past Stays' },
              { key: 'cancelled', label: 'Cancelled' }
            ].map((filter) => (
              <button
                key={filter.key}
                onClick={() => setActiveFilter(filter.key)}
                className={`px-4 py-2.5 rounded-lg font-medium transition-all duration-200 ${
                  activeFilter === filter.key
                    ? 'bg-emerald-500 text-slate-900 shadow-lg shadow-emerald-500/30'
                    : 'bg-slate-900/60 text-slate-300 hover:text-slate-100 hover:bg-slate-800 border border-slate-700'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-900/60 flex items-center justify-center">
              <svg
                className="w-12 h-12 text-slate-600"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-slate-300 mb-3">No bookings found</h3>
            <p className="text-slate-500 mb-8">
              {searchQuery
                ? 'No bookings matching "' + searchQuery + '"'
                : activeFilter !== 'all'
                ? 'No ' + activeFilter + ' bookings'
                : "You haven't made any bookings yet"}
            </p>
            <button
              onClick={() => navigate('/rooms')}
              className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-900 font-bold rounded-xl text-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-emerald-500/30"
            >
              Book Your First Stay
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400">
                Showing <span className="font-bold text-slate-100">{filteredBookings.length}</span> booking
                {filteredBookings.length !== 1 ? 's' : ''}
              </p>
              <button
                onClick={fetchBookings}
                className="px-4 py-2 text-sm text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-lg border border-emerald-500/30 transition-all duration-200 flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  ></path>
                </svg>
                Refresh
              </button>
            </div>

            {filteredBookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-slate-900/60 backdrop-blur-sm border-2 border-emerald-500/30 rounded-2xl p-6 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Left Section - Booking Info */}
                  <div className="flex-1 space-y-4">
                    {/* Header with Status */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor(booking.status)}`}
                        >
                          {booking.status === 'confirmed' && <span>✓</span>}
                          {booking.status === 'pending' && <span>⧗</span>}
                          {booking.status === 'cancelled' && <span>✕</span>}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-slate-100">
                            {booking.room_name || 'Room'}
                          </h3>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(
                          booking.status
                        )}`}
                      >
                        {booking.status
                          ? booking.status.charAt(0).toUpperCase() + booking.status.slice(1)
                          : 'Unknown'}
                      </span>
                    </div>

                    {/* Booking Dates */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <p className="text-sm text-slate-500">Check-in</p>
                        <p className="font-medium text-slate-100">
                          {formatDate(booking.check_in)}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-slate-500">Check-out</p>
                        <p className="font-medium text-slate-100">
                          {formatDate(booking.check_out)}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-slate-500">Duration</p>
                        <p className="font-medium text-slate-100">
                          {booking.nights || 0} night{(booking.nights || 0) !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Section - Price */}
                  <div className="lg:w-64 space-y-4">
                    <div className="rounded-xl bg-gradient-to-br from-slate-900/80 to-slate-800/80 p-4 border border-emerald-500/20">
                      <p className="text-sm text-slate-400 mb-2">Total Amount</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-emerald-400">
                          {formatCurrency(booking.total_amount)}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      {booking.status === 'confirmed' && getDaysUntilCheckIn(booking.check_in) > 0 && (
                        <button
                          onClick={() => handleCancelConfirm(booking.id)}
                          className="w-full px-4 py-2.5 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg border border-red-500/30 transition-all duration-200"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Bookings;