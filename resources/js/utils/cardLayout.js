export const CARD_DIMENSIONS = {
    LANDSCAPE: { width: 344, height: 216, widthMm: 85.6, heightMm: 54, exportWidth: 1016, exportHeight: 638 },
    PORTRAIT: { width: 216, height: 344, widthMm: 54, heightMm: 85.6, exportWidth: 638, exportHeight: 1016 },
};

export const DEFAULT_CARD_LAYOUTS = {
    PORTRAIT: {
        photo: {
            label: 'Foto Profil',
            x: 31,
            y: 15,
            width: 38,
            height: 28,
            layer: 'above',
            borderRadius: 6,
            fontSize: 12,
            color: '#0f172a',
            visible: true,
            sample: 'FOTO',
        },
        full_name: {
            label: 'Nama Lengkap',
            x: 10,
            y: 47,
            fontSize: 14,
            color: '#0f172a',
            visible: true,
            sample: 'Ahmad Raziqin',
        },
        identity_number: {
            label: 'NISN / NIP',
            x: 10,
            y: 55,
            fontSize: 11,
            color: '#334155',
            visible: true,
            sample: 'NISN: 0081234567',
        },
        class_or_unit: {
            label: 'Kelas / Unit',
            x: 10,
            y: 62,
            fontSize: 11,
            color: '#047857',
            visible: true,
            sample: 'XII PPLG 1 • Putra',
        },
        major: {
            label: 'Jurusan / Bidang',
            x: 10,
            y: 69,
            fontSize: 10,
            color: '#0f172a',
            visible: true,
            sample: 'Pengembangan Perangkat Lunak & Gim',
        },
        birth_place_date: {
            label: 'Tempat, Tanggal Lahir',
            x: 10,
            y: 76,
            fontSize: 10,
            color: '#334155',
            visible: true,
            sample: 'Pamekasan, 12 Mei 2008',
        },
        rfid_uid: {
            label: 'UID Kartu RFID',
            x: 10,
            y: 83,
            fontSize: 10,
            color: '#475569',
            visible: true,
            sample: 'RFID-SMK-001',
        },
        qr_code: {
            label: 'QR Code',
            x: 69,
            y: 74,
            size: 48,
            fontSize: 10,
            color: '#0f172a',
            visible: true,
            sample: 'QR',
        },
    },
    LANDSCAPE: {
        photo: {
            label: 'Foto Profil',
            x: 7,
            y: 22,
            width: 24,
            height: 44,
            layer: 'above',
            borderRadius: 6,
            fontSize: 12,
            color: '#0f172a',
            visible: true,
            sample: 'FOTO',
        },
        full_name: {
            label: 'Nama Lengkap',
            x: 35,
            y: 24,
            fontSize: 14,
            color: '#0f172a',
            visible: true,
            sample: 'Ahmad Raziqin',
        },
        identity_number: {
            label: 'NISN / NIP',
            x: 35,
            y: 35,
            fontSize: 11,
            color: '#334155',
            visible: true,
            sample: 'NISN: 0081234567',
        },
        class_or_unit: {
            label: 'Kelas / Unit',
            x: 35,
            y: 44,
            fontSize: 11,
            color: '#047857',
            visible: true,
            sample: 'XII PPLG 1 • Putra',
        },
        major: {
            label: 'Jurusan / Bidang',
            x: 35,
            y: 54,
            fontSize: 10,
            color: '#0f172a',
            visible: true,
            sample: 'Pengembangan Perangkat Lunak & Gim',
        },
        birth_place_date: {
            label: 'Tempat, Tanggal Lahir',
            x: 35,
            y: 64,
            fontSize: 10,
            color: '#334155',
            visible: true,
            sample: 'Pamekasan, 12 Mei 2008',
        },
        rfid_uid: {
            label: 'UID Kartu RFID',
            x: 35,
            y: 74,
            fontSize: 10,
            color: '#475569',
            visible: true,
            sample: 'RFID-SMK-001',
        },
        qr_code: {
            label: 'QR Code',
            x: 78,
            y: 56,
            size: 52,
            fontSize: 10,
            color: '#0f172a',
            visible: true,
            sample: 'QR',
        },
    },
};

export function normalizeCardLayout(rawLayout, orientation = 'LANDSCAPE') {
    const key = orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE';
    const base = DEFAULT_CARD_LAYOUTS[key];
    const source = rawLayout && typeof rawLayout === 'object' ? rawLayout : {};

    const normalized = {};
    Object.entries(base).forEach(([fieldKey, def]) => {
        const merged = { ...def, ...(source[fieldKey] || {}) };
        merged.x = Math.max(0, Math.min(95, Number(merged.x ?? def.x)));
        merged.y = Math.max(0, Math.min(95, Number(merged.y ?? def.y)));
        if (fieldKey === 'photo') {
            merged.width = Math.max(8, Math.min(100, Number(merged.width ?? def.width)));
            merged.height = Math.max(8, Math.min(100, Number(merged.height ?? def.height)));
            merged.borderRadius = Math.max(0, Math.min(50, Number(merged.borderRadius ?? def.borderRadius)));
            merged.layer = merged.layer === 'behind' ? 'behind' : 'above';
        } else if (fieldKey === 'qr_code') {
            merged.size = Math.max(24, Math.min(140, Number(merged.size ?? def.size)));
        } else {
            merged.fontSize = Math.max(7, Math.min(32, Number(merged.fontSize ?? def.fontSize)));
        }
        normalized[fieldKey] = merged;
    });

    return normalized;
}

const MONTH_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

export function formatBirthPlaceDate(birthPlace, birthDate) {
    const place = String(birthPlace || '').trim();
    const rawDate = String(birthDate || '').trim();
    let formattedDate = rawDate;

    const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
        const year = isoMatch[1];
        const monthIdx = parseInt(isoMatch[2], 10) - 1;
        const day = parseInt(isoMatch[3], 10);
        if (monthIdx >= 0 && monthIdx < 12 && day > 0) {
            formattedDate = `${day} ${MONTH_ID[monthIdx]} ${year}`;
        }
    }

    if (place && formattedDate) return `${place}, ${formattedDate}`;
    return place || formattedDate || '-';
}

export function buildCardDownloadFilename(fullName, identityNumber, extension = 'png') {
    const clean = (val, fallback) =>
        String(val || fallback)
            .replace(/[\\/:*?"<>|]+/g, '')
            .replace(/\s+/g, '_')
            .replace(/^_+|_+$/g, '') || fallback;

    const namePart = clean(fullName, 'Tanpa_Nama');
    const idPart = clean(identityNumber, 'Tanpa_NISN');

    return `${namePart}-${idPart}.${extension}`;
}

export function buildQrMatrix(seedText = 'SMK-PRO') {
    let hash = 2166136261;
    const str = String(seedText || 'SMK-PRO');
    for (let i = 0; i < str.length; i += 1) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const matrix = [];
    for (let r = 0; r < 7; r += 1) {
        const row = [];
        for (let c = 0; c < 7; c += 1) {
            const isCorner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
            const bit = ((hash >>> ((r * 7 + c) % 24)) & 1) === 1;
            row.push(isCorner || bit);
        }
        matrix.push(row);
    }
    return matrix;
}

export function buildQrSvgString(seedText = 'SMK-PRO') {
    const matrix = buildQrMatrix(seedText);
    const cells = [];
    for (let r = 0; r < matrix.length; r += 1) {
        for (let c = 0; c < matrix[r].length; c += 1) {
            if (matrix[r][c]) {
                cells.push(`<rect x="${c * 6 + 4}" y="${r * 6 + 4}" width="5" height="5" fill="#0f172a" />`);
            }
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="100%" height="100%"><rect width="50" height="50" fill="#ffffff" rx="3"/>${cells.join('')}</svg>`;
}
