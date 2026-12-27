# Firebase MK Express — instrukcja uruchomienia

Kod jest gotowy (`src/services/firebase.ts`): Auth (e-mail/hasło, Google,
Facebook, Apple) i Firestore inicjalizują się tylko, gdy ustawione są
zmienne `VITE_FIREBASE_*`. Bez nich aplikacja działa jako gość/demo,
a przyciski logowania pokazują komunikat „w budowie”. WhatsApp, X
i Instagram nie mają dostawcy Firebase Auth — pozostają oznaczone
jako w budowie.

## Krok 1 — utwórz projekt Firebase

1. Wejdź na https://console.firebase.google.com i utwórz projekt
   (np. `mk-express`).
2. W projekcie dodaj aplikację internetową (ikona `</>`), nazwij ją
   `MK Express Web`. Konsola pokaże obiekt `firebaseConfig` — to są
   wartości do kroku 3. Nie wysyłaj ich w czacie.
3. Authentication → Sign-in method: włącz **E-mail/hasło**, **Google**,
   a opcjonalnie **Facebook** i **Apple** (wymagają dodatkowej
   konfiguracji po stronie Meta/Apple).
4. Authentication → Settings → Authorized domains: dodaj
   `mtcorpo.github.io`.
5. Firestore Database → utwórz bazę (tryb produkcyjny, region
   europejski, np. `eur3`).

## Krok 2 — lokalnie (opcjonalnie, do testów dev)

Skopiuj `.env.example` do `.env` i wstaw wartości z `firebaseConfig`
w odpowiednie `VITE_FIREBASE_*`. Plik `.env` jest w `.gitignore`.

## Krok 3 — publikacja na GitHub Pages

Wartości `VITE_FIREBASE_*` muszą trafić do builda. Docelowo: w repo
MtCorpo/Mk-express Settings → Secrets and variables → Actions dodaj
sekrety o tych samych nazwach, a workflow budujący dist przekaże je
jako zmienne środowiskowe kroku build. Do czasu uruchomienia workflow
Pages (uprawnienie Workflows) żywa strona działa bez Firebase —
logowanie e-mail/social pokazuje „w budowie”, wejście jako gość działa.
