import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { feedback, focus, heading, icon, secondary } from "@/components/ProfilePageUI";
import Navbar from "../../components/Navbar";
export const metadata = { title: "Polityka Prywatności" };

export default function PolitykaPrywatnosciPage() {
  return (
    <div className="min-h-screen bg-sh-page text-sh-text">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/"
          className={`mb-8 inline-flex items-center gap-2 text-sm font-medium text-sh-secondary hover:text-sh-text ${focus} ${feedback}`}
        >
          <ArrowLeft {...icon} />
          Wróć na stronę główną
        </Link>

        <header className="mb-8">
          <h1 className={heading}>
            Polityka prywatności SpotHub
          </h1>
          <p className="mt-3 text-sm tabular-nums text-sh-muted">
            Ostatnia aktualizacja: 10 grudnia 2026 r.
          </p>
        </header>

        <nav className="mb-8 flex flex-wrap gap-3">
          <Link
            href="/terms-of-service"
            className={secondary}
          >
            Regulamin serwisu
          </Link>
          <span aria-current="page" className="inline-flex min-h-11 items-center rounded-lg bg-purple-500 px-4 py-2 text-sm font-semibold text-sh-page">
            Polityka prywatności
          </span>
        </nav>

        <div>
          <section className="border-b border-sh-line py-8 first:pt-0">
            <h2 className="text-xl font-medium text-sh-text">
              § 1. Administrator Danych Osobowych
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Administratorem Twoich danych osobowych przetwarzanych w
                związku z korzystaniem z serwisu SpotHub (
                <a
                  href="https://spothub.pl"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`wrap-anywhere text-sh-text underline underline-offset-4 hover:text-purple-400 ${focus} ${feedback}`}
                >
                  https://spothub.pl
                </a>
                ) jest właściciel serwisu Paweł Szczerba (osoba prywatna).
              </p>
              <p className="text-base leading-relaxed text-sh-secondary">
                We wszystkich sprawach dotyczących ochrony danych osobowych
                oraz realizacji przysługujących Ci praw możesz skontaktować się
                z Administratorem pod adresem e-mail:{" "}
                <a
                  href="mailto:kontakt@spothub.pl"
                  className={`wrap-anywhere text-sh-text underline underline-offset-4 hover:text-purple-400 ${focus} ${feedback}`}
                >
                  kontakt@spothub.pl
                </a>
                .
              </p>
            </div>
          </section>

          <section className="border-b border-sh-line py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 2. Zakres, cele i podstawy prawne przetwarzania danych
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Podanie danych osobowych jest dobrowolne, lecz niezbędne do
                założenia Konta i korzystania z funkcji społecznościowych
                Serwisu.
              </p>
              <p className="text-base leading-relaxed text-sh-secondary">
                Twoje dane przetwarzamy w następujących celach i na
                następujących podstawach prawnych:
              </p>
              <ul className="list-disc space-y-2 pl-6 text-base leading-relaxed text-sh-secondary">
                <li>
                  Założenie i obsługa Konta, uwierzytelnianie (w tym
                  resetowanie hasła), publikacja recenzji, polubień oraz listy
                  ulubionych filmów (dane: adres e-mail, nazwa użytkownika,
                  zaszyfrowane hasło, opublikowane treści) – na podstawie art. 6
                  ust. 1 lit. b RODO (niezbędność do wykonania umowy o
                  świadczenie usług drogą elektroniczną).
                </li>
                <li>
                  Zapewnienie bezpieczeństwa Serwisu, wykrywanie nadużyć,
                  prowadzenie podstawowych logów technicznych oraz kontakt w
                  sprawie zgłoszeń i reklamacji (dane: adres IP, dane
                  przeglądarki, adres e-mail) – na podstawie art. 6 ust. 1 lit.
                  f RODO (prawnie uzasadniony interes Administratora).
                </li>
                <li>
                  Ewentualne ustalenie, dochodzenie lub obrona przed
                  roszczeniami – na podstawie art. 6 ust. 1 lit. f RODO
                  (prawnie uzasadniony interes Administratora).
                </li>
              </ul>
            </div>
          </section>

          <section className="border-b border-sh-line py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 3. Odbiorcy danych i przekazywanie danych poza EOG
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                W celu zapewnienia prawidłowego działania Serwisu Twoje dane
                mogą być powierzane zaufanym dostawcom usług technologicznych
                (podmiotom przetwarzającym):
              </p>
              <ul className="list-disc space-y-2 pl-6 text-base leading-relaxed text-sh-secondary">
                <li>
                  Supabase Inc. – utrzymanie bazy danych, przechowywanie profili
                  i recenzji oraz obsługa logowania,
                </li>
                <li>
                  Vercel Inc. – hosting aplikacji internetowej i obsługa ruchu
                  sieciowego,
                </li>
                <li>
                  Resend Inc. – wysyłka transakcyjnych wiadomości e-mail
                  (potwierdzenie rejestracji, resetowanie hasła),
                </li>
                <li>
                  OVH SAS – utrzymanie domeny internetowej oraz poczty
                  elektronicznej Administratora,
                </li>
                <li>
                  Automattic Inc. (Gravatar) – obsługa publicznych awatarów
                  powiązanych z adresem e-mail (jeśli Użytkownik korzysta z
                  usługi Gravatar).
                </li>
              </ul>
              <p className="text-base leading-relaxed text-sh-secondary">
                W związku z korzystaniem z infrastruktury chmurowej (m.in.
                Supabase, Vercel, Resend) dane mogą być przetwarzane na
                serwerach zlokalizowanych poza Europejskim Obszarem Gospodarczym
                (w tym w USA). Transfer ten odbywa się wyłącznie w oparciu o
                mechanizmy zgodne z RODO, takie jak program EU-US Data Privacy
                Framework lub Standardowe Klauzule Umowne (SCC) zatwierdzone
                przez Komisję Europejską.
              </p>
            </div>
          </section>

          <section className="border-b border-sh-line py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 4. Okres przechowywania danych
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Dane powiązane z Kontem Użytkownika (adres e-mail, nazwa
                użytkownika, recenzje, polubienia, ulubione filmy) są
                przechowywane przez cały okres posiadania Konta w Serwisie.
              </p>
              <p className="text-base leading-relaxed text-sh-secondary">
                Po usunięciu Konta Twoje dane osobowe są niezwłocznie i trwale
                usuwane z aktywnej bazy danych, z wyjątkiem informacji
                niezbędnych do wykazania prawidłowości rozpatrzenia zgłoszeń lub
                obrony przed roszczeniami – przez okres przedawnienia roszczeń
                wynikający z przepisów prawa.
              </p>
            </div>
          </section>

          <section className="border-b border-sh-line py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 5. Prawa osób, których dane dotyczą
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Na zasadach określonych w RODO przysługuje Ci prawo do:
              </p>
              <ul className="list-disc space-y-2 pl-6 text-base leading-relaxed text-sh-secondary">
                <li>
                  dostępu do swoich danych osobowych oraz otrzymania ich kopii
                  (art. 15 RODO),
                </li>
                <li>
                  sprostowania (poprawiania) nieprawidłowych danych (art. 16
                  RODO),
                </li>
                <li>
                  usunięcia danych – tzw. „prawo do bycia zapomnianym” (art. 17
                  RODO),
                </li>
                <li>ograniczenia przetwarzania danych (art. 18 RODO),</li>
                <li>przenoszenia danych (art. 20 RODO),</li>
                <li>
                  wniesienia sprzeciwu wobec przetwarzania opartego na prawnie
                  uzasadnionym interesie Administratora (art. 21 RODO).
                </li>
              </ul>
              <p className="text-base leading-relaxed text-sh-secondary">
                Jeżeli uznasz, że Twoje dane są przetwarzane niezgodnie z
                prawem, przysługuje Ci prawo wniesienia skargi do organu
                nadzorczego – Prezesa Urzędu Ochrony Danych Osobowych (PUODO),
                ul. Stawki 2, 00-193 Warszawa.
              </p>
            </div>
          </section>

          <section className="border-b border-sh-line py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 6. Pliki Cookies i pamięć przeglądarki (Local Storage)
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Serwis SpotHub wykorzystuje wyłącznie niezbędne pliki Cookies
                oraz pamięć lokalną przeglądarki (Local Storage), które są
                konieczne do utrzymania aktywnej sesji zalogowanego Użytkownika
                oraz zapewnienia bezpieczeństwa procesu uwierzytelniania (tokeny
                sesyjne Supabase Auth).
              </p>
              <p className="text-base leading-relaxed text-sh-secondary">
                Serwis nie wykorzystuje własnych ani zewnętrznych plików Cookies
                w celach reklamowych czy profilowania marketingowego.
              </p>
              <p className="text-base leading-relaxed text-sh-secondary">
                Użytkownik może w każdej chwili zmienić ustawienia dotyczące
                plików Cookies oraz wyczyścić dane witryn w ustawieniach swojej
                przeglądarki internetowej. Ograniczenie obsługi niezbędnych
                plików Cookies lub Local Storage może uniemożliwić zalogowanie
                się do Konta.
              </p>
            </div>
          </section>

          <section className="py-8">
            <h2 className="text-xl font-medium text-sh-text">
              § 7. Postanowienia końcowe
            </h2>
            <div className="mt-4 space-y-4">
              <p className="text-base leading-relaxed text-sh-secondary">
                Administrator może aktualizować niniejszą Politykę prywatności
                w przypadku rozwoju funkcjonalności Serwisu lub zmian przepisów
                prawa. Aktualna wersja dokumentu jest zawsze dostępna na
                niniejszej podstronie.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
