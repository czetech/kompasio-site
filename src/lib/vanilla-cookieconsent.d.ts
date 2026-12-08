/**
 * Types for vanilla-cookieconsent 2.8.0, which ships none. The later releases
 * that do (2.8.1+) cannot be used, see `cookieconsent.ts`. Covers the parts of
 * the API this site uses; written against the 2.8.0 source.
 */
export {};

declare global {
  /** The parsed `cc_cookie`. */
  interface SavedCookieContent {
    /** Accepted categories. */
    level: string[];
    revision: number;
    data: Record<string, unknown> | null;
    rfc_cookie: boolean;
  }

  interface UserPreferences {
    accept_type: string;
    accepted_categories: string[];
    rejected_categories: string[];
  }

  interface CookieConsentButton<Role extends string> {
    text: string;
    role: Role;
  }

  interface CookieConsentBlock {
    title: string;
    description: string;
    toggle?: { value: string; enabled?: boolean; readonly?: boolean };
    cookie_table?: Record<string, string | boolean>[];
  }

  interface CookieConsentLanguage {
    consent_modal: {
      title: string;
      /** HTML. */
      description: string;
      primary_btn: CookieConsentButton<"accept_all" | "accept_selected">;
      secondary_btn?: CookieConsentButton<"accept_necessary" | "settings">;
    };
    settings_modal: {
      title: string;
      save_settings_btn: string;
      accept_all_btn: string;
      reject_all_btn?: string;
      close_btn_label?: string;
      cookie_table_headers?: Record<string, string>[];
      blocks: CookieConsentBlock[];
    };
  }

  interface CookieConsentConfig {
    cookie_expiration?: number;
    cookie_necessary_only_expiration?: number;
    current_lang: string;
    autoclear_cookies?: boolean;
    onAccept?: (cookie: SavedCookieContent) => void;
    onChange?: (
      cookie: SavedCookieContent,
      changedCategories: string[],
    ) => void;
    onFirstAction?: (
      preferences: UserPreferences,
      cookie: SavedCookieContent,
    ) => void;
    languages: Record<string, CookieConsentLanguage>;
  }

  interface CookieConsent {
    run(config: CookieConsentConfig): void;
    showSettings(delay?: number): void;
    /** A field of the consent cookie. */
    get(field: keyof SavedCookieContent, cookieName?: string): unknown;
    set(
      field: "data",
      data: { value: Record<string, unknown>; mode?: "overwrite" | "update" },
    ): boolean;
  }

  interface Window {
    initCookieConsent: () => CookieConsent;
  }
}
