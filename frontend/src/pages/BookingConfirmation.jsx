import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

function BookingConfirmation() {
  const location = useLocation();
  const navigate = useNavigate();
  const bookingData = location.state;

  useEffect(() => {
    if (!bookingData) {
      navigate('/');
    }
  }, [bookingData, navigate]);

  if (!bookingData) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-emerald-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-20">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-12 h-12 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-emerald-300 mb-4">Booking Confirmed!</h1>
          <p className="text-xl text-slate-300">Your reservation has been successfully created</p>
          
          {bookingData.bookingReference && (
            <div className="mt-6 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl inline-block">
              <p className="text-sm text-slate-400">Booking Reference</p>
              <p className="text-2xl font-bold text-emerald-300">{bookingData.bookingReference}</p>
            </div>
          )}
        </div>

        {/* Booking Summary */}
        <div className="bg-slate-900/50 border-2 border-emerald-500/30 rounded-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-emerald-300 mb-6">Booking Summary</h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-lg font-semibold text-slate-200 mb-3">Accommodation Details</h3>
              <div className="space-y-2">
                <p><span className="text-slate-400">Room:</span> {bookingData.roomName}</p>
                <p><span className="text-slate-400">Bed Type:</span> {bookingData.roomType}</p>
                <p><span className="text-slate-400">Guests:</span> {bookingData.guests}</p>
                <p><span className="text-slate-400">Rooms:</span> {bookingData.quantity}</p>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-200 mb-3">Dates</h3>
              <div className="space-y-2">
                <p><span className="text-slate-400">Check-in:</span> {new Date(bookingData.checkIn).toLocaleDateString()}</p>
                <p><span className="text-slate-400">Check-out:</span> {new Date(bookingData.checkOut).toLocaleDateString()}</p>
                <p><span className="text-slate-400">Nights:</span> {bookingData.nights}</p>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-700 mt-8 pt-6">
            <h3 className="text-lg font-semibold text-slate-200 mb-4">Price Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Room Rate ({bookingData.nights} nights)</span>
                <span>LKR {bookingData.totalPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes & Fees</span>
                <span>LKR {bookingData.totalTaxes.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-emerald-300 pt-3 border-t border-slate-700">
                <span>Total Amount</span>
                <span>LKR {(bookingData.totalPrice + bookingData.totalTaxes).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-slate-900/50 border-2 border-emerald-500/30 rounded-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-emerald-300 mb-6">What's Next?</h2>
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-emerald-300 font-bold">1</span>
              </div>
              <div>
                <p className="font-semibold">Confirmation Email</p>
                <p className="text-slate-300">We've sent a confirmation email with all the details.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-emerald-300 font-bold">2</span>
              </div>
              <div>
                <p className="font-semibold">No Payment Required Now</p>
                <p className="text-slate-300">Pay at the property during your stay. We accept cash and credit cards.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-emerald-300 font-bold">3</span>
              </div>
              <div>
                <p className="font-semibold">Free Cancellation</p>
                <p className="text-slate-300">Cancel free of charge as per your selected booking option.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col md:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate('/')}
            className="px-8 py-4 border-2 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10 rounded-xl text-lg font-semibold transition-colors"
          >
            Back to Home
          </button>
          <button
            onClick={() => window.print()}
            className="px-8 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-900 hover:from-emerald-400 hover:to-emerald-500 rounded-xl text-lg font-bold transition-colors"
          >
            Print Confirmation
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookingConfirmation;