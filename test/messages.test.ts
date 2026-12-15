import { describe, expect, it } from "vitest";
import {
  errorMessage,
  NETWORK_ERROR,
  providerErrorMessage,
} from "~/lib/auth-messages";
import { describeDevice, formatDateTime } from "~/lib/device";

const CONTACT = "info@kompasio.sk";

describe("error messages", () => {
  it("translates the codes of the sign-in flow", () => {
    expect(errorMessage({ code: "INVALID_OTP", status: 400 }, CONTACT)).toBe(
      "Kód nie je správny. Skontrolujte ho a skúste to znova.",
    );
    expect(errorMessage({ code: "OTP_EXPIRED" }, CONTACT)).toContain(
      "Pošlite si nový kód",
    );
    expect(errorMessage({ code: "TOO_MANY_ATTEMPTS" }, CONTACT)).toContain(
      "Pošlite si nový kód",
    );
    expect(
      errorMessage({ code: "TOO_MANY_CODE_REQUESTS", status: 429 }, CONTACT),
    ).toContain("15 minút");
  });

  it("tells a blocked person whom to write to", () => {
    expect(errorMessage({ code: "ACCOUNT_BLOCKED" }, CONTACT)).toContain(
      CONTACT,
    );
    expect(providerErrorMessage("ACCOUNT_BLOCKED", CONTACT)).toContain(CONTACT);
  });

  it("falls back on the status, then on a general sentence", () => {
    expect(errorMessage({ status: 429 }, CONTACT)).toContain("Priveľa pokusov");
    expect(errorMessage({ status: 401 }, CONTACT)).toContain("Prihláste sa");
    expect(errorMessage({ status: 0 }, CONTACT)).toBe(NETWORK_ERROR);
    expect(errorMessage({ code: "SOMETHING_NEW", status: 500 }, CONTACT)).toBe(
      "Niečo sa nepodarilo. Skúste to, prosím, znova.",
    );
    expect(errorMessage(undefined, CONTACT)).toContain("Niečo sa nepodarilo");
  });

  it("explains provider errors people can act on and hides the rest", () => {
    expect(providerErrorMessage("access_denied", CONTACT)).toContain("zrušili");
    expect(providerErrorMessage("email_not_found", CONTACT)).toContain(
      "kódom z e-mailu",
    );
    expect(providerErrorMessage("state_mismatch", CONTACT)).toBe(
      "Prihlásenie sa nepodarilo dokončiť. Skúste to, prosím, znova.",
    );
    expect(providerErrorMessage("internal_server_error", CONTACT)).toContain(
      "nepodarilo dokončiť",
    );
  });

  it("never shows a code or English text", () => {
    for (const code of [
      "INVALID_OTP",
      "ACCOUNT_BLOCKED",
      "email_does_not_match",
      "FAILED_TO_GET_USER_INFO",
      "whatever",
    ]) {
      const text = errorMessage({ code }, CONTACT);
      expect(text, code).not.toContain(code);
      expect(text, code).toMatch(/[áäčďéíĺľňóôŕšťúýž]/);
    }
  });
});

describe("device list", () => {
  it("names browser and system", () => {
    expect(
      describeDevice(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe("Chrome, Windows");
    expect(
      describeDevice(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
      ),
    ).toBe("Edge, Windows");
    expect(
      describeDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      ),
    ).toBe("Safari, iPhone");
    expect(
      describeDevice(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0",
      ),
    ).toBe("Firefox, macOS");
    expect(
      describeDevice(
        "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
      ),
    ).toBe("Samsung Internet, Android");
    expect(
      describeDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/489.0.0.38.109;]",
      ),
    ).toBe("Facebook, iPhone");
    expect(describeDevice(null)).toBe("Neznáme zariadenie");
    expect(describeDevice("curl/8.0")).toBe("Neznáme zariadenie");
  });

  it("shows Slovak time", () => {
    const normalised = (value: string) => value.replace(/\s+/g, " ");
    // Winter: UTC+1; summer: UTC+2.
    expect(normalised(formatDateTime("2026-12-15T13:30:00Z"))).toBe(
      "15. 12. 2026 14:30",
    );
    expect(normalised(formatDateTime("2026-07-01T22:05:00Z"))).toBe(
      "2. 7. 2026 0:05",
    );
  });
});
