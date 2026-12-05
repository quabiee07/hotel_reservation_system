import Icon from "./Icons.jsx";

export default function Table({ columns, rows, empty = "No records found.", rowKey, emptyIcon = "search" }) {
  const hasRows = Array.isArray(rows) && rows.length > 0;

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key || column.header} className={column.align === "right" ? "table-num" : undefined}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {!hasRows ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <Icon name={emptyIcon} size={20} />
                  </div>
                  <div className="empty-state-title">{empty}</div>
                </div>
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={rowKey ? rowKey(row) : row.id ?? row.ID ?? index}>
                {columns.map((column) => (
                  <td
                    key={column.key || column.header}
                    className={[column.align === "right" ? "table-num" : "", column.className || ""].filter(Boolean).join(" ") || undefined}
                  >
                    {typeof column.render === "function" ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
