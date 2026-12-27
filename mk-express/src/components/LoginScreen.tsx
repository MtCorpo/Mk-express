import { useState } from 'react';
import {
  FIREBASE_SOCIAL_PROVIDERS,
  isFirebaseConfigured,
  type SocialProviderName,
} from '../services/firebase';

interface LoginScreenProps {
  lang: 'pl' | 'en';
  onToggleLang: () => void;
  onBack: () => void;
  onSearch: () => void;
  onNotifications: () => void;
  onForgotPassword: (email: string) => void;
  onLogin: (email: string, password: string) => void;
  onEnterGuest: () => void;
  onSocialLogin: (provider: SocialProviderName) => void;
  onRegister: (email: string, password: string) => void;
}

// Grafika logowania jest już w repo (public/assets/aistudio/) i w dist
// serwowanym przez Pages, więc ścieżka względna działa bez binariów.
const LOGIN_GRAPHIC_SRC =
  import.meta.env.BASE_URL + 'assets/aistudio/1797870494682_8a9441db.jpg';

const SOCIAL_BUTTONS: { provider: SocialProviderName; label: string; className: string }[] = [
  { provider: 'Google', label: 'G', className: 'bg-white text-[#1a1a1a]' },
  { provider: 'Apple', label: '', className: 'bg-black text-white' },
  { provider: 'Facebook', label: 'f', className: 'bg-[#1877F2] text-white' },
  { provider: 'WhatsApp', label: '✆', className: 'bg-[#25D366] text-white' },
  { provider: 'X', label: '𝕏', className: 'bg-black text-white' },
  {
    provider: 'Instagram',
    label: '◎',
    className: 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white',
  },
];

/**
 * Nowy panel logowania MK Express (granat + złoto) według grafiki Mikro:
 * logo MK, e-mail/login kuriera/klienta, hasło, wejście jako gość,
 * social Google/Apple/Facebook/WhatsApp/X/Instagram, rejestracja,
 * regulamin. Logowanie działa przez Firebase Auth, gdy skonfigurowany
 * (src/services/firebase.ts); bez konfiguracji przyciski pokazują
 * komunikat „w budowie”, a wejście jako gość działa zawsze.
 */
export function LoginScreen({
  lang,
  onToggleLang,
  onBack,
  onSearch,
  onNotifications,
  onForgotPassword,
  onLogin,
  onEnterGuest,
  onSocialLogin,
  onRegister,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const pl = lang === 'pl';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email.trim(), password);
  };

  return (
    <main
      aria-label={pl ? 'Strona logowania MK Express' : 'MK Express Login'}
      className="relative min-h-dvh w-full overflow-y-auto bg-[#0B1220] text-white"
    >
      {/* Tło: grafika MK Express przyciemniona */}
      <img
        src={LOGIN_GRAPHIC_SRC}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-top brightness-[0.45]"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0B1220]/40 via-transparent to-[#0B1220]" />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-8 pt-3">
        {/* Górny pasek */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label={pl ? 'Wróć' : 'Back'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl backdrop-blur transition hover:bg-white/20"
          >
            ‹
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="rounded-full border border-white/25 bg-black/30 px-3 py-1.5 text-xs font-semibold backdrop-blur transition hover:bg-black/50"
            >
              {pl ? 'PL / EN' : 'EN / PL'}
            </button>
            <button
              type="button"
              onClick={onSearch}
              aria-label={pl ? 'Wyszukaj lokal MK Express' : 'Search MK Express'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/20"
            >
              ⌕
            </button>
            <button
              type="button"
              onClick={onNotifications}
              aria-label={pl ? 'Powiadomienia i dostawy' : 'Notifications & deliveries'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur transition hover:bg-white/20"
            >
              ♪
            </button>
          </div>
        </div>

        {/* Logo */}
        <div className="mt-10 text-center">
          <div className="text-6xl font-black tracking-tight">
            <span className="text-[#1E4E8C]">M</span>
            <span className="bg-gradient-to-b from-[#38BDF8] to-[#E2B45A] bg-clip-text text-transparent">
              ◉
            </span>
            <span className="text-[#1E4E8C]">K</span>
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-wide">MK EXPRESS</h1>
          <p className="mt-1 text-sm font-semibold tracking-[0.2em] text-[#7DD3FC]">
            {pl ? 'EKSPRESOWE ' : 'EXPRESS '}
            <span className="text-[#E2B45A]">{pl ? 'ŚNIADANIE' : 'BREAKFAST'}</span>
          </p>
          <span className="mt-3 inline-block rounded-full border border-[#38BDF8]/50 bg-black/40 px-3 py-1 text-[11px] font-semibold tracking-widest text-[#BAE6FD]">
            POWERED BY MTC AI
          </span>
        </div>

        {/* Panel */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 rounded-3xl border border-[#E2B45A]/40 bg-[#101A2C]/90 p-5 shadow-2xl backdrop-blur"
        >
          <h2 className="text-2xl font-bold">{pl ? 'Zaloguj się' : 'Log in'}</h2>
          <p className="mt-1 text-sm text-slate-300">
            {pl
              ? 'Zaloguj się do panelu dostaw i zamówień'
              : 'Log in to the delivery and orders panel'}
          </p>

          <label className="mt-5 block text-sm font-semibold" htmlFor="mk-login-email">
            {pl ? 'E-mail lub login kuriera / klienta' : 'Courier or customer email / login'}
          </label>
          <input
            id="mk-login-email"
            type="text"
            name="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={pl ? 'Twój e-mail lub login' : 'Your email or login'}
            className="mt-2 w-full rounded-xl border border-[#E2B45A]/50 bg-[#1B2942] px-4 py-3 text-white placeholder:text-slate-400 focus:border-[#E2B45A] focus:outline-none"
          />

          <label className="mt-4 block text-sm font-semibold" htmlFor="mk-login-password">
            {pl ? 'Hasło' : 'Password'}
          </label>
          <div className="relative mt-2">
            <input
              id="mk-login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-[#1B2942] px-4 py-3 pr-12 text-white placeholder:text-slate-400 focus:border-[#E2B45A] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword
                  ? pl
                    ? 'Ukryj hasło'
                    : 'Hide password'
                  : pl
                    ? 'Pokaż hasło'
                    : 'Show password'
              }
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10"
            >
              ◉
            </button>
          </div>

          <div className="mt-2 text-right">
            <button
              type="button"
              onClick={() => onForgotPassword(email.trim())}
              className="text-sm font-semibold text-[#E2B45A] hover:underline"
            >
              {pl ? 'Zapomniałeś hasła?' : 'Forgot password?'}
            </button>
          </div>

          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#F5B921] to-[#E2B45A] py-3.5 text-base font-extrabold text-[#1A1405] shadow-lg transition hover:brightness-110 active:scale-[0.99]"
          >
            {pl ? 'Zaloguj się →' : 'Log in →'}
          </button>

          <button
            type="button"
            onClick={onEnterGuest}
            className="mt-3 w-full rounded-xl border border-white/20 bg-white/5 py-3.5 text-base font-semibold transition hover:bg-white/10 active:scale-[0.99]"
          >
            {pl ? 'Wejdź jako gość / zamów bez logowania' : 'Continue as guest / order without login'}
          </button>

          <div className="mt-6 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-white/15" />
            {pl ? 'lub zaloguj się przez:' : 'or log in with:'}
            <span className="h-px flex-1 bg-white/15" />
          </div>

          <div className="mt-4 flex items-start justify-center gap-3">
            {SOCIAL_BUTTONS.map(({ provider, label, className }) => {
              const ready =
                isFirebaseConfigured && FIREBASE_SOCIAL_PROVIDERS.includes(provider);
              return (
                <div key={provider} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSocialLogin(provider)}
                    aria-label={
                      ready
                        ? `${pl ? 'Zaloguj przez' : 'Log in with'} ${provider}`
                        : `${provider} — ${pl ? 'w budowie' : 'coming soon'}`
                    }
                    title={ready ? provider : `${provider} — ${pl ? 'w budowie' : 'coming soon'}`}
                    className={`flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold shadow transition hover:scale-105 active:scale-95 ${className} ${ready ? '' : 'opacity-70'}`}
                  >
                    {label}
                  </button>
                  {!ready && (
                    <span className="text-[9px] font-medium text-slate-400">
                      {pl ? 'w budowie' : 'soon'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {!isFirebaseConfigured && (
            <p className="mt-4 text-center text-xs text-slate-400">
              {pl
                ? 'Logowanie kontem jest w budowie (Firebase) — wejście jako gość działa.'
                : 'Account login is coming soon (Firebase) — guest entry works.'}
            </p>
          )}

          <p className="mt-5 text-center text-sm text-slate-300">
            {pl ? 'Nie masz konta? ' : 'No account? '}
            <button
              type="button"
              onClick={() => onRegister(email.trim(), password)}
              className="font-bold text-[#E2B45A] hover:underline"
            >
              {pl ? 'Zarejestruj się' : 'Sign up'}
            </button>
          </p>
        </form>

        <div className="mt-5 text-center">
          <span className="inline-block rounded-full border border-white/20 bg-black/40 px-4 py-2 text-xs text-slate-300 backdrop-blur">
            {pl ? 'Regulamin • Polityka prywatności' : 'Terms • Privacy policy'}
          </span>
        </div>
      </div>
    </main>
  );
}
