# Wspólne funkcje MTC — logowanie, płatności, mapy

Ujednolicenie dla aplikacji grupy MTC/MicroTechCorpo. Decyzja Mikro
2026-12-28: „Wszystko aktywujesz” — aktywne jest wszystko, co działa bez
kluczy, formy prawnej i kont płatniczych; reszta oznaczona jako demo
i wymieniona w sekcji „Zablokowane”.

## Zasady wspólne

1. **Logowanie wyłącznie Firebase, jeden projekt** Google AI Studio dla
   całej grupy. Dostawcy: e-mail/hasło, Google, Facebook, Apple (tam,
   gdzie włączone w konsoli Firebase); WhatsApp/Instagram/X bez
   dostawcy Firebase Auth = tylko kontakt/link, oznaczone „w budowie”.
2. **Profil `users/{uid}`** w Firestore tego samego projektu. Rola
   (`client` / `worker` / `courier` / `partner` / `admin`) obowiązuje
   **wyłącznie z weryfikacji** (`verified: true` albo
   `verificationStatus: "verified"`); bez weryfikacji użytkownik ma
   rolę `client`, gość — `guest`. Logowanie social samo w sobie roli
   nie nadaje. Implementacja: `src/services/mtc-shared.ts`
   (`resolveMtcRole`, `MTC_USER_PROFILE_PATH`).
3. **Płatności wyłącznie Stripe, tryb demo.** Docelowo Stripe Checkout
   (klient) + Stripe Connect (rozliczenia partnerów/kurierów,
   subkonta). Na GitHub Pages nie ma backendu ani webhooków, więc
   checkout jest **nieaktywny** (`stripeDemo.enabled = false`), także
   z kluczem testowym `pk_test_`. Wyjątek: DilloMem na Base44 ma
   własną, działającą ofertę subskrypcyjną poza tym schematem.
   Aktywacja Stripe wymaga: formy prawnej, konta Stripe i backendu.
4. **Google Maps / logowanie Google** pod obecnym kluczem Google
   AI Studio, podawanym wyłącznie jako sekret GitHub Actions
   `VITE_GOOGLE_MAPS_API_KEY` (poza czatem i repo). Bez klucza mapa
   działa na darmowym fallbacku Leaflet/OpenStreetMap + OSRM/Nominatim.
5. **Żadnych kluczy w repo ani w czacie.** Nazwy zmiennych:
   `.env.example` (bez wartości). Wartości: lokalny `.env` (gitignored)
   albo sekrety GitHub Actions — patrz `docs/workflow-env.example.yml`.
   Workflow celowo leży w `docs/`, nie w `.github/workflows/`, bo brak
   uprawnienia Workflows; po jego uzyskaniu przenieść plik 1:1.

## Aktywne teraz (bez kluczy)

- Wejście jako gość / tryb demonstracyjny — zawsze, bez konta.
- Katalogi i oferty demo, marketplace (przeglądanie; publikacja ofert
  po zalogowaniu tam, gdzie projekt Firebase istnieje).
- Czat wsparcia Ziomka (lokalne FAQ/demo, eskalacja do człowieka).
- Mapa na fallbacku OSM/Leaflet, geokodowanie OSRM/Nominatim.
- Logowanie social/e-mail tam, gdzie projekt Firebase jest
  skonfigurowany (MicroTechCorpo: projekt AI Studio w repo jako
  `firebase-applet-config.json`, nadpisywalny zmiennymi `VITE_FIREBASE_*`;
  MK Express: dopiero po podaniu `VITE_FIREBASE_*` w sekretach Actions —
  do tego czasu gość + komunikat „w budowie”).

## Zablokowane (wymaga decyzji/konta/klucza Mikro)

- Stripe Checkout/Connect — forma prawna + konto Stripe + backend.
- Google Maps (pełna) — sekret Actions `VITE_GOOGLE_MAPS_API_KEY`
  z kluczem Google AI Studio, dodany przez Mikro poza czatem.
- Firebase w MK Express — sekrety Actions `VITE_FIREBASE_*` z tego
  samego projektu AI Studio + włączenie dostawców (Google/Facebook/
  Apple) i domeny Pages w konsoli Firebase.
- Role z weryfikacji — reguły Firestore dla `users/{uid}` i proces
  weryfikacji (kto zatwierdza `verified`) do ustalenia.
- Workflow Pages z env — uprawnienie GitHub Workflows albo ręczne
  wgranie `docs/workflow-env.example.yml` do `.github/workflows/`.
