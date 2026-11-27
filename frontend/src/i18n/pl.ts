export const pl = {
  common: {
    back: "Wróć",
    cancel: "Anuluj",
    confirm: "Potwierdź",
    save: "Zapisz",
    refresh: "Odśwież",
    loading: "Ładowanie…",
    required: "wymagane",
  },
  auth: {
    eyebrow: "Prywatna kolacja / dostęp dla gości",
    signIn: "Zaloguj się",
    createAccount: "Utwórz konto",
    backToSignIn: "Wróć do logowania",
    identifier: "Identyfikator",
    username: "Nazwa użytkownika",
    name: "Imię i nazwisko",
    password: "Hasło",
    passwordHint: "Hasło (co najmniej 8 znaków)",
    signInLead: "Twoje miejsce jest zarezerwowane. Wpisz dane, aby kontynuować.",
    registerLead: "Przemyślane miejsce przy stole.",
  },
  survey: {
    guestQuestionnaire: "Ankieta dla gości",
    page: "Strona",
    chooseAnswer: "Wybierz odpowiedź",
    searchOptions: "Szukaj opcji",
    noMatchingOptions: "Brak pasujących opcji.",
    saving: "Zapisywanie…",
    submitAndContinue: "Zapisz i kontynuuj",
    completeEyebrow: "Dziękujemy za udział",
    complete: "Ukończono",
    surveyComplete: "Ankieta została ukończona.",
    responseRequired: "Odpowiedź jest wymagana dla: ",
    enterValue: "Wpisz wartość",
    between: "od {min} do {max}",
    atLeast: "co najmniej {min}",
    atMost: "co najwyżej {max}",
  },
  admin: {
    eyebrow: "Administracja prywatnego wydarzenia",
    panel: "Panel administracyjny",
    sections: "Sekcje administracyjne",
    participants: "Uczestnicy",
    questions: "Pytania",
    statistics: "Statystyki",
    configuration: "Konfiguracja",
    guestRegister: "Rejestr gości",
    eventOverview: "Przegląd wydarzenia",
    questionAdministration: "Administracja pytaniami",
  },
  state: {
    mobileEyebrow: "Prosimy o chwilę spokoju",
    continueOnMobile: "Kontynuuj na urządzeniu mobilnym",
    mobileOnly: "Panel uczestnika jest dostępny wyłącznie na urządzeniach mobilnych.",
    noData: "Brak danych do wyświetlenia.",
    unavailable: "Dane są tymczasowo niedostępne. Spróbuj ponownie.",
  },
} as const;

export function rangeLabel(min: number | null | undefined, max: number | null | undefined): string {
  if (min != null && max != null) return `od ${min} do ${max}`;
  if (min != null) return `co najmniej ${min}`;
  return `co najwyżej ${max}`;
}
