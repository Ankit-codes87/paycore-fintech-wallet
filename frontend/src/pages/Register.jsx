import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import { Wallet, UserPlus, ArrowRight, ShieldCheck } from 'lucide-react';

const Register = () => {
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
      const res = await api.post('/auth/register', { email, password });
      localStorage.setItem('token', res.data.data.token);
      localStorage.setItem('userId', res.data.data.id);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex font-sans text-gray-200">

      {/* Left Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-slate-950 z-10 w-full relative">
        <div className="mx-auto w-full max-w-md">

          <div className="flex items-center space-x-2 mb-10">
            <div className="bg-emerald-500 p-2 rounded-lg shadow-lg shadow-emerald-500/30">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-white">PayCore.</span>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-white mb-2">Create your account</h2>
          <p className="text-slate-400 text-sm mb-10">Sign up for free and get your wallet instantly.</p>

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
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all placeholder-slate-600"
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
                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all placeholder-slate-600"
                placeholder="Choose a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-semibold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-70"
            >
              {loading ? 'Creating account…' : <> Create Account <ArrowRight className="ml-2 w-4 h-4" /> </>}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Your account is protected. We never share your personal information.</span>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-emerald-400 hover:text-emerald-300 transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-slate-900 items-center justify-center">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-bl from-emerald-900/30 via-slate-900 to-slate-950 opacity-90"></div>
        <div className="absolute top-[20%] left-[20%] w-[60%] h-[60%] rounded-full bg-emerald-600/10 blur-[130px]"></div>
        <div className="absolute -bottom-[20%] right-[10%] w-[50%] h-[50%] rounded-full bg-teal-600/20 blur-[120px]"></div>

        <div className="relative z-10 p-16 max-w-2xl text-left">
          <div className="flex items-center space-x-3 mb-8">
            <div className="bg-emerald-500 p-3 rounded-xl shadow-lg shadow-emerald-500/30">
              <UserPlus className="w-8 h-8 text-white" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight text-white">Join PayCore.</span>
          </div>
          <h1 className="text-5xl font-bold text-white leading-tight mb-6 tracking-tight">
            Set up your wallet <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">in seconds.</span>
          </h1>
          <p className="text-xl text-slate-400 leading-relaxed max-w-lg mb-8">
            No paperwork, no waiting. Create an account and start sending and receiving money right away.
          </p>
          <div className="flex flex-col gap-3">
            {['Free to sign up', 'Instant wallet activation', 'Send money to anyone', 'Protected by fraud detection'].map((feature) => (
              <div key={feature} className="flex items-center gap-3 text-slate-300">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></div>
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
