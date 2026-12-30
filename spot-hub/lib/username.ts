export const USERNAME_MAX_LENGTH = 32;

const reservedUsernames = new Set([
  "me", "edit", "catalog", "watchlist", "reviews", "security", "settings",
]);

type UsernameValidation =
  | { valid: true; username: string }
  | { valid: false; error: string };

export function validateUsername(value: string): UsernameValidation {
  const username = value.trim();
  if (!username) {
    return { valid: false, error: "Podaj nazwę użytkownika." };
  }
  if (username.length > USERNAME_MAX_LENGTH) {
    return { valid: false, error: `Nazwa użytkownika może mieć maksymalnie ${USERNAME_MAX_LENGTH} znaki.` };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { valid: false, error: "Dozwolone są tylko litery A–Z i a–z, cyfry oraz podkreślenie (_)." };
  }
  if (reservedUsernames.has(username.toLowerCase())) {
    return { valid: false, error: "Ta nazwa użytkownika jest zarezerwowana." };
  }
  return { valid: true, username };
}