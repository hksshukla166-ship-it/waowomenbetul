import { useState } from 'react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { UserProfile } from '../shared/types.ts';

export function LoginPage() {
  const { setSession, navigate, notify } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await setSession(res.token, res.user);
      notify(`Welcome back, ${res.user.fullName}.`);
      navigate(res.user.role === 'ADMIN' ? '/admin' : '/account');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
      <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">WAO WOMAN Account</p>
          <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Sign In</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#4A3028] disabled:opacity-60"
          >
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p className="text-center text-xs font-semibold text-[#795548]">
          New to WAO WOMAN?{' '}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="font-extrabold text-[#3E2723] underline underline-offset-4"
          >
            Create Account
          </button>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { setSession, navigate, notify } = useStore();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      await setSession(res.token, res.user);
      notify('Your account has been created.');
      navigate('/account');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16 lg:py-24">
      <div className="bg-[#FAF8F5] border border-[#E9DED2] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#795548]">Join WAO WOMAN</p>
          <h1 className="font-display font-extrabold text-3xl text-[#3E2723]">Create Account</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Full Name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm tabular-nums focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#4A3028] mb-2">
              Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-[#E9DED2] px-4 py-3 text-sm focus:outline-none focus:border-[#3E2723]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 bg-[#3E2723] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#4A3028] disabled:opacity-60"
          >
            {busy ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-xs font-semibold text-[#795548]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-extrabold text-[#3E2723] underline underline-offset-4"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}
