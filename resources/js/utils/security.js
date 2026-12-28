import { useCallback, useRef, useState } from 'react';

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Strip ASCII control characters, collapse outer whitespace, and enforce max length.
 */
export function sanitizeText(value, maxLength = 255) {
    if (value === null || value === undefined) return '';
    return String(value).replace(CONTROL_CHARS_RE, '').trim().slice(0, maxLength);
}

/**
 * Sanitize code identifiers (NIS, NIP, UID RFID, course code) to safe printable characters.
 */
export function sanitizeCode(value, maxLength = 40) {
    return sanitizeText(value, maxLength).replace(/[^A-Za-z0-9\-_.:/ ]/g, '').toUpperCase();
}

/**
 * Bound numeric values strictly inside [min, max] with safe fallback.
 */
export function clampNumber(value, min, max, fallback = min) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
}

/**
 * Neutralize spreadsheet formula payloads (CWE-1236) before CSV quoting.
 */
export function sanitizeCsvCell(value) {
    const clean = String(value ?? '').replace(CONTROL_CHARS_RE, (ch) => (ch === '\t' || ch === '\r' ? ch : ' '));
    const safe = FORMULA_PREFIX_RE.test(clean) ? `'${clean}` : clean;
    return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pick only allowlisted own properties from an input object to prevent prototype pollution.
 */
export function pickAllowedFields(source, allowedKeys = []) {
    if (!source || typeof source !== 'object') return {};
    const result = {};
    for (const key of allowedKeys) {
        if (!DANGEROUS_KEYS.has(key) && Object.hasOwn(source, key)) {
            result[key] = source[key];
        }
    }
    return result;
}

/**
 * Validate dynamic href values against safe HTTP(S) or relative app routes.
 */
export function isSafeHref(href) {
    if (typeof href !== 'string') return false;
    const trimmed = href.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
}

/**
 * Verify uploaded photo data URL or asset path before rendering inside <img>.
 */
export function isSafeImageDataUrl(src) {
    if (typeof src !== 'string') return false;
    const trimmed = src.trim();
    if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
    return SAFE_DATA_IMAGE_RE.test(trimmed);
}

/**
 * Resolve avatar photo URL/dataURI from Redux detail cache (if loaded) or paginated row data.
 */
export function resolveCachedAvatarPhoto(row, detailsCache, fallback = '/images/default-avatar.svg') {
    if (!row || row.id === undefined || row.id === null) return fallback;
    const key = String(row.id);
    const detailEntry = detailsCache && Object.hasOwn(detailsCache, key) ? detailsCache[key] : null;
    const raw = detailEntry && Object.hasOwn(detailEntry, 'photo') ? detailEntry.photo : row.photo;
    return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : fallback;
}

/**
 * Validate client-side image upload before reading via FileReader (blocks SVG XSS and oversized files).
 */
export function validateImageFile(file, { maxSizeBytes = 2 * 1024 * 1024 } = {}) {
    if (!file) {
        return { valid: false, error: 'Tidak ada berkas yang dipilih.' };
    }
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
        return { valid: false, error: 'Format gambar harus JPG, PNG, atau WEBP.' };
    }
    if (file.size > maxSizeBytes) {
        return { valid: false, error: 'Ukuran foto maksimal 2 MB.' };
    }
    return { valid: true, error: null };
}

/**
 * Race-condition / double-submit mutex hook for UI mutations.
 */
export function useActionLock() {
    const lockRef = useRef(false);
    const [isLocked, setIsLocked] = useState(false);

    const runLocked = useCallback(async (action) => {
        if (lockRef.current) {
            return { blocked: true, result: null };
        }
        lockRef.current = true;
        setIsLocked(true);
        try {
            const result = await action();
            return { blocked: false, result };
        } finally {
            lockRef.current = false;
            setIsLocked(false);
        }
    }, []);

    return { isLocked, runLocked };
}
