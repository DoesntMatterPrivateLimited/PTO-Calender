import React from "react";
import { useAuth } from "../context";
import { Card, Row, Col, Button } from "../components";

const Dashboard = () => {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className="dashboard-container padding-y-4">
      <h2 className="mb-4">Welcome, {user.name}</h2>

      <Row className="g-4">
        {/* Annual Leave Widget */}
        <Col md={4} xs={12}>
          <Card title="Annual Leave">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <h3 className="mb-0">15 days</h3>
                <small className="text-muted">Available</small>
              </div>
              <svg width="32" height="32" viewBox="0 0 24 24" className="opacity-50">
                <path d="M12 7a5 5 0 0 1 5 5v1h-2v-2a3 3 0 0 0-6 0v2H5a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z" />
                <path d="M0 7a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V7z" />
              </svg>
            </div>
          </Card>
        </Col>

        {/* Pending Requests Widget */}
        <Col md={4} xs={12}>
          <Card title="Pending Requests">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <h3 className="mb-0">2</h3>
                <small className="text-muted">Awaiting approval</small>
              </div>
              <svg width="32" height="32" viewBox="0 0 24 24" className="opacity-50">
                <path d="M14 2H6a2 2 0 0 0-2 2v3h2V5h7.93l.59-.59L17 5V2z" />
                <path d="M13 9V3h3v6h-1l.66.66c.44.44.44 1.13 0 1.57L13 15v3H5v-2h8l-1.88-1.88c-.45-.45-1.11-.45-1.56 0L2 12l4-4 6.5 6.5.01-.01c.44.44.44 1.13 0 1.57L13 21H5v-2h8c2 0 2.75-1 1.5-2.5l-2.88-2.88c.38-.38.38-1.02 0-1.4z" />
              </svg>
            </div>
          </Card>
        </Col>

        {/* Upcoming Leaves Widget */}
        <Col md={4} xs={12}>
          <Card title="Upcoming Leaves">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <h3 className="mb-0">May 15-17</h3>
                <small className="text-muted">Approved</small>
              </div>
              <svg width="32" height="32" viewBox="0 0 24 24" className="opacity-50">
                <path d="M8 5v14l11-7L8 5zM12 3L2 12h3v9H12v-9zm6 6h-4.59L17 15H5v-6h7.06l.76-1.4H22v-2h-4.88l-.52-1.15z" />
              </svg>
            </div>
          </Card>
        </Col>
      </Row>

      <div className="mt-4">
        <Button variant="primary" block>
          Apply for Leave
        </Button>
      </div>
    </div>
  );
};

export default Dashboard;