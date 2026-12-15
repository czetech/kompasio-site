import "vanilla-cookieconsent";
import "vanilla-cookieconsent/dist/cookieconsent.css";
import "../styles/cookieconsent.css";
import rawContent from "../../content/cookieconsent.yaml";
import type { CookieConsentContent } from "../content/schemas";

/**
 * Cookie consent banner shared by the Astro site and the PHP places app.
 *
 * Loaded in `BaseLayout.astro`, and also built standalone as an IIFE
 * (`vite.cookieconsent.config.ts`) that the deploy copies over the PHP app's
 * `frontend/assets/js/cookieconsent.js`, so this file must not depend on Astro.
 *
 * Pinned to vanilla-cookieconsent 2.8.0 on purpose: every later release
 * (2.8.1+ and 3.x) treats the consent cookie written by 2.8.0 as invalid, so
 * every visitor who already chose would be asked again.
 *
 * Responsibilities:
 * - Google Consent Mode defaults (everything denied) and updates on consent.
 * - Loading Google Tag Manager.
 * - Mirroring each consent decision to the PHP app, which stores it in the
 *   `cookie_consent` table (see docs/php/api.md).
 */

const content = rawContent as CookieConsentContent;

const CONSENT_ENDPOINT = "https://kompasio.sk/app/sk/map/cookies/store-consent";
const GTM_ID = "GTM-WLZ82XGH";
const ANALYTICS_CATEGORY = "analytics";

interface ConsentData {
  /** Id of the consent record in the PHP app, returned by the endpoint. */
  id?: string;
}

declare global {
  interface Window {
    dataLayer: unknown[];
  }
}

let cookieConsent: CookieConsent | undefined;

// GTM expects the `arguments` object itself on the data layer, not an array.
function gtag(..._args: unknown[]) {
  window.dataLayer.push(arguments);
}

const updateGtm = (cookie: SavedCookieContent) => {
  gtag("consent", "update", {
    analytics_storage: cookie.level.includes(ANALYTICS_CATEGORY)
      ? "granted"
      : "denied",
  });
};

/**
 * Sends the consent to the PHP app. The endpoint reads classic form fields
 * (`id`, `url`, `cookie[level][]`) and answers `{ "id": "<uuid>" }`; the id is
 * kept in the consent cookie so later changes update the same record.
 */
const storeConsent = async (cc: CookieConsent, cookie: SavedCookieContent) => {
  const data = cc.get("data") as ConsentData | null | undefined;

  const body = new URLSearchParams();
  body.set("id", data?.id ?? "");
  body.set("url", window.location.href);
  for (const category of cookie.level) {
    body.append("cookie[level][]", category);
  }

  try {
    const response = await fetch(CONSENT_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const result = (await response.json()) as { id?: string };
    if (result.id) {
      cc.set("data", { value: { id: result.id } });
    }
  } catch (error) {
    console.error("[Cookie Consent] Failed to store consent:", error);
  }
};

const loadGtm = () => {
  window.dataLayer.push({ event: "gtm.js", "gtm.start": Date.now() });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);
};

export const runCookieConsent = () => {
  window.dataLayer ??= [];
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });

  const cc = window.initCookieConsent();
  cookieConsent = cc;

  cc.run({
    cookie_expiration: 365,
    cookie_necessary_only_expiration: 91,
    current_lang: "sk",
    autoclear_cookies: true,

    // Runs on the first decision and on every later page load with a valid
    // consent, so GTM always starts with the current state.
    onAccept: (cookie) => {
      updateGtm(cookie);
    },
    onFirstAction: (_preferences, cookie) => {
      void storeConsent(cc, cookie);
    },
    onChange: (cookie) => {
      updateGtm(cookie);
      void storeConsent(cc, cookie);
    },

    languages: {
      sk: {
        consent_modal: {
          title: content.consentTitle,
          description: `${content.consentDescription}<br><button type="button" data-cc="c-settings" class="cc-link" style="margin-top: 0.5rem">${content.consentSettingsButton}</button>`,
          primary_btn: {
            text: content.consentPrimaryButton,
            role: "accept_all",
          },
          secondary_btn: {
            text: content.consentSecondaryButton,
            role: "accept_necessary",
          },
        },
        settings_modal: {
          title: content.settingsTitle,
          save_settings_btn: content.settingsSaveButton,
          accept_all_btn: content.settingsAcceptAllButton,
          reject_all_btn: content.settingsRejectAllButton,
          close_btn_label: content.settingsCloseButton,
          cookie_table_headers: [
            { col1: content.settingsTableCol1 },
            { col2: content.settingsTableCol2 },
            { col3: content.settingsTableCol3 },
            { col4: content.settingsTableCol4 },
          ],
          blocks: [
            {
              title: content.settingsBlocksUsageTitle,
              description: content.settingsBlocksUsageDescription,
            },
            {
              title: content.settingsBlocksNecessaryTitle,
              description: content.settingsBlocksNecessaryDescription,
              toggle: {
                value: "necessary",
                enabled: true,
                readonly: true,
              },
              cookie_table: [
                {
                  col1: content.settingsBlocksNecessaryCookie1Col1,
                  col2: content.settingsBlocksNecessaryCookie1Col2,
                  col3: content.settingsBlocksNecessaryCookie1Col3,
                  col4: content.settingsBlocksNecessaryCookie1Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie2Col1,
                  col2: content.settingsBlocksNecessaryCookie2Col2,
                  col3: content.settingsBlocksNecessaryCookie2Col3,
                  col4: content.settingsBlocksNecessaryCookie2Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie3Col1,
                  col2: content.settingsBlocksNecessaryCookie3Col2,
                  col3: content.settingsBlocksNecessaryCookie3Col3,
                  col4: content.settingsBlocksNecessaryCookie3Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie4Col1,
                  col2: content.settingsBlocksNecessaryCookie4Col2,
                  col3: content.settingsBlocksNecessaryCookie4Col3,
                  col4: content.settingsBlocksNecessaryCookie4Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie5Col1,
                  col2: content.settingsBlocksNecessaryCookie5Col2,
                  col3: content.settingsBlocksNecessaryCookie5Col3,
                  col4: content.settingsBlocksNecessaryCookie5Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie6Col1,
                  col2: content.settingsBlocksNecessaryCookie6Col2,
                  col3: content.settingsBlocksNecessaryCookie6Col3,
                  col4: content.settingsBlocksNecessaryCookie6Col4,
                },
                {
                  col1: content.settingsBlocksNecessaryCookie7Col1,
                  col2: content.settingsBlocksNecessaryCookie7Col2,
                  col3: content.settingsBlocksNecessaryCookie7Col3,
                  col4: content.settingsBlocksNecessaryCookie7Col4,
                },
              ],
            },
            {
              title: content.settingsBlocksAnalyticsTitle,
              description: content.settingsBlocksAnalyticsDescription,
              toggle: {
                value: ANALYTICS_CATEGORY,
                enabled: false,
                readonly: false,
              },
              cookie_table: [
                {
                  col1: content.settingsBlocksAnalyticsCookie1Col1,
                  col2: content.settingsBlocksAnalyticsCookie1Col2,
                  col3: content.settingsBlocksAnalyticsCookie1Col3,
                  col4: content.settingsBlocksAnalyticsCookie1Col4,
                  is_regex: true,
                },
                {
                  col1: content.settingsBlocksAnalyticsCookie2Col1,
                  col2: content.settingsBlocksAnalyticsCookie2Col2,
                  col3: content.settingsBlocksAnalyticsCookie2Col3,
                  col4: content.settingsBlocksAnalyticsCookie2Col4,
                },
              ],
            },
            {
              title: content.settingsBlocksInfoTitle,
              description: content.settingsBlocksInfoDescription,
            },
          ],
        },
      },
    },
  });

  loadGtm();
};

/**
 * Opens the settings modal for `[data-cc="c-settings"]` buttons the library
 * did not bind itself. It binds them only once at start-up, which misses
 * buttons rendered later (view transitions) or inside shadow DOM (the
 * header/footer partials embedded in the PHP app). Clicks on buttons it did
 * bind are already handled, and it marks them with `preventDefault()`.
 */
const handleSettingsClick = (event: Event) => {
  if (event.defaultPrevented) return;
  const target = event
    .composedPath()
    .find(
      (node): node is HTMLElement =>
        node instanceof HTMLElement && node.dataset.cc === "c-settings",
    );
  if (target && cookieConsent) {
    event.preventDefault();
    cookieConsent.showSettings(0);
  }
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", runCookieConsent);
} else {
  runCookieConsent();
}

document.addEventListener("click", handleSettingsClick);
