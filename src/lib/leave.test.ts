import { describe, expect, test } from "bun:test";
import {
  calculateLeaveDays,
  canCancelLeaveRequest,
  canReviewLeaveRequest,
  datesOverlap,
  eachDateInRange,
  getHolidayName,
  getMonthBounds,
  isValidDateString,
  isValidMonthString,
  isWeekend,
  shiftMonth,
} from "./leave";

describe("date and month validation", () => {
  test("validates real calendar dates", () => {
    expect(isValidDateString("2026-12-22")).toBe(true);
    expect(isValidDateString("2024-02-29")).toBe(true);
    expect(isValidDateString("2026-02-29")).toBe(false);
    expect(isValidDateString("2026-13-01")).toBe(false);
    expect(isValidDateString("22-12-2026")).toBe(false);
    expect(isValidDateString(null)).toBe(false);
  });

  test("validates months", () => {
    expect(isValidMonthString("2026-01")).toBe(true);
    expect(isValidMonthString("2026-12")).toBe(true);
    expect(isValidMonthString("2026-00")).toBe(false);
    expect(isValidMonthString("2026-13")).toBe(false);
    expect(isValidMonthString("2026-1")).toBe(false);
  });
});

describe("leave day calculation", () => {
  test("detects weekends and fixed holidays", () => {
    // 2026-12-26 is Saturday, 2026-12-27 is Sunday, 2026-12-28 is Monday
    expect(isWeekend("2026-12-26")).toBe(true);
    expect(isWeekend("2026-12-27")).toBe(true);
    expect(isWeekend("2026-12-28")).toBe(false);
    expect(getHolidayName("2026-12-25")).toBe("Christmas Day");
    expect(getHolidayName("2026-01-01")).toBe("New Year's Day");
    expect(getHolidayName("2026-12-24")).toBeNull();
  });

  test("excludes weekends and holidays from full-day ranges", () => {
    // Thu Dec 24 to Tue Dec 29 2026:
    // Thu 24 (work), Fri 25 (holiday), Sat 26 (wknd), Sun 27 (wknd), Mon 28 (work), Tue 29 (work)
    expect(calculateLeaveDays("2026-12-24", "2026-12-29", false)).toBe(3);
  });

  test("returns 0 for weekend-only or holiday-only requests", () => {
    expect(calculateLeaveDays("2026-12-26", "2026-12-27", false)).toBe(0);
    expect(calculateLeaveDays("2026-12-25", "2026-12-25", false)).toBe(0);
  });

  test("handles half-day requests", () => {
    expect(calculateLeaveDays("2026-12-28", "2026-12-28", true)).toBe(0.5);
    expect(calculateLeaveDays("2026-12-26", "2026-12-26", true)).toBe(0);
    expect(calculateLeaveDays("2026-12-25", "2026-12-25", true)).toBe(0);
    expect(calculateLeaveDays("2026-12-28", "2026-12-29", true)).toBe(0);
  });

  test("enumerates ranges and detects overlap", () => {
    expect(eachDateInRange("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
    expect(datesOverlap("2026-12-01", "2026-12-05", "2026-12-05", "2026-12-10")).toBe(true);
    expect(datesOverlap("2026-12-01", "2026-12-05", "2026-12-06", "2026-12-10")).toBe(false);
  });

  test("computes month bounds and shifts", () => {
    const dec = getMonthBounds("2026-12");
    expect(dec.firstDate).toBe("2026-12-01");
    expect(dec.lastDate).toBe("2026-12-31");
    expect(dec.daysInMonth).toBe(31);
    // 2026-12-01 is Tuesday -> Monday-first index 1
    expect(dec.startWeekday).toBe(1);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});

describe("permissions", () => {
  test("review permissions match roles and manager relationships", () => {
    const admin = { userId: "a1", role: "Admin" as const };
    const manager = { userId: "m1", role: "Manager" as const };
    const employee = { userId: "e1", role: "Employee" as const };

    expect(canReviewLeaveRequest(admin, { userId: "e1", managerUserId: "m1" })).toBe(true);
    expect(canReviewLeaveRequest(admin, { userId: "a1", managerUserId: null })).toBe(true);

    expect(canReviewLeaveRequest(manager, { userId: "e1", managerUserId: "m1" })).toBe(true);
    expect(canReviewLeaveRequest(manager, { userId: "e2", managerUserId: "m2" })).toBe(false);
    expect(canReviewLeaveRequest(manager, { userId: "m1", managerUserId: "m1" })).toBe(false);

    expect(canReviewLeaveRequest(employee, { userId: "e2", managerUserId: "e1" })).toBe(false);
  });

  test("cancel eligibility checks owner, status, and date", () => {
    expect(
      canCancelLeaveRequest(
        "e1",
        { userId: "e1", status: "Pending", startDate: "2026-01-01" },
        "2026-12-22",
      ),
    ).toBe(true);
    expect(
      canCancelLeaveRequest(
        "e1",
        { userId: "e1", status: "Approved", startDate: "2026-12-22" },
        "2026-12-22",
      ),
    ).toBe(true);
    expect(
      canCancelLeaveRequest(
        "e1",
        { userId: "e1", status: "Approved", startDate: "2026-12-21" },
        "2026-12-22",
      ),
    ).toBe(false);
    expect(
      canCancelLeaveRequest(
        "e1",
        { userId: "e1", status: "Rejected", startDate: "2026-12-30" },
        "2026-12-22",
      ),
    ).toBe(false);
    expect(
      canCancelLeaveRequest(
        "e2",
        { userId: "e1", status: "Pending", startDate: "2026-12-30" },
        "2026-12-22",
      ),
    ).toBe(false);
  });
});
