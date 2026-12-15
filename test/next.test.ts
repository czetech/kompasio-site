import { describe, expect, it } from "vitest";
import { safeNext, signInPath } from "~/lib/next";

const options = {
  siteOrigin: "https://kompasio.sk",
  apiOrigin: "https://api.kompasio.sk",
  fallback: "/ucet",
};

describe("safeNext", () => {
  it("accepts pages of the site, with query and fragment", () => {
    expect(safeNext("/navody", options)).toBe("/navody");
    expect(safeNext("/vyhladavanie?q=logoped#x", options)).toBe(
      "/vyhladavanie?q=logoped#x",
    );
    expect(safeNext("/app/sk/map/zoznam?kraj=2", options)).toBe(
      "/app/sk/map/zoznam?kraj=2",
    );
    expect(safeNext("https://kompasio.sk/kontakt", options)).toBe("/kontakt");
  });

  it("accepts the admin pages on the API host only", () => {
    expect(safeNext("https://api.kompasio.sk/admin", options)).toBe(
      "https://api.kompasio.sk/admin",
    );
    expect(safeNext("https://api.kompasio.sk/admin/users?q=a", options)).toBe(
      "https://api.kompasio.sk/admin/users?q=a",
    );
    expect(safeNext("https://api.kompasio.sk/v1/me", options)).toBe("/ucet");
    expect(safeNext("https://api.kompasio.sk/administrator", options)).toBe(
      "/ucet",
    );
  });

  it("refuses other sites and tricks that lead to them", () => {
    for (const raw of [
      "https://evil.example/",
      "//evil.example/path",
      "/\\evil.example",
      "\\\\evil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
      "data:text/html,x",
      "https://kompasio.sk.evil.example/",
      "https://shop.kompasio.sk/",
      "http://kompasio.sk/navody",
    ]) {
      expect(safeNext(raw, options), raw).toBe("/ucet");
    }
  });

  it("does not loop back to the sign-in pages", () => {
    expect(safeNext("/prihlasenie", options)).toBe("/ucet");
    expect(safeNext("/prihlasenie/dokoncenie?next=/x", options)).toBe("/ucet");
    expect(safeNext("/registracia", options)).toBe("/ucet");
    expect(safeNext("/prihlasenie-x", options)).toBe("/prihlasenie-x");
  });

  it("falls back without a value", () => {
    expect(safeNext(null, options)).toBe("/ucet");
    expect(safeNext("", options)).toBe("/ucet");
  });
});

describe("signInPath", () => {
  it("returns to the current page after sign-in", () => {
    expect(signInPath("/navody/skola?x=1")).toBe(
      "/prihlasenie?next=%2Fnavody%2Fskola%3Fx%3D1",
    );
    expect(signInPath("/")).toBe("/prihlasenie");
    expect(signInPath("/prihlasenie?next=%2Fa")).toBe("/prihlasenie");
    expect(signInPath("/ucet", "/registracia")).toBe(
      "/registracia?next=%2Fucet",
    );
  });
});
