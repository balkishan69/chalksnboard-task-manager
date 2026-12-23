import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../lib/api';
import { validateLogin, validateRegister, type FieldErrors } from '../lib/validation';
import { AuthBoardIllustration } from '../components/auth/AuthBoardIllustration';
import { EyeIcon, EyeOffIcon, ThumbtackIcon } from '../components/icons/HandDrawnIcons';

const LazyAuthBoardScene = lazy(() => import('../components/auth/AuthBoardScene'));

function useCanShow3D(): boolean {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const desktopMq = window.matchMedia('(min-width: 768px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setOk(desktopMq.matches && !motionMq.matches);
    update();
    desktopMq.addEventListener('change', update);
    motionMq.addEventListener('change', update);
    return () => {
      desktopMq.removeEventListener('change', update);
      motionMq.removeEventListener('change', update);
    };
  }, []);

  return ok;
}

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nextParam = params.get('next') || '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canShow3D = useCanShow3D();

  const destinationAfterAuth = () => {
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

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
        {/* Left: Classroom chalkboard 3D scene (desktop) or static SVG illustration (mobile/reduced motion) */}
        <div className="flex flex-col items-center text-center md:col-span-6">
          <h1 className="font-heading text-[clamp(2.8rem,6vw,4.2rem)] leading-tight text-[#F6D35B]">
            {mode === 'login' ? 'Welcome back!' : 'Join the planning board'}
          </h1>
          <p className="mt-2 max-w-md text-[16px] leading-relaxed text-[#F2F4EF]">
            {mode === 'login'
              ? 'Sign in to check your pinned tasks, progress line, and daily quote.'
              : 'Create your free account to organize daily tasks on your own private board.'}
          </p>

          <div className="mt-5 flex w-full items-center justify-center">
            {canShow3D ? (
              <Suspense fallback={<AuthBoardIllustration />}>
                <LazyAuthBoardScene />
              </Suspense>
            ) : (
              <AuthBoardIllustration />
            )}
          </div>
        </div>

        {/* Right: Pinned paper login/register form */}
        <div className="md:col-span-6">
          <div className="paper-note relative mx-auto max-w-md rounded-lg px-6 pt-9 pb-7 sm:px-8">
            <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2">
              <ThumbtackIcon color={mode === 'login' ? '#F6D35B' : '#8CC7E8'} className="h-8 w-8" />
            </div>

            <h2 className="font-heading text-[34px] leading-none text-[#1E2A28]">
              {mode === 'login' ? 'Log in' : 'Create account'}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#4A5A56]">
              {mode === 'login' ? (
                <>
                  New here?{' '}
                  <Link
                    to="/register"
                    className="font-bold text-[#1F3D36] underline underline-offset-4"
                  >
                    Create an account
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="font-bold text-[#1F3D36] underline underline-offset-4"
                  >
                    Log in
                  </Link>
                </>
              )}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="rounded-md border-2 border-[#1E2A28] bg-[#F08A8A]/45 px-3.5 py-2.5 text-[14px] font-bold text-[#1E2A28]"
                >
                  {serverError}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-[14px] font-bold text-[#1E2A28]">
                    Your name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Asha Verma"
                    className="mt-1.5 min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[15px] text-[#1E2A28]"
                  />
                  {fieldErrors.name && (
                    <p role="alert" className="mt-1 text-[13px] font-bold text-[#8B2626]">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-[14px] font-bold text-[#1E2A28]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 text-[15px] text-[#1E2A28]"
                />
                {fieldErrors.email && (
                  <p role="alert" className="mt-1 text-[13px] font-bold text-[#8B2626]">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-[14px] font-bold text-[#1E2A28]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'login'
                        ? 'Enter your password'
                        : 'At least 8 characters with letters & numbers'
                    }
                    className="min-h-[44px] w-full rounded-md border-2 border-[#1E2A28] bg-white px-3 pr-11 text-[15px] text-[#1E2A28]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#4A5A56] hover:text-[#1E2A28]"
                  >
                    {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p role="alert" className="mt-1 text-[13px] font-bold text-[#8B2626]">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[46px] w-full rounded-md border-2 border-[#1E2A28] bg-[#1F3D36] px-5 text-[15px] font-bold text-[#F2F4EF] shadow-[0_3px_0_#1E2A28] transition-colors hover:bg-[#172F2A] disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Log in to my board'
                    : 'Create my account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
