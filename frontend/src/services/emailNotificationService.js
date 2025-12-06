// Email Notification Service for Booking Cancellations
import supabase from '../../backend/src/lib/supabase.js';

/**
 * Send booking cancellation email to user
 * @param {string} userEmail - User's email address
 * @param {string} userName - User's name
 * @param {object} booking - Booking object
 * @param {string} cancellationReason - Optional reason for cancellation
 */
export const sendBookingCancellationEmail = async (userEmail, userName, booking, cancellationReason = '') => {
  try {
    // Using Supabase Edge Functions to send emails
    const { data, error } = await supabase.functions.invoke('send-booking-cancellation', {
      body: {
        to: userEmail,
        userName: userName || 'Valued Guest',
        bookingReference: booking.booking_reference,
        roomName: booking.room_name,
        checkIn: booking.check_in,
        checkOut: booking.check_out,
        totalAmount: booking.total_amount,
        currency: 'LKR',
        cancellationReason: cancellationReason,
        cancellationDate: new Date().toISOString()
      }
    });

    if (error) {
      console.error('Error sending cancellation email:', error);
      return false;
    }

    console.log('✅ Cancellation email sent to:', userEmail);
    return true;
  } catch (err) {
    console.error('Error:', err);
    return false;
  }
};

/**
 * Send booking completion notification email
 */
export const sendBookingCompletionEmail = async (userEmail, userName, booking) => {
  try {
    const { data, error } = await supabase.functions.invoke('send-booking-completion', {
      body: {
        to: userEmail,
        userName: userName || 'Valued Guest',
        bookingReference: booking.booking_reference,
        roomName: booking.room_name,
        checkIn: booking.check_in,
        checkOut: booking.check_out,
        totalAmount: booking.total_amount,
        currency: 'LKR'
      }
    });

    if (error) {
      console.error('Error sending completion email:', error);
      return false;
    }

    console.log('✅ Completion email sent to:', userEmail);
    return true;
  } catch (err) {
    console.error('Error:', err);
    return false;
  }
};