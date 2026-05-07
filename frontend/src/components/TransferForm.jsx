import React, { useState } from 'react';
import api from '../api/axios';
import { Send, ShieldAlert, CheckCircle2 } from 'lucide-react';

const TransferForm = ({ onTransferSuccess }) => {
  const [toUserId, setToUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState([]);
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMsg('');
    setLoading(true);

    try {
      await api.post('/wallet/transfer', {
        toUserId,
        amount: parseFloat(amount),
      });

      setSuccessMsg(`$${parseFloat(amount).toFixed(2)} sent successfully!`);
      setToUserId('');
      setAmount('');

      if (onTransferSuccess) onTransferSuccess();

    } catch (err) {
      if (err.response?.status === 403 && err.response.data.error?.reasons) {
        setErrors(err.response.data.error.reasons);
      } else if (err.response?.status === 400 && err.response.data?.error?.issues?.length > 0) {
        setErrors(err.response.data.error.issues.map(i => i.message));
      } else {
        const message = err.response?.data?.error?.message || 'Transfer failed. Please try again.';
        setErrors([message]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur-md p-8 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <h3 className="text-xl font-bold tracking-tight text-white mb-6 flex items-center">
        <Send className="w-5 h-5 mr-3 text-indigo-400" />
        Send Money
      </h3>

      {/* Error message */}
      {errors.length > 0 && (
        <div className="mb-6 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl flex items-start shadow-sm">
          <ShieldAlert className="w-5 h-5 text-rose-400 mt-0.5 mr-3 shrink-0" />
          <div>
            <h4 className="text-rose-400 font-bold mb-1">Transfer Blocked</h4>
            <ul className="list-disc pl-5 text-rose-300/80 text-sm space-y-1 font-medium">
              {errors.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Success message */}
      {successMsg && (
        <div className="mb-6 flex items-center bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 mr-3 shrink-0" />
          <p className="text-emerald-400 font-medium text-sm">{successMsg}</p>
        </div>
      )}

      <form onSubmit={handleTransfer} className="space-y-5 relative z-10">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Recipient's Account ID
          </label>
          <input
            type="text"
            placeholder="Paste the recipient's Account ID here"
            className="w-full bg-black/20 border border-white/10 text-white rounded-xl px-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm placeholder-slate-600"
            value={toUserId}
            onChange={(e) => setToUserId(e.target.value)}
            required
          />
          <p className="mt-1.5 text-xs text-slate-600">Ask the recipient to share their Account ID from their profile.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Amount (USD)
          </label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">$</span>
            <input
              type="number"
              min="1"
              step="0.01"
              placeholder="0.00"
              className="w-full bg-black/20 border border-white/10 text-white rounded-xl pl-8 pr-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-lg placeholder-slate-600"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
        </div>

        <button
          disabled={loading}
          type="submit"
          className="w-full mt-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-semibold py-4 px-4 rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all duration-200 active:scale-[0.98] disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {loading ? 'Sending…' : 'Send Money'}
        </button>
      </form>
    </div>
  );
};

export default TransferForm;
