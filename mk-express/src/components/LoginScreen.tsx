import { useState } from 'react';

interface LoginScreenProps {
  lang: 'pl' | 'en';
  onToggleLang: () => void;
  onBack: () => void;
  onSearch: () => void;
  onNotifications: () => void;
  onForgotPassword: (email: string) => void;
  onLogin: (email: string) => void;
  onEnterGuest: () => void;
  onSocialLogin: (provider: 'Facebook' | 'WhatsApp' | 'X') => void;
  onRegister: (email: string) => void;
}

const LOGIN_GRAPHIC_SRC =
  import.meta.env.BASE_URL + 'assets/aistudio/1797870494682_8a9441db.jpg';

/**
 * Full-screen login gate backed 1:1 by the provided MK Express artwork (2956x4400).
 * Nothing visual is added or altered on top of the graphic; interactive hit-zones
 * align directly over the tiles, icons, and input boxes already in the image.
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(email.trim());
  };

  return (
    <main
      aria-label={lang === 'pl' ? 'Strona logowania MK Express' : 'MK Express Login'}
      className="relative h-dvh w-screen overflow-hidden bg-[#0E1318] flex items-center justify-center select-none"
    >
      {/* Ambient blurred fill from the same graphic for wide/landscape screens */}
      <img
        src={LOGIN_GRAPHIC_SRC}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl brightness-[0.5]"
      />

      {/* Coordinate-locked stage matching the exact 2956:4400 aspect ratio */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative mk-login-stage shrink-0 overflow-hidden shadow-2xl"
      >
        <img
          src={LOGIN_GRAPHIC_SRC}
          alt="MK Express — Ekspresowe śniadanie — Zaloguj się"
          draggable={false}
          className="block w-full h-full object-fill pointer-events-none"
        />

        {/* Top bar: Back (<) */}
        <button
          type="button"
          onClick={onBack}
          aria-label={lang === 'pl' ? 'Wróć' : 'Back'}
          className="absolute left-[2.0%] top-[1.0%] w-[8.0%] h-[4.6%] rounded-full bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Top bar: PL / EN */}
        <button
          type="button"
          onClick={onToggleLang}
          aria-label={
            lang === 'pl'
              ? 'Zmień język (obecnie PL)'
              : 'Switch language (currently EN)'
          }
          className="absolute left-[71.5%] top-[1.5%] w-[13.5%] h-[3.6%] rounded-full bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Top bar: Search icon */}
        <button
          type="button"
          onClick={onSearch}
          aria-label={lang === 'pl' ? 'Wyszukaj lokal MK Express' : 'Search MK Express'}
          className="absolute left-[86.8%] top-[1.3%] w-[5.8%] h-[4.0%] rounded-full bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Top bar: Notification bell */}
        <button
          type="button"
          onClick={onNotifications}
          aria-label={lang === 'pl' ? 'Powiadomienia i dostawy' : 'Notifications & deliveries'}
          className="absolute left-[93.2%] top-[1.3%] w-[5.8%] h-[4.0%] rounded-full bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Input: E-mail lub login kuriera / klienta (leaves baked-in envelope icon visible) */}
        <input
          type="text"
          name="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label={
            lang === 'pl'
              ? 'E-mail lub login kuriera / klienta'
              : 'Courier or customer email / login'
          }
          className={`absolute left-[21.6%] top-[51.0%] w-[64.6%] h-[4.1%] rounded-[6px] px-1.5 text-[clamp(11px,1.9dvh,15px)] text-[#F4F6F8] caret-[#E2B45A] focus:outline-none transition-colors ${
            email ? 'bg-[#29333D]' : 'bg-transparent focus:bg-[#29333D]/95'
          }`}
        />

        {/* Input: Hasło (leaves baked-in lock icon visible) */}
        <input
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-label={lang === 'pl' ? 'Hasło' : 'Password'}
          className={`absolute left-[21.6%] top-[60.6%] w-[58.2%] h-[4.2%] rounded-[6px] px-1.5 text-[clamp(11px,1.9dvh,15px)] text-[#F4F6F8] caret-[#E2B45A] focus:outline-none transition-colors ${
            password ? 'bg-[#27303B]' : 'bg-transparent focus:bg-[#27303B]/95'
          }`}
        />

        {/* Eye toggle inside password input */}
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={
            showPassword
              ? lang === 'pl'
                ? 'Ukryj hasło'
                : 'Hide password'
              : lang === 'pl'
                ? 'Pokaż hasło'
                : 'Show password'
          }
          aria-pressed={showPassword}
          className="absolute left-[80.2%] top-[60.2%] w-[6.8%] h-[5.0%] rounded-r-[8px] bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Link: Zapomniałeś hasła? */}
        <button
          type="button"
          onClick={() => onForgotPassword(email.trim())}
          aria-label={lang === 'pl' ? 'Zapomniałeś hasła?' : 'Forgot password?'}
          className="absolute left-[62.2%] top-[66.1%] w-[25.8%] h-[3.1%] rounded-[6px] bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />

        {/* Primary button: Zaloguj się */}
        <button
          type="submit"
          aria-label={lang === 'pl' ? 'Zaloguj się' : 'Log in'}
          className="absolute left-[14.7%] top-[70.8%] w-[72.6%] h-[4.9%] rounded-[10px] bg-transparent hover:bg-white/10 hover:ring-2 hover:ring-[#FFE4A3]/75 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE4A3] transition-all cursor-pointer"
        />

        {/* Secondary button: Wejdź jako gość / zamów bez logowania */}
        <button
          type="button"
          onClick={onEnterGuest}
          aria-label={
            lang === 'pl'
              ? 'Wejdź jako gość / zamów bez logowania'
              : 'Continue as guest'
          }
          className="absolute left-[14.7%] top-[77.3%] w-[72.6%] h-[5.1%] rounded-[10px] bg-transparent hover:bg-white/10 hover:ring-2 hover:ring-[#E2B45A]/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-all cursor-pointer"
        />

        {/* Social tile: Facebook */}
        <button
          type="button"
          onClick={() => onSocialLogin('Facebook')}
          aria-label="Facebook"
          className="absolute left-[50.1%] top-[84.6%] w-[7.1%] h-[4.7%] rounded-[10px] bg-transparent hover:bg-white/15 hover:ring-2 hover:ring-white/60 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-all cursor-pointer"
        />

        {/* Social tile: WhatsApp */}
        <button
          type="button"
          onClick={() => onSocialLogin('WhatsApp')}
          aria-label="WhatsApp"
          className="absolute left-[59.6%] top-[84.6%] w-[7.1%] h-[4.7%] rounded-[10px] bg-transparent hover:bg-white/15 hover:ring-2 hover:ring-white/60 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-all cursor-pointer"
        />

        {/* Social tile: X */}
        <button
          type="button"
          onClick={() => onSocialLogin('X')}
          aria-label="X"
          className="absolute left-[68.9%] top-[84.6%] w-[7.1%] h-[4.7%] rounded-[10px] bg-transparent hover:bg-white/15 hover:ring-2 hover:ring-white/60 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-all cursor-pointer"
        />

        {/* Footer link: Zarejestruj się */}
        <button
          type="button"
          onClick={() => onRegister(email.trim())}
          aria-label={lang === 'pl' ? 'Zarejestruj się' : 'Sign up'}
          className="absolute left-[51.8%] top-[92.7%] w-[18.8%] h-[3.6%] rounded-[6px] bg-transparent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2B45A]/80 transition-colors cursor-pointer"
        />
      </form>
    </main>
  );
}
