import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../lib/api';
import { validateLogin, validateRegister, type FieldErrors } from '../lib/validation';
import { WORLD_BY_ID } from '../three/worldConfig';
import { WorldMastheadCanvas } from '../components/worlds/WorldMasthead';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const draftParam = params.get('draft') || '';
  const nextParam = params.get('next') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const world = mode === 'login' ? WORLD_BY_ID.all : WORLD_BY_ID.completed;

  const destinationAfterAuth = () => {
    if (draftParam) return `/dashboard?draft=${encodeURIComponent(draftParam)}`;
    if (nextParam.startsWith('/')) return nextParam;
    return '/dashboard';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs =
      mode === 'login'
        ? validateLogin(email, password)
        : validateRegister(name, email, password);
    setFieldErrors(errs);
    setServerError('');
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      navigate(destinationAfterAuth(), { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const switchQuery = draftParam ? `?draft=${encodeURIComponent(draftParam)}` : '';

  return (
    <main id="main-content" className="min-h-[calc(100vh-4rem)] bg-white">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1440px] grid-cols-1 lg:grid-cols-12">
        {/* Left: World ink editorial masthead */}
        <div
          style={{ backgroundColor: world.inkHex, color: world.textHex }}
          className="relative flex flex-col justify-between overflow-hidden px-6 py-12 sm:px-10 lg:col-span-5"
        >
          <div>
            <p
              className="font-mono text-[11px] uppercase tracking-[0.18em]"
              style={{ color: world.accentHex }}
            >
              {mode === 'login' ? 'Member Access' : 'New Ledger'}
            </p>
            <h1 className="font-display-tight mt-3 text-[clamp(3rem,6vw,4.8rem)] font-extrabold uppercase">
              {mode === 'login' ? 'Return to the slate.' : 'Open your ledger.'}
            </h1>
            <p
              className="mt-4 max-w-md text-[17px] leading-relaxed"
              style={{ color: world.mutedHex }}
            >
              {mode === 'login'
                ? 'Sign in with your email and password to access your private MongoDB task board and live dashboard counts.'
                : 'Create a free account protected with bcrypt password hashing and signed JWT sessions. Users see only their own tasks.'}
            </p>
            {draftParam && (
              <div
                className="mt-6 border px-4 py-3 font-mono text-[11px]"
                style={{ borderColor: world.accentHex, color: world.textHex }}
              >
                READY TO SAVE: &ldquo;{draftParam}&rdquo;
              </div>
            )}
          </div>

          <div className="mt-10 h-60 w-full sm:h-72">
            <WorldMastheadCanvas worldId={world.id} className="h-full w-full" />
          </div>
        </div>

        {/* Right: Paper form */}
        <div className="flex items-center justify-center px-6 py-14 sm:px-10 lg:col-span-7">
          <div className="w-full max-w-md">
            <h2 className="font-display text-[36px] font-bold uppercase text-[#111110]">
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="mt-1 text-[15px] text-[#57554F]">
              {mode === 'login' ? (
                <>
                  Need an account?{' '}
                  <Link
                    to={`/register${switchQuery}`}
                    className="text-[#9A2818] underline underline-offset-4"
                  >
                    Register here
                  </Link>
                  .
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <Link
                    to={`/login${switchQuery}`}
                    className="text-[#0B4F3B] underline underline-offset-4"
                  >
                    Sign in instead
                  </Link>
                  .
                </>
              )}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
              {serverError && (
                <div
                  role="alert"
                  className="border border-[#9A2818] bg-[#9A2818]/8 px-4 py-3 text-sm text-[#9A2818]"
                >
                  {serverError}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Asha Verma"
                    className="mt-2 min-h-[48px] w-full border border-[#111110] bg-[#F8F7F3] px-3.5 text-[16px] text-[#111110] focus:bg-white"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1.5 font-mono text-[11px] text-[#9A2818]">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-2 min-h-[48px] w-full border border-[#111110] bg-[#F8F7F3] px-3.5 text-[16px] text-[#111110] focus:bg-white"
                />
                {fieldErrors.email && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#9A2818]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
                >
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'login'
                        ? 'Enter your password'
                        : 'Min 8 characters with letters & numbers'
                    }
                    className="min-h-[48px] w-full border border-[#111110] bg-[#F8F7F3] px-3.5 pr-12 text-[16px] text-[#111110] focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#57554F] hover:text-[#111110]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 font-mono text-[11px] text-[#9A2818]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[50px] w-full border border-[#111110] bg-[#1D2220] px-6 font-mono text-[12px] uppercase tracking-[0.16em] text-[#FAFAF7] transition-colors hover:bg-[#0B4F3B] disabled:opacity-50"
              >
                {submitting
                  ? 'Processing…'
                  : mode === 'login'
                    ? 'Sign In to Board'
                    : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
