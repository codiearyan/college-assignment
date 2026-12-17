import { record, text } from "./validate.ts";

export type Offer = {
  text: string;
  code?: string;
  startsAt: string;
  endsAt: string;
};

const HAS_TIME_ZONE = /(?:Z|[+-]\d{2}:\d{2})$/;

function instant(source: Record<string, unknown>, key: string): string {
  const value = text(source, key, "offer.json");
  if (!HAS_TIME_ZONE.test(value) || Number.isNaN(Date.parse(value))) {
    throw new Error(`offer.json: "${key}" must be a date and time with a time zone, like 2026-12-01T00:00:00+05:30`);
  }
  return value;
}

export function parseOffer(json: unknown): Offer {
  const source = record(json, "offer.json");
  const offer: Offer = {
    text: text(source, "text", "offer.json"),
    startsAt: instant(source, "startsAt"),
    endsAt: instant(source, "endsAt"),
  };
  if (source.code !== undefined) offer.code = text(source, "code", "offer.json");
  if (Date.parse(offer.endsAt) <= Date.parse(offer.startsAt)) {
    throw new Error(`offer.json: "endsAt" must be after "startsAt"`);
  }
  return offer;
}

// "endsAt" is the first moment the offer is over, so a whole last day ends at 00:00 the next day.
export function isOfferActive(offer: Offer, now: Date): boolean {
  return now.getTime() >= Date.parse(offer.startsAt) && now.getTime() < Date.parse(offer.endsAt);
}

// new Date() alone reads "1" as 2001, so only a full date with an optional time and offset is accepted.
// A "+" typed into the address bar arrives as a space, so " 05:30" after a time is the offset +05:30.
const NOW_PARAM = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[ +-]\d{2}:\d{2})?)?$/;

export function resolveNow(search: string, realNow: Date): { now: Date; simulated: boolean } {
  const [, date, time, offset = ""] = new URLSearchParams(search).get("now")?.match(NOW_PARAM) ?? [];
  const simulatedNow = new Date(time ? `${date}T${time}${offset.replace(" ", "+")}` : (date ?? NaN));
  if (Number.isNaN(simulatedNow.getTime())) return { now: realNow, simulated: false };
  return { now: simulatedNow, simulated: true };
}
