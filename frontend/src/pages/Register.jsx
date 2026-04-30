import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { registerUser } from '../api';
import toast from 'react-hot-toast';
import { Mail, Lock, User, Eye, EyeOff, UserPlus } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (form.password.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setLoading(true);
    try {
      const { data } = await registerUser({ name: form.name, email: form.email, password: form.password });
      login(data, data.token);
      toast.success(`Welcome to EcoShare, ${data.name}! 🌿`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const emailValid = form.email && /\.(edu|ac\.in|college\.edu|in)$/.test(form.email);

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-art">
          <div className="art-circle art-c1" />
          <div className="art-circle art-c2" />
          <div className="art-circle art-c3" />
          <div className="art-content">
            <div className="art-logo">🌿</div>
            <h1 className="art-title">Join EcoShare</h1>
            <p className="art-subtitle">Your campus community ride-sharing platform</p>
            <div className="art-features">
              <div className="art-feat">✅ Verified campus users only</div>
              <div className="art-feat">💰 Split costs with classmates</div>
              <div className="art-feat">🚲 Car & bike sharing</div>
              <div className="art-feat">📍 Live ride tracking</div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="auth-card-header">
            <div className="auth-icon"><UserPlus size={28} /></div>
            <h2>Create Account</h2>
            <p>Use your institutional email to register</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <div className="input-wrap">
                <User size={16} className="input-icon" />
                <input id="name" type="text" name="name" value={form.name}
                  onChange={handleChange} placeholder="John Doe" required />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="reg-email">Institutional Email</label>
              <div className="input-wrap">
                <Mail size={16} className="input-icon" />
                <input id="reg-email" type="email" name="email" value={form.email}
                  onChange={handleChange} placeholder="you@college.edu" required />
                {form.email && (
                  <span className={`email-check ${emailValid ? 'check-ok' : 'check-err'}`}>
                    {emailValid ? '✓' : '✗'}
                  </span>
                )}
              </div>
              <span className="field-hint">Only .edu, .ac.in, or .in emails are accepted</span>
            </div>

            <div className="form-group">
              <label htmlFor="reg-password">Password</label>
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input id="reg-password" type={showPass ? 'text' : 'password'} name="password"
                  value={form.password} onChange={handleChange} placeholder="Min 6 characters" required />
                <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input id="confirmPassword" type={showPass ? 'text' : 'password'} name="confirmPassword"
                  value={form.confirmPassword} onChange={handleChange} placeholder="Repeat password" required />
              </div>
              {form.password && form.confirmPassword && (
                <span className={`field-hint ${form.password === form.confirmPassword ? 'hint-ok' : 'hint-err'}`}>
                  {form.password === form.confirmPassword ? '✓ Passwords match' : '✗ Passwords do not match'}
                </span>
              )}
            </div>

            <button type="submit" className="btn-primary btn-full" disabled={loading}>
              {loading ? <span className="spinner-sm" /> : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
