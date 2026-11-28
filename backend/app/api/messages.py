"""Polish user-facing messages shared by API error handlers and routes."""

import re

AUTHENTICATION_REQUIRED = "Uwierzytelnienie jest wymagane"
SESSION_EXPIRED = "Sesja wygasła"
CSRF_FAILED = "Weryfikacja CSRF nie powiodła się"
ADMIN_REQUIRED = "Wymagane są uprawnienia administratora"
INVALID_CREDENTIALS = "Nieprawidłowe dane logowania"
LOGIN_RATE_LIMITED = "Zbyt wiele prób logowania. Spróbuj ponownie później"
DATABASE_UNAVAILABLE = "Baza danych jest zajęta lub niedostępna. Spróbuj ponownie"
NOT_FOUND = "Nie znaleziono"
FRONTEND_NOT_INSTALLED = "Interfejs nie jest zainstalowany"
REQUEST_FAILED = "Żądanie nie powiodło się"
REGISTRATION_CLOSED = "Rejestracja zostanie włączona niebawem. Zostańcie z nami!"
INVALID_NAME = "Imię może zawierać tylko litery"
INVALID_EMAIL = "Wpisz prawidłowy adres e-mail"
NAME_IN_USE = "To imię jest już w użyciu"
NAME_EXISTS = "To imię jest już zajęte"
IDENTIFIER_EXISTS = "Ten adres e-mail jest już zarejestrowany"
WEAK_PASSWORD = "Hasło jest zbyt proste"

_TRANSLATIONS = {
    "Authentication required": AUTHENTICATION_REQUIRED,
    "Session expired": SESSION_EXPIRED,
    "CSRF validation failed": CSRF_FAILED,
    "Administrator access required": ADMIN_REQUIRED,
    "Invalid credentials": INVALID_CREDENTIALS,
    "Too many login attempts; try again later": LOGIN_RATE_LIMITED,
    "Please enter a valid name": INVALID_NAME,
    "To imię jest już w użyciu": NAME_IN_USE,
    "This name already exists": NAME_EXISTS,
    "This username is already registered": IDENTIFIER_EXISTS,
    "The provided password is already in use": WEAK_PASSWORD,
    "We don't want you here. Get out of here.": REGISTRATION_CLOSED,
    "Request validation failed": "Walidacja żądania nie powiodła się",
    "Database is busy or unavailable; retry the request": DATABASE_UNAVAILABLE,
    "Not found": NOT_FOUND,
    "Frontend is not installed": FRONTEND_NOT_INSTALLED,
    "must not be empty": "Nie może być puste",
    "duration_minutes is only allowed when enabled is true": "Pole duration_minutes jest dozwolone tylko wtedy, gdy enabled ma wartość true",
    "Choose either a duration or a date range for registration": "Wybierz czas trwania albo zakres dat rejestracji, nie oba naraz",
    "Registration end must be in the future": "Termin zamknięcia rejestracji musi być w przyszłości",
    "Registration must open before it closes": "Rejestracja musi zostać otwarta przed jej zamknięciem",
    "Script must be at most 5,000 characters": "Skrypt może mieć najwyżej 5000 znaków",
    "Number minimum must not exceed maximum": "Minimum liczby nie może być większe od maksimum",
    "Number units must be unique, non-blank, at most 64 characters, max 10": "Jednostki liczbowe muszą być unikalne, niepuste, mieć najwyżej 64 znaki i występować maksymalnie 10 razy",
    "Scale minimum must be less than maximum": "Minimum skali musi być mniejsze od maksimum",
    "List-choose options cannot be blank": "Opcje listy nie mogą być puste",
    "List-choose options must be at most 256 characters": "Opcje listy mogą mieć najwyżej 256 znaków",
    "List-choose options must contain at most 10000 options": "Lista może zawierać najwyżej 10000 opcji",
    "List-choose options must be unique": "Opcje listy muszą być unikalne",
    "Choice options cannot be blank": "Opcje wyboru nie mogą być puste",
    "Choice options must be unique": "Opcje wyboru muszą być unikalne",
    "choice options must be unique": "Opcje wyboru muszą być unikalne",
    "list-choose options must be unique": "Opcje listy muszą być unikalne",
    "Prompt and response format are required": "Treść pytania i format odpowiedzi są wymagane",
    "Question order must list every question exactly once": "Kolejność musi zawierać każde pytanie dokładnie raz. Odśwież listę pytań",
    "Survey page does not exist": "Strona ankiety nie istnieje",
    "Question position is invalid or already used": "Pozycja pytania jest nieprawidłowa lub już używana",
    "Survey question does not exist": "Pytanie ankiety nie istnieje",
    "There is no available statistics data to export": "Brak dostępnych danych statystycznych do eksportu",
    "Presentation does not exist": "Prezentacja nie istnieje",
    "Presentation is not available": "Prezentacja jest niedostępna",
    "Presentation expired; generate a new export": "Prezentacja wygasła. Wygeneruj nowy eksport",
    "Page is not the participant's current page": "Strona nie jest bieżącą stroną uczestnika",
    "Participant access is no longer available": "Dostęp uczestnika nie jest już dostępny",
    "Participant is not available": "Uczestnik jest niedostępny",
    "Participant data is temporarily unavailable": "Dane uczestników są tymczasowo niedostępne. Spróbuj ponownie",
    "Participant not found": "Nie znaleziono uczestnika",
    "Response not found": "Nie znaleziono odpowiedzi",
    "Report instructions must be at most 15,000 characters": "Instrukcje raportu mogą mieć najwyżej 15 000 znaków",
    "PDF renderer is unavailable": "Generator PDF jest niedostępny",
    "Idempotency key was reused with a different payload": "Klucz idempotencji został użyty ponownie z innym ładunkiem",
    "Survey page has changed; reload before submitting": "Strona ankiety zmieniła się. Odśwież ją przed wysłaniem",
    "Response contains an unknown question": "Odpowiedź zawiera nieznane pytanie",
    "Response contains a duplicate question": "Odpowiedź zawiera powtórzone pytanie",
    "Response unit is not one of the configured units": "Jednostka odpowiedzi nie należy do skonfigurowanych jednostek",
    "Response must be a number": "Odpowiedź musi być liczbą",
    "Response must be text": "Odpowiedź musi być tekstem",
    "Response exceeds the configured character limit": "Odpowiedź przekracza skonfigurowany limit znaków",
    "Response must be one configured list option": "Odpowiedź musi być jedną ze skonfigurowanych opcji listy",
    "Response is not one of the configured choices": "Odpowiedź nie jest jedną ze skonfigurowanych opcji",
    "Response must be a whole number on the configured scale": "Odpowiedź musi być liczbą całkowitą na skonfigurowanej skali",
    "Response is outside the configured scale": "Odpowiedź jest poza skonfigurowaną skalą",
    "Statistics snapshot does not exist": "Migawka statystyk nie istnieje",
}


ACCOUNT_NOT_FOUND = "Konto nie istnieje"


def login_failure_message(code: str) -> str:
    # Wrong e-mail and wrong password get the same message, so it does not
    # reveal which addresses are registered.
    if code == "invalid_credentials":
        return ACCOUNT_NOT_FOUND
    return "Nie możemy potwierdzić twojej tożsamości."


def localized_message(message: str | None) -> str:
    if not message:
        return REQUEST_FAILED
    direct = _TRANSLATIONS.get(message)
    if direct:
        return direct
    if message.startswith("Unsupported response format: "):
        return f"Nieobsługiwany format odpowiedzi: {message.split(': ', 1)[1]}"
    match = re.fullmatch(r"String should have at least (\d+) characters", message)
    if match:
        return f"Tekst musi mieć co najmniej {match.group(1)} znaków"
    match = re.fullmatch(r"String should have at most (\d+) characters", message)
    if match:
        return f"Tekst może mieć najwyżej {match.group(1)} znaków"
    if message == "Field required":
        return "Pole jest wymagane"
    if message.startswith("Input should be a valid "):
        return message.replace("Input should be a valid ", "Wprowadź prawidłowy ", 1)
    if message.startswith("Text questions require a character limit"):
        return "Pytania tekstowe wymagają limitu od 1 do 10000 znaków"
    if message.startswith("Number units must be at most"):
        return "Jednostki liczbowe mogą mieć najwyżej 64 znaki"
    if message.startswith("Number ") and message.endswith(" must be a finite number"):
        bound = "minimum" if "minimum" in message else "maksimum"
        return f"{bound.capitalize()} liczby musi być skończoną liczbą"
    if message.endswith(" questions require options"):
        kind = message.split(" questions", 1)[0]
        return f"Format {kind} wymaga podania opcji"
    if message.endswith(" options cannot be blank"):
        kind = message.split(" options", 1)[0]
        return f"Opcje formatu {kind} nie mogą być puste"
    if message.startswith("Response required for question "):
        return f"Odpowiedź na pytanie {message.rsplit(' ', 1)[1]} jest wymagana"
    if message.startswith("Response must be between "):
        return message.replace("Response must be between ", "Odpowiedź musi mieścić się między ", 1)
    if message.startswith("Response must be at least "):
        return message.replace("Response must be at least ", "Odpowiedź musi wynosić co najmniej ", 1)
    if message.startswith("Response must be at most "):
        return message.replace("Response must be at most ", "Odpowiedź może wynosić najwyżej ", 1)
    if message.startswith("Response must be within "):
        return message.replace("Response must be within ", "Odpowiedź musi mieścić się ", 1)
    match = re.fullmatch(r"Script has a Python syntax error in line (\d+): (.*)", message, flags=re.S)
    if match:
        return f"Skrypt zawiera błąd składni Pythona w wierszu {match.group(1)}: {match.group(2)}"
    return message


def localized_fallback(code: str | None, fallback: str | None = None) -> str:
    messages = {
        "authentication_required": AUTHENTICATION_REQUIRED,
        "invalid_credentials": login_failure_message("invalid_credentials"),
        "login_rate_limited": login_failure_message("login_rate_limited"),
        "database_unavailable": DATABASE_UNAVAILABLE,
        "forbidden": "Brak uprawnień do wykonania tej czynności",
        "not_found": NOT_FOUND,
        "request_error": REQUEST_FAILED,
    }
    return messages.get(code or "", localized_message(fallback))
