import { useState, useEffect } from 'react';
import { supabase } from '../../../../backend/src/lib/supabase.js';

function BookingsManagement() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('check_in');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);

  // Fetch all bookings
  useEffect(() => {
    fetchBookings();
  }, []);

  // Filter and sort bookings
  useEffect(() => {
    let filtered = [...bookings];

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(b => b.status === filterStatus);
    }

    // Search
    if (searchTerm) {
      filtered = filtered.filter(b => 
        b.booking_reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.user_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.room_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.user_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Sort
    filtered.sort((a, b) => {
      switch(sortBy) {
        case 'check_in':
          return new Date(a.check_in) - new Date(b.check_in);
        case 'check_out':
          return new Date(a.check_out) - new Date(b.check_out);
        case 'total_amount':
          return (b.total_amount || 0) - (a.total_amount || 0);
        case 'recent':
          return new Date(b.created_at) - new Date(a.created_at);
        default:
          return 0;
      }
    });

    setFilteredBookings(filtered);
  }, [bookings, searchTerm, filterStatus, sortBy]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('bookings')
        .select('*')
        .order('check_in', { ascending: false });

      if (fetchError) throw fetchError;
      setBookings(data || []);
      setError('');
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', bookingId);

      if (error) throw error;

      setBookings(bookings.map(b => 
        b.id === bookingId ? { ...b, status: newStatus } : b
      ));
      
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking({ ...selectedBooking, status: newStatus });
      }
      
      setError('');
    } catch (err) {
      console.error('Error updating booking:', err);
      setError('Failed to update booking');
    }
  };

  const deleteBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to delete this booking?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId);

      if (error) throw error;

      setBookings(bookings.filter(b => b.id !== bookingId));
      setShowModal(false);
      setSelectedBooking(null);
      setError('');
    } catch (err) {
      console.error('Error deleting booking:', err);
      setError('Failed to delete booking');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-LK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'LKR 0';
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
    }).format(amount);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Bookings Management</h2>
          <p className="text-slate-400 mt-1">Total: {bookings.length} bookings</p>
        </div>
        <button
          onClick={fetchBookings}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-all"
        >
          ↻ Refresh
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 text-red-300">
          {error}
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <input
            type="text"
            placeholder="Search by ref, email, room, or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500"
          />

          {/* Filter Status */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Status</option>
            <option value="confirmed">Confirmed</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="check_in">Sort: Check-in</option>
            <option value="check_out">Sort: Check-out</option>
            <option value="total_amount">Sort: Amount</option>
            <option value="recent">Sort: Recent</option>
          </select>

          {/* Clear Filters */}
          <button
            onClick={() => {
              setSearchTerm('');
              setFilterStatus('all');
              setSortBy('check_in');
            }}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-semibold transition-all"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-slate-900/50 border border-slate-700/50 rounded-xl overflow-hidden">
        {filteredBookings.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-4">📭</div>
            <h3 className="text-lg font-bold text-white mb-2">No bookings found</h3>
            <p className="text-slate-400">Try adjusting your filters or search terms</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-800/50 border-b border-slate-700/50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Reference</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Guest</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Room</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Dates</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Amount</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {filteredBookings.map(booking => (
                  <tr key={booking.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 text-sm text-emerald-300 font-mono font-bold">
                      {booking.booking_reference}
                    </td>
                    <td className="px-6 py-4 text-sm text-white">
                      <div>{booking.user_name || 'N/A'}</div>
                      <div className="text-xs text-slate-400">{booking.user_email}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">
                      {booking.room_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      <div>{formatDate(booking.check_in)}</div>
                      <div className="text-xs text-slate-400">to {formatDate(booking.check_out)}</div>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-emerald-300">
                      {formatCurrency(booking.total_amount || (booking.subtotal + booking.taxes))}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${getStatusColor(booking.status)}`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm space-x-2">
                      <button
                        onClick={() => {
                          setSelectedBooking(booking);
                          setShowModal(true);
                        }}
                        className="px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded text-xs font-semibold transition-all border border-blue-500/30"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal - Booking Details */}
      {showModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-96 overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-slate-800/50 border-b border-slate-700 px-6 py-4 flex items-center justify-between sticky top-0">
              <h3 className="text-xl font-bold text-white">Booking Details</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white text-2xl"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Reference & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Booking Reference</label>
                  <p className="text-emerald-300 font-mono font-bold">{selectedBooking.booking_reference}</p>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status</label>
                  <select
                    value={selectedBooking.status}
                    onChange={(e) => updateBookingStatus(selectedBooking.id, e.target.value)}
                    className={`px-3 py-1 rounded text-sm font-semibold border capitalize cursor-pointer ${getStatusColor(selectedBooking.status)}`}
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Guest Info */}
              <div className="border-t border-slate-700 pt-4">
                <h4 className="text-sm font-bold text-white mb-3">Guest Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-slate-400">Name</label>
                    <p className="text-white font-semibold">{selectedBooking.user_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Email</label>
                    <p className="text-white font-semibold">{selectedBooking.user_email}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Phone</label>
                    <p className="text-white font-semibold">{selectedBooking.user_phone || 'N/A'}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Guests</label>
                    <p className="text-white font-semibold">{selectedBooking.guests}</p>
                  </div>
                </div>
              </div>

              {/* Booking Info */}
              <div className="border-t border-slate-700 pt-4">
                <h4 className="text-sm font-bold text-white mb-3">Booking Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-slate-400">Room</label>
                    <p className="text-white font-semibold">{selectedBooking.room_name}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Type</label>
                    <p className="text-white font-semibold capitalize">{selectedBooking.room_type}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Check-in</label>
                    <p className="text-white font-semibold">{formatDate(selectedBooking.check_in)}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Check-out</label>
                    <p className="text-white font-semibold">{formatDate(selectedBooking.check_out)}</p>
                  </div>
                  <div>
                    <label className="text-slate-400">Nights</label>
                    <p className="text-white font-semibold">{selectedBooking.nights}</p>
                  </div>
                </div>
              </div>

              {/* Pricing */}
              <div className="border-t border-slate-700 pt-4">
                <h4 className="text-sm font-bold text-white mb-3">Pricing</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Subtotal</span>
                    <span className="text-white font-semibold">{formatCurrency(selectedBooking.subtotal || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Taxes</span>
                    <span className="text-white font-semibold">{formatCurrency(selectedBooking.taxes || 0)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-700 pt-2 mt-2">
                    <span className="text-white font-semibold">Total</span>
                    <span className="text-emerald-300 font-bold text-lg">{formatCurrency(selectedBooking.total_amount || (selectedBooking.subtotal + selectedBooking.taxes))}</span>
                  </div>
                </div>
              </div>

              {/* Special Requests */}
              {selectedBooking.special_requests && (
                <div className="border-t border-slate-700 pt-4">
                  <h4 className="text-sm font-bold text-white mb-2">Special Requests</h4>
                  <p className="text-slate-300 text-sm bg-slate-800/50 p-3 rounded">{selectedBooking.special_requests}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="border-t border-slate-700 pt-4 flex gap-2">
                <button
                  onClick={() => deleteBooking(selectedBooking.id)}
                  className="flex-1 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg font-semibold transition-all border border-red-500/30"
                >
                  Delete Booking
                </button>
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-semibold transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingsManagement;