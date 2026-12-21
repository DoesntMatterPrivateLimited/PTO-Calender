import React, { useState } from "react";
import { useAuth } from "../context";
import { Card, Form, Input, Button, Select } from "../components";

const Leave = () => {
  const { user } = useAuth();
  const [leaveType, setLeaveType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [type, setType] = useState("full-day");
  const [reason, setReason] = useState("");
  const [handoverNotes, setHandoverNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/leave-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employee: user._id,
          leaveType,
          startDate,
          endDate,
          type,
          reason,
          handoverNotes,
        }),
      });

      if (response.ok) {
        alert("Leave request submitted successfully!");
        setReason("");
        setHandoverNotes("");
        setType("full-day");
      } else {
        const error = await response.json();
        alert(error.message || "Failed to submit leave request");
      }
    } catch (error) {
      console.error("Error:", error);
      alert("Failed to submit leave request");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="leave-page padding-y-4">
      <h2 className="mb-4">Apply for Leave</h2>

      <Card>
        <form onSubmit={handleSubmit} noValidate>
          <Form.Group controlId="leaveType">
            <Form.Label>Leave Type</Form.Label>
            <Select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
            >
              <option value="annual">Annual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="casual">Casual Leave</option>
              <option value="earned">Earned/Privilege Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </Select>
          </Form.Group>

          <Form.Group controlId="startDate">
            <Form.Label>Start Date</Form.Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </Form.Group>

          <Form.Group controlId="endDate">
            <Form.Label>End Date</Form.Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Form.Group>

          <Form.Group controlId="type">
            <Form.Label>Leave Type</Form.Label>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="full-day">Full-day</option>
              <option value="half-day">Half-day</option>
            </Select>
          </Form.Group>

          <Form.Group controlId="reason">
            <Form.Label>Reason for Leave</Form.Label>
            <Input
              type="text"
              placeholder="Enter reason for leave"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Form.Group>

          <Form.Group controlId="handoverNotes">
            <Form.Label>Handover Notes</Form.Label>
            <Input
              type="textarea"
              placeholder="Notes for colleagues covering your work"
              value={handoverNotes}
              onChange={(e) => setHandoverNotes(e.target.value)}
            />
          </Form.Group>

          <Button type="submit" disabled={isSubmitting} className="mt-3">
            {isSubmitting ? "Submitting..." : "Submit Request"}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default Leave;