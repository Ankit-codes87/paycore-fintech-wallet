import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { Wallet, ArrowRight } from 'lucide-react';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.data.token);
      localStorage.setItem('userId', res.data.data.id);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Incorrect email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex font-sans text-gray-200">

      {/* Left Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-slate-900 items-center justify-center">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-900/40 via-purple-900/20 to-slate-950 opacity-80"></div>
        <div className="absolute -top-[30%] -left-[10%] w-[70%] h-[70%] rounded-full bg-indigo-600/20 blur-[120px]"></div>
        <div className="absolute top-[40%] right-[10%] w-[50%] h-[50%] rounded-full bg-purple-600/20 blur-[100px]"></div>

        <div className="relative z-10 p-16 max-w-2xl text-left">
          <div className="flex items-center space-x-3 mb-8">
            <div className="bg-indigo-500 p-3 rounded-xl shadow-lg shadow-indigo-500/30">
              <Wallet className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight text-white">PayCore.</span>
          </div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-6 tracking-tight">
            Your money, <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">safe and simple.</span>
          </h1>
          <p className="text-xl text-slate-400 leading-relaxed max-w-lg mb-8">
            Send money instantly, check your balance, and track every transaction — all in one place.
          </p>
          <div className="flex flex-col gap-3">
            {['Instant money transfers', 'Real-time balance updates', 'Full transaction history', 'Fraud protection on every payment'].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-slate-300">
                <div className="w-2 h-2 rounded-full bg-indigo-400 shrink-0"></div>
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-slate-950 z-10 w-full">
        <div className="mx-auto w-full max-w-md">

          <div className="lg:hidden flex items-center space-x-2 mb-10">
            <div className="bg-indigo-500 p-2 rounded-lg">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">PayCore.</span>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white mb-2">Welcome back!</h2>
          <p className="text-slate-400 text-sm mb-10">Sign in to access your wallet.</p>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 px-4 py-3 rounded-xl mb-6 text-sm font-medium flex items-center">
              <span className="mr-2">⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email Address</label>
              <input
                type="email"
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all placeholder-slate-600"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
              <input
                type="password"
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all placeholder-slate-600"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70"
            >
              {loading ? 'Signing in…' : <> Sign In <ArrowRight className="ml-2 w-4 h-4" /> </>}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
              Create one — it's free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
