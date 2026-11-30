import React, { useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  UserCog,
  AlertCircle,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { UserRole } from '../types/campus';

const CAMPUS_PHOTO = '/src/assets/images/campus_engineering_hall_1795966707281.jpg';

export function LoginPage() {
  const { loginWithCredentials, loginAsRole } = useCampus();
  const [email, setEmail] = useState('aarav.kulkarni@alderbrook.edu');
  const [password, setPassword] = useState('campus2026');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginWithCredentials(email, password);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const quickDemoRoles: {
    role: UserRole;
    label: string;
    detail: string;
    email: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      role: 'student',
      label: 'Login as Student',
      detail: 'Aarav Kulkarni · B.Tech CSE Sem 6',
      email: 'aarav.kulkarni@alderbrook.edu',
      icon: GraduationCap,
    },
    {
      role: 'faculty',
      label: 'Login as Faculty',
      detail: 'Dr. Meera Deshmukh · Assoc. Prof, CSE',
      email: 'meera.deshmukh@alderbrook.edu',
      icon: UserCog,
    },
    {
      role: 'admin',
      label: 'Login as Admin',
      detail: 'Rajeshwar Nair · Academic Affairs',
      email: 'admin@alderbrook.edu',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] grid lg:grid-cols-12">
      {/* Left Institutional Architectural Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0F2942] overflow-hidden flex-col justify-between p-10 text-white">
        {!imgError && (
          <img
            src={CAMPUS_PHOTO}
            alt="Alderbrook Institute of Engineering main academic hall"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1D30]/95 via-[#0F2942]/65 to-[#0F2942]/55" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-white/15 border border-white/25 flex items-center justify-center">
            <Building2 className="w-5 h-5 text-white" strokeWidth={1.85} />
          </div>
          <div>
            <div className="text-base font-semibold tracking-tight">CampusConnect</div>
            <div className="text-xs text-slate-200/90">Alderbrook Institute of Engineering</div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-balance">
            Unified academic records, campus circulars, and institutional services.
          </h2>
          <p className="text-sm text-slate-200/90 leading-relaxed">
            Access course attendance, published semester results, examination notices, maintenance
            tickets, and campus lost-and-found listings from a single role-based portal.
          </p>
          <div className="pt-4 border-t border-white/15 flex items-center gap-6 text-xs text-slate-200/85">
            <span>Autumn Term 2026</span>
            <span aria-hidden="true">·</span>
            <span>B.Tech & M.Tech Portal</span>
          </div>
        </div>
      </div>

      {/* Right Authentication & Demo Switcher Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-md bg-[#0F2942] flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" strokeWidth={1.85} />
            </div>
            <div>
              <div className="text-base font-semibold text-slate-900">CampusConnect</div>
              <div className="text-xs text-slate-500">Alderbrook Institute of Engineering</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                Sign in to CampusConnect
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Use your institutional credentials or enter directly with a demo role.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] flex items-start gap-2.5 text-xs text-[#B42318]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Institutional Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@alderbrook.edu"
                  className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20 focus:border-[#1D4E89]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter password (min. 6 characters)"
                    className="w-full pl-3 pr-10 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20 focus:border-[#1D4E89]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors"
              >
                Sign In
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px bg-slate-200 flex-1" />
              <span className="text-xs text-slate-500">Quick demo access</span>
              <div className="h-px bg-slate-200 flex-1" />
            </div>

            {/* One-click Demo Role Switchers */}
            <div className="space-y-2.5">
              {quickDemoRoles.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => loginAsRole(item.role)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border border-slate-200 bg-slate-50/60 hover:bg-[#EFF5FA] hover:border-[#BFD6EC] text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded bg-white border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0 group-hover:border-[#BFD6EC]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900">{item.label}</div>
                        <div className="text-xs text-slate-500 truncate">{item.detail}</div>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[#1D4E89] whitespace-nowrap shrink-0">
                      Enter →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center mt-5">
            Roles can also be switched anytime from the top-right account menu.
          </p>
        </div>
      </div>
    </div>
  );
}
