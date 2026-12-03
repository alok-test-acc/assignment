function escapeCsvField(value) {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatCsv(logs) {
  const header = 'tick,order_id,event,delivered_a_ml,delivered_b_ml,reason';
  const rows = logs.map((entry) =>
    [
      entry.tick,
      entry.orderId,
      entry.event,
      entry.deliveredA,
      entry.deliveredB,
      entry.reason,
    ]
      .map(escapeCsvField)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function downloadCsv(logs, filename) {
  const csv = formatCsv(logs);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
