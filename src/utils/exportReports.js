function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildTableHtml(title, subtitle, headers, rows) {
  const headerCells = headers
    .map(
      (header) =>
        `<th style="padding:10px 12px;border:1px solid #dbe4f0;background:#f8fafc;text-align:left;font-size:12px">${escapeHtml(header)}</th>`,
    )
    .join("");

  const bodyRows = rows
    .map(
      (row) =>
        `<tr>${row
          .map(
            (cell) =>
              `<td style="padding:10px 12px;border:1px solid #dbe4f0;font-size:12px;vertical-align:top">${escapeHtml(
                cell,
              )}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");

  return `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(title)}</title>
      <style>
        @page { size: A4 landscape; margin: 14mm; }
        body { font-family: Arial, sans-serif; color: #0f172a; }
        .header { margin-bottom: 18px; }
        .title { font-size: 22px; font-weight: 700; margin: 0; }
        .subtitle { font-size: 12px; color: #475569; margin: 6px 0 0; }
        table { width: 100%; border-collapse: collapse; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1 class="title">${escapeHtml(title)}</h1>
        <p class="subtitle">${escapeHtml(subtitle)}</p>
      </div>
      <table>
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </body>
  </html>`;
}

export function downloadExcelHtml({ filename, title, subtitle, headers, rows }) {
  const html = buildTableHtml(title, subtitle, headers, rows);
  const blob = new Blob(["\uFEFF", html], {
    type: "application/vnd.ms-excel;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function openPrintableReport({ title, subtitle, headers, rows }) {
  const html = buildTableHtml(title, subtitle, headers, rows);
  const win = window.open("", "_blank", "width=1200,height=800");

  if (!win) return;

  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  win.onload = () => {
    win.print();
  };
}
