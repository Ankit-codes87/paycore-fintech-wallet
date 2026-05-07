import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import TransferForm from '../components/TransferForm';
import { LogOut, Activity, ArrowUpRight, ArrowDownLeft, Wallet, Copy, Check, ShieldCheck, ShieldAlert } from 'lucide-react';

const FRAUD_API = 'http://localhost:8000';

const Dashboard = () => {
  const navigate = useNavigate();
  const [balance, setBalance] = useState(0);
  const [currency, setCurrency] = useState('USD');
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [fraudStats, setFraudStats] = useState(null);

  const userId = localStorage.getItem('userId');
  const token  = localStorage.getItem('token');

  // ── Fetch wallet data ──────────────────────────────────────────
  const fetchDashboardData = useCallback(async () => {
    try {
      const [balRes, histRes] = await Promise.all([
        api.get('/wallet/balance'),
        api.get('/wallet/history'),
      ]);
      setBalance(balRes.data.data.balance);
      setCurrency(balRes.data.data.currency);
      setHistory(histRes.data.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    }
  }, []);

  // ── Fetch fraud analytics from FastAPI ─────────────────────────
  const fetchFraudStats = useCallback(async () => {
    try {
      const res = await fetch(`${FRAUD_API}/analytics/summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFraudStats(data);
      }
    } catch {
      // Fraud service not running — silently skip
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
    fetchFraudStats();
  }, [fetchDashboardData, fetchFraudStats]);

  // ── Copy Account ID ────────────────────────────────────────────
  const copyAccountId = () => {
    navigator.clipboard.writeText(userId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── Logout ─────────────────────────────────────────────────────
  const handleLogout = () => {
    api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    navigate('/login');
  };

  // ── Friendly transaction label ─────────────────────────────────
  const txLabel = (tx) => {
    if (tx.type === 'DEPOSIT') return 'Money Added';
    if (tx.type === 'WITHDRAWAL') return 'Withdrawal';
    if (tx.type === 'TRANSFER') return 'Money Sent';
    if (tx.type === 'REFUND') return 'Refund';
    return tx.type;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-gray-200 font-sans">

      {/* ── Navbar ──────────────────────────────────────────────── */}
      <nav className="bg-slate-900/50 backdrop-blur-md border-b border-white/10 px-6 py-4 flex justify-between items-center sticky top-0 z-50 shadow-sm">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-500 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">PayCore.</span>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center text-sm font-semibold text-slate-300 hover:text-white transition-colors bg-white/5 px-4 py-2 rounded-lg hover:bg-white/10"
        >
          <LogOut className="w-4 h-4 mr-2 opacity-70" /> Sign Out
        </button>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

        {/* ── Account ID Banner ───────────────────────────────────── */}
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold mb-1">Your Account ID</p>
            <p className="font-mono text-sm text-slate-300 break-all">{userId}</p>
          </div>
          <button
            onClick={copyAccountId}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0
              ${copied
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10 hover:text-white'}`}
          >
            {copied ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy ID</>}
          </button>
          <p className="text-xs text-slate-600 sm:hidden">Share this ID with others so they can send you money.</p>
        </div>
        <p className="text-xs text-slate-600 -mt-6 hidden sm:block pl-1">Share your Account ID with others so they can send you money.</p>

        {/* ── Balance Card ────────────────────────────────────────── */}
        <div className="relative overflow-hidden bg-slate-900 border border-white/10 rounded-3xl p-8 sm:p-14 shadow-2xl">
          <div className="absolute top-0 right-0 w-full h-full pointer-events-none">
            <div className="absolute -top-[50%] -right-[10%] w-[60%] h-[150%] bg-emerald-500/10 rotate-12 blur-[100px] rounded-full"></div>
            <div className="absolute bottom-0 left-[10%] w-[40%] h-[50%] bg-indigo-500/10 blur-[80px] rounded-full"></div>
          </div>
          <div className="absolute top-8 right-10 opacity-10 pointer-events-none">
            <Wallet className="w-40 h-40 text-emerald-400" />
          </div>

          <div className="relative z-10 flex flex-col justify-center min-h-[160px]">
            <p className="text-slate-400 font-semibold tracking-widest text-xs uppercase mb-4 flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
              Available Balance
            </p>
            <h1 className="text-6xl sm:text-8xl font-extrabold text-emerald-400 tracking-tighter flex items-baseline drop-shadow-sm">
              <span className="text-4xl sm:text-6xl opacity-50 mr-2">$</span>
              {parseFloat(balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span className="text-2xl text-emerald-500/50 ml-4 font-mono font-medium border border-emerald-500/20 bg-emerald-500/5 px-3 py-1 rounded-xl hidden sm:block">
                {currency}
              </span>
            </h1>
            <p className="mt-4 text-slate-500 text-sm">Your wallet is active and ready to use.</p>
          </div>
        </div>

        {/* ── Main Grid ───────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Send Money + Fraud Stats */}
          <div className="lg:col-span-1 space-y-6">
            <TransferForm onTransferSuccess={() => { fetchDashboardData(); fetchFraudStats(); }} />

            {/* Fraud Protection Panel */}
            <div className="bg-slate-900/50 border border-white/10 rounded-2xl p-6">
              <h3 className="font-bold text-white flex items-center gap-2 mb-4 text-base">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Fraud Protection
              </h3>

              {fraudStats && fraudStats.total_analyzed > 0 ? (
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Transactions checked</span>
                    <span className="text-white font-semibold">{fraudStats.total_analyzed}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Approved</span>
                    <span className="text-emerald-400 font-semibold">
                      {fraudStats.action_breakdown?.approved ?? 0}
                      <span className="text-slate-500 font-normal ml-1">
                        ({fraudStats.action_breakdown?.approval_rate ?? 0}%)
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Flagged / Blocked</span>
                    <span className="text-rose-400 font-semibold">
                      {(fraudStats.action_breakdown?.flagged ?? 0) + (fraudStats.action_breakdown?.rejected ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">ML anomalies detected</span>
                    <span className="text-amber-400 font-semibold">{fraudStats.ml_anomalies_detected ?? 0}</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-white/5 text-xs text-slate-600">
                    Powered by IsolationForest ML + rule engine
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <ShieldAlert className="w-8 h-8 text-slate-700 mx-auto mb-2" />
                  <p className="text-slate-500 text-sm">
                    {fraudStats === null
                      ? 'Fraud service offline'
                      : 'No transactions analyzed yet'}
                  </p>
                  {fraudStats === null && (
                    <p className="text-slate-700 text-xs mt-1">
                      Start the fraud service: <code className="text-slate-600">uvicorn main:app --port 8000</code>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-2">
            <div className="bg-slate-900/50 backdrop-blur-md rounded-2xl shadow-xl border border-white/10 overflow-hidden flex flex-col h-full">
              <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between bg-black/20">
                <h3 className="font-bold tracking-tight text-white flex items-center text-lg">
                  <Activity className="w-5 h-5 mr-3 text-indigo-400" />
                  Transaction History
                </h3>
                <span className="text-xs text-slate-500 font-medium">
                  {history.length} transaction{history.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="divide-y divide-white/5 max-h-[600px] overflow-y-auto">
                {history.length === 0 ? (
                  <div className="p-10 text-center">
                    <Wallet className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">No transactions yet.</p>
                    <p className="text-slate-600 text-sm mt-1">Send money using the form on the left to get started.</p>
                  </div>
                ) : (
                  history.map((tx) => {
                    const isOutgoing = tx.senderId === userId && tx.type !== 'DEPOSIT';
                    const Icon = isOutgoing ? ArrowUpRight : ArrowDownLeft;
                    const colorClass = isOutgoing ? 'text-slate-200' : 'text-emerald-400';
                    const bgIconClass = isOutgoing
                      ? 'bg-white/5 text-slate-400 border border-white/10'
                      : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';

                    return (
                      <div key={tx.id} className="p-5 flex items-center justify-between hover:bg-white/5 transition-colors group cursor-default">
                        <div className="flex items-center space-x-4">
                          <div className={`p-3 rounded-xl shadow-sm ${bgIconClass} group-hover:scale-105 transition-transform`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-200 tracking-tight">{txLabel(tx)}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {new Date(tx.createdAt).toLocaleDateString(undefined, {
                                month: 'short', day: 'numeric',
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className={`font-bold text-lg tracking-tight ${colorClass}`}>
                            {isOutgoing ? '-' : '+'}${parseFloat(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </p>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest mt-1
                            ${tx.status === 'COMPLETED' ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {tx.status === 'COMPLETED' ? '✓ Done' : tx.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
