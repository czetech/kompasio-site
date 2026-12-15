/**
 * Slovak time (plan §6): events are shown in Europe/Bratislava time, also to
 * visitors abroad. The same helpers as kompasio-core's `src/lib/slovak-time.ts`.
 */
export const TIME_ZONE = "Europe/Bratislava";

const partsFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export interface SlovakParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
}

export const slovakParts = (date: Date): SlovakParts => {
  const parts: Record<string, number> = {};
  for (const part of partsFormat.formatToParts(date)) {
    if (part.type !== "literal") parts[part.type] = Number(part.value);
  }
  const year = parts["year"]!;
  const month = parts["month"]!;
  const day = parts["day"]!;
  return {
    year,
    month,
    day,
    hour: parts["hour"]!,
    minute: parts["minute"]!,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  };
};

const pad = (value: number) => String(value).padStart(2, "0");

/** `YYYY-MM-DD` of the Slovak day the instant falls on. */
export const slovakDate = (date: Date): string => {
  const p = slovakParts(date);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
};

const splitDate = (isoDate: string) => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return [year!, month!, day ?? 1] as const;
};

/** The instant of a Slovak date and clock time. */
export const slovakInstant = (isoDate: string, hour = 0, minute = 0): Date => {
  const [year, month, day] = splitDate(isoDate);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  const offsetAt = (instant: number) => {
    const p = slovakParts(new Date(instant));
    return (
      Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) -
      Math.floor(instant / 60_000) * 60_000
    );
  };
  const first = target - offsetAt(target);
  return new Date(target - offsetAt(first));
};

/** `YYYY-MM-DD` shifted by whole days. */
export const addDays = (isoDate: string, days: number): string => {
  const [year, month, day] = splitDate(isoDate);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
};

/** `YYYY-MM` shifted by whole months. */
export const addMonths = (month: string, months: number): string => {
  const [year, number] = splitDate(month);
  return new Date(Date.UTC(year, number - 1 + months, 1))
    .toISOString()
    .slice(0, 7);
};

export const daysInMonth = (month: string): number => {
  const [year, number] = splitDate(month);
  return new Date(Date.UTC(year, number, 0)).getUTCDate();
};

/** 0 = Sunday … 6 = Saturday. */
export const weekdayOf = (isoDate: string): number => {
  const [year, month, day] = splitDate(isoDate);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
};
