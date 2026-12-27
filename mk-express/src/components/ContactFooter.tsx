import { Languages, Mail, Phone } from 'lucide-react';

/**
 * Stopka kontaktowa MTC (decyzja Mikro 2026-12-27,
 * dokument: mtc-os/07-kontakt-i-translator.md).
 * Numer MTC: 663551361 (PL), e-mail projektu MK Express: mtcgrupa@hotmail.com.
 * Kontakt w języku klienta: profil projektu z translatorem wiadomości
 * i rozmów w czasie rzeczywistym; główne miejsce rozmów to MTC Work & Crew.
 */
export const MTC_PHONE_DISPLAY = '663551361';
export const MTC_PHONE_HREF = 'tel:+48663551361';
export const MTC_EMAIL = 'mtcgrupa@hotmail.com';
export const MTC_WORK_URL = 'https://mtcorpo.github.io/MtcWork';

export function ContactFooter({ variant = 'app' }: { variant?: 'app' | 'login' }) {
  const login = variant === 'login';
  return (
    <footer
      aria-label="Kontakt MTC"
      className={
        login
          ? 'mt-4 rounded-2xl border border-white/20 bg-black/40 px-4 py-3 text-center text-xs leading-relaxed text-slate-200 backdrop-blur'
          : 'mx-auto w-full max-w-[1440px] px-3 pb-28 pt-2 sm:px-5 lg:px-6 lg:pb-28'
      }
    >
      <div
        className={
          login
            ? ''
            : 'rounded-2xl border border-[#E7DAC7] bg-[#FFFDFA]/95 px-4 py-3 text-center text-xs leading-relaxed text-[#5D4632] dark:border-[#3A2B1F] dark:bg-[#18110C]/95 dark:text-[#DECBAE]'
        }
      >
        <p className="font-semibold">
          MTC MicroTechCorpo · MK Express
        </p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <a
            href={MTC_PHONE_HREF}
            className="inline-flex items-center gap-1.5 font-bold text-[#8C6222] hover:underline dark:text-[#F0CF89]"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            tel. {MTC_PHONE_DISPLAY} (PL)
          </a>
          <a
            href={`mailto:${MTC_EMAIL}`}
            className="inline-flex items-center gap-1.5 font-bold text-[#8C6222] hover:underline dark:text-[#F0CF89]"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {MTC_EMAIL}
          </a>
        </p>
        <p className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-1.5">
          <Languages className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Kontakt w Twoim języku: profil MK Express z translatorem wiadomości
            i rozmów w czasie rzeczywistym. Główne miejsce rozmów:{' '}
            <a
              href={MTC_WORK_URL}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#8C6222] hover:underline dark:text-[#F0CF89]"
            >
              MTC Work &amp; Crew
            </a>
            .
          </span>
        </p>
      </div>
    </footer>
  );
}
