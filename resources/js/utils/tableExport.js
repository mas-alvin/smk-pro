/**
 * Utilitas ekspor tabel umum & rekapitulasi ke format Excel (.xls rapi) dan PDF (A4 Landscape siap cetak).
 */

export function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function downloadExcelHtml(html, filename = 'laporan-rekap.xls') {
    const safeName = String(filename || 'laporan-rekap.xls').replace(/\.csv$/i, '.xls');
    const finalName = safeName.endsWith('.xls') ? safeName : `${safeName}.xls`;
    const blob = new Blob(['\uFEFF', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = finalName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export function printHtmlReport(html) {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
        document.body.removeChild(iframe);
        return false;
    }

    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
        try {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
        } finally {
            setTimeout(() => {
                if (iframe.parentNode) {
                    iframe.parentNode.removeChild(iframe);
                }
            }, 1500);
        }
    }, 250);

    return true;
}

function buildGenericTableDocument({
    title = 'Laporan Rekapitulasi Data',
    subtitle = '',
    headers = [],
    rows = [],
    metaPairs = [],
    forExcel = false,
}) {
    const printedAt = new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }) + ' WIB';
    const borderColor = '#cbd5e1';

    const headerCells = headers
        .map(
            (h) =>
                `<th style="background:#044735;color:#ffffff;border:1px solid #033528;padding:7px 8px;font-size:10px;text-align:left;white-space:nowrap;">${escapeHtml(h)}</th>`,
        )
        .join('');

    const bodyRows = rows.length
        ? rows
              .map((row, rIdx) => {
                  const bg = rIdx % 2 === 1 ? '#f8fafc' : '#ffffff';
                  const cells = row
                      .map((cell) => {
                          const raw = cell ?? '';
                          const str = String(raw);
                          const isLeadingZeroCode = forExcel && /^0\d{5,}$/.test(str.trim());
                          const textAttr = isLeadingZeroCode ? 'mso-number-format:"\\@";' : '';
                          return `<td style="border:1px solid ${borderColor};padding:6px 8px;font-size:10.5px;${textAttr}">${escapeHtml(str)}</td>`;
                      })
                      .join('');
                  return `<tr style="background:${bg};">${cells}</tr>`;
              })
              .join('')
        : `<tr><td colspan="${Math.max(1, headers.length)}" style="border:1px solid ${borderColor};padding:12px;text-align:center;color:#64748b;">Tidak ada data yang ditampilkan.</td></tr>`;

    const metaRow = [
        ...metaPairs,
        { label: 'Total Baris', value: `${rows.length} Data` },
        { label: 'Waktu Ekspor', value: printedAt },
    ]
        .map(
            (m) =>
                `<td style="border:1px solid ${borderColor};padding:6px 10px;background:#f8fafc;font-size:10.5px;"><strong>${escapeHtml(m.label)}:</strong> ${escapeHtml(m.value)}</td>`,
        )
        .join('');

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="id">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #0f172a; margin: 0; padding: 16px; background: #ffffff; }
    .kop { border-bottom: 3px double #044735; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
    .kop h1 { margin: 0; font-size: 15px; color: #044735; }
    .kop h2 { margin: 2px 0 0; font-size: 12px; color: #334155; }
    .kop p { margin: 2px 0 0; font-size: 10px; color: #475569; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }
    .sign-wrap td { width: 50%; text-align: center; vertical-align: top; padding: 8px 12px; font-size: 11px; border: none; }
</style>
</head>
<body>
    <div class="kop">
        <div>
            <h1>SMK AL-MUJTAMA' (E-SMK AMT)</h1>
            <h2>${escapeHtml(title.toUpperCase())}</h2>
            ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div style="text-align:right;">
            <p style="font-weight:700;color:#044735;">T.A. 2026/2027 &bull; Semester Ganjil</p>
            <p>Dicetak: ${escapeHtml(printedAt)}</p>
        </div>
    </div>

    <table><tr>${metaRow}</tr></table>

    <table>
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${bodyRows}</tbody>
    </table>

    <table class="sign-wrap" style="margin-top:20px;page-break-inside:avoid;">
        <tr>
            <td>
                Mengetahui,<br/>Kepala Sekolah SMK Al-Mujtama'<br/><br/><br/><br/>
                <strong><u>H. Mulyadi, S.E.</u></strong><br/>NIP. 19780512 200501 1 003
            </td>
            <td>
                Pamekasan, ${escapeHtml(new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }))}<br/>
                Penanggung Jawab Rekapitulasi<br/><br/><br/><br/>
                <strong><u>Administrator / Guru BK &amp; Akademik</u></strong><br/>Sistem Informasi E-SMK AMT
            </td>
        </tr>
    </table>
</body>
</html>`;
}

export function exportGenericTableToExcel(options) {
    const html = buildGenericTableDocument({ ...options, forExcel: true });
    downloadExcelHtml(html, options.filename || 'rekap-data.xls');
}

export function exportGenericTableToPdf(options) {
    const html = buildGenericTableDocument({ ...options, forExcel: false });
    return printHtmlReport(html);
}
