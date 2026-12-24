import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/common/BrandMark';
import { Icon } from '../../components/common/Icon';
import { LoginTruckHero } from '../../components/common/LoginTruckHero';
import { useToast } from '../../components/common/Toast';
import { authService } from '../../services/authService';

export function ParkingBayLoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [operatorId, setOperatorId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    try {
      const session = await authService.login({
        operatorId,
        password,
        role: 'Parking Bay',
      });
      showToast({
        variant: 'success',
        title: 'Display Connected',
        message: `Welcome, ${session.operatorName}.`,
      });
      navigate('/parking-bay/display', { replace: true });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Sign In Failed',
        message: err.message || 'Unable to sign in.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070E1A] text-white flex">
      {/* Full-height blueprint truck panel (no navbar above it) */}
      <LoginTruckHero />

      <div className="flex-1 min-w-0 flex flex-col relative">
        <main className="flex-1 min-w-0 flex flex-col items-center justify-center gap-5 p-4 lg:p-6">
          {/* Logo on small screens (the truck panel is hidden there) */}
          <Link to="/" className="lg:hidden inline-flex items-center">
            <BrandMark light />
          </Link>

          <section className="w-full max-w-[420px] bg-[#0F172A] border border-[#334155] rounded-none p-5 sm:p-6 shadow-2xl animate-surface-enter">
            <div className="mb-5">
              <h1 className="font-display text-headline-lg text-white">
                Parking Bay TV Login
              </h1>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="parkingTerminalId"
                  className="block text-label-lg text-[#E2E8F0] mb-1.5"
                >
                  Terminal ID
                </label>
                <input
                  id="parkingTerminalId"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter Terminal ID"
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  className="w-full bg-[#1E293B] border border-[#334155] rounded-none px-3 py-2 text-body-md text-white placeholder:text-[#64748B] font-mono text-mono-md focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label
                  htmlFor="parkingPassword"
                  className="block text-label-lg text-[#E2E8F0] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="parkingPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#1E293B] border border-[#334155] rounded-none px-3 py-2 pr-10 text-body-md text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-white p-1 transition-colors duration-state ease-state"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-9 w-full bg-[#1D4ED8] hover:bg-[#2563EB] text-white font-semibold text-body-sm rounded-none inline-flex items-center justify-center gap-2 transition-colors duration-state ease-state mt-2"
              >
                {isSubmitting ? 'Connecting...' : 'Login'}
                <Icon name="arrow_forward" size={18} />
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
