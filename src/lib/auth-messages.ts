/**
 * Slovak sentences for the error codes of the API (plan §4.3: the site
 * translates codes; the API never sends text for the screen). Each says what
 * happened and what to do next.
 */

export interface ErrorLike {
  code?: string | undefined;
  status?: number | undefined;
}

const RETRY = "Skúste to, prosím, znova.";

export const NETWORK_ERROR =
  "Nepodarilo sa spojiť so serverom Kompasia. Skontrolujte pripojenie na internet a skúste to znova.";

const blocked = (contactEmail: string) =>
  `Tento účet je zablokovaný. Ak ide podľa vás o omyl, napíšte nám na ${contactEmail}.`;

const BY_CODE: Record<string, string> = {
  INVALID_OTP: "Kód nie je správny. Skontrolujte ho a skúste to znova.",
  OTP_EXPIRED: "Platnosť kódu vypršala. Pošlite si nový kód.",
  TOO_MANY_ATTEMPTS:
    "Kód bol zadaný nesprávne priveľakrát, a preto už neplatí. Pošlite si nový kód.",
  TOO_MANY_CODE_REQUESTS:
    "Na túto adresu sme za krátky čas poslali priveľa kódov. Použite posledný kód z e-mailu, alebo to skúste znova o 15 minút.",
  INVALID_EMAIL: "Skontrolujte e-mailovú adresu.",
  NAME_TOO_LONG: "Meno je príliš dlhé. Stačí krstné meno alebo prezývka.",
  // Provider sign-in, as `?error=` after the return from the provider.
  access_denied: "Prihlásenie ste zrušili. Môžete to skúsiť znova.",
  email_not_found:
    "Účet u poskytovateľa nemá e-mailovú adresu. Prihláste sa kódom z e-mailu.",
  email_not_verified:
    "Poskytovateľ nepotvrdil vašu e-mailovú adresu. Prihláste sa kódom z e-mailu.",
  account_not_linked:
    "K tejto e-mailovej adrese už účet máte. Prihláste sa kódom z e-mailu.",
  email_does_not_match:
    "Tento účet má inú e-mailovú adresu ako váš účet na Kompasiu. Prepojiť sa dá len účet s rovnakou adresou.",
  account_already_linked_to_different_user:
    "Tento účet je už prepojený s iným účtom na Kompasiu.",
  // Links from e-mails: change of address, deletion.
  TOKEN_EXPIRED: "Platnosť odkazu vypršala.",
  INVALID_TOKEN: "Odkaz je neplatný alebo už bol použitý.",
  USER_NOT_FOUND: "Účet, ku ktorému odkaz patrí, už neexistuje.",
  INVALID_USER:
    "V tomto prehliadači ste prihlásení k inému účtu. Odhláste sa a otvorte odkaz znova.",
  FAILED_TO_GET_USER_INFO:
    "Odkaz funguje len v prehliadači, v ktorom ste na Kompasiu prihlásení. Prihláste sa a otvorte odkaz z e-mailu znova.",
};

/** The sentence for an error answer of the API or of a sign-in provider. */
export const errorMessage = (
  error: ErrorLike | string | null | undefined,
  contactEmail: string,
): string => {
  const { code, status } =
    typeof error === "string"
      ? { code: error, status: undefined }
      : (error ?? {});
  if (code === "ACCOUNT_BLOCKED") return blocked(contactEmail);
  if (code && BY_CODE[code]) return BY_CODE[code];
  if (status === 429) {
    return "Priveľa pokusov za krátky čas. Skúste to znova o niekoľko minút.";
  }
  if (status === 401) {
    return "Prihlásenie vypršalo. Prihláste sa, prosím, znova.";
  }
  if (status === 0) return NETWORK_ERROR;
  return `Niečo sa nepodarilo. ${RETRY}`;
};

/** Error of a provider sign-in that is worth showing at all. */
export const providerErrorMessage = (
  code: string,
  contactEmail: string,
): string =>
  BY_CODE[code] || code === "ACCOUNT_BLOCKED"
    ? errorMessage(code, contactEmail)
    : `Prihlásenie sa nepodarilo dokončiť. ${RETRY}`;
