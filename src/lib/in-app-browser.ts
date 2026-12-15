/**
 * Facebook's, Messenger's and Instagram's built-in browsers. Google refuses to
 * sign people in there, so the sign-in page hides providers that do not work in
 * them (plan §3.2); the e-mail code works everywhere.
 */
export const isInAppBrowser = (userAgent: string): boolean =>
  /\bFBAN\/|\bFBAV\/|\bFB_IAB\/|\bInstagram\b/.test(userAgent);
