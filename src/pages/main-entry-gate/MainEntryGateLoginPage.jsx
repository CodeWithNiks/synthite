import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/common/BrandMark';
import { Icon } from '../../components/common/Icon';
import { LoginTruckHero } from '../../components/common/LoginTruckHero';
import { ThemeToggleButton } from '../../components/common/ThemeToggleButton';
import { useToast } from '../../components/common/Toast';
import { authService } from '../../services/authService';

export function MainEntryGateLoginPage() {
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
        role: 'Gate Entry Operator',
      });
      showToast({
        variant: 'success',
        title: 'Signed In',
        message: `Welcome, ${session.operatorName}.`,
      });
      navigate('/main-entry-gate/terminal', { replace: true });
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
    <div className="min-h-screen bg-surface text-ink-primary flex">
      {/* Full-height blueprint truck panel (no navbar above it) */}
      <LoginTruckHero />

      <div className="flex-1 min-w-0 flex flex-col relative">
        {/* No navbar: theme toggle floats at the top right */}
        <div className="absolute top-4 right-4 z-20">
          <ThemeToggleButton />
        </div>

        <main className="flex-1 min-w-0 flex flex-col items-center justify-center gap-5 p-4 lg:p-6">
          {/* Logo on small screens (the truck panel is hidden there) */}
          <Link to="/" className="lg:hidden inline-flex items-center">
            <BrandMark />
          </Link>

          <section className="w-full max-w-[420px] uws-card rounded-none p-5 sm:p-6 animate-surface-enter">
            <div className="mb-5">
              <h1 className="font-display text-headline-md sm:text-headline-lg text-ink-primary">
                Gate Entry Operator Login
              </h1>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="mainGateOperatorId"
                  className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                >
                  Operator ID
                </label>
                <input
                  id="mainGateOperatorId"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter Operator ID"
                  value={operatorId}
                  onChange={(e) => setOperatorId(e.target.value)}
                  className="uws-input rounded-none font-mono text-mono-md"
                />
              </div>

              <div>
                <label
                  htmlFor="mainGatePassword"
                  className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="mainGatePassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="uws-input rounded-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-1 transition-colors duration-state ease-state"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full uws-btn-primary rounded-none mt-2 "
              >
                {isSubmitting ? 'Signing in...' : 'Login'}
                <Icon name="arrow_forward" size={18} />
              </button>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
}
