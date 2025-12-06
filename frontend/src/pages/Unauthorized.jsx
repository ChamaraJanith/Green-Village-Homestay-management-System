import { useNavigate } from 'react-router-dom';

function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-950 text-white pt-32 px-4 flex items-center justify-center">
      <div className="fixed inset-0 w-full h-full -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-red-950/20 to-slate-950"></div>
        <div className="absolute top-20 left-10 w-80 h-80 bg-red-500/15 rounded-full mix-blend-screen filter blur-3xl animate-blob"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-orange-500/10 rounded-full mix-blend-screen filter blur-3xl" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="text-center max-w-md mx-auto">
        <div className="text-7xl mb-6 animate-bounce">🔒</div>
        
        <h1 className="text-5xl font-bold mb-4 text-white">Access Denied</h1>
        
        <p className="text-slate-300 text-lg mb-8">
          You do not have permission to access this page. 
          <br />
          <span className="text-sm text-slate-400 block mt-2">
            Only administrators can access this area.
          </span>
        </p>

        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-6 mb-8">
          <p className="text-red-300 text-sm">
            If you believe this is a mistake, please contact your administrator.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-semibold transition-all"
          >
            🏠 Go Home
          </button>
          <button
            onClick={() => navigate('/rooms')}
            className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold transition-all"
          >
            🏨 Browse Rooms
          </button>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-700/50">
          <p className="text-slate-500 text-sm mb-4">Need help?</p>
          <a 
            href="mailto:admin@example.com"
            className="text-emerald-400 hover:text-emerald-300 font-semibold"
          >
            Contact Administrator
          </a>
        </div>
      </div>
    </div>
  );
}

export default Unauthorized;