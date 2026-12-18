import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();

    if (isRegister && trimmedName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    if (!trimmedEmail) {
      setError('Please enter a valid email address.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await register(trimmedName, trimmedEmail, form.password);
      } else {
        await login(trimmedEmail, form.password);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-header">
          <div className="brand-logo"><BriefcaseBusiness size={22} /></div>
          <span className="brand-name">CareerTrack</span>
        </div>
        <div className="brand-message">
          <span className="eyebrow">YOUR CAREER, ORGANIZED</span>
          <h1>Make your next career move your best one.</h1>
          <p>One simple space to organize applications, track interviews, and stay focused on your goals.</p>
          <div className="brand-decoration">
            <div className="decoration-card"><span>Applications tracked</span><strong>Stay organized</strong></div>
            <div className="decoration-card"><span>Your next opportunity</span><strong>Starts here ↗</strong></div>
          </div>
        </div>
        <span className="brand-footer">© 2026 CareerTrack</span>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-wrap">
          <div className="mobile-brand"><div className="brand-logo"><BriefcaseBusiness size={18} /></div> CareerTrack</div>
          <span className="eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Start organizing your job search today.' : 'Enter your details to access your dashboard.'}</p>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {isRegister && (
              <label>
                Full name
                <div className="input-wrap">
                  <UserRound size={18} />
                  <input
                    required
                    minLength={2}
                    maxLength={50}
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                  />
                </div>
              </label>
            )}
            <label>
              Email address
              <div className="input-wrap">
                <Mail size={18} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
            </label>
            <label>
              Password
              <div className="input-wrap">
                <LockKeyhole size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            {error && <p className="error-message" role="alert">{error}</p>}
            <button className="primary-button auth-submit" disabled={loading}>
              {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'} <span>→</span>
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
