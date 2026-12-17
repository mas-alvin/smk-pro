export const LABEL_SEVERITY_TEMPLATES = {
    warning: {
        key: 'warning',
        label: 'Warning (Kuning)',
        shortLabel: 'Warning',
        badgeClass: 'badge-warning',
        tone: 'amber',
        chipClass: 'bg-amber-50 text-amber-800 border-amber-300',
        dotClass: 'bg-amber-500',
        buttonSelectedClass: 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-400',
        description: 'Perlu perhatian ringan (misal: sering telat, lupa buku)',
    },
    danger: {
        key: 'danger',
        label: 'Danger (Merah)',
        shortLabel: 'Danger',
        badgeClass: 'badge-danger',
        tone: 'rose',
        chipClass: 'bg-rose-50 text-rose-800 border-rose-300',
        dotClass: 'bg-rose-500',
        buttonSelectedClass: 'border-rose-500 bg-rose-50 text-rose-900 ring-1 ring-rose-400',
        description: 'Perlu tindak lanjut khusus di kelas (misal: sering bolos/kendala serius)',
    },
    info: {
        key: 'info',
        label: 'Info (Biru)',
        shortLabel: 'Info',
        badgeClass: 'badge-info',
        tone: 'blue',
        chipClass: 'bg-blue-50 text-blue-800 border-blue-300',
        dotClass: 'bg-blue-500',
        buttonSelectedClass: 'border-blue-500 bg-blue-50 text-blue-900 ring-1 ring-blue-400',
        description: 'Catatan informatif atau pendampingan belajar',
    },
    success: {
        key: 'success',
        label: 'Positif (Hijau)',
        shortLabel: 'Positif',
        badgeClass: 'badge-success',
        tone: 'emerald',
        chipClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        dotClass: 'bg-emerald-500',
        buttonSelectedClass: 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-400',
        description: 'Apresiasi sikap atau perkembangan positif siswa',
    },
    neutral: {
        key: 'neutral',
        label: 'Netral (Abu)',
        shortLabel: 'Netral',
        badgeClass: 'badge-neutral',
        tone: 'slate',
        chipClass: 'bg-slate-100 text-slate-700 border-slate-300',
        dotClass: 'bg-slate-400',
        buttonSelectedClass: 'border-slate-500 bg-slate-100 text-slate-900 ring-1 ring-slate-400',
        description: 'Penanda umum tanpa tingkat risiko khusus',
    },
};

export const LABEL_TEMPLATE_OPTIONS = Object.values(LABEL_SEVERITY_TEMPLATES);

export function getLabelTemplate(severity) {
    return LABEL_SEVERITY_TEMPLATES[severity] || LABEL_SEVERITY_TEMPLATES.warning;
}
