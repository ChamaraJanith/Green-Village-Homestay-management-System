import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../backend/src/lib/supabase.js';

function Bookings() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchUserAndBookings = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          navigate('/login');
          return;
        }

        setUser(user);

        const { data, error: fetchError } = await supabase
          .from('bookings')
          .select('*')
          .eq('user_email', user.email)
          .order('check_in', { ascending: false });

        if (fetchError) {
          throw fetchError;
        }

        setBookings(data || []);
      } catch (err) {
        console.error('Error fetching bookings:', err);
        setError('Failed to load bookings');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndBookings();
  }, [navigate]);

  // Filter bookings
  const getFilteredBookings = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return bookings.filter(booking => {
      if (filter === 'all') return true;
      
      const checkOut = new Date(booking.check_out);
      checkOut.setHours(0, 0, 0, 0);

      if (filter === 'cancelled') return booking.status === 'cancelled';
      if (filter === 'upcoming') return checkOut >= today && booking.status !== 'cancelled';
      if (filter === 'past') return checkOut < today && booking.status !== 'cancelled';
      
      return true;
    });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'confirmed':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'cancelled':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId);

      if (error) {
        throw error;
      }

      // Refresh bookings list
      setBookings(bookings.map(b => 
        b.id === bookingId ? { ...b, status: 'cancelled' } : b
      ));
      
      alert('Booking cancelled successfully');
    } catch (err) {
      console.error('Error cancelling booking:', err);
      alert('Failed to cancel booking');
    }
  };

  const filteredBookings = getFilteredBookings();

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-LK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white pt-32 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-300">Loading your bookings...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-32 pb-12">
      <div className="fixed inset-0 w-full h-full -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-emerald-950/20 to-slate-950"></div>
        <div className="absolute top-20 left-10 w-80 h-80 bg-emerald-500/15 rounded-full mix-blend-screen filter blur-3xl animate-blob"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-cyan-500/10 rounded-full mix-blend-screen filter blur-3xl" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-12">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">My Bookings</h1>
              <p className="text-slate-300">Manage your reservations</p>
            </div>
            <button
              onClick={() => navigate('/rooms')}
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
            >
              New Booking
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 mb-6 text-red-300">
            {error}
          </div>
        )}

        <div className="flex gap-2 mb-8 flex-wrap">
          {['all', 'upcoming', 'past', 'cancelled'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-semibold capitalize transition-all ${
                filter === f
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {filteredBookings.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-700/50 rounded-2xl p-12 text-center">
            <div className="text-5xl mb-4">📭</div>
            <h3 className="text-xl font-bold text-white mb-2">No bookings found</h3>
            <p className="text-slate-400 mb-6">
              {filter === 'all' 
                ? "You haven't made any bookings yet" 
                : `No ${filter} bookings`}
            </p>
            <button
              onClick={() => navigate('/rooms')}
              className="px-6 py-2 bg-emerald-500 text-white rounded-lg font-semibold hover:bg-emerald-600 transition-all"
            >
              Browse Rooms
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map(booking => (
              <div
                key={booking.id}
                className="bg-slate-900/50 border border-slate-700/50 hover:border-emerald-500/50 rounded-xl p-6 transition-all"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex-1 min-w-64">
                    <div className="flex items-start justify-between mb-4 flex-wrap gap-2">
                      <div>
                        <h3 className="text-xl font-bold text-white mb-1">{booking.room_name}</h3>
                        <p className="text-sm text-slate-400 capitalize mb-3">{booking.room_type} Room</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold border capitalize ${getStatusColor(booking.status)}`}>
                        {booking.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-400">Check-in</p>
                        <p className="text-white font-semibold">{formatDate(booking.check_in)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Check-out</p>
                        <p className="text-white font-semibold">{formatDate(booking.check_out)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Nights</p>
                        <p className="text-white font-semibold">{booking.nights}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Guests</p>
                        <p className="text-white font-semibold">{booking.guests}</p>
                      </div>
                    </div>

                    <div className="mt-4 p-3 bg-slate-800/50 rounded-lg">
                      <p className="text-xs text-slate-400 mb-1">Booking Reference</p>
                      <p className="text-emerald-300 font-mono font-bold">{booking.booking_reference}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between min-w-48">
                    <div className="text-right mb-6">
                      <p className="text-slate-400 text-sm mb-4">Total Amount</p>
                      <p className="text-2xl font-bold text-emerald-300">
                        {formatCurrency(booking.total_amount || (booking.subtotal + booking.taxes))}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">
                        {formatCurrency(booking.subtotal || 0)} + {formatCurrency(booking.taxes || 0)} tax
                      </p>
                    </div>

                    <div className="flex gap-2 flex-wrap justify-end">
                      <button
                        onClick={() => window.print()}
                        className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold transition-all text-sm"
                      >
                        Print
                      </button>
                      {booking.status === 'confirmed' && (
                        <button
                          onClick={() => handleCancelBooking(booking.id)}
                          className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg font-semibold transition-all text-sm border border-red-500/30"
                        >
                          Cancel Booking
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {booking.special_requests && (
                  <div className="mt-4 pt-4 border-t border-slate-700/50">
                    <p className="text-xs text-slate-400 mb-1">Special Requests</p>
                    <p className="text-slate-300">{booking.special_requests}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Bookings;