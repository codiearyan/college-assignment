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
  if (Date.parse(offer.endsAt) < Date.parse(offer.startsAt)) {
    throw new Error(`offer.json: "endsAt" is before "startsAt"`);
  }
  return offer;
}

export function isOfferActive(offer: Offer, now: Date): boolean {
  return now.getTime() >= Date.parse(offer.startsAt) && now.getTime() <= Date.parse(offer.endsAt);
}

export function resolveNow(search: string, realNow: Date): { now: Date; simulated: boolean } {
  // A "+" typed into the address bar arrives as a space, which would break offsets like +05:30.
  const value = new URLSearchParams(search).get("now")?.replace(" ", "+");
  const simulatedNow = value ? new Date(value) : undefined;
  if (!simulatedNow || Number.isNaN(simulatedNow.getTime())) return { now: realNow, simulated: false };
  return { now: simulatedNow, simulated: true };
}
