// frontend/src/services/api.js
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4500/api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options
    };

    try {
      const response = await fetch(url, defaultOptions);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Request failed');
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }

  // Check room availability
  async checkAvailability(roomId, checkIn, checkOut) {
    return this.request('/bookings/check-availability', {
      method: 'POST',
      body: JSON.stringify({ roomId, checkIn, checkOut })
    });
  }

  // Create booking
  async createBooking(bookingData) {
    return this.request('/bookings/create', {
      method: 'POST',
      body: JSON.stringify(bookingData)
    });
  }

  // Get booking by reference
  async getBooking(reference) {
    return this.request(`/bookings/${reference}`);
  }

  // Get user bookings
  async getUserBookings(email) {
    return this.request(`/bookings/user/${email}`);
  }

  // Cancel booking
  async cancelBooking(bookingId) {
    return this.request(`/bookings/${bookingId}/cancel`, {
      method: 'DELETE'
    });
  }
}

export default new ApiService();