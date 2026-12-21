import React from "react";
import "./Table.css";

const Table = ({ headers, data, onAction }) => {
  return (
    <div className="table-responsive">
      <table className="table table-hover table-light">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header.key}>{header.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row._id}>
              {headers.map((header) => {
                const value = row[header.key];
                return (
                  <td key={header.key}>
                    {typeof value === "object" && value !== null ? (
                      <div>{value.name || JSON.stringify(value)}</div>
                    ) : (
                      value
                    )}
                  </td>
                );
              })}

              {onAction && (
                <td>
                  <Button size="small">Actions</Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;