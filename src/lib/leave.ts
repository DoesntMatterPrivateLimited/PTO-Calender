export const LEAVE_TYPES = ["Vacation", "Sick", "Personal", "Unpaid"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Cancelled",
] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export type OrganizationRole = "Admin" | "Manager" | "Employee";

const FIXED_HOLIDAYS: Record<string, string> = {
  "01-01": "New Year's Day",
  "07-04": "Independence Day",
  "11-11": "Veterans Day",
  "12-25": "Christmas Day",
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;

export function isValidDateString(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidMonthString(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = MONTH_RE.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function toDateString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateUTC(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function todayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function currentMonthString(now: Date = new Date()): string {
  return todayDateString(now).slice(0, 7);
}

export function isWeekend(dateStr: string): boolean {
  const day = parseDateUTC(dateStr).getUTCDay();
  return day === 0 || day === 6;
}

export function getHolidayName(dateStr: string): string | null {
  if (!isValidDateString(dateStr)) return null;
  return FIXED_HOLIDAYS[dateStr.slice(5)] ?? null;
}

export function isHoliday(dateStr: string): boolean {
  return getHolidayName(dateStr) !== null;
}

export function eachDateInRange(startDate: string, endDate: string): string[] {
  if (!isValidDateString(startDate) || !isValidDateString(endDate)) return [];
  if (endDate < startDate) return [];
  const dates: string[] = [];
  const cursor = parseDateUTC(startDate);
  const end = parseDateUTC(endDate);
  while (cursor.getTime() <= end.getTime()) {
    dates.push(toDateString(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

export function calculateLeaveDays(
  startDate: string,
  endDate: string,
  isHalfDay: boolean,
): number {
  if (!isValidDateString(startDate) || !isValidDateString(endDate)) return 0;
  if (endDate < startDate) return 0;
  if (isHalfDay) {
    if (startDate !== endDate) return 0;
    return isWeekend(startDate) || isHoliday(startDate) ? 0 : 0.5;
  }
  let days = 0;
  for (const dateStr of eachDateInRange(startDate, endDate)) {
    if (!isWeekend(dateStr) && !isHoliday(dateStr)) {
      days += 1;
    }
  }
  return days;
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export function getMonthBounds(monthStr: string) {
  const [year, month] = monthStr.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const last = new Date(Date.UTC(year, month, 0));
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startWeekday = (first.getUTCDay() + 6) % 7;
  return {
    year,
    month,
    firstDate: toDateString(first),
    lastDate: toDateString(last),
    daysInMonth: last.getUTCDate(),
    startWeekday,
  };
}

export function shiftMonth(monthStr: string, delta: number): string {
  const [year, month] = monthStr.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + delta, 1));
  return toDateString(shifted).slice(0, 7);
}

export function formatMonthLabel(monthStr: string): string {
  const [year, month] = monthStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function formatShortDate(dateStr: string): string {
  if (!isValidDateString(dateStr)) return dateStr;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parseDateUTC(dateStr));
}

export function formatDateRange(
  startDate: string,
  endDate: string,
  isHalfDay: boolean,
): string {
  if (startDate === endDate) {
    return `${formatShortDate(startDate)}${isHalfDay ? " (Half day)" : ""}`;
  }
  return `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
}

export function canReviewLeaveRequest(
  actor: { userId: string; role: OrganizationRole },
  target: { userId: string; managerUserId: string | null },
): boolean {
  if (actor.role === "Admin") return true;
  if (actor.role === "Manager") {
    return (
      target.userId !== actor.userId && target.managerUserId === actor.userId
    );
  }
  return false;
}

export function canCancelLeaveRequest(
  actorUserId: string,
  request: { userId: string; status: LeaveStatus; startDate: string },
  today: string = todayDateString(),
): boolean {
  if (request.userId !== actorUserId) return false;
  if (request.status === "Pending") return true;
  if (request.status === "Approved" && request.startDate >= today) return true;
  return false;
}
