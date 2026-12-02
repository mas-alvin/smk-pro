/**
 * Helper ekspor laporan Rekap Presensi Guru BK ke format Excel (.xls terformat rapi)
 * dan PDF (dokumen cetak resmi A4 Landscape melalui print iframe).
 */

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getStudentAttendancePct(row) {
    if (!row || !row.effective_days) {
        return 100;
    }
    return Math.round(((row.present + row.late) / row.effective_days) * 100);
}

function getRiskLabel(risk) {
    if (risk === 'CRITICAL') return 'Perlu Panggilan BK';
    if (risk === 'WARNING') return 'Pantauan Wali & BK';
    return 'Aman / Terkendali';
}

function getRiskColors(risk) {
    if (risk === 'CRITICAL') return { bg: '#ffe4e6', fg: '#be123c', border: '#fecdd3' };
    if (risk === 'WARNING') return { bg: '#fef3c7', fg: '#b45309', border: '#fde68a' };
    return { bg: '#d1fae5', fg: '#047857', border: '#a7f3d0' };
}

function buildReportSections({
    periodLabel,
    campusFilter,
    majorFilter,
    metrics,
    students = [],
    teachers = [],
    classes = [],
    followUps = [],
}) {
    const campusLabel = campusFilter === 'all' ? 'Unit SMK Putra & Putri' : `Unit SMK ${campusFilter}`;
    const majorLabel = majorFilter === 'all' ? 'PPLG (Putra & Putri) & TBS (Putri)' : majorFilter;
    const printedAt = new Date().toLocaleString('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }) + ' WIB';

    const studentTotals = students.reduce(
        (acc, row) => ({
            present: acc.present + (row.present || 0),
            late: acc.late + (row.late || 0),
            permit: acc.permit + (row.permit || 0),
            sick: acc.sick + (row.sick || 0),
            alpha: acc.alpha + (row.alpha || 0),
        }),
        { present: 0, late: 0, permit: 0, sick: 0, alpha: 0 },
    );

    return {
        periodLabel,
        campusLabel,
        majorLabel,
        printedAt,
        metrics,
        students,
        teachers,
        classes,
        followUps,
        studentTotals,
    };
}

function buildStyledReportHtml(ctx, { forExcel = false } = {}) {
    const borderColor = '#cbd5e1';
    const textFormatStyle = forExcel ? 'mso-number-format:"\\@";' : '';

    const studentRowsHtml = ctx.students.length
        ? ctx.students
              .map((s, idx) => {
                  const pct = getStudentAttendancePct(s);
                  const riskColors = getRiskColors(s.bk_risk);
                  const rowBg = idx % 2 === 1 ? '#f8fafc' : '#ffffff';
                  return `
                    <tr style="background:${rowBg};">
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${idx + 1}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-family:monospace;${textFormatStyle}">${escapeHtml(s.nisn)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-weight:600;">${escapeHtml(s.name)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(s.major)} &bull; ${escapeHtml(s.rombel)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">SMK ${escapeHtml(s.campus)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${s.present}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${s.late}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${s.permit}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${s.sick}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;font-weight:700;color:#be123c;">${s.alpha}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${s.consecutive_alpha} hr</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;font-weight:700;">${pct}%</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;background:${riskColors.bg};color:${riskColors.fg};font-weight:700;">${escapeHtml(getRiskLabel(s.bk_risk))}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(s.counselor)}<br/><span style="color:#64748b;font-size:10px;">${escapeHtml(s.last_follow_up)}</span></td>
                    </tr>`;
              })
              .join('')
        : `<tr><td colspan="14" style="border:1px solid ${borderColor};padding:10px;text-align:center;color:#64748b;">Tidak ada data siswa untuk filter ini.</td></tr>`;

    const teacherRowsHtml = ctx.teachers.length
        ? ctx.teachers
              .map(
                  (t, idx) => `
                    <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${idx + 1}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-family:monospace;${textFormatStyle}">${escapeHtml(t.nip)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-weight:600;">${escapeHtml(t.name)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(t.role)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(t.campus)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${t.work_days}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${t.on_time}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${t.late}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${t.official_duty}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${t.unexcused}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;font-weight:700;color:#047857;">${t.journal_compliance}%</td>
                    </tr>`,
              )
              .join('')
        : `<tr><td colspan="11" style="border:1px solid ${borderColor};padding:10px;text-align:center;color:#64748b;">Tidak ada data guru/staf untuk filter ini.</td></tr>`;

    const classRowsHtml = ctx.classes.length
        ? ctx.classes
              .map(
                  (c, idx) => `
                    <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${idx + 1}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-weight:700;">${escapeHtml(c.rombel)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${escapeHtml(c.major)} &bull; SMK ${escapeHtml(c.campus)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(c.wali)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(c.counselor)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${c.student_count}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;font-weight:700;">${c.present_pct}%</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${c.total_alpha}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${c.total_late}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(c.bk_recommendation)}</td>
                    </tr>`,
              )
              .join('')
        : `<tr><td colspan="10" style="border:1px solid ${borderColor};padding:10px;text-align:center;color:#64748b;">Tidak ada data rombel.</td></tr>`;

    const followUpRowsHtml = ctx.followUps.length
        ? ctx.followUps
              .map(
                  (f, idx) => `
                    <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${idx + 1}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(f.created_at)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;font-weight:600;">${escapeHtml(f.student_name)} (${escapeHtml(f.rombel)})</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(f.action_type)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(f.counselor)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;">${escapeHtml(f.notes)}</td>
                        <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${f.notify_guardian ? 'Terkirim WA' : 'Internal BK'}</td>
                    </tr>`,
              )
              .join('')
        : `<tr><td colspan="7" style="border:1px solid ${borderColor};padding:10px;text-align:center;color:#64748b;">Belum ada catatan tindak lanjut BK.</td></tr>`;

    return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="id">
<head>
<meta charset="UTF-8" />
<title>Rekap Presensi Guru BK - ${escapeHtml(ctx.periodLabel)}</title>
<style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #0f172a; margin: 0; padding: 16px; background: #ffffff; }
    .kop { border-bottom: 3px double #044735; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
    .kop h1 { margin: 0; font-size: 16px; color: #044735; letter-spacing: 0.3px; }
    .kop h2 { margin: 2px 0 0; font-size: 12px; color: #334155; font-weight: 700; }
    .kop p { margin: 2px 0 0; font-size: 10px; color: #475569; }
    .meta-grid { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    .meta-grid td { border: 1px solid #cbd5e1; padding: 6px 10px; background: #f8fafc; font-size: 10.5px; }
    .kpi-grid { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    .kpi-grid td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: center; background: #ffffff; width: 16.66%; }
    .kpi-title { font-size: 9.5px; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 3px; }
    .kpi-val { font-size: 15px; font-weight: 700; color: #044735; }
    .section-title { font-size: 12px; font-weight: 700; color: #044735; margin: 14px 0 6px; padding-left: 8px; border-left: 4px solid #044735; text-transform: uppercase; }
    table.report { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10.5px; }
    table.report thead { display: table-header-group; }
    table.report tr { page-break-inside: avoid; }
    table.report th { background: #044735; color: #ffffff; border: 1px solid #033528; padding: 7px 8px; font-size: 10px; text-align: center; }
    .sign-wrap { width: 100%; border-collapse: collapse; margin-top: 20px; page-break-inside: avoid; }
    .sign-wrap td { width: 50%; text-align: center; vertical-align: top; padding: 6px 12px; font-size: 11px; }
</style>
</head>
<body>
    <div class="kop">
        <div>
            <h1>SMK AL-MUJTAMA' (E-SMK AMT)</h1>
            <h2>LAPORAN REKAPITULASI PRESENSI TERPADU &amp; BIMBINGAN KONSELING (BK)</h2>
            <p>Kompetensi Keahlian: PPLG (Unit Putra &amp; Putri) dan TBS (Unit Putri) &bull; Jl. Raya Pegantenan Km. 7, Pamekasan</p>
        </div>
        <div style="text-align:right;">
            <p style="font-weight:700;color:#044735;font-size:11px;">${escapeHtml(ctx.periodLabel)}</p>
            <p>Dicetak: ${escapeHtml(ctx.printedAt)}</p>
        </div>
    </div>

    <table class="meta-grid">
        <tr>
            <td><strong>Periode Akademik:</strong> ${escapeHtml(ctx.periodLabel)}</td>
            <td><strong>Unit SMK:</strong> ${escapeHtml(ctx.campusLabel)}</td>
            <td><strong>Jurusan:</strong> ${escapeHtml(ctx.majorLabel)}</td>
            <td><strong>Total Tindak Lanjut BK:</strong> ${ctx.followUps.length} Sesi Tercatat</td>
        </tr>
    </table>

    <table class="kpi-grid">
        <tr>
            <td><div class="kpi-title">Siswa Dipantau</div><div class="kpi-val">${ctx.students.length}</div></td>
            <td><div class="kpi-title">Prioritas Panggilan BK</div><div class="kpi-val" style="color:#be123c;">${ctx.metrics.criticalCount} Kritis / ${ctx.metrics.warningCount} Pantauan</div></td>
            <td><div class="kpi-title">Rata-rata Hadir Siswa</div><div class="kpi-val">${ctx.metrics.avgStudentPct}%</div></td>
            <td><div class="kpi-title">Total Alpa / Terlambat</div><div class="kpi-val" style="color:#b45309;">${ctx.metrics.totalAlpha} A / ${ctx.metrics.totalLate} T</div></td>
            <td><div class="kpi-title">Rata-rata Hadir Guru</div><div class="kpi-val">${ctx.metrics.avgTeacherPct}%</div></td>
            <td><div class="kpi-title">Rombel Rawan BK</div><div class="kpi-val">${ctx.metrics.atRiskClasses} / ${ctx.classes.length} Rombel</div></td>
        </tr>
    </table>

    <div class="section-title">1. Rekapitulasi Kehadiran Siswa &amp; Prioritas Triage Guru BK</div>
    <table class="report">
        <thead>
            <tr>
                <th style="width:28px;">No</th>
                <th style="width:86px;">NISN</th>
                <th>Nama Siswa</th>
                <th>Jurusan &amp; Rombel</th>
                <th style="width:68px;">Unit</th>
                <th style="width:32px;">H</th>
                <th style="width:32px;">T</th>
                <th style="width:32px;">I</th>
                <th style="width:32px;">S</th>
                <th style="width:32px;">A</th>
                <th style="width:60px;">Beruntun</th>
                <th style="width:52px;">% Hadir</th>
                <th style="width:118px;">Prioritas BK</th>
                <th>Konselor BK &amp; Tindak Lanjut</th>
            </tr>
        </thead>
        <tbody>
            ${studentRowsHtml}
            <tr style="background:#ecfdf5;font-weight:700;">
                <td colspan="5" style="border:1px solid ${borderColor};padding:6px 8px;text-align:right;">TOTAL AKUMULASI SISWA TERFILTER</td>
                <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${ctx.studentTotals.present}</td>
                <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${ctx.studentTotals.late}</td>
                <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${ctx.studentTotals.permit}</td>
                <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">${ctx.studentTotals.sick}</td>
                <td style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;color:#be123c;">${ctx.studentTotals.alpha}</td>
                <td colspan="4" style="border:1px solid ${borderColor};padding:6px 8px;text-align:center;">Rata-rata Hadir: ${ctx.metrics.avgStudentPct}%</td>
            </tr>
        </tbody>
    </table>

    <div class="section-title">2. Rekapitulasi Kehadiran Guru &amp; Staf</div>
    <table class="report">
        <thead>
            <tr>
                <th style="width:28px;">No</th>
                <th style="width:120px;">NIP</th>
                <th>Nama Pendidik / Tenaga Kependidikan</th>
                <th>Jabatan &amp; Kompetensi</th>
                <th>Penempatan Unit</th>
                <th style="width:56px;">Hari Kerja</th>
                <th style="width:50px;">Tepat</th>
                <th style="width:50px;">Telat</th>
                <th style="width:50px;">Dinas</th>
                <th style="width:50px;">Alpa</th>
                <th style="width:76px;">Kepatuhan</th>
            </tr>
        </thead>
        <tbody>${teacherRowsHtml}</tbody>
    </table>

    <div class="section-title">3. Rekapitulasi Rombel PPLG &amp; TBS serta Rekomendasi Bimbingan Klasikal</div>
    <table class="report">
        <thead>
            <tr>
                <th style="width:28px;">No</th>
                <th>Rombel</th>
                <th>Jurusan &amp; Unit</th>
                <th>Wali Kelas</th>
                <th>Konselor BK Pendamping</th>
                <th style="width:52px;">Siswa</th>
                <th style="width:60px;">% Hadir</th>
                <th style="width:52px;">Alpa</th>
                <th style="width:52px;">Telat</th>
                <th>Rekomendasi Program BK</th>
            </tr>
        </thead>
        <tbody>${classRowsHtml}</tbody>
    </table>

    <div class="section-title">4. Riwayat Tindak Lanjut Konseling &amp; Panggilan Wali</div>
    <table class="report">
        <thead>
            <tr>
                <th style="width:28px;">No</th>
                <th style="width:120px;">Waktu Catat</th>
                <th>Siswa &amp; Rombel</th>
                <th>Bentuk Layanan BK</th>
                <th>Konselor BK</th>
                <th>Catatan Penanganan</th>
                <th style="width:88px;">Notifikasi Wali</th>
            </tr>
        </thead>
        <tbody>${followUpRowsHtml}</tbody>
    </table>

    <table class="sign-wrap">
        <tr>
            <td>
                Mengetahui,<br/>Kepala Sekolah SMK Al-Mujtama'<br/><br/><br/><br/>
                <strong><u>H. Mulyadi, S.E.</u></strong><br/>NIP. 19780512 200501 1 003
            </td>
            <td>
                Pamekasan, ${escapeHtml(new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }))}<br/>
                Koordinator Guru Bimbingan Konseling (BK)<br/><br/><br/><br/>
                <strong><u>Ust. Ilham Wahyudi, S.Psi. / Ustazah Fatimah Azzahra, S.Psi.</u></strong><br/>Unit Layanan Konseling SMK Putra &amp; Putri
            </td>
        </tr>
    </table>
</body>
</html>`;
}

export function exportBkToExcel(payload) {
    const ctx = buildReportSections(payload);
    const html = buildStyledReportHtml(ctx, { forExcel: true });
    const blob = new Blob(['\uFEFF', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeSlug = ctx.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.download = `rekap-presensi-bk-${safeSlug}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

export function exportBkToPdf(payload) {
    const ctx = buildReportSections(payload);
    const html = buildStyledReportHtml(ctx, { forExcel: false });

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

    const triggerPrint = () => {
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
    };

    setTimeout(triggerPrint, 250);
    return true;
}
