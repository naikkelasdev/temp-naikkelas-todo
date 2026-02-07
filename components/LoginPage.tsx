import React from 'react';
import { Icons } from './Icons';
import { authService } from '../services/authService';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await authService.login(email, password);
      // App.tsx will detect auth state change
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface-light dark:bg-surface-dark text-text-primary-light dark:text-text-primary-dark antialiased min-h-screen flex flex-col">
      <div className="relative h-[42vh] w-full bg-card-peach-light dark:bg-surface-dark dark:bg-gradient-to-b dark:from-card-peach-dark/30 dark:to-surface-dark flex items-center justify-center overflow-hidden rounded-b-[3rem]">
        {/* ... existing header art ... */}
        <div className="absolute top-10 right-10 w-64 h-64 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-icon-yellow/10 rounded-full blur-2xl"></div>
        <div className="relative z-10 flex flex-col items-center justify-center transform translate-y-4">
          <div className="w-48 h-48 bg-white dark:bg-white/5 rounded-full shadow-soft flex items-center justify-center relative mb-4 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.05)]">
            <Icons.Clock className="w-24 h-24 text-primary" strokeWidth={1.5} />
            <div className="absolute -right-4 top-0 bg-card-purple-light p-3 rounded-2xl shadow-sm rotate-12">
              <Icons.CheckCircle className="text-icon-purple w-8 h-8" />
            </div>
            <div className="absolute -left-2 bottom-4 bg-card-mint-light p-3 rounded-2xl shadow-sm -rotate-12">
              <Icons.Calendar className="text-icon-mint w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col px-8 pt-8 pb-6">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Welcome Back</h1>
          <p className="text-text-secondary-light dark:text-text-secondary-dark">Let's get your schedule organized.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5 w-full max-w-sm mx-auto flex-1">
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm text-center">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <div className="text-gray-400 group-focus-within:text-primary transition-colors">
                  <Icons.Mail size={20} />
                </div>
              </div>
              <input
                className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-800/50 border-transparent dark:border-gray-700 focus:border-primary focus:bg-white dark:focus:bg-gray-800 focus:ring-0 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 transition-all duration-200 shadow-sm outline-none"
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <div className="text-gray-400 group-focus-within:text-primary transition-colors">
                  <Icons.Lock size={20} />
                </div>
              </div>
              <input
                className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-800/50 border-transparent dark:border-gray-700 focus:border-primary focus:bg-white dark:focus:bg-gray-800 focus:ring-0 rounded-2xl text-gray-900 dark:text-white placeholder-gray-400 transition-all duration-200 shadow-sm outline-none"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="flex justify-end">
              <a className="text-sm font-semibold text-primary hover:text-primary-hover transition-colors" href="#">Forgot Password?</a>
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-4 rounded-full shadow-[0_0_20px_rgba(255,107,74,0.3)] transform transition hover:-translate-y-0.5 active:translate-y-0 text-lg disabled:opacity-70 disabled:cursor-not-allowed"
            type="submit"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100 dark:border-gray-800"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="px-4 bg-surface-light dark:bg-surface-dark text-xs text-gray-400 uppercase tracking-wider">Or continue with</span>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-gray-100 dark:border-gray-700 rounded-2xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors group bg-white dark:bg-surface-dark shadow-sm"
              type="button"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
              </svg>
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">Sign in with Google</span>
            </button>
          </div>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Don't have an account?
            <a className="font-bold text-primary hover:text-primary-hover transition-colors ml-1" href="#">Sign Up</a>
          </p>
        </div>
      </div>
    </div>
  );
};