import React, { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useTrading } from '../context/TradingContext';

export const SecurityLockModal: React.FC = () => {
  const { isLocked, setIsLocked, mpin, biometricEnabled, pushToast } = useTrading();
  const [digits, setDigits] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [verifyingBio, setVerifyingBio] = useState<boolean>(false);

  if (!isLocked) return null;

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    setError('');
    const next = digits + d;
    setDigits(next);
    if (next.length === 4) {
      if (next === mpin) {
        window.setTimeout(() => {
          setIsLocked(false);
          setDigits('');
          pushToast({ title: 'Session Unlocked', message: 'Welcome back to Vektor.', tone: 'bull' });
        }, 120);
      } else {
        setError(`Incorrect MPIN. Demo PIN is ${mpin}.`);
        window.setTimeout(() => setDigits(''), 400);
      }
    }
  };

  const handleBiometric = () => {
    setVerifyingBio(true);
    setError('');
    window.setTimeout(() => {
      setVerifyingBio(false);
      setIsLocked(false);
      setDigits('');
      pushToast({ title: 'Biometric Verified', message: 'Unlocked via device sensor.', tone: 'bull' });
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/92 backdrop-blur-md p-4">
      <div className="w-full max-w-xs rounded-3xl border border-slate-700/80 bg-[#131E33] p-6 text-center shadow-2xl">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/15 text-[#00C853] flex items-center justify-center mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-white tracking-tight">Enter 4-Digit MPIN</h2>
        <p className="text-xs text-slate-400 mt-1">
          Demo PIN: <span className="font-mono text-slate-200">{mpin}</span>
        </p>

        {/* PIN Indicators */}
        <div className="flex items-center justify-center gap-3.5 my-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border transition-all ${
                idx < digits.length
                  ? 'bg-[#00C853] border-[#00C853] scale-110'
                  : 'border-slate-500 bg-transparent'
              }`}
            />
          ))}
        </div>

        {error && <div className="text-xs text-[#FF3D00] font-medium mb-3">{error}</div>}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 max-w-[230px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              onClick={() => handleDigit(n)}
              className="h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-800 font-mono text-lg font-semibold text-white transition-colors"
            >
              {n}
            </button>
          ))}

          {biometricEnabled ? (
            <button
              onClick={handleBiometric}
              disabled={verifyingBio}
              title="Unlock with Biometric"
              className={`h-12 rounded-xl border border-emerald-500/35 flex items-center justify-center transition-colors ${
                verifyingBio
                  ? 'bg-[#00C853] text-white'
                  : 'bg-emerald-500/12 text-[#00C853] hover:bg-emerald-500/20'
              }`}
            >
              <Fingerprint className="w-5 h-5" />
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-800 font-mono text-lg font-semibold text-white transition-colors"
          >
            0
          </button>

          <button
            onClick={() => setDigits((d) => d.slice(0, -1))}
            aria-label="Delete digit"
            className="h-12 rounded-xl bg-[#0F172A] hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 transition-colors"
          >
            <Delete className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
