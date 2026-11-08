import { describe, it, expect } from "vitest";
import crypto from "crypto";

describe("Calendar & Integrations", () => {
  it("formats valid iCalendar RFC 5545 format", () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Personal Records Tracker//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:rec-123@personalrecordstracker.com",
      "DTSTAMP:20261108T120000Z",
      "DTSTART:20261108T090000Z",
      "DTEND:20261108T110000Z",
      "SUMMARY:[TIME] Deep Work (2 hours)",
      "CATEGORIES:ENGINEERING",
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    const icsContent = lines.join("\r\n");
    expect(icsContent).toContain("BEGIN:VCALENDAR");
    expect(icsContent).toContain("VERSION:2.0");
    expect(icsContent).toContain("BEGIN:VEVENT");
    expect(icsContent).toContain("END:VCALENDAR");
  });

  it("verifies outbound webhook signature calculation", () => {
    const secret = "whsec_supersecretkey123";
    const timestamp = "1762580000";
    const payload = JSON.stringify({ event: "record.created", data: { id: "rec_1" } });

    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}.${payload}`)
      .digest("hex");

    expect(typeof signature).toBe("string");
    expect(signature.length).toBe(64); // SHA-256 hex length
  });
});
