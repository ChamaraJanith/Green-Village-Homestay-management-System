// useBookingRealtime.js - Custom Hook for Real-time Booking Updates
import { useEffect, useState } from 'react';
import { supabase } from '../../../backend/src/lib/supabase.js';

export const useBookingRealtime = (userId, bookingId = null) => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelledNotification, setCancelledNotification] = useState(null);

  useEffect(() => {
    if (!userId) return;

    const fetchBookings = async () => {
      try {
        const { data, error } = await supabase
          .from('bookings')
          .select('*')
          .eq('user_id', userId)
          .order('check_in', { ascending: false });

        if (!error) {
          setBookings(data || []);
        }
      } catch (err) {
        console.error('Error fetching bookings:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();

    // Subscribe to real-time changes
    const subscription = supabase
      .from('bookings')
      .on('*', (payload) => {
        console.log('📡 Booking update received:', payload);

        // Filter to only this user's bookings
        if (payload.new?.user_id === userId) {
          // Check if booking was cancelled
          if (payload.old?.status !== 'cancelled' && payload.new?.status === 'cancelled') {
            // Booking was just cancelled!
            setCancelledNotification({
              bookingId: payload.new.id,
              bookingRef: payload.new.booking_reference,
              roomName: payload.new.room_name,
              timestamp: new Date()
            });

            // Auto-dismiss after 10 seconds
            setTimeout(() => setCancelledNotification(null), 10000);
          }

          // Update local bookings list
          setBookings((prevBookings) =>
            prevBookings.map((b) =>
              b.id === payload.new.id ? payload.new : b
            )
          );
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  return { bookings, loading, cancelledNotification };
};