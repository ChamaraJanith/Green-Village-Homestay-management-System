// src/pages/Home.jsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import UserMenu from '../components/UserMenu';

// Custom Calendar Component
const Calendar = ({ selectedDate, onDateChange, minDate, maxDate, onClose, buttonRef, position }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date(selectedDate || new Date()));
  const calendarRef = useRef(null);
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      const target = event.target;
      const clickedOutsideCalendar = calendarRef.current && !calendarRef.current.contains(target);
      const clickedOutsideButton = buttonRef && buttonRef.current && !buttonRef.current.contains(target);
      if (clickedOutsideCalendar && clickedOutsideButton) {
        onClose();
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, buttonRef]);
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const daysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };
  
  const firstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };
  
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const isDateSelectable = (day) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day, 12, 0, 0);
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    
    if (minDate) {
      const min = new Date(minDate);
      min.setHours(12, 0, 0, 0);
      if (date < min) return false;
    }
    
    if (maxDate) {
      const max = new Date(maxDate);
      max.setHours(12, 0, 0, 0);
      if (date > max) return false;
    }
    
    if (date < today) return false;
    
    return true;
  };
  
  const handleDateClick = (day) => {
    if (!isDateSelectable(day)) return;
    
    const newDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day, 12, 0, 0);
    const year = newDate.getFullYear();
    const month = String(newDate.getMonth() + 1).padStart(2, '0');
    const dayOfMonth = String(newDate.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${dayOfMonth}`;
    
    onDateChange(formattedDate);
    onClose();
  };
  
  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };
  
  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };
  
  const renderDays = () => {
    const days = [];
    const daysInCurrentMonth = daysInMonth(currentMonth);
    const startDay = firstDayOfMonth(currentMonth);
    
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-10 w-10"></div>);
    }
    
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day, 12, 0, 0);
      const isSelected = selectedDate && formatDate(date) === selectedDate;
      const isToday = formatDate(date) === formatDate(new Date());
      const isSelectable = isDateSelectable(day);
      
      days.push(
        <button
          key={day}
          onClick={() => handleDateClick(day)}
          disabled={!isSelectable}
          className={`h-10 w-10 rounded-lg text-sm transition-all duration-200 ${
            isSelected
              ? 'bg-emerald-500 text-slate-900 font-bold shadow-lg'
              : isToday
              ? 'bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30'
              : isSelectable
              ? 'text-slate-200 hover:bg-slate-700 hover:scale-105'
              : 'text-slate-600 cursor-not-allowed'
          }`}
        >
          {day}
        </button>
      );
    }
    
    return days;
  };
  
  const shouldAppearAbove = position?.shouldAppearAbove || false;
  
  return (
    <div 
      ref={calendarRef} 
      className={`fixed z-[9999] bg-slate-800 border-2 border-emerald-500/50 rounded-xl p-5 shadow-2xl shadow-emerald-500/20 min-w-[280px] ${
        shouldAppearAbove ? 'bottom-full mb-2' : 'top-full mt-2'
      }`}
      style={{
        position: 'fixed',
        top: position?.top || 'auto',
        left: position?.left || 'auto',
        transform: 'translateX(-50%)'
      }}
    >
      <div className={`absolute w-4 h-4 bg-slate-800 border-2 border-emerald-500/50 rotate-45 ${
        shouldAppearAbove ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-2' : 'top-0 left-1/2 -translate-x-1/2 -translate-y-2'
      }`}></div>
      
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={handlePrevMonth}
          className="p-2 rounded-lg hover:bg-slate-700 transition-colors duration-200"
        >
          <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h4 className="text-base font-bold text-slate-100">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h4>
        <button
          onClick={handleNextMonth}
          className="p-2 rounded-lg hover:bg-slate-700 transition-colors duration-200"
        >
          <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      
      <div className="grid grid-cols-7 gap-1 mb-3">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
          <div key={day} className="h-8 text-center text-sm font-bold text-emerald-400">
            {day}
          </div>
        ))}
      </div>
      
      <div className="grid grid-cols-7 gap-1">
        {renderDays()}
      </div>
    </div>
  );
};

// Custom Date Input Component
const DateInput = ({ label, name, value, onChange, minDate, maxDate }) => {
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarPosition, setCalendarPosition] = useState({});
  const wrapperRef = useRef(null);
  
  const handleDateChange = (date) => {
    onChange({ target: { name, value: date } });
    setShowCalendar(false);
  };
  
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return 'Select date';
    
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day, 12, 0, 0);
    
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };
  
  const toggleCalendar = () => {
    if (!showCalendar && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const calendarHeight = 320;
      
      const spaceBelow = viewportHeight - rect.bottom - 20;
      const shouldAppearAbove = spaceBelow < calendarHeight;
      
      const top = shouldAppearAbove 
        ? rect.top - calendarHeight - 10
        : rect.bottom + 10;
      
      setCalendarPosition({
        top: `${top}px`,
        left: `${rect.left + rect.width / 2}px`,
        shouldAppearAbove
      });
    }
    setShowCalendar(!showCalendar);
  };
  
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowCalendar(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  return (
    <div className="relative flex flex-col" ref={wrapperRef}>
      <label className="mb-3 font-semibold text-emerald-200 text-base">{label}</label>
      <div className="relative">
        <button
          type="button"
          onClick={toggleCalendar}
          className="w-full rounded-lg border-2 border-emerald-500/40 bg-slate-900/80 px-4 py-4 text-lg font-medium text-slate-100 hover:bg-slate-800 hover:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 text-left flex items-center justify-between"
        >
          <span className="truncate">{formatDateForDisplay(value)}</span>
          <svg className="w-6 h-6 text-emerald-400 flex-shrink-0 ml-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
        
        {showCalendar && (
          <Calendar
            selectedDate={value}
            onDateChange={handleDateChange}
            minDate={minDate}
            maxDate={maxDate}
            onClose={() => setShowCalendar(false)}
            buttonRef={wrapperRef}
            position={calendarPosition}
          />
        )}
      </div>
    </div>
  );
};

function Home() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [bookingData, setBookingData] = useState({
    checkIn: '',
    checkOut: '',
    guests: '2 guests',
    roomType: 'Standard Room',
  });
  const [formErrors, setFormErrors] = useState({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  const navigate = useNavigate();

  // Check authentication status on component mount
  useEffect(() => {
    const checkAuth = () => {
      const storedUser = localStorage.getItem('user');
      const storedAuth = localStorage.getItem('isAuthenticated');
      
      if (storedAuth === 'true' && storedUser) {
        setIsAuthenticated(true);
        try {
          setUser(JSON.parse(storedUser));
        } catch (error) {
          console.error('Error parsing user data:', error);
          setIsAuthenticated(false);
        }
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
    };

    checkAuth();

    const handleStorageChange = () => {
      checkAuth();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', checkAuth);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', checkAuth);
    };
  }, []);

  const goToRoom = (id) => {
    const bookingDataToPass = {
      checkIn: bookingData.checkIn,
      checkOut: bookingData.checkOut,
      guests: bookingData.guests,
      roomType: bookingData.roomType,
      guestNumber: parseInt(bookingData.guests.split(' ')[0]) || 2
    };
    
    navigate(`/room/${id}`, { 
      state: { 
        bookingData: bookingDataToPass 
      } 
    });
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      const sections = ['home', 'about', 'rooms', 'amenities', 'experiences', 'gallery', 'reviews', 'contact'];
      const scrollPosition = window.scrollY + 100;

      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveSection(section);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleBookingChange = (e) => {
    const { name, value } = e.target;
    setBookingData((prev) => ({ ...prev, [name]: value }));
    
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
    
    if (name === 'checkIn' && value) {
      const checkInDate = new Date(value);
      checkInDate.setHours(12, 0, 0, 0);
      const nextDay = new Date(checkInDate);
      nextDay.setDate(checkInDate.getDate() + 1);
      
      const year = nextDay.getFullYear();
      const month = String(nextDay.getMonth() + 1).padStart(2, '0');
      const day = String(nextDay.getDate()).padStart(2, '0');
      const nextDayFormatted = `${year}-${month}-${day}`;
      
      const currentCheckOut = new Date(bookingData.checkOut);
      currentCheckOut.setHours(12, 0, 0, 0);
      if (!bookingData.checkOut || currentCheckOut <= checkInDate) {
        setBookingData((prev) => ({ 
          ...prev, 
          checkOut: nextDayFormatted 
        }));
      }
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!bookingData.checkIn) {
      errors.checkIn = 'Check-in date is required';
    }
    
    if (!bookingData.checkOut) {
      errors.checkOut = 'Check-out date is required';
    }
    
    if (bookingData.checkIn && bookingData.checkOut) {
      const checkInDate = new Date(bookingData.checkIn);
      checkInDate.setHours(12, 0, 0, 0);
      const checkOutDate = new Date(bookingData.checkOut);
      checkOutDate.setHours(12, 0, 0, 0);
      
      if (checkOutDate <= checkInDate) {
        errors.checkOut = 'Check-out date must be after check-in date';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    goToRoom(1);
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 70,
        behavior: 'smooth',
      });
    }
    setMobileMenuOpen(false);
  };

  const today = new Date();
  today.setHours(12, 0, 0, 0);
  
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 1);
  maxDate.setHours(12, 0, 0, 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-x-hidden">
      {/* Header */}
      <header
        className={`fixed inset-x-0 top-0 z-30 transition-all duration-300 ${
          isScrolled ? 'bg-slate-950/95 backdrop-blur-md shadow-xl shadow-emerald-500/5' : 'bg-slate-950/85 backdrop-blur-lg'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="h-12 w-12 rounded-full bg-emerald-500 flex items-center justify-center text-lg font-bold shadow-xl shadow-emerald-500/30">
              GV
            </span>
            <div>
              <h1 className="text-lg md:text-xl font-bold tracking-tight">
                Green Village Ella
              </h1>
              <p className="text-sm text-emerald-200 font-medium">Luxury Homestay • Ella Rock Panoramic View</p>
            </div>
          </div>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-100">
            {['home', 'about', 'rooms', 'amenities', 'experiences', 'gallery', 'reviews', 'contact'].map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className={`capitalize transition-all duration-300 hover:text-emerald-300 cursor-pointer relative group ${
                  activeSection === section ? 'text-emerald-300' : ''
                }`}
              >
                {section}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-emerald-400 group-hover:w-full transition-all duration-300"></span>
              </button>
            ))}
            
            {/* Conditional rendering based on authentication */}
            {isAuthenticated && user ? (
              <UserMenu user={user} />
            ) : (
              <button
                onClick={() => navigate('/login')}
                className="px-5 py-2.5 text-emerald-300 hover:text-emerald-100 transition-all duration-300 border border-emerald-500/50 hover:border-emerald-500 hover:bg-emerald-500/10 rounded-full font-medium"
              >
                Guest Login
              </button>
            )}
            
            <button
              className="ml-2 rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-900 hover:bg-emerald-400 transition-all duration-300 transform hover:scale-105 shadow-xl shadow-emerald-500/30 hover:shadow-2xl hover:shadow-emerald-500/40"
              onClick={() => navigate('/rooms')}
            >
              Book Now
            </button>
          </nav>

          {/* Mobile menu button */}
          <button
            className="lg:hidden flex flex-col justify-center items-center w-10 h-10 gap-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <span
              className={`block w-7 h-0.5 bg-slate-100 transition-all duration-300 ${
                mobileMenuOpen ? 'rotate-45 translate-y-3' : ''
              }`}
            ></span>
            <span
              className={`block w-7 h-0.5 bg-slate-100 transition-all duration-300 ${
                mobileMenuOpen ? 'opacity-0' : ''
              }`}
            ></span>
            <span
              className={`block w-7 h-0.5 bg-slate-100 transition-all duration-300 ${
                mobileMenuOpen ? '-rotate-45 -translate-y-3' : ''
              }`}
            ></span>
          </button>
        </div>

        {/* Mobile menu */}
        <div
          className={`lg:hidden transition-all duration-300 overflow-hidden ${
            mobileMenuOpen ? 'max-h-96' : 'max-h-0'
          }`}
        >
          <nav className="flex flex-col gap-4 px-6 pb-6 text-sm font-medium text-slate-100">
            {['home', 'about', 'rooms', 'amenities', 'experiences', 'gallery', 'reviews', 'contact'].map((section) => (
              <button
                key={section}
                onClick={() => scrollToSection(section)}
                className={`capitalize transition-colors duration-200 hover:text-emerald-300 cursor-pointer text-left py-2 border-b border-slate-800/50 ${
                  activeSection === section ? 'text-emerald-300' : ''
                }`}
              >
                {section}
              </button>
            ))}
            
            {/* Mobile menu conditional rendering */}
            {isAuthenticated && user ? (
              <div className="mt-3">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <span className="text-sm font-bold text-emerald-300">
                      {user?.firstName?.charAt(0) || user?.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-100">
                      {user?.firstName || user?.name || 'User'}
                    </p>
                    <p className="text-xs text-slate-400">{user?.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 rounded-lg transition-colors mb-2"
                >
                  My Profile
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/bookings');
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 rounded-lg transition-colors mb-2"
                >
                  My Bookings
                </button>
                <button
                  onClick={async () => {
                    try {
                      const { supabase } = await import('../../../backend/src/lib/supabase.js');
                      await supabase.auth.signOut();
                      localStorage.removeItem('user');
                      localStorage.removeItem('isAuthenticated');
                      localStorage.removeItem('supabase_session');
                      localStorage.removeItem('rememberMe');
                      localStorage.removeItem('rememberedEmail');
                      
                      setIsAuthenticated(false);
                      setUser(null);
                      setMobileMenuOpen(false);
                      navigate('/login');
                      window.location.reload();
                    } catch (error) {
                      console.error('Logout error:', error);
                    }
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="mt-3 border border-emerald-500/50 text-emerald-300 hover:text-emerald-100 hover:bg-emerald-500/10 px-5 py-2.5 rounded-full transition-all duration-200 font-medium"
              >
                Guest Login
              </button>
            )}
            
            <button
              className="mt-3 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-emerald-400 transition-all duration-300 shadow-lg shadow-emerald-500/30"
              onClick={() => {
                setMobileMenuOpen(false);
                goToRoom(1);
              }}
            >
              Book Now
            </button>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="relative min-h-screen overflow-hidden pt-20">
        <div className="absolute inset-0">
          <div className="h-full w-full bg-[url('https://images.pexels.com/photos/417074/pexels-photo-417074.jpeg')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/90 via-slate-950/70 to-slate-950" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-12 md:py-24 lg:py-32 flex flex-col lg:flex-row items-start lg:items-center gap-8 lg:gap-12">
          <div className="w-full lg:w-3/5 space-y-8">
            <div className="inline-flex items-center gap-3 rounded-full bg-emerald-500/20 px-4 py-2 text-sm font-bold text-emerald-200 ring-2 ring-emerald-500/40">
              <span className="flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Premier Hill Country Retreat • Ella • Sri Lanka
            </div>
            
            <h2 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold leading-tight tracking-tight">
              Experience{' '}
              <span className="text-emerald-300 bg-gradient-to-r from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
                Ella's Magic
              </span>{' '}
              From Your Private Balcony
            </h2>
            
            <p className="text-lg md:text-xl text-slate-200 max-w-3xl leading-relaxed">
              Nestled amidst lush tea plantations with breathtaking views of Ella Rock, Green Village Ella offers an exclusive homestay experience blending modern comfort with authentic Sri Lankan hospitality. Wake up to misty mornings, enjoy home‑cooked delicacies, and immerse yourself in nature's tranquility.
            </p>

            {/* Highlights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="group rounded-2xl bg-white/10 p-5 border-2 border-white/15 transition-all duration-300 hover:bg-emerald-500/20 hover:border-emerald-500/40 hover:scale-105 hover:shadow-xl hover:shadow-emerald-500/20">
                <p className="font-bold text-lg text-emerald-300 mb-2">Premium Location</p>
                <p className="text-base text-slate-200">Minutes from Ella Rock trail. Perfect sunrise and sunset viewpoints accessible from property.</p>
              </div>
              <div className="group rounded-2xl bg-white/10 p-5 border-2 border-white/15 transition-all duration-300 hover:bg-emerald-500/20 hover:border-emerald-500/40 hover:scale-105 hover:shadow-xl hover:shadow-emerald-500/20">
                <p className="font-bold text-lg text-emerald-300 mb-2">Luxury Accommodation</p>
                <p className="text-base text-slate-200">Private balconies with panoramic mountain views. Modern amenities with traditional charm.</p>
              </div>
              <div className="group rounded-2xl bg-white/10 p-5 border-2 border-white/15 transition-all duration-300 hover:bg-emerald-500/20 hover:border-emerald-500/40 hover:scale-105 hover:shadow-xl hover:shadow-emerald-500/20">
                <p className="font-bold text-lg text-emerald-300 mb-2">Gourmet Dining</p>
                <p className="text-base text-slate-200">Authentic Sri Lankan breakfast. Optional traditional dinner experience with local families.</p>
              </div>
            </div>

            {/* Booking Form */}
            <div className="mt-10 rounded-3xl bg-slate-900/90 border-2 border-emerald-500/40 p-6 md:p-8 backdrop-blur-xl shadow-2xl">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-emerald-300 mb-2">Plan Your Perfect Getaway</h3>
                <p className="text-slate-300 text-base">Check availability and secure your dates</p>
              </div>
              
              <form onSubmit={handleBookingSubmit} className="space-y-6">
                {/* Date Selection */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <DateInput
                    label="Check‑in Date"
                    name="checkIn"
                    value={bookingData.checkIn}
                    onChange={handleBookingChange}
                    minDate={today}
                    maxDate={maxDate}
                  />
                  <DateInput
                    label="Check‑out Date"
                    name="checkOut"
                    value={bookingData.checkOut}
                    onChange={handleBookingChange}
                    minDate={bookingData.checkIn ? new Date(bookingData.checkIn) : today}
                    maxDate={maxDate}
                  />
                </div>

                {/* Error Messages */}
                {(formErrors.checkIn || formErrors.checkOut) && (
                  <div className="text-base text-red-400 space-y-2 p-4 bg-red-500/10 rounded-xl border border-red-500/30">
                    {formErrors.checkIn && <p className="flex items-center gap-2"><span className="text-xl">•</span> {formErrors.checkIn}</p>}
                    {formErrors.checkOut && <p className="flex items-center gap-2"><span className="text-xl">•</span> {formErrors.checkOut}</p>}
                  </div>
                )}

                {/* Guests & Room Type */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">Guests</label>
                    <select
                      name="guests"
                      value={bookingData.guests}
                      onChange={handleBookingChange}
                      className="rounded-xl border-2 border-emerald-500/40 bg-slate-900/80 px-4 py-4 text-lg font-medium text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60"
                    >
                      <option className="text-lg">1 guest</option>
                      <option className="text-lg">2 guests</option>
                      <option className="text-lg">3 guests</option>
                      <option className="text-lg">4 guests</option>
                      <option className="text-lg">5+ guests</option>
                    </select>
                  </div>
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">Room Type</label>
                    <select
                      name="roomType"
                      value={bookingData.roomType}
                      onChange={handleBookingChange}
                      className="rounded-xl border-2 border-emerald-500/40 bg-slate-900/80 px-4 py-4 text-lg font-medium text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60"
                    >
                      <option className="text-lg">Standard Room</option>
                      <option className="text-lg">Deluxe Mountain View</option>
                      <option className="text-lg">Family Suite</option>
                      <option className="text-lg">Premium Villa</option>
                    </select>
                  </div>
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">Special Requests</label>
                    <input
                      type="text"
                      placeholder="Any special requirements?"
                      className="rounded-xl border-2 border-emerald-500/40 bg-slate-900/80 px-4 py-4 text-lg font-medium text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60 placeholder-slate-500"
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-4 md:py-5 text-lg md:text-xl font-bold text-slate-900 hover:from-emerald-400 hover:to-emerald-500 transition-all duration-300 transform hover:scale-105 shadow-2xl shadow-emerald-500/30 hover:shadow-3xl hover:shadow-emerald-500/40"
                >
                  Check Availability & Book Now
                </button>
              </form>
              
              <p className="mt-6 text-center text-base text-emerald-200 font-medium">
                🔒 Secure booking • No advance payment required • Free cancellation within 7 days • Best price guarantee
              </p>
            </div>
          </div>

          {/* Right Gallery */}
          <div className="hidden lg:flex w-2/5">
            <div className="ml-auto w-full max-w-md space-y-6">
              <div className="rounded-3xl border-2 border-emerald-500/30 bg-slate-900/80 p-6 backdrop-blur-xl">
                <p className="text-sm font-bold text-emerald-300 mb-2">PREMIUM HILL COUNTRY EXPERIENCE</p>
                <p className="text-lg font-semibold leading-relaxed text-slate-100">
                  "Panoramic views of Ella Rock, morning mist creating magical landscapes, and starlit nights from your private balcony. Experience nature's theater from your room."
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <svg key={i} className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-slate-300">
                    4.9/5 • Recommended by 98% of guests
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="group h-40 rounded-2xl overflow-hidden relative">
                  <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/2724749/pexels-photo-2724749.jpeg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="group h-40 rounded-2xl overflow-hidden relative">
                  <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/164595/pexels-photo-164595.jpeg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-110" />
                </div>
                <div className="group h-32 rounded-2xl overflow-hidden relative col-span-2">
                  <div className="absolute inset-0 bg-[url('https://images.pexels.com/photos/5697235/pexels-photo-5697235.jpeg')] bg-cover bg-center transition-transform duration-500 group-hover:scale-110" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-start">
          <div>
            <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-6">Your Sanctuary in the Clouds</h3>
            <p className="text-lg text-slate-200 mb-6 leading-relaxed">
              Perched on a serene hillside with uninterrupted views of Ella Rock, Green Village Ella offers the perfect escape from bustling city life while maintaining proximity to Ella's famous cafes, historic train station, and breathtaking viewpoints.
            </p>
            <p className="text-lg text-slate-200 mb-8 leading-relaxed">
              Experience mornings filled with crisp mountain air, panoramic tea plantation views, and melodic birdsong. Evenings are perfected with sunset views from your balcony as mist gracefully envelops the valley below.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 to-slate-900/60 p-6 border-2 border-emerald-500/30">
                <p className="font-bold text-lg text-emerald-300 mb-2">Luxury Accommodation</p>
                <p className="text-slate-200">6 meticulously designed rooms with ensuite bathrooms, rain showers, and high-speed Wi-Fi.</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 to-slate-900/60 p-6 border-2 border-emerald-500/30">
                <p className="font-bold text-lg text-emerald-300 mb-2">Private Balconies</p>
                <p className="text-slate-200">Expansive balconies with panoramic Ella Rock views and comfortable seating areas.</p>
              </div>
            </div>
          </div>

          <div>
            <div className="rounded-3xl bg-gradient-to-br from-emerald-500/20 via-slate-900 to-slate-950 p-8 border-2 border-emerald-500/40">
              <p className="text-base font-bold text-emerald-200 uppercase mb-4">Ella's Premier Attractions</p>
              <ul className="space-y-4 text-base text-slate-100">
                <li className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-emerald-300 font-bold">1</span>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-300">Ella Rock Summit</p>
                    <p className="text-sm mt-1 text-slate-300">45-60 minute guided hike with breathtaking 360° views</p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-emerald-300 font-bold">2</span>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-300">Little Adam's Peak</p>
                    <p className="text-sm mt-1 text-slate-300">20-minute scenic drive followed by a gentle 30-minute hike</p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-emerald-300 font-bold">3</span>
                  </div>
                  <div>
                    <p className="font-semibold text-emerald-300">Nine Arch Bridge</p>
                    <p className="text-sm mt-1 text-slate-300">Iconic colonial-era railway bridge with photo opportunities</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Amenities Section */}
      <section id="amenities" className="bg-slate-900 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-12 text-center">
            Premium Amenities & Services
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-2xl bg-slate-800/50 p-6 border-2 border-emerald-500/20 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-emerald-300 mb-3">High-Speed Wi-Fi</h4>
              <p className="text-slate-300">Free fiber-optic internet throughout property</p>
            </div>
            
            <div className="rounded-2xl bg-slate-800/50 p-6 border-2 border-emerald-500/20 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-emerald-300 mb-3">24/7 Security</h4>
              <p className="text-slate-300">CCTV surveillance & night security</p>
            </div>
            
            <div className="rounded-2xl bg-slate-800/50 p-6 border-2 border-emerald-500/20 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4 4 0 003 15z" />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-emerald-300 mb-3">Climate Control</h4>
              <p className="text-slate-300">Air conditioning & heating for perfect comfort</p>
            </div>
            
            <div className="rounded-2xl bg-slate-800/50 p-6 border-2 border-emerald-500/20 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h4 className="text-xl font-bold text-emerald-300 mb-3">Power Backup</h4>
              <p className="text-slate-300">Uninterrupted power supply with generator backup</p>
            </div>
          </div>
        </div>
      </section>

      {/* Rooms Section */}
      <section id="rooms" className="bg-gradient-to-b from-slate-900 to-slate-950 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-4">Luxury Accommodations</h3>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto">Experience unparalleled comfort in our meticulously designed rooms</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Standard Room */}
            <div className="rounded-3xl overflow-hidden border-2 border-white/15 bg-gradient-to-b from-slate-900 to-slate-950">
              <div className="h-64 bg-[url('https://images.pexels.com/photos/271618/pexels-photo-271618.jpeg')] bg-cover bg-center"></div>
              <div className="p-6">
                <h4 className="text-2xl font-bold mb-3">Premium Standard Room</h4>
                <p className="text-lg text-slate-300 mb-4">
                  Elegant room with panoramic mountain view balcony and modern amenities.
                </p>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-emerald-300 font-bold text-2xl">$65/night</span>
                    <p className="text-sm text-slate-400">Breakfast included</p>
                  </div>
                  <button
                    className="px-6 py-3 bg-emerald-500 text-slate-900 rounded-full text-base font-bold hover:bg-emerald-400 transition-all duration-300"
                    onClick={() => goToRoom(1)}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>

            {/* Deluxe View Room */}
            <div className="rounded-3xl overflow-hidden border-2 border-white/15 bg-gradient-to-b from-slate-900 to-slate-950">
              <div className="h-64 bg-[url('https://images.pexels.com/photos/1642125/pexels-photo-1642125.jpeg')] bg-cover bg-center"></div>
              <div className="p-6">
                <h4 className="text-2xl font-bold mb-3">Deluxe Mountain View</h4>
                <p className="text-lg text-slate-300 mb-4">
                  Spacious suite with floor-to-ceiling windows and 180° Ella Rock views.
                </p>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-emerald-300 font-bold text-2xl">$95/night</span>
                    <p className="text-sm text-slate-400">All meals included</p>
                  </div>
                  <button
                    className="px-6 py-3 bg-emerald-500 text-slate-900 rounded-full text-base font-bold hover:bg-emerald-400 transition-all duration-300"
                    onClick={() => goToRoom(2)}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>

            {/* Family Room */}
            <div className="rounded-3xl overflow-hidden border-2 border-white/15 bg-gradient-to-b from-slate-900 to-slate-950">
              <div className="h-64 bg-[url('https://images.pexels.com/photos/271624/pexels-photo-271624.jpeg')] bg-cover bg-center"></div>
              <div className="p-6">
                <h4 className="text-2xl font-bold mb-3">Executive Family Suite</h4>
                <p className="text-lg text-slate-300 mb-4">
                  Two-bedroom suite with separate living area and panoramic valley views.
                </p>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-emerald-300 font-bold text-2xl">$125/night</span>
                    <p className="text-sm text-slate-400">Sleeps up to 5 guests</p>
                  </div>
                  <button
                    className="px-6 py-3 bg-emerald-500 text-slate-900 rounded-full text-base font-bold hover:bg-emerald-400 transition-all duration-300"
                    onClick={() => goToRoom(5)}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section id="gallery" className="bg-gradient-to-b from-slate-950 to-slate-900 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-4">Experience Gallery</h3>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto">Take a visual journey through our property</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              'https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg',
              'https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg',
              'https://images.pexels.com/photos/1268871/pexels-photo-1268871.jpeg',
              'https://images.pexels.com/photos/234315/pexels-photo-234315.jpeg',
            ].map((img, index) => (
              <div key={index} className="h-48 rounded-2xl overflow-hidden">
                <div 
                  className="h-full w-full bg-cover bg-center"
                  style={{ backgroundImage: `url(${img})` }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Experiences Section */}
      <section id="experiences" className="bg-gradient-to-b from-slate-900 to-slate-950 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-4">Curated Experiences</h3>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto">Immerse yourself in authentic Sri Lankan culture</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="h-48 rounded-2xl bg-[url('https://images.pexels.com/photos/1366919/pexels-photo-1366919.jpeg')] bg-cover bg-center mb-6"></div>
              <h4 className="text-2xl font-bold text-emerald-300 mb-3">Sunrise Trek to Ella Rock</h4>
              <p className="text-lg text-slate-200 mb-4">
                Guided pre-dawn hike to witness spectacular sunrise from Ella Rock summit.
              </p>
              <div className="flex justify-between items-center">
                <span className="text-emerald-300 font-bold text-lg">$25 per person</span>
              </div>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="h-48 rounded-2xl bg-[url('https://images.pexels.com/photos/1024989/pexels-photo-1024989.jpeg')] bg-cover bg-center mb-6"></div>
              <h4 className="text-2xl font-bold text-emerald-300 mb-3">Tea Plantation Tour</h4>
              <p className="text-lg text-slate-200 mb-4">
                Visit traditional tea estates and enjoy premium Ceylon tea tasting.
              </p>
              <div className="flex justify-between items-center">
                <span className="text-emerald-300 font-bold text-lg">$35 per person</span>
              </div>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="h-48 rounded-2xl bg-[url('https://images.pexels.com/photos/70497/pexels-photo-70497.jpeg')] bg-cover bg-center mb-6"></div>
              <h4 className="text-2xl font-bold text-emerald-300 mb-3">Cooking Masterclass</h4>
              <p className="text-lg text-slate-200 mb-4">
                Learn authentic Sri Lankan recipes from local chefs.
              </p>
              <div className="flex justify-between items-center">
                <span className="text-emerald-300 font-bold text-lg">$45 per person</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section id="reviews" className="bg-gradient-to-b from-slate-950 to-slate-900 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h3 className="text-3xl md:text-4xl font-bold text-emerald-300 mb-4">Guest Testimonials</h3>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto">See what our guests say about their experiences</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <span className="text-xl font-bold text-emerald-300">JD</span>
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-100">James & Diana</h4>
                  <p className="text-sm text-slate-400">Honeymooners, London</p>
                </div>
              </div>
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-lg text-slate-200 italic mb-6">
                "Absolutely breathtaking views! The hospitality was exceptional."
              </p>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <span className="text-xl font-bold text-emerald-300">SR</span>
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-100">Sarah Roberts</h4>
                  <p className="text-sm text-slate-400">Digital Nomad, Canada</p>
                </div>
              </div>
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-lg text-slate-200 italic mb-6">
                "Perfect for remote work! High-speed Wi-Fi and incredible views."
              </p>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-slate-900/70 to-slate-950 p-8 border-2 border-white/15">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <span className="text-xl font-bold text-emerald-300">FM</span>
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-100">Fernando's Family</h4>
                  <p className="text-sm text-slate-400">Family of 5, Spain</p>
                </div>
              </div>
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-lg text-slate-200 italic mb-6">
                "The family suite was perfect for us! Kids loved the space."
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="bg-slate-950 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-12 mb-12">
            <div>
              <h3 className="text-2xl font-bold text-emerald-300 mb-6">Contact Information</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-emerald-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <div>
                    <p className="text-lg font-semibold text-slate-100">Phone & WhatsApp</p>
                    <p className="text-slate-300 text-lg">+94 77 123 4567</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-emerald-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <div>
                    <p className="text-lg font-semibold text-slate-100">Email</p>
                    <p className="text-slate-300 text-lg">info@greenvillageella.com</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg className="w-6 h-6 text-emerald-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div>
                    <p className="text-lg font-semibold text-slate-100">Location</p>
                    <p className="text-slate-300 text-lg">Ella Rock Road, Ella, Sri Lanka</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-emerald-300 mb-6">Quick Links</h3>
              <ul className="space-y-3">
                {['About Us', 'Rooms & Rates', 'Experiences', 'Gallery', 'Reviews', 'Contact'].map((item) => (
                  <li key={item}>
                    <button className="text-lg text-slate-300 hover:text-emerald-300 transition-colors duration-200">
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h3 className="text-2xl font-bold text-emerald-300 mb-6">Newsletter</h3>
              <p className="text-lg text-slate-300 mb-4">Subscribe for exclusive offers</p>
              <div className="flex gap-3">
                <input 
                  type="email" 
                  placeholder="Your email" 
                  className="flex-1 rounded-xl border-2 border-emerald-500/40 bg-slate-900/80 px-4 py-3 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                />
                <button className="rounded-xl bg-emerald-500 px-6 py-3 text-lg font-bold text-slate-900 hover:bg-emerald-400 transition-all duration-300">
                  Subscribe
                </button>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-white/10 text-center">
            <button 
              className="mx-auto rounded-full bg-emerald-500 px-8 py-4 text-xl font-bold text-slate-900 hover:bg-emerald-400 transition-all duration-300 mb-8"
              onClick={() => goToRoom(1)}
            >
              Book Your Dream Stay Now
            </button>
            <p className="text-base text-center text-slate-400">
              © {new Date().getFullYear()} Green Village Ella Luxury Homestay. All rights reserved.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;