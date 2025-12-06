import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../backend/src/lib/supabase.js';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

function AdminDashboard() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');

  // Data states
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    totalRooms: 0,
    totalBookings: 0,
    pendingBookings: 0,
    totalRevenue: 0,
  });

  // Chart states
  const [chartData, setChartData] = useState({
    bookingsTrend: [],
    statusDistribution: [],
    roomTypeStats: [],
    revenueByMonth: [],
  });

  // Filter and Search states
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchGuest, setSearchGuest] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Status Update Modal states
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedBookingForStatus, setSelectedBookingForStatus] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');

  // Cancellation Modal states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedBookingToCancel, setSelectedBookingToCancel] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');

  // Form states
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomForm, setRoomForm] = useState({
    name: '',
    type: 'standard',
    capacity: 2,
    price_per_night: 0,
    description: '',
    status: 'available',
  });

  useEffect(() => {
    checkAdminAccess();
  }, []);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate('/login');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError || !profile || profile.role !== 'admin') {
        navigate('/unauthorized');
        return;
      }

      setIsAdmin(true);
      setAdminName(`${profile.first_name} ${profile.last_name}`);
      setAdminEmail(profile.email);
      
      await loadRooms();
      await loadBookings();
      await calculateStats();
    } catch (err) {
      console.error('Admin check error:', err);
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async () => {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRooms(data || []);
    } catch (err) {
      console.error('Error loading rooms:', err);
    }
  };

  const loadBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBookings(data || []);
    } catch (err) {
      console.error('Error loading bookings:', err);
    }
  };

  const calculateStats = async () => {
    try {
      const { count: roomCount } = await supabase
        .from('rooms')
        .select('*', { count: 'exact', head: true });

      const { data: bookingData } = await supabase
        .from('bookings')
        .select('*');

      if (!bookingData) {
        setStats({
          totalRooms: roomCount || 0,
          totalBookings: 0,
          pendingBookings: 0,
          totalRevenue: 0,
        });
        return;
      }

      const pending = bookingData.filter(b => b.status === 'pending').length || 0;
      
      // Revenue only from confirmed + completed (exclude cancelled)
      const revenue = bookingData
        .filter(b => b.status === 'confirmed' || b.status === 'completed')
        .reduce((sum, b) => sum + (b.total_amount || 0), 0) || 0;

      setStats({
        totalRooms: roomCount || 0,
        totalBookings: bookingData.length || 0,
        pendingBookings: pending,
        totalRevenue: revenue,
      });
    } catch (err) {
      console.error('Error calculating stats:', err);
    }
  };

  const calculateChartData = async () => {
    try {
      const { data: bookingData } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: true });

      if (!bookingData) return;

      // 1. BOOKINGS TREND (Last 7 days)
      const today = new Date();
      const last7Days = [];
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const count = bookingData.filter(b => 
          b.created_at.split('T')[0] === dateStr
        ).length;
        
        last7Days.push({
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          bookings: count,
        });
      }

      // 2. STATUS DISTRIBUTION
      const statusCounts = {
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
      };

      bookingData.forEach(b => {
        const status = b.status?.toLowerCase() || 'confirmed';
        if (statusCounts.hasOwnProperty(status)) {
          statusCounts[status]++;
        }
      });

      const statusDistribution = [
        { name: 'Pending', value: statusCounts.pending, fill: '#fbbf24' },
        { name: 'Confirmed', value: statusCounts.confirmed, fill: '#10b981' },
        { name: 'Completed', value: statusCounts.completed, fill: '#3b82f6' },
        { name: 'Cancelled', value: statusCounts.cancelled, fill: '#ef4444' },
      ].filter(item => item.value > 0);

      // 3. ROOM TYPE STATISTICS
      const roomTypeMap = {};
      bookingData.forEach(b => {
        const roomType = b.room_type || 'Unknown';
        if (!roomTypeMap[roomType]) {
          roomTypeMap[roomType] = { type: roomType, bookings: 0, revenue: 0 };
        }
        roomTypeMap[roomType].bookings++;
        roomTypeMap[roomType].revenue += b.total_amount || 0;
      });

      const roomTypeStats = Object.values(roomTypeMap);

      // 4. REVENUE BY MONTH
      const monthlyRevenue = {};
      bookingData.forEach(b => {
        const date = new Date(b.created_at);
        const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        
        if (!monthlyRevenue[monthKey]) {
          monthlyRevenue[monthKey] = { month: monthKey, revenue: 0, bookings: 0 };
        }
        
        if (b.status !== 'cancelled') {
          monthlyRevenue[monthKey].revenue += b.total_amount || 0;
        }
        monthlyRevenue[monthKey].bookings++;
      });

      const revenueByMonth = Object.values(monthlyRevenue).slice(-6);

      setChartData({
        bookingsTrend: last7Days,
        statusDistribution,
        roomTypeStats,
        revenueByMonth,
      });
    } catch (err) {
      console.error('Error calculating chart data:', err);
    }
  };

  useEffect(() => {
    if (bookings.length > 0) {
      calculateChartData();
    }
  }, [bookings]);

  const handleAddRoom = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: roomForm.name,
        type: roomForm.type,
        capacity: roomForm.capacity,
        price_per_night: roomForm.price_per_night,
        description: roomForm.description,
        status: roomForm.status,
      };

      const { error } = await supabase
        .from('rooms')
        .insert([payload]);

      if (error) throw error;
      
      setShowRoomForm(false);
      setRoomForm({
        name: '',
        type: 'standard',
        capacity: 2,
        price_per_night: 0,
        description: '',
        status: 'available',
      });
      await loadRooms();
      await calculateStats();
    } catch (err) {
      console.error('Error creating room:', err);
      alert('Error creating room: ' + err.message);
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      const { error } = await supabase
        .from('rooms')
        .delete()
        .eq('id', roomId);

      if (error) throw error;
      await loadRooms();
      await calculateStats();
    } catch (err) {
      console.error('Error deleting room:', err);
      alert('Error deleting room: ' + err.message);
    }
  };

  const openStatusModal = (booking) => {
    setSelectedBookingForStatus(booking);
    setNewStatus(booking.status);
    setStatusNotes('');
    setShowStatusModal(true);
  };

  const handleConfirmStatusUpdate = async () => {
    if (!selectedBookingForStatus || !newStatus) return;

    try {
      console.log('🔄 Updating booking:', {
        bookingId: selectedBookingForStatus.id,
        newStatus: newStatus,
        currentStatus: selectedBookingForStatus.status
      });
      
      const { error, data } = await supabase
        .from('bookings')
        .update({
          status: newStatus,
        })
        .eq('id', selectedBookingForStatus.id)
        .select();

      console.log('✅ Response:', { error, data });

      if (error) {
        console.error('❌ Error:', error.message);
        alert('Database error: ' + error.message);
        return;
      }

      setShowStatusModal(false);
      setSelectedBookingForStatus(null);
      setNewStatus('');
      setStatusNotes('');
      
      await loadBookings();
      await calculateStats();

      alert(`✅ Status updated to ${newStatus}!`);
    } catch (err) {
      console.error('❌ Error:', err);
      alert('Error: ' + err.message);
    }
  };

  const openCancelModal = (booking) => {
    setSelectedBookingToCancel(booking);
    setCancellationReason('');
    setShowCancelModal(true);
  };

  const handleConfirmCancellation = async () => {
    if (!selectedBookingToCancel) return;

    try {
      const { error } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
        })
        .eq('id', selectedBookingToCancel.id);

      if (error) throw error;

      setShowCancelModal(false);
      setSelectedBookingToCancel(null);
      setCancellationReason('');
      await loadBookings();
      await calculateStats();

      alert('✅ Booking cancelled successfully!');
    } catch (err) {
      console.error('Error cancelling booking:', err);
      alert('Error cancelling booking: ' + err.message);
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('Delete this booking permanently? This cannot be undone.')) return;
    try {
      const { error } = await supabase
        .from('bookings')
        .delete()
        .eq('id', bookingId);

      if (error) throw error;
      await loadBookings();
      await calculateStats();
    } catch (err) {
      console.error('Error deleting booking:', err);
      alert('Error deleting booking: ' + err.message);
    }
  };

  const getFilteredBookings = () => {
    let filtered = bookings;

    if (filterStatus !== 'all') {
      filtered = filtered.filter(b => b.status === filterStatus);
    }

    if (searchGuest.trim()) {
      const query = searchGuest.toLowerCase();
      filtered = filtered.filter(b =>
        b.user_name.toLowerCase().includes(query) ||
        b.user_email.toLowerCase().includes(query)
      );
    }

    if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    } else if (sortBy === 'amount-high') {
      filtered.sort((a, b) => b.total_amount - a.total_amount);
    } else if (sortBy === 'amount-low') {
      filtered.sort((a, b) => a.total_amount - b.total_amount);
    }

    return filtered;
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      localStorage.removeItem('user');
      localStorage.removeItem('isAuthenticated');
      navigate('/login');
    } catch (err) {
      navigate('/login');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-purple-500 rounded-full animate-spin mx-auto mb-6"></div>
          <p className="text-white text-xl font-semibold">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg">Access Denied</p>
          <p className="text-slate-400">Redirecting...</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusColor = (status) => {
    const normalizedStatus = status?.toLowerCase().trim();
    
    switch(normalizedStatus) {
      case 'confirmed':
        return 'bg-emerald-500/20 text-emerald-300';
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-300';
      case 'completed':
        return 'bg-blue-500/20 text-blue-300';
      case 'cancelled':
        return 'bg-red-500/20 text-red-300';
      default:
        return 'bg-slate-500/20 text-slate-300';
    }
  };

  const StatCard = ({ title, value, icon, gradient, trend }) => (
    <div className={`relative overflow-hidden rounded-2xl p-6 backdrop-blur-xl border border-white/10 bg-gradient-to-br ${gradient} group hover:border-white/20 transition-all duration-300`}>
      <div className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 bg-white"></div>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <span className="text-3xl">{icon}</span>
          {trend && <span className="text-emerald-400">📈</span>}
        </div>
        <p className="text-slate-300 text-sm font-medium mb-2">{title}</p>
        <p className="text-3xl font-bold text-white">{value}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-screen w-64 bg-gradient-to-b from-slate-900/95 to-slate-950/95 backdrop-blur-xl border-r border-white/10 z-40 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-purple-500 flex items-center justify-center">
                <span className="text-white font-bold text-lg">🏨</span>
              </div>
              <div>
                <h1 className="text-white font-bold text-lg">Green Village</h1>
                <p className="text-slate-400 text-xs">Admin</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'rooms', label: 'Rooms', icon: '🏨' },
              { id: 'bookings', label: 'Bookings', icon: '📅' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  activeTab === item.id
                    ? 'bg-gradient-to-r from-emerald-500/20 to-purple-500/20 border border-emerald-500/30 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="font-medium">{item.label}</span>
                {activeTab === item.id && <span className="ml-auto">→</span>}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-4">
            <div className="px-4 py-3 bg-white/5 rounded-lg border border-white/10">
              <p className="text-white font-semibold text-sm">{adminName}</p>
              <p className="text-slate-400 text-xs truncate">{adminEmail}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 transition-all duration-200 font-medium"
            >
              🚪 Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-0'}`}>
        <header className="sticky top-0 z-30 backdrop-blur-xl border-b border-white/10 bg-slate-900/50">
          <div className="px-6 py-4 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white text-2xl"
            >
              {sidebarOpen ? '✕' : '☰'}
            </button>
            <h2 className="text-white text-xl font-bold">Hotel Management System</h2>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-purple-500"></div>
          </div>
        </header>

        <main className="p-6 space-y-8">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {adminName}!</h1>
                <p className="text-slate-400">Here's what's happening with your hotel today</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  title="Total Rooms"
                  value={stats.totalRooms}
                  icon="🏨"
                  gradient="from-blue-500/20 via-blue-600/10 to-transparent"
                  trend={true}
                />
                <StatCard
                  title="Total Bookings"
                  value={stats.totalBookings}
                  icon="📅"
                  gradient="from-purple-500/20 via-purple-600/10 to-transparent"
                  trend={true}
                />
                <StatCard
                  title="Pending"
                  value={stats.pendingBookings}
                  icon="⏳"
                  gradient="from-yellow-500/20 via-yellow-600/10 to-transparent"
                />
                <StatCard
                  title="Total Revenue"
                  value={formatCurrency(stats.totalRevenue)}
                  icon="💰"
                  gradient="from-emerald-500/20 via-emerald-600/10 to-transparent"
                  trend={true}
                />
              </div>

              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 overflow-hidden">
                <h3 className="text-xl font-bold text-white mb-6">Recent Bookings</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left py-3 px-4 text-slate-300 font-semibold text-sm">Reference</th>
                        <th className="text-left py-3 px-4 text-slate-300 font-semibold text-sm">Guest</th>
                        <th className="text-left py-3 px-4 text-slate-300 font-semibold text-sm">Dates</th>
                        <th className="text-left py-3 px-4 text-slate-300 font-semibold text-sm">Amount</th>
                        <th className="text-left py-3 px-4 text-slate-300 font-semibold text-sm">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.slice(0, 5).map((booking) => (
                        <tr key={booking.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-4 px-4 text-white text-sm font-mono">{booking.booking_reference}</td>
                          <td className="py-4 px-4 text-white text-sm">{booking.user_name}</td>
                          <td className="py-4 px-4 text-slate-300 text-sm">{formatDate(booking.check_in)} → {formatDate(booking.check_out)}</td>
                          <td className="py-4 px-4 text-emerald-400 font-semibold text-sm">{formatCurrency(booking.total_amount)}</td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(booking.status)}`}>
                              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bookings.length === 0 && (
                    <p className="text-center py-8 text-slate-400">No bookings yet</p>
                  )}
                </div>
              </div>

              {/* CHARTS SECTION */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart 1: Bookings Trend */}
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 overflow-hidden">
                  <h3 className="text-xl font-bold text-white mb-6">📈 Bookings Trend (Last 7 Days)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartData.bookingsTrend}>
                      <defs>
                        <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="date" stroke="rgba(255,255,255,0.6)" />
                      <YAxis stroke="rgba(255,255,255,0.6)" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(15, 23, 42, 0.8)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '8px'
                        }}
                        textStyle={{ color: '#fff' }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="bookings" 
                        stroke="#10b981" 
                        fillOpacity={1} 
                        fill="url(#colorBookings)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Chart 2: Status Distribution */}
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 overflow-hidden">
                  <h3 className="text-xl font-bold text-white mb-6">🎯 Booking Status Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData.statusDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {chartData.statusDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(15, 23, 42, 0.8)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '8px'
                        }}
                        textStyle={{ color: '#fff' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                {/* Chart 3: Revenue by Month */}
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 overflow-hidden lg:col-span-2">
                  <h3 className="text-xl font-bold text-white mb-6">💰 Monthly Revenue Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData.revenueByMonth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="month" stroke="rgba(255,255,255,0.6)" />
                      <YAxis stroke="rgba(255,255,255,0.6)" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(15, 23, 42, 0.8)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '8px'
                        }}
                        textStyle={{ color: '#fff' }}
                        formatter={(value) => `₨${value.toLocaleString()}`}
                      />
                      <Legend wrapperStyle={{ color: '#fff' }} />
                      <Bar dataKey="revenue" fill="#10b981" name="Revenue" />
                      <Bar dataKey="bookings" fill="#3b82f6" name="Bookings" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Chart 4: Room Type Performance */}
                {chartData.roomTypeStats.length > 0 && (
                  <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 overflow-hidden lg:col-span-2">
                    <h3 className="text-xl font-bold text-white mb-6">🏨 Room Type Performance</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData.roomTypeStats}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                        <XAxis dataKey="type" stroke="rgba(255,255,255,0.6)" />
                        <YAxis stroke="rgba(255,255,255,0.6)" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'rgba(15, 23, 42, 0.8)', 
                            border: '1px solid rgba(255,255,255,0.2)',
                            borderRadius: '8px'
                          }}
                          textStyle={{ color: '#fff' }}
                          formatter={(value) => typeof value === 'number' && value > 100 ? `₨${value.toLocaleString()}` : value}
                        />
                        <Legend wrapperStyle={{ color: '#fff' }} />
                        <Bar dataKey="bookings" fill="#8b5cf6" name="Bookings" />
                        <Bar dataKey="revenue" fill="#ec4899" name="Revenue" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ROOMS TAB */}
          {activeTab === 'rooms' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-white">Manage Rooms</h1>
                  <p className="text-slate-400 mt-1">Create, view, and manage your hotel rooms</p>
                </div>
                <button
                  onClick={() => setShowRoomForm(!showRoomForm)}
                  className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-purple-500 hover:from-emerald-600 hover:to-purple-600 text-white rounded-lg font-bold transition-all duration-200 shadow-lg hover:shadow-emerald-500/50"
                >
                  ➕ Add Room
                </button>
              </div>

              {showRoomForm && (
                <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                  <h3 className="text-lg font-bold text-white">Create New Room</h3>
                  <form onSubmit={handleAddRoom} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-white mb-2">Room Name</label>
                        <input
                          type="text"
                          required
                          value={roomForm.name}
                          onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-500 focus:outline-none transition-colors"
                          placeholder="e.g., Deluxe Suite"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-white mb-2">Room Type</label>
                        <select
                          required
                          value={roomForm.type}
                          onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                        >
                          <option value="standard">Standard</option>
                          <option value="deluxe">Deluxe</option>
                          <option value="premium">Premium</option>
                          <option value="suite">Suite</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-white mb-2">Capacity</label>
                        <input
                          type="number"
                          required
                          min="1"
                          value={roomForm.capacity}
                          onChange={(e) => setRoomForm({ ...roomForm, capacity: parseInt(e.target.value) })}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-white mb-2">Price Per Night</label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={roomForm.price_per_night}
                          onChange={(e) => setRoomForm({ ...roomForm, price_per_night: parseFloat(e.target.value) })}
                          className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-white mb-2">Description</label>
                      <textarea
                        value={roomForm.description}
                        onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-500 focus:outline-none transition-colors"
                        rows="4"
                        placeholder="Room description..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-white mb-2">Status</label>
                      <select
                        required
                        value={roomForm.status}
                        onChange={(e) => setRoomForm({ ...roomForm, status: e.target.value })}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:border-emerald-500 focus:outline-none transition-colors"
                      >
                        <option value="available">Available</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                    </div>
                    <div className="flex gap-4 pt-4">
                      <button
                        type="submit"
                        className="flex-1 bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white px-6 py-3 rounded-lg font-bold transition-all duration-200"
                      >
                        ✓ Create Room
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRoomForm(false)}
                        className="flex-1 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg font-bold transition-all duration-200"
                      >
                        ✕ Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.map((room) => (
                  <div key={room.id} className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-emerald-500/50 transition-all duration-300 group">
                    <div className="h-40 bg-gradient-to-br from-emerald-500/20 to-purple-500/20 flex items-center justify-center relative overflow-hidden">
                      <div className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity bg-gradient-to-br from-emerald-500 to-purple-500"></div>
                      <span className="text-6xl relative z-10">🏨</span>
                    </div>
                    <div className="p-6 space-y-4">
                      <div>
                        <h3 className="text-lg font-bold text-white">{room.name}</h3>
                        <p className="text-slate-400 text-sm capitalize">{room.type} • {room.capacity} guests</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl font-bold text-emerald-400">{formatCurrency(room.price_per_night)}</p>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          room.status === 'available' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                        }`}>
                          {room.status === 'available' ? '✓ Available' : '✕ Unavailable'}
                        </span>
                      </div>
                      <div className="flex gap-3 pt-4">
                        <button className="flex-1 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-lg transition-colors font-semibold">
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDeleteRoom(room.id)}
                          className="flex-1 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors font-semibold"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {rooms.length === 0 && (
                <div className="text-center py-16">
                  <p className="text-slate-400 text-lg mb-4">No rooms yet</p>
                  <button
                    onClick={() => setShowRoomForm(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-purple-500 text-white rounded-lg font-bold hover:shadow-lg hover:shadow-emerald-500/50 transition-all"
                  >
                    ➕ Create First Room
                  </button>
                </div>
              )}
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === 'bookings' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-white">Manage Bookings</h1>
                <p className="text-slate-400 mt-1">View and manage all hotel bookings</p>
              </div>

              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">🔍 Search Guest</label>
                    <input
                      type="text"
                      placeholder="Guest name or email..."
                      value={searchGuest}
                      onChange={(e) => setSearchGuest(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white placeholder-slate-400 focus:border-emerald-500 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">📊 Filter by Status</label>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-emerald-500 focus:outline-none transition-colors appearance-none cursor-pointer"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23ffffff' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 8px center',
                        paddingRight: '28px',
                      }}
                    >
                      <option value="all">All Bookings</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-white mb-2">↕️ Sort By</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-emerald-500 focus:outline-none transition-colors appearance-none cursor-pointer"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23ffffff' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 8px center',
                        paddingRight: '28px',
                      }}
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="amount-high">Highest Amount</option>
                      <option value="amount-low">Lowest Amount</option>
                    </select>
                  </div>
                </div>

                <div className="text-sm text-slate-400">
                  Showing <span className="text-emerald-400 font-semibold">{getFilteredBookings().length}</span> of <span className="text-emerald-400 font-semibold">{bookings.length}</span> bookings
                </div>
              </div>

              <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/5">
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Reference</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Guest</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Email</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Check-in</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Check-out</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Amount</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Status</th>
                        <th className="text-left py-4 px-6 text-slate-300 font-semibold text-sm">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredBookings().map((booking) => (
                        <tr key={booking.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                          <td className="py-4 px-6 text-white font-mono text-sm">{booking.booking_reference}</td>
                          <td className="py-4 px-6 text-white text-sm font-medium">{booking.user_name}</td>
                          <td className="py-4 px-6 text-slate-300 text-sm">{booking.user_email}</td>
                          <td className="py-4 px-6 text-slate-300 text-sm">{formatDate(booking.check_in)}</td>
                          <td className="py-4 px-6 text-slate-300 text-sm">{formatDate(booking.check_out)}</td>
                          <td className="py-4 px-6 text-emerald-400 font-bold text-sm">{formatCurrency(booking.total_amount)}</td>
                          <td className="py-4 px-6">
                            <button
                              onClick={() => openStatusModal(booking)}
                              className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer hover:opacity-80 transition-opacity ${getStatusColor(booking.status)}`}
                            >
                              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                            </button>
                          </td>
                          <td className="py-4 px-6 flex gap-2">
                            {booking.status !== 'cancelled' && booking.status !== 'completed' && (
                              <button
                                onClick={() => openCancelModal(booking)}
                                className="p-2 hover:bg-orange-500/20 text-orange-400 rounded transition-colors text-lg"
                                title="Cancel this booking"
                              >
                                ⚠️
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteBooking(booking.id)}
                              className="p-2 hover:bg-red-500/20 text-red-400 rounded transition-colors text-lg"
                              title="Delete permanently"
                            >
                              🗑️
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {getFilteredBookings().length === 0 && (
                  <div className="text-center py-16">
                    <p className="text-slate-400">
                      {bookings.length === 0 ? 'No bookings yet' : 'No bookings match your filters'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Status Update Modal */}
      {showStatusModal && selectedBookingForStatus && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                📋 Update Booking Status
              </h3>
              <p className="text-slate-400 text-sm mt-2">
                Reference: <span className="font-mono text-emerald-400">{selectedBookingForStatus.booking_reference}</span>
              </p>
              <p className="text-slate-400 text-sm">
                Guest: <span className="text-white font-medium">{selectedBookingForStatus.user_name}</span>
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Current Status:</span>
                <span className={`font-bold px-2 py-1 rounded ${getStatusColor(selectedBookingForStatus.status)}`}>
                  {selectedBookingForStatus.status.charAt(0).toUpperCase() + selectedBookingForStatus.status.slice(1)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Check-in:</span>
                <span className="text-white font-medium">{formatDate(selectedBookingForStatus.check_in)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Check-out:</span>
                <span className="text-white font-medium">{formatDate(selectedBookingForStatus.check_out)}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-white mb-2">New Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-2 text-white focus:border-emerald-500 focus:outline-none transition-colors appearance-none cursor-pointer"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23ffffff' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 8px center',
                  paddingRight: '28px',
                }}
              >
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-white mb-2">Notes (Optional)</label>
              <textarea
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                placeholder="Add any notes about this status change..."
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-500 focus:outline-none transition-colors text-sm"
                rows="3"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setShowStatusModal(false)}
                className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all"
              >
                ✕ Cancel
              </button>
              <button
                onClick={handleConfirmStatusUpdate}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white rounded-lg font-semibold transition-all"
              >
                ✓ Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancellation Modal */}
      {showCancelModal && selectedBookingToCancel && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-white/10 rounded-2xl max-w-md w-full p-6 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                ⚠️ Cancel Booking
              </h3>
              <p className="text-slate-400 text-sm mt-2">
                Reference: <span className="font-mono text-emerald-400">{selectedBookingToCancel.booking_reference}</span>
              </p>
              <p className="text-slate-400 text-sm">
                Guest: <span className="text-white font-medium">{selectedBookingToCancel.user_name}</span>
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Check-in:</span>
                <span className="text-white font-medium">{formatDate(selectedBookingToCancel.check_in)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Check-out:</span>
                <span className="text-white font-medium">{formatDate(selectedBookingToCancel.check_out)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount:</span>
                <span className="text-emerald-400 font-bold">{formatCurrency(selectedBookingToCancel.total_amount)}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-white mb-2">Cancellation Reason</label>
              <textarea
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder="Enter reason for cancellation (optional)..."
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:border-orange-500 focus:outline-none transition-colors text-sm"
                rows="3"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all"
              >
                ✕ Keep Booking
              </button>
              <button
                onClick={handleConfirmCancellation}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-lg font-semibold transition-all"
              >
                ✓ Confirm Cancel
              </button>
            </div>

            <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3">
              <p className="text-orange-300 text-xs">
                ⚠️ This action will mark the booking as cancelled. The guest will be notified.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;