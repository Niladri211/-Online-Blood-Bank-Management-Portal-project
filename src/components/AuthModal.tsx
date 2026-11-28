import React, { useState, useEffect } from 'react';
import { useAuth, DEMO_PRESETS } from '../context/AuthContext';
import { Role } from '../types';
import { getActiveExecutionMode } from '../api/client';
import {
  Lock,
  Mail,
  User as UserIcon,
  Phone,
  ShieldCheck,
  Eye,
  EyeOff,
  Building2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Droplet,
  Loader2,
  X,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onSuccessRedirect?: (role: Role) => void;
}

interface LoginFormState {
  email: string;
  password: string;
  showPassword: boolean;
}

interface RegisterFormState {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  role: 'DONOR' | 'REQUESTER';
  bloodGroup: string;
  dateOfBirth: string;
  gender: string;
  city: string;
  termsAccepted: boolean;
}

const INITIAL_LOGIN_STATE: LoginFormState = {
  email: '',
  password: '',
  showPassword: false,
};

const INITIAL_REGISTER_STATE: RegisterFormState = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  showPassword: false,
  role: 'DONOR',
  bloodGroup: '',
  dateOfBirth: '',
  gender: '',
  city: '',
  termsAccepted: false,
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDER_OPTIONS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onSuccessRedirect,
}) => {
  const { login, registerUser, switchRole } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  // Independent Form States
  const [loginForm, setLoginForm] = useState<LoginFormState>(INITIAL_LOGIN_STATE);
  const [regForm, setRegForm] = useState<RegisterFormState>(INITIAL_REGISTER_STATE);

  // Status & Validation States
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [presetLoading, setPresetLoading] = useState<Role | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reset lifecycle: ensure clean forms whenever the modal opens fresh
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setLoginForm({ ...INITIAL_LOGIN_STATE });
      setRegForm({ ...INITIAL_REGISTER_STATE });
      setFieldErrors({});
      setTouched({});
      setError('');
      setSuccessMsg('');
    } else {
      // Clear sensitive password data from memory on close
      setLoginForm((prev) => ({ ...prev, password: '' }));
      setRegForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  // Handle switching between Sign In and Create New Account
  const handleTabSwitch = (newMode: 'login' | 'register') => {
    if (newMode === mode) return;
    // Clear sensitive password memory when switching forms
    setLoginForm((prev) => ({ ...prev, password: '', showPassword: false }));
    setRegForm((prev) => ({ ...prev, password: '', confirmPassword: '', showPassword: false }));
    setError('');
    setSuccessMsg('');
    setFieldErrors({});
    setTouched({});
    setMode(newMode);
  };

  // Password strength meter calculation
  const calculatePasswordStrength = (pwd: string) => {
    if (!pwd) {
      return { score: 0, label: 'Neutral', color: 'bg-slate-200', textClass: 'text-slate-400' };
    }
    let score = 0;
    if (pwd.length >= 6) score += 20;
    if (pwd.length >= 8) score += 20;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 20;
    if (/[0-9]/.test(pwd)) score += 20;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 20;

    if (score < 40) {
      return { score: Math.max(score, 25), label: 'Weak', color: 'bg-red-500', textClass: 'text-red-600' };
    }
    if (score < 80) {
      return { score, label: 'Fair', color: 'bg-amber-500', textClass: 'text-amber-600' };
    }
    return { score: 100, label: 'Strong', color: 'bg-emerald-600', textClass: 'text-emerald-600' };
  };

  const strength = calculatePasswordStrength(regForm.password);

  // Field-level validators
  const validateField = (field: string, value: any): string => {
    switch (field) {
      case 'fullName':
        if (!value || !value.trim()) return 'Full legal name is required.';
        if (value.trim().length < 2) return 'Name must be at least 2 characters.';
        return '';
      case 'email':
        if (!value || !value.trim()) return 'Email address is required.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
          return 'Please provide a valid email address (e.g. name@example.org).';
        }
        return '';
      case 'phone':
        if (!value || !value.trim()) return 'Contact phone number is required for dispatch.';
        if (!/^\+?[\d\s\-().]{7,20}$/.test(value.trim())) {
          return 'Please enter a valid phone number (minimum 7 digits).';
        }
        return '';
      case 'password':
        if (!value) return 'Password is required.';
        if (value.length < 6) return 'Password must be at least 6 characters.';
        return '';
      case 'confirmPassword':
        if (!value) return 'Please confirm your password.';
        if (value !== regForm.password) return 'Passwords do not match.';
        return '';
      case 'bloodGroup':
        if (regForm.role === 'DONOR' && !value) {
          return 'Please select a blood group.';
        }
        return '';
      case 'dateOfBirth':
        if (regForm.role === 'DONOR') {
          if (!value) return 'Date of birth is required.';
          const dobDate = new Date(value);
          const today = new Date();
          let age = today.getFullYear() - dobDate.getFullYear();
          const m = today.getMonth() - dobDate.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
            age--;
          }
          if (age < 18) return 'Voluntary blood donors must be at least 18 years old.';
          if (age > 100 || dobDate > today) return 'Please enter a valid date of birth.';
        }
        return '';
      case 'gender':
        if (regForm.role === 'DONOR' && !value) {
          return 'Please select a gender.';
        }
        return '';
      case 'city':
        if (!value || !value.trim()) return 'City is required for regional blood network routing.';
        return '';
      case 'termsAccepted':
        if (!value) return 'You must accept the terms and clinical privacy protocols.';
        return '';
      default:
        return '';
    }
  };

  const handleRegBlur = (field: keyof RegisterFormState) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const errorMsg = validateField(field, regForm[field]);
    setFieldErrors((prev) => ({ ...prev, [field]: errorMsg }));
  };

  // Submit Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!loginForm.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginForm.email.trim())) {
      setError('Please provide a valid email address.');
      return;
    }
    if (!loginForm.password) {
      setError('Password is required.');
      return;
    }

    setLoading(true);
    try {
      const authedUser = await login(loginForm.email.trim(), loginForm.password);
      // Clear password from memory immediately upon authentication
      setLoginForm((prev) => ({ ...prev, password: '' }));
      onClose();
      if (onSuccessRedirect) onSuccessRedirect(authedUser.role);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Submit Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validate all registration fields
    const errors: Record<string, string> = {
      fullName: validateField('fullName', regForm.fullName),
      email: validateField('email', regForm.email),
      phone: validateField('phone', regForm.phone),
      password: validateField('password', regForm.password),
      confirmPassword: validateField('confirmPassword', regForm.confirmPassword),
      city: validateField('city', regForm.city),
      termsAccepted: validateField('termsAccepted', regForm.termsAccepted),
    };

    if (regForm.role === 'DONOR') {
      errors.bloodGroup = validateField('bloodGroup', regForm.bloodGroup);
      errors.dateOfBirth = validateField('dateOfBirth', regForm.dateOfBirth);
      errors.gender = validateField('gender', regForm.gender);
    }

    // Filter active errors
    const activeErrors: Record<string, string> = {};
    Object.keys(errors).forEach((key) => {
      if (errors[key]) activeErrors[key] = errors[key];
    });

    if (Object.keys(activeErrors).length > 0) {
      setFieldErrors(activeErrors);
      // Mark all erroneous fields as touched to show messages
      const allTouched: Record<string, boolean> = {};
      Object.keys(errors).forEach((key) => {
        allTouched[key] = true;
      });
      setTouched(allTouched);
      setError('Please resolve the highlighted validation errors before submitting.');
      return;
    }

    setLoading(true);
    try {
      const registeredUser = await registerUser({
        email: regForm.email.trim(),
        password: regForm.password,
        fullName: regForm.fullName.trim(),
        phoneNumber: regForm.phone.trim(),
        role: regForm.role,
        city: regForm.city.trim(),
        bloodGroup: regForm.role === 'DONOR' ? regForm.bloodGroup : undefined,
        dateOfBirth: regForm.role === 'DONOR' ? regForm.dateOfBirth : undefined,
        gender: regForm.role === 'DONOR' ? regForm.gender : undefined,
      });

      // Clear password values immediately from memory
      setRegForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setSuccessMsg('Account created successfully! Entering portal...');

      setTimeout(() => {
        onClose();
        if (onSuccessRedirect) onSuccessRedirect(registeredUser.role);
      }, 1000);
    } catch (err: any) {
      const backendMessage = err.message || 'Registration failed. Please check your inputs.';
      setError(backendMessage);
      if (backendMessage.toLowerCase().includes('email')) {
        setFieldErrors((prev) => ({ ...prev, email: backendMessage }));
        setTouched((prev) => ({ ...prev, email: true }));
      }
    } finally {
      setLoading(false);
    }
  };

  // Examiner quick-login handler (strictly separated from registration)
  const handlePresetSelect = async (presetRole: Role) => {
    setError('');
    setPresetLoading(presetRole);
    try {
      await switchRole(presetRole);
      onClose();
      if (onSuccessRedirect) onSuccessRedirect(presetRole);
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setPresetLoading(null);
    }
  };

  // Check if evaluation accounts should be shown in sign-in tab
  const showDemoPresets =
    import.meta.env.DEV ||
    getActiveExecutionMode() === 'DEMO' ||
    import.meta.env.VITE_ENABLE_DEMO_PRESETS !== 'false';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg my-6 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header Ribbon */}
        <div className="bg-slate-900 text-white px-5 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-700 flex items-center justify-center text-white font-black text-sm shadow-md">
              LF
            </div>
            <div>
              <h2 id="auth-modal-title" className="font-extrabold text-sm sm:text-base leading-tight">
                {mode === 'login' ? 'Sign In to LifeFlow Portal' : 'Create New Account'}
              </h2>
              <p className="text-[11px] text-slate-400">Authorized Transfusion &amp; Inventory Access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Toggle Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            type="button"
            onClick={() => handleTabSwitch('login')}
            className={`flex-1 py-3 text-center transition-colors border-b-2 cursor-pointer ${mode === 'login'
                ? 'border-red-700 text-red-700 font-bold bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
          >
            Sign In with Email
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('register')}
            className={`flex-1 py-3 text-center transition-colors border-b-2 cursor-pointer ${mode === 'register'
                ? 'border-red-700 text-red-700 font-bold bg-white shadow-xs'
                : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
          >
            Create New Account
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Global Error Banner */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* Success Banner */}
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{successMsg}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 1: SIGN IN WITH EMAIL                                                 */}
          {/* ========================================================================= */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs" noValidate>
              <div>
                <label htmlFor="login-email" className="block font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="login-email"
                    name="loginEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginForm.email}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="name@example.org"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block font-semibold text-slate-700 mb-1">
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="login-password"
                    name="loginPassword"
                    type={loginForm.showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setLoginForm((prev) => ({ ...prev, showPassword: !prev.showPassword }))}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={loginForm.showPassword ? 'Hide password' : 'Show password'}
                  >
                    {loginForm.showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-md transition-all text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Examiner Quick Login Section (Separated & Only in Login) */}
              {showDemoPresets && (
                <div className="mt-5 pt-4 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
                      Examiner / Evaluator 1-Click Sign In
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded-full">
                      Synthetic Test Accounts
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Instantly authenticate as any clinical persona to review role-based workflows:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {(['ADMIN', 'BLOOD_BANK_STAFF', 'HOSPITAL_STAFF', 'DONOR', 'REQUESTER'] as Role[]).map((r) => {
                      const isThisLoading = presetLoading === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          disabled={loading || presetLoading !== null}
                          onClick={() => handlePresetSelect(r)}
                          className="p-2 bg-slate-50 hover:bg-red-50/70 border border-slate-200 hover:border-red-300 rounded-xl text-left transition-all cursor-pointer group disabled:opacity-50"
                          title={DEMO_PRESETS[r].description}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 group-hover:text-red-700 text-[11px]">
                              {DEMO_PRESETS[r].roleName}
                            </span>
                            {isThisLoading && <Loader2 className="w-3 h-3 text-red-600 animate-spin" />}
                          </div>
                          <span className="text-[10px] text-slate-400 block truncate font-mono">
                            {DEMO_PRESETS[r].email}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </form>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: CREATE NEW ACCOUNT (CLEAN, UNBIASED REGISTRATION)                   */}
          {/* ========================================================================= */}
          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5 text-xs" noValidate>
              {/* Account Role Selection */}
              <div>
                <label htmlFor="reg-role" className="block font-semibold text-slate-700 mb-1">
                  Account Role <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-role"
                  name="role"
                  value={regForm.role}
                  onChange={(e) => {
                    const newRole = e.target.value as 'DONOR' | 'REQUESTER';
                    setRegForm((prev) => ({ ...prev, role: newRole }));
                  }}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:border-red-600 outline-none bg-white font-medium"
                >
                  <option value="DONOR">Voluntary Blood Donor</option>
                  <option value="REQUESTER">Patient / Family Requester</option>
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  * Laboratory staff and hospital trauma bay accounts are provisioned via facility accreditation.
                </p>
              </div>

              {/* Full Legal Name */}
              <div>
                <label htmlFor="reg-fullname" className="block font-semibold text-slate-700 mb-1">
                  Full Legal Name <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="reg-fullname"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={regForm.fullName}
                    onChange={(e) => setRegForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    onBlur={() => handleRegBlur('fullName')}
                    placeholder="e.g. Jordan Rivera"
                    className={`w-full pl-9 pr-3 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.fullName && fieldErrors.fullName
                        ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                        : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                      }`}
                  />
                </div>
                {touched.fullName && fieldErrors.fullName && (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              {/* Email & Phone Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-email" className="block font-semibold text-slate-700 mb-1">
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      id="reg-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm((prev) => ({ ...prev, email: e.target.value }))}
                      onBlur={() => handleRegBlur('email')}
                      placeholder="name@example.org"
                      className={`w-full pl-9 pr-3 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.email && fieldErrors.email
                          ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                          : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                        }`}
                    />
                  </div>
                  {touched.email && fieldErrors.email && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block font-semibold text-slate-700 mb-1">
                    Contact Phone <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      id="reg-phone"
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      value={regForm.phone}
                      onChange={(e) => setRegForm((prev) => ({ ...prev, phone: e.target.value }))}
                      onBlur={() => handleRegBlur('phone')}
                      placeholder="+1 (555) 019-2834"
                      className={`w-full pl-9 pr-3 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.phone && fieldErrors.phone
                          ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                          : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                        }`}
                    />
                  </div>
                  {touched.phone && fieldErrors.phone && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              {/* Role-Specific Profile Section */}
              {regForm.role === 'DONOR' && (
                <div className="bg-red-50/50 p-3.5 rounded-xl border border-red-100 space-y-3">
                  <div className="flex items-center gap-1.5 text-red-900 font-bold text-[11px]">
                    <Droplet className="w-3.5 h-3.5 text-red-700" />
                    <span>Donor Health &amp; Triage Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* Blood Group */}
                    <div>
                      <label htmlFor="reg-blood-group" className="block font-semibold text-slate-700 mb-1 text-[11px]">
                        Blood Group <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="reg-blood-group"
                        name="bloodGroup"
                        value={regForm.bloodGroup}
                        onChange={(e) => setRegForm((prev) => ({ ...prev, bloodGroup: e.target.value }))}
                        onBlur={() => handleRegBlur('bloodGroup')}
                        className={`w-full px-2.5 py-2 border rounded-lg text-xs bg-white outline-none ${touched.bloodGroup && fieldErrors.bloodGroup
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-red-600'
                          }`}
                      >
                        <option value="" disabled>
                          Select blood group
                        </option>
                        {BLOOD_GROUPS.map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                      {touched.bloodGroup && fieldErrors.bloodGroup && (
                        <p className="text-[10px] text-red-600 mt-0.5">{fieldErrors.bloodGroup}</p>
                      )}
                    </div>

                    {/* Date of Birth */}
                    <div>
                      <label htmlFor="reg-dob" className="block font-semibold text-slate-700 mb-1 text-[11px]">
                        Date of Birth <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="reg-dob"
                        name="dateOfBirth"
                        type="date"
                        value={regForm.dateOfBirth}
                        onChange={(e) => setRegForm((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
                        onBlur={() => handleRegBlur('dateOfBirth')}
                        className={`w-full px-2.5 py-1.5 border rounded-lg text-xs bg-white outline-none ${touched.dateOfBirth && fieldErrors.dateOfBirth
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-red-600'
                          }`}
                      />
                      {touched.dateOfBirth && fieldErrors.dateOfBirth && (
                        <p className="text-[10px] text-red-600 mt-0.5">{fieldErrors.dateOfBirth}</p>
                      )}
                    </div>

                    {/* Gender */}
                    <div>
                      <label htmlFor="reg-gender" className="block font-semibold text-slate-700 mb-1 text-[11px]">
                        Gender <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="reg-gender"
                        name="gender"
                        value={regForm.gender}
                        onChange={(e) => setRegForm((prev) => ({ ...prev, gender: e.target.value }))}
                        onBlur={() => handleRegBlur('gender')}
                        className={`w-full px-2.5 py-2 border rounded-lg text-xs bg-white outline-none ${touched.gender && fieldErrors.gender
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-red-600'
                          }`}
                      >
                        <option value="" disabled>
                          Select gender
                        </option>
                        {GENDER_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {touched.gender && fieldErrors.gender && (
                        <p className="text-[10px] text-red-600 mt-0.5">{fieldErrors.gender}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* City / Location */}
              <div>
                <label htmlFor="reg-city" className="block font-semibold text-slate-700 mb-1">
                  City / Location <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="reg-city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    required
                    value={regForm.city}
                    onChange={(e) => setRegForm((prev) => ({ ...prev, city: e.target.value }))}
                    onBlur={() => handleRegBlur('city')}
                    placeholder="e.g. Springfield"
                    className={`w-full pl-9 pr-3 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.city && fieldErrors.city
                        ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                        : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                      }`}
                  />
                </div>
                {touched.city && fieldErrors.city && (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.city}
                  </p>
                )}
              </div>

              {/* Passwords Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Password */}
                <div>
                  <label htmlFor="reg-password" className="block font-semibold text-slate-700 mb-1">
                    Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      id="reg-password"
                      name="password"
                      type={regForm.showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regForm.password}
                      onChange={(e) => setRegForm((prev) => ({ ...prev, password: e.target.value }))}
                      onBlur={() => handleRegBlur('password')}
                      placeholder="••••••••"
                      className={`w-full pl-9 pr-10 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.password && fieldErrors.password
                          ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                          : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                        }`}
                    />
                    <button
                      type="button"
                      onClick={() => setRegForm((prev) => ({ ...prev, showPassword: !prev.showPassword }))}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={regForm.showPassword ? 'Hide password' : 'Show password'}
                    >
                      {regForm.showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {touched.password && fieldErrors.password && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm-password" className="block font-semibold text-slate-700 mb-1">
                    Confirm Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      id="reg-confirm-password"
                      name="confirmPassword"
                      type={regForm.showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                      onBlur={() => handleRegBlur('confirmPassword')}
                      placeholder="••••••••"
                      className={`w-full pl-9 pr-3 py-2.5 border rounded-xl text-xs focus:ring-2 outline-none transition-all ${touched.confirmPassword && fieldErrors.confirmPassword
                          ? 'border-red-500 bg-red-50/20 focus:ring-red-500'
                          : 'border-slate-300 focus:ring-red-600 focus:border-red-600'
                        }`}
                    />
                  </div>
                  {touched.confirmPassword && fieldErrors.confirmPassword && (
                    <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              {/* Password Strength Indicator */}
              <div className="space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 font-medium">Password Strength:</span>
                  <span className={`font-semibold ${strength.textClass}`}>
                    {regForm.password ? strength.label : 'Neutral (min 6 characters)'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${strength.color} transition-all duration-300`}
                    style={{ width: `${strength.score}%` }}
                  />
                </div>
              </div>

              {/* Terms and Privacy Checkbox */}
              <div>
                <label className="flex items-start gap-2.5 pt-1 text-slate-600 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    name="termsAccepted"
                    checked={regForm.termsAccepted}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRegForm((prev) => ({ ...prev, termsAccepted: checked }));
                      if (touched.termsAccepted) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          termsAccepted: validateField('termsAccepted', checked),
                        }));
                      }
                    }}
                    className="mt-0.5 rounded text-red-700 focus:ring-red-600 cursor-pointer"
                  />
                  <span className="leading-relaxed">
                    I acknowledge this is an academic blood management system and agree to standard health data privacy
                    regulations, clinical protocols, and donor self-declaration guidelines.
                  </span>
                </label>
                {touched.termsAccepted && fieldErrors.termsAccepted && (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.termsAccepted}
                  </p>
                )}
              </div>

              {/* Submit Action */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white font-bold rounded-xl shadow-md transition-all text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Registration</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer info */}
        <div className="px-5 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <span>LifeFlow Healthcare Portal • B.Tech Capstone</span>
          <button
            type="button"
            onClick={onClose}
            className="hover:text-slate-800 font-semibold cursor-pointer transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
