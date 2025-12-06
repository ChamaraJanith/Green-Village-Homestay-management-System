const express = require('express');
const router = express.Router();
const supabaseService = require('../services/supabaseService');

// ⭐⭐⭐ CREATE BOOKING - MAIN FUNCTION ⭐⭐⭐
router.post('/create', async (req, res) => {
  try {
    const bookingData = req.body;

    console.log('📥 Received booking data:', bookingData);

    // ✅ STEP 1: Validate required fields
    const requiredFields = [
      'roomId', 'roomName', 'roomType', 'roomPrice',
      'checkIn', 'checkOut', 'nights', 'guests',
      'totalPrice', 'totalTaxes',
      'userEmail'  // ⭐ CRITICAL
    ];

    const missingFields = requiredFields.filter(field => !bookingData[field]);
    if (missingFields.length > 0) {
      console.error('❌ Missing fields:', missingFields);
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    // ✅ STEP 2: Generate unique booking reference
    const date = new Date();
    const dateStr = date.toISOString().substring(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    const bookingReference = `GVE-${dateStr}-${randomNum}`;

    console.log('📝 Generated booking reference:', bookingReference);

    // ✅ STEP 3: Prepare data for Supabase (snake_case)
    const dataToSave = {
      room_id: parseInt(bookingData.roomId),
      room_name: bookingData.roomName,
      room_type: bookingData.roomType,
      room_price: parseFloat(bookingData.roomPrice),
      check_in: bookingData.checkIn,
      check_out: bookingData.checkOut,
      nights: parseInt(bookingData.nights),
      guests: parseInt(bookingData.guests),
      
      // ⭐ USER INFORMATION - CRITICAL
      user_email: bookingData.userEmail,
      user_name: bookingData.userName || null,
      user_phone: bookingData.userPhone || null,

      // Pricing
      subtotal: parseFloat(bookingData.totalPrice),
      taxes: parseFloat(bookingData.totalTaxes),
      total_amount: parseFloat(bookingData.totalPrice) + parseFloat(bookingData.totalTaxes),

      // Booking reference and status
      booking_reference: bookingReference,
      status: 'confirmed',
      payment_status: 'pending',
      payment_type: 'pay_at_hotel',
      source: 'website',

      // Optional fields
      special_requests: bookingData.specialRequests || null,
      guest_details: bookingData.guestDetails ? JSON.stringify(bookingData.guestDetails) : null
    };

    console.log('💾 Data to save:', dataToSave);

    // ✅ STEP 4: Insert into Supabase
    const { data: savedData, error } = await supabaseService.client
      .from('bookings')
      .insert([dataToSave])
      .select();

    if (error) {
      console.error('❌ Database error:', error);
      return res.status(400).json({
        success: false,
        error: error.message || 'Failed to create booking'
      });
    }

    if (!savedData || savedData.length === 0) {
      console.error('❌ No data returned from insert');
      return res.status(400).json({
        success: false,
        error: 'Booking was not created properly'
      });
    }

    console.log('✅ Booking saved successfully:', savedData[0]);

    // ✅ STEP 5: Return success response
    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      booking: {
        id: savedData[0].id,
        booking_reference: savedData[0].booking_reference,
        user_email: savedData[0].user_email,
        room_name: savedData[0].room_name,
        check_in: savedData[0].check_in,
        check_out: savedData[0].check_out,
        total_amount: savedData[0].total_amount,
        status: savedData[0].status
      },
      nextSteps: [
        'Confirmation email will be sent',
        'No payment required now',
        'Pay at hotel during check-in'
      ]
    });

  } catch (error) {
    console.error('❌ Booking creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create booking: ' + error.message
    });
  }
});

// GET all bookings
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabaseService.client
      .from('bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET user bookings
router.get('/user/:userEmail', async (req, res) => {
  try {
    const { userEmail } = req.params;

    if (!userEmail) {
      return res.status(400).json({ success: false, error: 'User email required' });
    }

    const { data, error } = await supabaseService.client
      .from('bookings')
      .select('*')
      .eq('user_email', userEmail)
      .order('check_in', { ascending: false });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET single booking
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseService.client
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// UPDATE booking
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const bookingData = req.body;

    const { data, error } = await supabaseService.client
      .from('bookings')
      .update(bookingData)
      .eq('id', id)
      .select();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// CANCEL booking
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseService.client
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select();

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    res.status(200).json({ success: true, message: 'Booking cancelled', data });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;