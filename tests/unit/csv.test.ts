import { describe, it, expect } from "vitest";
import { escapeCsvCell, generateRecordsCsv } from "@/lib/utils/csv";
import { EnrichedRecord } from "@/types/records";

describe("CSV Export Utilities", () => {
  describe("escapeCsvCell", () => {
    it("returns empty string for null or undefined", () => {
      expect(escapeCsvCell(null)).toBe("");
      expect(escapeCsvCell(undefined)).toBe("");
    });

    it("returns plain string as-is when no special characters present", () => {
      expect(escapeCsvCell("Workout")).toBe("Workout");
      expect(escapeCsvCell(42)).toBe("42");
      expect(escapeCsvCell(true)).toBe("true");
    });

    it("wraps string in quotes when it contains a comma", () => {
      expect(escapeCsvCell("Apples, Oranges")).toBe('"Apples, Oranges"');
    });

    it("escapes internal quotes with double quotes and wraps in quotes", () => {
      expect(escapeCsvCell('He said "hello"')).toBe('"He said ""hello"""');
    });

    it("wraps string in quotes when it contains newlines", () => {
      expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
      expect(escapeCsvCell("Line 1\r\nLine 2")).toBe('"Line 1\r\nLine 2"');
    });

    it("neutralizes formula injection characters (=, +, -, @, \\t) by prepending a single quote", () => {
      expect(escapeCsvCell("=1+1")).toBe("'=1+1");
      expect(escapeCsvCell("@SUM(A1:B10)")).toBe("'@SUM(A1:B10)");
      expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
      expect(escapeCsvCell("-25.50")).toBe("'-25.50");
      expect(escapeCsvCell("\tmalicious_tab")).toBe("'\tmalicious_tab");
      // Formula prefix with comma inside wraps in quotes after prepending single quote
      expect(escapeCsvCell("=CMD,run")).toBe('"\'=CMD,run"');
    });
  });

  describe("generateRecordsCsv", () => {
    const mockRecords: EnrichedRecord[] = [
      {
        id: "rec-1",
        user_id: "user-1",
        type: "task",
        category_id: "cat-1",
        occurred_at: "2026-11-06T10:00:00.000Z",
        title: "Review PR #42",
        numeric_value: null,
        unit: null,
        status: "done",
        payload: { priority: "high" },
        deleted_at: null,
        created_at: "2026-11-06T09:00:00.000Z",
        updated_at: "2026-11-06T10:00:00.000Z",
        category: {
          id: "cat-1",
          user_id: "user-1",
          type: "task",
          name: "Engineering",
          color: "#3b82f6",
          is_archived: false,
          created_at: "2026-11-01T00:00:00.000Z",
          updated_at: "2026-11-01T00:00:00.000Z",
        },
      },
      {
        id: "rec-2",
        user_id: "user-1",
        type: "money",
        category_id: null,
        occurred_at: "2026-11-06T12:30:00.000Z",
        title: 'Lunch at "Bistro, Cafe"',
        numeric_value: 24.5,
        unit: "USD",
        status: null,
        payload: { transaction_type: "expense", note: "Team lunch" },
        deleted_at: null,
        created_at: "2026-11-06T12:30:00.000Z",
        updated_at: "2026-11-06T12:30:00.000Z",
      },
    ];

    it("prefixes output with UTF-8 BOM (\\uFEFF) for Excel compatibility", () => {
      const csv = generateRecordsCsv(mockRecords);
      expect(csv.startsWith("\uFEFF")).toBe(true);
    });

    it("includes standard headers in first line", () => {
      const csv = generateRecordsCsv(mockRecords);
      const lines = csv.replace("\uFEFF", "").split("\r\n");
      expect(lines[0]).toBe(
        "ID,Type,Category,Title,Status,Numeric Value,Unit,Occurred At,Created At,Payload Details"
      );
    });

    it("correctly outputs records with proper escaping and defaults", () => {
      const csv = generateRecordsCsv(mockRecords);
      const lines = csv.replace("\uFEFF", "").split("\r\n");
      expect(lines.length).toBe(3); // header + 2 records

      // First record: task with category
      expect(lines[1]).toContain("rec-1,task,Engineering,Review PR #42,done,,");

      // Second record: money with quotes and commas in title, uncategorized
      expect(lines[2]).toContain('rec-2,money,Uncategorized,"Lunch at ""Bistro, Cafe""",');
      expect(lines[2]).toContain("24.5,USD");
    });

    it("formats timestamps according to the requested user timezone", () => {
      // 10:00:00 UTC = 05:00:00 America/New_York (UTC-5 in standard time)
      const csvNy = generateRecordsCsv([mockRecords[0]], "America/New_York");
      expect(csvNy).toContain("2026-11-06 05:00:00");

      // 10:00:00 UTC = 19:00:00 Asia/Tokyo (UTC+9)
      const csvTokyo = generateRecordsCsv([mockRecords[0]], "Asia/Tokyo");
      expect(csvTokyo).toContain("2026-11-06 19:00:00");
    });

    it("handles empty records list cleanly with only header", () => {
      const csv = generateRecordsCsv([]);
      expect(csv).toBe(
        "\uFEFFID,Type,Category,Title,Status,Numeric Value,Unit,Occurred At,Created At,Payload Details"
      );
    });
  });
});
