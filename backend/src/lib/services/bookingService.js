// src/services/bookingService.js
import { supabase } from '../lib/supabase';

export const bookingService = {
  // Check room availability
  async checkAvailability(roomId, checkIn, checkOut) {
    try {
      const { data, error } = await supabase.rpc('check_room_availability', {
        p_room_id: roomId,
        p_check_in: checkIn,
        p_check_out: checkOut
      });

      if (error) throw error;
      return { available: data, error: null };
    } catch (error) {
      console.error('Error checking availability:', error);
      return { available: false, error: error.message };
    }
  },

  // Create new booking
  async createBooking(bookingData, user = null) {
    try {
      // Generate booking reference
      const { data: refData, error: refError } = await supabase.rpc('generate_booking_reference');
      if (refError) throw refError;

      // Calculate dates
      const checkInDate = new Date(bookingData.checkIn);
      const checkOutDate = new Date(bookingData.checkOut);
      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));

      // Prepare booking payload
      const bookingPayload = {
        user_id: user?.id || null,
        user_email: bookingData.email,
        user_name: bookingData.fullName,
        user_phone: bookingData.phone,
        
        room_id: bookingData.roomId,
        room_name: bookingData.roomName,
        room_type: bookingData.roomType,
        room_price: parseFloat(bookingData.roomPrice),
        
        check_in: bookingData.checkIn,
        check_out: bookingData.checkOut,
        nights: nights,
        guests: bookingData.guestNumber || 2,
        guest_details: { adults: bookingData.guestNumber || 2 },
        
        subtotal: parseFloat(bookingData.subtotal),
        taxes: parseFloat(bookingData.taxes),
        total_amount: parseFloat(bookingData.total),
        
        booking_reference: refData,
        special_requests: bookingData.specialRequests || '',
        
        source: 'website',
        ip_address: await this.getClientIP(),
        user_agent: navigator.userAgent
      };

      // Insert booking
      const { data, error } = await supabase
        .from('bookings')
        .insert([bookingPayload])
        .select()
        .single();

      if (error) throw error;

      // If user is logged in, update their profile
      if (user) {
        await this.updateUserProfile(user.id, {
          phone: bookingData.phone,
          last_booking_date: new Date().toISOString()
        });
      }

      return { booking: data, error: null };
    } catch (error) {
      console.error('Error creating booking:', error);
      return { booking: null, error: error.message };
    }
  },

  // Get user bookings
  async getUserBookings(userId) {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { bookings: data, error: null };
    } catch (error) {
      console.error('Error fetching user bookings:', error);
      return { bookings: [], error: error.message };
    }
  },

  // Get booking by reference
  async getBookingByReference(reference) {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('booking_reference', reference)
        .single();

      if (error) throw error;
      return { booking: data, error: null };
    } catch (error) {
      console.error('Error fetching booking:', error);
      return { booking: null, error: error.message };
    }
  },

  // Cancel booking
  async cancelBooking(bookingId) {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .update({ 
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId)
        .select()
        .single();

      if (error) throw error;
      return { booking: data, error: null };
    } catch (error) {
      console.error('Error cancelling booking:', error);
      return { booking: null, error: error.message };
    }
  },

  // Update user profile
  async updateUserProfile(userId, profileData) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          id: userId,
          ...profileData,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      return { success: true, error: null };
    } catch (error) {
      console.error('Error updating profile:', error);
      return { success: false, error: error.message };
    }
  },

  // Get client IP (simplified version)
  async getClientIP() {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch {
      return 'unknown';
    }
  },

  // Get room details
  async getRoomDetails(roomId) {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single();

      if (error) throw error;
      return { room: data, error: null };
    } catch (error) {
      console.error('Error fetching room details:', error);
      return { room: null, error: error.message };
    }
  },

  // Send booking confirmation email (using Supabase Edge Functions)
  async sendConfirmationEmail(bookingData) {
    try {
      const response = await fetch(`${supabase.supabaseUrl}/functions/v1/send-booking-confirmation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabase.supabaseKey}`
        },
        body: JSON.stringify({
          to: bookingData.user_email,
          booking_reference: bookingData.booking_reference,
          customer_name: bookingData.user_name,
          check_in: bookingData.check_in,
          check_out: bookingData.check_out,
          room_name: bookingData.room_name,
          total_amount: bookingData.total_amount
        })
      });

      if (!response.ok) throw new Error('Failed to send email');
      return { success: true };
    } catch (error) {
      console.error('Error sending email:', error);
      return { success: false, error: error.message };
    }
  }
};