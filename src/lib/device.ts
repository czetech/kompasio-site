/**
 * Short names for the list of signed-in devices on `/ucet`, from the browser's
 * user agent, e.g. "Chrome, Android". Good enough to recognise one's own
 * devices; not used for anything else.
 */

const BROWSERS: [RegExp, string][] = [
  [/\bFBAN\/|\bFBAV\//, "Facebook"],
  [/\bInstagram\b/, "Instagram"],
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\bOPR\/|\bOpera\b/, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\bFirefox\/|\bFxiOS\//, "Firefox"],
  [/\bChrome\/|\bCriOS\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/\biPhone\b/, "iPhone"],
  [/\biPad\b/, "iPad"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bWindows\b/, "Windows"],
  [/\bMacintosh\b|\bMac OS X\b/, "macOS"],
  [/\bLinux\b/, "Linux"],
];

const first = (list: [RegExp, string][], userAgent: string) =>
  list.find(([pattern]) => pattern.test(userAgent))?.[1];

export const describeDevice = (userAgent: string | null | undefined) => {
  if (!userAgent) return "Neznáme zariadenie";
  const parts = [first(BROWSERS, userAgent), first(SYSTEMS, userAgent)].filter(
    (part): part is string => part !== undefined,
  );
  return parts.length > 0 ? parts.join(", ") : "Neznáme zariadenie";
};

const dateTime = new Intl.DateTimeFormat("sk-SK", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Europe/Bratislava",
});

/** Date and time in Slovak time (plan §6), e.g. "15. 12. 2026 14:30". */
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
