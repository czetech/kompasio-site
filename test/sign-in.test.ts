import { describe, expect, it } from "vitest";
import { apiOriginFor } from "~/lib/env";
import { isInAppBrowser } from "~/lib/in-app-browser";
import {
  parseSignInLink,
  rememberNext,
  takeRememberedNext,
} from "~/lib/sign-in-link";
import { availableProviders, usableProviders } from "~/lib/sign-in-providers";
import {
  emailChangeStep,
  pendingEmailChange,
  rememberEmailChange,
} from "~/lib/email-change";
import { MemoryStorage } from "./memory-storage";

const UA = {
  facebookIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/489.0.0.38.109;FBBV/680000000;FBDV/iPhone16,2;FBMD/iPhone;FBSN/iOS;FBSV/18.1;FBSS/3;FBCR/;FBID/phone;FBLC/sk_SK;FBOP/80]",
  facebookAndroid:
    "Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.39 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/489.0.0.47.109;]",
  instagram:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101 (iPhone16,2; iOS 18_1; sk_SK; sk; scale=3.00; 1179x2556; 658208749)",
  safariIphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
};

describe("API address (P16)", () => {
  it("follows the page's host", () => {
    expect(apiOriginFor("kompasio.sk")).toBe("https://api.kompasio.sk");
    expect(apiOriginFor("www.kompasio.sk")).toBe("https://api.kompasio.sk");
    expect(apiOriginFor("test.kompasio.sk")).toBe(
      "https://api.test.kompasio.sk",
    );
    expect(apiOriginFor("kompasio-site-stag.apps.czetech.net")).toBe(
      "https://kompasio-core-stag.apps.czetech.net",
    );
    expect(apiOriginFor("localhost")).toBe("http://localhost:3000");
    expect(apiOriginFor("127.0.0.1")).toBe("http://127.0.0.1:3000");
  });
});

describe("in-app browsers", () => {
  it("recognises Facebook's and Instagram's browsers", () => {
    expect(isInAppBrowser(UA.facebookIos)).toBe(true);
    expect(isInAppBrowser(UA.facebookAndroid)).toBe(true);
    expect(isInAppBrowser(UA.instagram)).toBe(true);
    expect(isInAppBrowser(UA.safariIphone)).toBe(false);
    expect(isInAppBrowser(UA.chromeAndroid)).toBe(false);
  });

  it("hides providers that do not work there", () => {
    expect(availableProviders(["google", "unknown"]).map((p) => p.id)).toEqual([
      "google",
    ]);
    expect(usableProviders(["google"], false).map((p) => p.id)).toEqual([
      "google",
    ]);
    expect(usableProviders(["google"], true)).toEqual([]);
    expect(usableProviders([], false)).toEqual([]);
  });
});

describe("the link in the sign-in e-mail", () => {
  it("reads the code and the address after #", () => {
    expect(
      parseSignInLink("kod=012345&email=jana%2Btest%40example.com"),
    ).toEqual({ code: "012345", email: "jana+test@example.com" });
    expect(parseSignInLink("#kod=012345&email=a%40b.sk")).toEqual({
      code: "012345",
      email: "a@b.sk",
    });
  });

  it("ignores anything else", () => {
    expect(parseSignInLink(undefined)).toBeUndefined();
    expect(parseSignInLink("kod=12345&email=a%40b.sk")).toBeUndefined();
    expect(parseSignInLink("kod=1234567&email=a%40b.sk")).toBeUndefined();
    expect(parseSignInLink("kod=abcdef&email=a%40b.sk")).toBeUndefined();
    expect(parseSignInLink("kod=123456&email=nope")).toBeUndefined();
    expect(parseSignInLink("kod=123456")).toBeUndefined();
  });

  it("returns to the page the code was requested from, once and in time", () => {
    const storage = new MemoryStorage();
    rememberNext(storage, "Jana@Example.com", "/navody/skola", 1_000);
    expect(takeRememberedNext(storage, "other@example.com", 2_000)).toBe(
      undefined,
    );
    expect(takeRememberedNext(storage, "jana@example.com", 2_000)).toBe(
      "/navody/skola",
    );
    expect(takeRememberedNext(storage, "jana@example.com", 2_000)).toBe(
      undefined,
    );

    rememberNext(storage, "jana@example.com", "/navody", 0);
    expect(
      takeRememberedNext(storage, "jana@example.com", 11 * 60 * 1000),
    ).toBeUndefined();
  });
});

describe("change of e-mail address", () => {
  it("tells the first step from the second", () => {
    expect(emailChangeStep("new@example.com", "new@example.com")).toBe("done");
    expect(emailChangeStep("New@Example.com", "new@example.com")).toBe("done");
    expect(emailChangeStep("old@example.com", "new@example.com")).toBe(
      "confirmed",
    );
    expect(emailChangeStep(undefined, "new@example.com")).toBe("unknown");
    expect(emailChangeStep("old@example.com", undefined)).toBe("unknown");
  });

  it("remembers the new address for a day", () => {
    const storage = new MemoryStorage();
    rememberEmailChange(storage, "New@Example.com", 0);
    expect(pendingEmailChange(storage, 1_000)).toBe("new@example.com");
    expect(pendingEmailChange(storage, 25 * 60 * 60 * 1000)).toBeUndefined();
    expect(storage.length).toBe(0);
  });
});
