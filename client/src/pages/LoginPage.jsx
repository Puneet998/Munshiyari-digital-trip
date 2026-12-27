import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mountain, Phone, ShieldAlert, ArrowRight, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [mobileNumber, setMobileNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithMobile } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleaned = mobileNumber.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit registered mobile number.');
      return;
    }

    setLoading(true);
    try {
      await loginWithMobile(cleaned);
      navigate('/');
    } catch (err) {
      setError(
        err.response?.data?.error ||
          'Unable to verify mobile number. Please check your connection or contact a coordinator.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen himalayan-gradient flex flex-col justify-center items-center p-4 text-white">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-skyaccent-400/20 border border-skyaccent-400/40 flex items-center justify-center">
            <Mountain className="w-8 h-8 text-skyaccent-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Munsiyari Retreat Connect 2026</h1>
          <p className="text-sm text-sky-200/80">
            Himalayan Leadership Retreat Companion • 20 Participants
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white text-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
          <div>
            <label htmlFor="mobile" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Registered Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="Enter 10-digit mobile number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-mountain-500 text-base"
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <span>{loading ? 'Verifying...' : 'Enter Retreat Companion'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-mountain-600 shrink-0 mt-0.5" />
            <p>
              <strong>Convenience Access:</strong> No OTP or password is used. Mobile number login is
              for a closed, trusted trip group and does not prove identity or grant admin rights.
            </p>
          </div>
        </form>

        <Link
          to="/emergency"
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-600/90 hover:bg-red-600 text-white text-sm font-semibold shadow-lg transition"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Emergency Center (Available Without Login)</span>
        </Link>
      </div>
    </div>
  );
}
