"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  LEAVE_TYPES,
  calculateLeaveDays,
  eachDateInRange,
  formatDateRange,
  formatMonthLabel,
  formatShortDate,
  getHolidayName,
  getMonthBounds,
  isWeekend,
  shiftMonth,
  type LeaveStatus,
  type LeaveType,
  type OrganizationRole,
} from "@/src/lib/leave";

export type LeaveRequestItem = {
  id: string;
  organizationId: string;
  userId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  isHalfDay: boolean;
  days: number;
  reason: string | null;
  status: LeaveStatus;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  employee: {
    userId: string;
    name: string;
    email: string;
    image: string | null;
    role: OrganizationRole;
  };
  reviewer: { userId: string; name: string } | null;
  canReview: boolean;
  canCancel: boolean;
};

type ViewTab = "calendar" | "mine" | "approvals";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatDays(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}

export default function LeaveWorkspace({
  organizationId,
  currentUserId,
  currentRole,
  initialMonth,
  today,
  initialRequests,
}: {
  organizationId: string;
  currentUserId: string;
  currentRole: OrganizationRole;
  initialMonth: string;
  today: string;
  initialRequests: LeaveRequestItem[];
}) {
  const [requests, setRequests] = useState<LeaveRequestItem[]>(initialRequests);
  const [month, setMonth] = useState(initialMonth);
  const [tab, setTab] = useState<ViewTab>("calendar");
  const [selected, setSelected] = useState<LeaveRequestItem | null>(null);

  // Request form state
  const [showForm, setShowForm] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [type, setType] = useState<LeaveType>("Vacation");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [formNotice, setFormNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Action state
  const [actionError, setActionError] = useState("");
  const [actionPendingId, setActionPendingId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const canManageTeam = currentRole === "Admin" || currentRole === "Manager";
  const myRequests = useMemo(
    () => requests.filter((r) => r.userId === currentUserId),
    [requests, currentUserId],
  );
  const approvalQueue = useMemo(
    () => requests.filter((r) => r.status === "Pending" && r.canReview),
    [requests],
  );

  const effectiveEndDate = isHalfDay ? startDate : endDate;
  const previewDays = calculateLeaveDays(startDate, effectiveEndDate, isHalfDay);

  const monthBounds = useMemo(() => getMonthBounds(month), [month]);
  const calendarCells = useMemo(() => {
    const cells: Array<string | null> = [];
    for (let i = 0; i < monthBounds.startWeekday; i += 1) cells.push(null);
    for (let day = 1; day <= monthBounds.daysInMonth; day += 1) {
      cells.push(`${month}-${String(day).padStart(2, "0")}`);
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [month, monthBounds]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, LeaveRequestItem[]>();
    for (const req of requests) {
      if (req.status !== "Approved" && req.status !== "Pending") continue;
      const rangeStart =
        req.startDate < monthBounds.firstDate ? monthBounds.firstDate : req.startDate;
      const rangeEnd =
        req.endDate > monthBounds.lastDate ? monthBounds.lastDate : req.endDate;
      if (rangeEnd < rangeStart) continue;
      for (const dateStr of eachDateInRange(rangeStart, rangeEnd)) {
        if (isWeekend(dateStr) || getHolidayName(dateStr)) continue;
        const list = map.get(dateStr) ?? [];
        list.push(req);
        map.set(dateStr, list);
      }
    }
    return map;
  }, [requests, monthBounds]);

  function openFormForDate(dateStr?: string) {
    if (dateStr) {
      setStartDate(dateStr);
      setEndDate(dateStr);
    }
    setFormError("");
    setFormNotice("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setFormNotice("");
    if (previewDays <= 0) {
      setFormError(
        "Selected dates contain no working days (weekends and holidays are excluded).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(
        `/api/organization/${organizationId}/leave-requests`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            startDate,
            endDate: effectiveEndDate,
            isHalfDay,
            reason,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Could not submit leave request.");
      }
      const created = result.request as LeaveRequestItem;
      setRequests((prev) =>
        [created, ...prev].sort((a, b) => b.startDate.localeCompare(a.startDate)),
      );
      setMonth(created.startDate.slice(0, 7));
      setReason("");
      setIsHalfDay(false);
      setFormNotice("Leave request submitted.");
      setShowForm(false);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Could not submit leave request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAction(
    req: LeaveRequestItem,
    action: "approve" | "reject" | "cancel",
  ) {
    setActionError("");
    setActionPendingId(req.id);
    try {
      const response = await fetch(
        `/api/organization/${organizationId}/leave-requests/${req.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            reviewNote: action === "cancel" ? undefined : (reviewNotes[req.id] ?? ""),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error ?? "Could not update leave request.");
      }
      const updated = result.request as LeaveRequestItem;
      setRequests((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      if (selected?.id === updated.id) {
        setSelected(updated);
      }
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
    } catch (cause) {
      setActionError(
        cause instanceof Error ? cause.message : "Could not update leave request.",
      );
    } finally {
      setActionPendingId(null);
    }
  }

  return (
    <section className="leave-section" aria-label="Time off and leave management">
      <div className="leave-toolbar">
        <div className="leave-tabs" role="tablist" aria-label="Leave views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "calendar"}
            className={`leave-tab${tab === "calendar" ? " leave-tab-active" : ""}`}
            onClick={() => setTab("calendar")}
          >
            Team calendar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "mine"}
            className={`leave-tab${tab === "mine" ? " leave-tab-active" : ""}`}
            onClick={() => setTab("mine")}
          >
            My requests ({myRequests.length})
          </button>
          {canManageTeam && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "approvals"}
              className={`leave-tab${tab === "approvals" ? " leave-tab-active" : ""}`}
              onClick={() => setTab("approvals")}
            >
              Approvals
              {approvalQueue.length > 0 && (
                <span className="leave-count-badge">{approvalQueue.length}</span>
              )}
            </button>
          )}
        </div>
        <button
          type="button"
          className="button button-lime"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
            } else {
              openFormForDate();
            }
          }}
        >
          {showForm ? "Close form" : "+ Request leave"}
        </button>
      </div>

      {formNotice && <p className="leave-notice">{formNotice}</p>}
      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}

      {showForm && (
        <form className="leave-form" onSubmit={handleSubmit}>
          <div className="leave-form-grid">
            <label className="leave-field">
              <span>Leave type</span>
              <select
                value={type}
                onChange={(event) => setType(event.target.value as LeaveType)}
              >
                {LEAVE_TYPES.map((leaveType) => (
                  <option key={leaveType} value={leaveType}>
                    {leaveType}
                  </option>
                ))}
              </select>
            </label>

            <label className="leave-field">
              <span>Start date</span>
              <input
                type="date"
                value={startDate}
                onChange={(event) => {
                  const next = event.target.value;
                  setStartDate(next);
                  if (isHalfDay || endDate < next) {
                    setEndDate(next);
                  }
                }}
                required
              />
            </label>

            <label className="leave-field">
              <span>End date</span>
              <input
                type="date"
                value={effectiveEndDate}
                min={startDate}
                disabled={isHalfDay}
                onChange={(event) => setEndDate(event.target.value)}
                required
              />
            </label>

            <label className="leave-checkbox">
              <input
                type="checkbox"
                checked={isHalfDay}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setIsHalfDay(checked);
                  if (checked) setEndDate(startDate);
                }}
              />
              <span>Half day (0.5 day)</span>
            </label>
          </div>

          <label className="leave-field leave-field-full">
            <span>Reason (optional)</span>
            <textarea
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Add context for your manager or team…"
            />
          </label>

          <div className="leave-form-footer">
            <span className={previewDays > 0 ? "leave-days-preview" : "form-error"}>
              {previewDays > 0
                ? `${formatDays(previewDays)} (excluding weekends & holidays)`
                : "No working days in selected range"}
            </span>
            <div className="leave-form-actions">
              <button
                type="button"
                className="leave-secondary-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="button button-lime"
                disabled={submitting || previewDays <= 0}
              >
                {submitting ? "Submitting…" : "Submit request"}
              </button>
            </div>
          </div>
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
        </form>
      )}

      {tab === "calendar" && (
        <div className="calendar-panel">
          <div className="calendar-header">
            <div className="calendar-nav">
              <button
                type="button"
                className="leave-secondary-btn"
                aria-label="Previous month"
                onClick={() => setMonth((m) => shiftMonth(m, -1))}
              >
                ←
              </button>
              <h2>{formatMonthLabel(month)}</h2>
              <button
                type="button"
                className="leave-secondary-btn"
                aria-label="Next month"
                onClick={() => setMonth((m) => shiftMonth(m, 1))}
              >
                →
              </button>
              <button
                type="button"
                className="leave-secondary-btn"
                onClick={() => setMonth(today.slice(0, 7))}
              >
                Today
              </button>
            </div>
            <div className="calendar-legend" aria-label="Calendar legend">
              <span>
                <i className="legend-dot legend-approved" />
                Approved
              </span>
              <span>
                <i className="legend-dot legend-pending" />
                Pending
              </span>
              <span>
                <i className="legend-dot legend-holiday" />
                Holiday
              </span>
            </div>
          </div>

          <div className="calendar-scroll">
            <div className="calendar-grid" role="grid" aria-label={formatMonthLabel(month)}>
              {WEEKDAYS.map((dayName) => (
                <div className="calendar-weekday" key={dayName}>
                  {dayName}
                </div>
              ))}
              {calendarCells.map((dateStr, index) => {
                if (!dateStr) {
                  return (
                    <div
                      className="calendar-cell calendar-cell-empty"
                      key={`empty-${index}`}
                      aria-hidden="true"
                    />
                  );
                }
                const dayNumber = Number(dateStr.slice(8, 10));
                const weekend = isWeekend(dateStr);
                const holiday = getHolidayName(dateStr);
                const isToday = dateStr === today;
                const entries = entriesByDate.get(dateStr) ?? [];

                return (
                  <div
                    key={dateStr}
                    className={[
                      "calendar-cell",
                      weekend ? "calendar-cell-weekend" : "",
                      holiday ? "calendar-cell-holiday" : "",
                      isToday ? "calendar-cell-today" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className="calendar-cell-top">
                      <span className="calendar-day-num">{dayNumber}</span>
                      {!weekend && !holiday && (
                        <button
                          type="button"
                          className="calendar-add-btn"
                          title={`Request leave starting ${dateStr}`}
                          aria-label={`Request leave on ${dateStr}`}
                          onClick={() => openFormForDate(dateStr)}
                        >
                          +
                        </button>
                      )}
                    </div>
                    {holiday && <span className="calendar-holiday-label">{holiday}</span>}
                    <div className="calendar-entries">
                      {entries.map((entry) => (
                        <button
                          key={`${entry.id}-${dateStr}`}
                          type="button"
                          className={`leave-chip leave-chip-${entry.status.toLowerCase()}`}
                          title={`${entry.employee.name} · ${entry.type} (${entry.status})`}
                          onClick={() => {
                            setActionError("");
                            setSelected(entry);
                          }}
                        >
                          <span className="leave-chip-name">{entry.employee.name}</span>
                          {entry.isHalfDay && <small>½</small>}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "mine" && (
        <div className="leave-list-panel">
          {myRequests.length === 0 ? (
            <div className="leave-empty">
              <p>You have not submitted any leave requests yet.</p>
              <button
                type="button"
                className="leave-secondary-btn"
                onClick={() => openFormForDate()}
              >
                Request your first day off
              </button>
            </div>
          ) : (
            myRequests.map((req) => (
              <article className="leave-row" key={req.id}>
                <div className="leave-row-main">
                  <div className="leave-row-title">
                    <strong>{formatDateRange(req.startDate, req.endDate, req.isHalfDay)}</strong>
                    <span className={`status-pill status-${req.status.toLowerCase()}`}>
                      {req.status}
                    </span>
                    <span className="type-pill">{req.type}</span>
                    <span className="leave-meta">{formatDays(req.days)}</span>
                  </div>
                  {req.reason && <p className="leave-row-note">{req.reason}</p>}
                  {req.reviewNote && (
                    <p className="leave-row-review">
                      {req.reviewer ? `${req.reviewer.name}: ` : "Reviewer: "}
                      {req.reviewNote}
                    </p>
                  )}
                </div>
                <div className="leave-row-actions">
                  <button
                    type="button"
                    className="leave-secondary-btn"
                    onClick={() => {
                      setActionError("");
                      setSelected(req);
                    }}
                  >
                    Details
                  </button>
                  {req.canCancel && (
                    <button
                      type="button"
                      className="leave-danger-btn"
                      disabled={actionPendingId === req.id}
                      onClick={() => handleAction(req, "cancel")}
                    >
                      {actionPendingId === req.id ? "Cancelling…" : "Cancel"}
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {tab === "approvals" && canManageTeam && (
        <div className="leave-list-panel">
          {approvalQueue.length === 0 ? (
            <div className="leave-empty">
              <p>No pending leave requests waiting for your review.</p>
            </div>
          ) : (
            approvalQueue.map((req) => (
              <article className="leave-row" key={req.id}>
                <div className="leave-row-main">
                  <div className="leave-row-title">
                    <strong>{req.employee.name}</strong>
                    <span className="type-pill">{req.type}</span>
                    <span className="leave-meta">
                      {formatDateRange(req.startDate, req.endDate, req.isHalfDay)} ·{" "}
                      {formatDays(req.days)}
                    </span>
                  </div>
                  {req.reason && <p className="leave-row-note">{req.reason}</p>}
                  <input
                    type="text"
                    className="leave-review-input"
                    maxLength={500}
                    placeholder="Optional note for employee…"
                    value={reviewNotes[req.id] ?? ""}
                    onChange={(event) =>
                      setReviewNotes((prev) => ({
                        ...prev,
                        [req.id]: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="leave-row-actions">
                  <button
                    type="button"
                    className="leave-approve-btn"
                    disabled={actionPendingId === req.id}
                    onClick={() => handleAction(req, "approve")}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="leave-danger-btn"
                    disabled={actionPendingId === req.id}
                    onClick={() => handleAction(req, "reject")}
                  >
                    Reject
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {selected && (
        <div
          className="leave-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Leave request details"
          onClick={() => setSelected(null)}
        >
          <div className="leave-modal" onClick={(event) => event.stopPropagation()}>
            <div className="leave-modal-header">
              <div>
                <p className="eyebrow">LEAVE REQUEST</p>
                <h3>{selected.employee.name}</h3>
              </div>
              <button
                type="button"
                className="leave-secondary-btn"
                aria-label="Close details"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

            <dl className="leave-detail-list">
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={`status-pill status-${selected.status.toLowerCase()}`}>
                    {selected.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd>{selected.type}</dd>
              </div>
              <div>
                <dt>Dates</dt>
                <dd>{formatDateRange(selected.startDate, selected.endDate, selected.isHalfDay)}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>
                  {formatDays(selected.days)}
                  {selected.isHalfDay ? " (half day)" : " (full day)"}
                </dd>
              </div>
              {selected.reason && (
                <div>
                  <dt>Reason</dt>
                  <dd>{selected.reason}</dd>
                </div>
              )}
              {selected.reviewer && (
                <div>
                  <dt>Reviewed by</dt>
                  <dd>
                    {selected.reviewer.name}
                    {selected.reviewedAt
                      ? ` · ${formatShortDate(selected.reviewedAt.slice(0, 10))}`
                      : ""}
                  </dd>
                </div>
              )}
              {selected.reviewNote && (
                <div>
                  <dt>Review note</dt>
                  <dd>{selected.reviewNote}</dd>
                </div>
              )}
            </dl>

            {actionError && (
              <p className="form-error" role="alert">
                {actionError}
              </p>
            )}

            {(selected.canReview || selected.canCancel) && (
              <div className="leave-modal-actions">
                {selected.canReview && (
                  <>
                    <input
                      type="text"
                      className="leave-review-input"
                      maxLength={500}
                      placeholder="Optional review note…"
                      value={reviewNotes[selected.id] ?? ""}
                      onChange={(event) =>
                        setReviewNotes((prev) => ({
                          ...prev,
                          [selected.id]: event.target.value,
                        }))
                      }
                    />
                    <div className="leave-row-actions">
                      <button
                        type="button"
                        className="leave-approve-btn"
                        disabled={actionPendingId === selected.id}
                        onClick={() => handleAction(selected, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="leave-danger-btn"
                        disabled={actionPendingId === selected.id}
                        onClick={() => handleAction(selected, "reject")}
                      >
                        Reject
                      </button>
                    </div>
                  </>
                )}
                {selected.canCancel && (
                  <button
                    type="button"
                    className="leave-danger-btn"
                    disabled={actionPendingId === selected.id}
                    onClick={() => handleAction(selected, "cancel")}
                  >
                    {actionPendingId === selected.id ? "Cancelling…" : "Cancel request"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
