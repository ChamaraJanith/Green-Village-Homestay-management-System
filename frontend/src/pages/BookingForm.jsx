// src/pages/BookingForm.jsx - ADVANCED Premium Design
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../../../backend/src/lib/supabase.js';


const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4500/api';

const BookingForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const selectedRoom = location.state?.selectedRoom;

  // State management
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState(null);
  const [scrollY, setScrollY] = useState(0);
  const [activeStep, setActiveStep] = useState(1);
  const [hoveredInput, setHoveredInput] = useState(null);

  const [formData, setFormData] = useState({
    checkIn: '',
    checkOut: '',
    guests: 1,
    fullName: '',
    email: '',
    phone: '',
    specialRequests: '',
  });

  // Parallax effect
  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Get logged-in user
  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          setUser(user);
          setFormData(prev => ({
            ...prev,
            email: user.email || '',
          }));

          const { data: profileData } = await supabase
            .from('users')
            .select('full_name, phone')
            .eq('id', user.id)
            .single();

          if (profileData) {
            setFormData(prev => ({
              ...prev,
              fullName: profileData.full_name || '',
              phone: profileData.phone || '',
            }));
          }
        }
      } catch (err) {
        console.error('Error fetching user:', err);
      }
    };

    fetchUserDetails();
  }, []);

  // Redirect if no room selected
  useEffect(() => {
    if (!selectedRoom) {
      navigate('/rooms');
    }
  }, [selectedRoom, navigate]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    setError('');
  };

  // Calculate nights and total price
  const calculateTotal = () => {
    if (!formData.checkIn || !formData.checkOut) return 0;
    
    const checkIn = new Date(formData.checkIn);
    const checkOut = new Date(formData.checkOut);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    
    if (nights <= 0) return 0;
    
    const subtotal = selectedRoom.price_per_night * nights;
    const taxes = subtotal * 0.18;
    
    return {
      nights: nights,
      subtotal: subtotal,
      taxes: taxes,
      total: subtotal + taxes,
    };
  };

  const totals = calculateTotal();

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (!formData.checkIn || !formData.checkOut) {
        throw new Error('Please select check-in and check-out dates');
      }

      if (!formData.fullName.trim()) {
        throw new Error('Please enter your full name');
      }

      if (!formData.email.trim()) {
        throw new Error('Please enter your email');
      }

      if (!formData.phone.trim()) {
        throw new Error('Please enter your phone number');
      }

      if (totals.nights <= 0) {
        throw new Error('Check-out date must be after check-in date');
      }

      const bookingData = {
        roomId: selectedRoom.id,
        roomName: selectedRoom.name,
        roomType: selectedRoom.type,
        roomPrice: selectedRoom.price_per_night,
        checkIn: formData.checkIn,
        checkOut: formData.checkOut,
        nights: totals.nights,
        guests: parseInt(formData.guests),
        totalPrice: totals.subtotal.toFixed(2),
        totalTaxes: totals.taxes.toFixed(2),
        userEmail: formData.email,
        userName: formData.fullName,
        userPhone: formData.phone,
        specialRequests: formData.specialRequests,
      };

      const response = await fetch(`${API_BASE_URL}/bookings/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create booking');
      }

      setSuccess('Booking created successfully!');
      
setTimeout(() => {
  navigate('/booking-confirmation', {
    state: {
      bookingReference: data.booking.booking_reference,
      roomName: selectedRoom.name,           // ✅ Fixed
      roomType: selectedRoom.type,           // ✅ Fixed
      guests: formData.guests,               // ✅ Fixed
      quantity: 1,
      checkIn: formData.checkIn,             // ✅ Fixed
      checkOut: formData.checkOut,           // ✅ Fixed
      nights: totals.nights,                 // ✅ Fixed
      totalPrice: totals.subtotal,           // ✅ Fixed
      totalTaxes: totals.taxes,              // ✅ Fixed
    }
  });
}, 500);


    } catch (err) {
      console.error('Booking error:', err);
      setError(err.message || 'Failed to create booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!selectedRoom) {
    return null;
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 overflow-hidden">
      {/* Background Layers */}
      <div className="fixed inset-0 w-full h-full">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-emerald-950/20 to-slate-950"></div>
        <div className="absolute top-20 left-10 w-80 h-80 bg-emerald-500/15 rounded-full mix-blend-screen filter blur-3xl animate-blob"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-cyan-500/10 rounded-full mix-blend-screen filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-20 left-1/3 w-80 h-80 bg-emerald-500/10 rounded-full mix-blend-screen filter blur-3xl animate-blob animation-delay-4000"></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.8)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.8)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20"></div>
        <div 
          className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"
          style={{transform: `translateY(${scrollY * 0.5}px)`}}
        ></div>
      </div>

      {/* Content */}
      <div className="relative z-10 min-h-screen py-12 px-4">
        <div className="max-w-6xl mx-auto">
          
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex justify-center mb-6">
              <div className="group relative">
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600 to-cyan-600 rounded-full blur opacity-75 group-hover:opacity-100 transition duration-500 animate-pulse"></div>
                <div className="relative px-6 py-3 bg-slate-900/50 backdrop-blur-sm rounded-full border border-emerald-500/30">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400 font-bold">
                    Complete Your Booking
                  </span>
                </div>
              </div>
            </div>

            <h1 className="text-5xl sm:text-6xl font-black leading-tight mb-4">
              <span className="text-slate-200">Secure Your </span>
              <span className="relative inline-block">
                <span className="absolute inset-0 bg-gradient-to-r from-emerald-400 via-cyan-300 to-emerald-400 text-transparent bg-clip-text blur opacity-75 animate-pulse">
                  Stay
                </span>
                <span className="relative text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-cyan-200 to-emerald-300">
                  Stay
                </span>
              </span>
            </h1>
            
            <p className="text-lg text-slate-300/90 max-w-2xl mx-auto">
              Just a few steps to confirm your reservation at Green Village
            </p>
          </div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Form Section */}
            <div className="lg:col-span-2">
              <div className="group relative">
                {/* Outer Glow */}
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600/50 via-cyan-600/50 to-emerald-600/50 rounded-2xl blur-2xl opacity-40 group-hover:opacity-60 transition duration-500"></div>
                
                {/* Border Glow */}
                <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 via-cyan-500 to-emerald-500 rounded-2xl opacity-30 group-hover:opacity-50 transition duration-500 blur"></div>

                {/* Card */}
                <div className="relative bg-gradient-to-b from-slate-800/60 to-slate-900/60 backdrop-blur-2xl border border-slate-700/50 rounded-2xl p-8 group-hover:border-emerald-500/50 transition-all duration-500">
                  
                  {/* Error Message */}
                  {error && (
                    <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 flex items-center gap-3 animate-pulse">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      {error}
                    </div>
                  )}

                  {/* Success Message */}
                  {success && (
                    <div className="mb-6 p-4 bg-emerald-500/20 border border-emerald-500/50 rounded-lg text-emerald-300 flex items-center gap-3 animate-pulse">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                      {success}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-8">
                    
                    {/* Step 1: Dates */}
                    <div className="space-y-4">
                      <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">1</div>
                        Select Your Dates
                      </h2>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Check-in */}
                        <div className="relative group/input">
                          <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                            <span>📅</span>
                            Check-in Date
                          </label>
                          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                          <input
                            type="date"
                            name="checkIn"
                            value={formData.checkIn}
                            onChange={handleInputChange}
                            onFocus={() => setHoveredInput('checkIn')}
                            onBlur={() => setHoveredInput(null)}
                            min={new Date().toISOString().split('T')[0]}
                            className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                            required
                          />
                        </div>

                        {/* Check-out */}
                        <div className="relative group/input">
                          <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                            <span>📅</span>
                            Check-out Date
                          </label>
                          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                          <input
                            type="date"
                            name="checkOut"
                            value={formData.checkOut}
                            onChange={handleInputChange}
                            onFocus={() => setHoveredInput('checkOut')}
                            onBlur={() => setHoveredInput(null)}
                            min={formData.checkIn || new Date().toISOString().split('T')[0]}
                            className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                            required
                          />
                        </div>
                      </div>

                      {/* Guests */}
                      <div className="relative group/input">
                        <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                          <span>👥</span>
                          Number of Guests
                        </label>
                        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                        <select
                          name="guests"
                          value={formData.guests}
                          onChange={handleInputChange}
                          className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all appearance-none cursor-pointer"
                          style={{
                            backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3e%3cpath fill='none' stroke='%2310b981' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M2 5l6 6 6-6'/%3e%3c/svg%3e")`,
                            backgroundPosition: 'right 0.75rem center',
                            backgroundSize: '16px 16px',
                            backgroundRepeat: 'no-repeat',
                            paddingRight: '2.5rem',
                          }}
                        >
                          {[1, 2, 3, 4, 5, 6].map(num => (
                            <option key={num} value={num}>{num} Guest{num !== 1 ? 's' : ''}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="border-t border-slate-700/50"></div>

                    {/* Step 2: Guest Info */}
                    <div className="space-y-4">
                      <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">2</div>
                        Guest Information
                      </h2>

                      <div className="space-y-4">
                        {/* Full Name */}
                        <div className="relative group/input">
                          <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                            <span>👤</span>
                            Full Name
                          </label>
                          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                          <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                            required
                          />
                        </div>

                        {/* Email */}
                        <div className="relative group/input">
                          <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                            <span>✉️</span>
                            Email Address
                          </label>
                          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                            required
                          />
                        </div>

                        {/* Phone */}
                        <div className="relative group/input">
                          <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center gap-2">
                            <span>📱</span>
                            Phone Number
                          </label>
                          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                          <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-700/50"></div>

                    {/* Step 3: Special Requests */}
                    <div className="space-y-4">
                      <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">3</div>
                        Special Requests (Optional)
                      </h2>

                      <div className="relative group/input">
                        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 rounded-lg blur opacity-0 group-focus-within/input:opacity-100 transition duration-300"></div>
                        <textarea
                          name="specialRequests"
                          value={formData.specialRequests}
                          onChange={handleInputChange}
                          placeholder="Early check-in, late checkout, high floor preference, etc..."
                          rows="4"
                          className="relative w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-700/50"></div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading || !totals.nights}
                      className="group/btn relative w-full overflow-hidden rounded-lg font-bold py-4 text-white transition-all duration-300 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-cyan-500 to-emerald-500"></div>
                      <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000"></div>
                      <span className="relative flex items-center justify-center gap-2">
                        {loading ? (
                          <>
                            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Processing...
                          </>
                        ) : (
                          <>
                            Confirm Booking
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </>
                        )}
                      </span>
                    </button>
                  </form>
                </div>
              </div>
            </div>

            {/* Summary Card */}
            <div className="lg:col-span-1">
              <div className="group relative sticky top-20">
                {/* Glow */}
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600/30 to-cyan-600/30 rounded-2xl blur-2xl opacity-40 group-hover:opacity-60 transition duration-500"></div>
                
                {/* Card */}
                <div className="relative bg-gradient-to-b from-slate-800/60 to-slate-900/60 backdrop-blur-2xl border border-slate-700/50 rounded-2xl p-6 group-hover:border-emerald-500/50 transition-all duration-500">
                  
                  <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                    <span>📋</span>
                    Booking Summary
                  </h2>

                  {/* Room Details */}
                  <div className="mb-6 pb-6 border-b border-slate-700/50">
                    <div className="w-full h-32 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 rounded-lg mb-4 flex items-center justify-center text-5xl">
                      🛏️
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{selectedRoom.name}</h3>
                    <p className="text-sm text-slate-400 mb-2 capitalize">{selectedRoom.type} Room</p>
                    <p className="text-lg font-bold text-emerald-300">
                      {formatCurrency(selectedRoom.price_per_night)}/night
                    </p>
                  </div>

                  {/* Pricing */}
                  {totals.nights > 0 ? (
                    <div className="space-y-4 mb-6 pb-6 border-b border-slate-700/50">
                      <div className="flex justify-between text-slate-300">
                        <span className="font-medium">{totals.nights} night{totals.nights !== 1 ? 's' : ''}</span>
                        <span className="font-semibold text-white">{formatCurrency(totals.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-slate-300">
                        <span className="font-medium">Taxes & Fees (18%)</span>
                        <span className="font-semibold text-white">{formatCurrency(totals.taxes)}</span>
                      </div>
                      <div className="flex justify-between items-center pt-4">
                        <span className="text-lg font-bold text-white">Total</span>
                        <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">
                          {formatCurrency(totals.total)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-slate-400 text-sm mb-6 pb-6 border-b border-slate-700/50 text-center py-8">
                      <p>📅 Select dates to see pricing</p>
                    </div>
                  )}

                  {/* Policies */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <span className="text-emerald-400 text-lg mt-0.5">✓</span>
                      <p className="text-sm text-slate-300">
                        <span className="font-semibold text-white">Free Cancellation</span>
                        <br />
                        within 7 days
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="text-emerald-400 text-lg mt-0.5">✓</span>
                      <p className="text-sm text-slate-300">
                        <span className="font-semibold text-white">No Payment Now</span>
                        <br />
                        Pay at check-in
                      </p>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="text-emerald-400 text-lg mt-0.5">✓</span>
                      <p className="text-sm text-slate-300">
                        <span className="font-semibold text-white">Secure Booking</span>
                        <br />
                        Your data is safe
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Styles */}
      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }

        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }

        html { scroll-behavior: smooth; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: rgba(15, 23, 42, 0.5); }
        ::-webkit-scrollbar-thumb { background: linear-gradient(180deg, #10b981, #06b6d4); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default BookingForm;