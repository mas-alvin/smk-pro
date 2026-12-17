const THEME_STORAGE_KEY = 'smk_theme_mode';
const STYLE_TEMPLATE_STORAGE_KEY = 'smk_style_template';
const VALID_THEMES = ['light', 'dark', 'system'];
const VALID_TEMPLATES = ['emerald_classic', 'clean_neutral'];

export function normalizeThemeMode(mode) {
    const clean = String(mode || 'system').trim().toLowerCase();
    return VALID_THEMES.includes(clean) ? clean : 'system';
}

export function normalizeStyleTemplate(template) {
    const clean = String(template || 'emerald_classic').trim().toLowerCase();
    return VALID_TEMPLATES.includes(clean) ? clean : 'emerald_classic';
}

export function getStoredThemeMode(fallbackMode = 'system') {
    if (typeof window === 'undefined') {
        return normalizeThemeMode(fallbackMode);
    }
    try {
        const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (saved && VALID_THEMES.includes(saved)) {
            return saved;
        }
    } catch {
        // Abaikan pembatasan storage browser
    }
    return normalizeThemeMode(fallbackMode);
}

export function getStoredStyleTemplate(fallbackTemplate = 'emerald_classic') {
    if (typeof window === 'undefined') {
        return normalizeStyleTemplate(fallbackTemplate);
    }
    try {
        const saved = window.localStorage.getItem(STYLE_TEMPLATE_STORAGE_KEY);
        if (saved && VALID_TEMPLATES.includes(saved)) {
            return saved;
        }
    } catch {
        // Abaikan pembatasan storage browser
    }
    return normalizeStyleTemplate(fallbackTemplate);
}

export function resolveIsDarkTheme(mode) {
    const normalized = normalizeThemeMode(mode);
    if (normalized === 'dark') return true;
    if (normalized === 'light') return false;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
}

export function applyThemeMode(mode, { persistLocal = true } = {}) {
    const normalized = normalizeThemeMode(mode);
    const isDark = resolveIsDarkTheme(normalized);

    if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.dataset.themeMode = normalized;
    }

    if (persistLocal && typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch {
            // Abaikan pembatasan storage
        }
        window.dispatchEvent(new CustomEvent('smk-theme-change', { detail: { mode: normalized, isDark } }));
    }

    return { mode: normalized, isDark };
}

export function applyStyleTemplate(template, { persistLocal = true } = {}) {
    const normalized = normalizeStyleTemplate(template);

    if (typeof document !== 'undefined') {
        document.documentElement.dataset.styleTemplate = normalized;
    }

    if (persistLocal && typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(STYLE_TEMPLATE_STORAGE_KEY, normalized);
        } catch {
            // Abaikan pembatasan storage
        }
        window.dispatchEvent(new CustomEvent('smk-style-change', { detail: { template: normalized } }));
    }

    return normalized;
}

export function initThemeWatcher(fallbackMode = 'system', fallbackTemplate = 'emerald_classic') {
    const initialMode = getStoredThemeMode(fallbackMode);
    applyThemeMode(initialMode, { persistLocal: false });
    const initialTemplate = getStoredStyleTemplate(fallbackTemplate);
    applyStyleTemplate(initialTemplate, { persistLocal: false });

    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {};
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = () => {
        const activeMode = getStoredThemeMode(fallbackMode);
        if (activeMode === 'system') {
            applyThemeMode('system', { persistLocal: false });
        }
    };

    media.addEventListener('change', handleOsChange);
    return () => media.removeEventListener('change', handleOsChange);
}
