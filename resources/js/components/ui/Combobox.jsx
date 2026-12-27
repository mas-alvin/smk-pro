import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';

export default function Combobox({
    label = null,
    hint = null,
    error = null,
    required = false,
    options = [],
    value = null,
    onChange,
    multiple = false,
    placeholder = 'Pilih opsi...',
    searchPlaceholder = 'Cari pilihan...',
    emptyText = 'Pilihan tidak ditemukan.',
    clearable = true,
    allowCustom = false,
    disabled = false,
    size = 'md',
    className = '',
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 280, openUp: false });
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuRef = useRef(null);

    const updateMenuPosition = useCallback(() => {
        if (!triggerRef.current || typeof window === 'undefined') return;
        const rect = triggerRef.current.getBoundingClientRect();
        const estimatedHeight = 280;
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;
        setMenuPos({
            top: openUp ? Math.max(8, rect.top - 4) : Math.min(window.innerHeight - 8, rect.bottom + 4),
            left: Math.max(8, rect.left),
            width: Math.max(220, rect.width),
            openUp,
        });
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        updateMenuPosition();
        window.addEventListener('resize', updateMenuPosition);
        window.addEventListener('scroll', updateMenuPosition, true);
        return () => {
            window.removeEventListener('resize', updateMenuPosition);
            window.removeEventListener('scroll', updateMenuPosition, true);
        };
    }, [open, updateMenuPosition]);

    useEffect(() => {
        const handleOutsideClick = (event) => {
            const inRoot = rootRef.current && rootRef.current.contains(event.target);
            const inMenu = menuRef.current && menuRef.current.contains(event.target);
            if (!inRoot && !inMenu) {
                setOpen(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    const normalizedOptions = useMemo(
        () =>
            options.map((opt) =>
                typeof opt === 'string'
                    ? { value: opt, label: opt }
                    : { value: opt.value, label: opt.label, description: opt.description },
            ),
        [options],
    );

    const filteredOptions = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return normalizedOptions;
        return normalizedOptions.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                String(opt.value).toLowerCase().includes(q) ||
                (opt.description && opt.description.toLowerCase().includes(q)),
        );
    }, [normalizedOptions, query]);

    const selectedValues = useMemo(() => {
        if (multiple) return Array.isArray(value) ? value : [];
        return value !== null && value !== undefined && value !== '' ? [value] : [];
    }, [multiple, value]);

    const selectedOptions = useMemo(
        () =>
            selectedValues.map((val) => {
                const found = normalizedOptions.find((opt) => opt.value === val);
                return found || (allowCustom ? { value: val, label: String(val) } : null);
            }).filter(Boolean),
        [normalizedOptions, selectedValues, allowCustom],
    );

    const trimmedQuery = query.trim();
    const hasExactOption = useMemo(() => {
        if (!trimmedQuery) return true;
        const lower = trimmedQuery.toLowerCase();
        return normalizedOptions.some(
            (opt) => opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower,
        );
    }, [normalizedOptions, trimmedQuery]);

    const handleSelect = (optValue) => {
        if (multiple) {
            const exists = selectedValues.includes(optValue);
            const next = exists
                ? selectedValues.filter((v) => v !== optValue)
                : [...selectedValues, optValue];
            onChange?.(next);
        } else {
            onChange?.(optValue);
            setOpen(false);
            setQuery('');
        }
    };

    const handleClear = (event) => {
        event.stopPropagation();
        onChange?.(multiple ? [] : '');
    };

    const heightClass = size === 'sm' ? 'min-h-8 py-1 text-xs' : size === 'lg' ? 'min-h-10 py-2 text-sm' : 'min-h-9 py-1.5 text-xs';

    return (
        <div ref={rootRef} className={`relative space-y-1.5 ${className}`}>
            {label ? (
                <label className="block text-[11px] font-semibold text-slate-700">
                    {label}
                    {required ? <span className="text-rose-500 ml-0.5">*</span> : null}
                </label>
            ) : null}

            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={[
                    'w-full flex items-center justify-between gap-2 rounded-sm border bg-white px-3 text-left transition-colors cursor-pointer',
                    'focus:outline-none focus:ring-2 focus:ring-emerald-600/15 focus:border-emerald-600',
                    'disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed',
                    error ? 'border-rose-300' : open ? 'border-emerald-600 ring-2 ring-emerald-600/15' : 'border-slate-200 hover:border-slate-300',
                    heightClass,
                ].join(' ')}
            >
                <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1">
                    {selectedOptions.length === 0 ? (
                        <span className="text-slate-400 truncate">{placeholder}</span>
                    ) : multiple ? (
                        selectedOptions.map((opt) => (
                            <span
                                key={String(opt.value)}
                                className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded text-[11px] font-semibold"
                            >
                                {opt.label}
                            </span>
                        ))
                    ) : (
                        <span className="font-medium text-slate-800 truncate">{selectedOptions[0]?.label}</span>
                    )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    {clearable && selectedValues.length > 0 && !disabled ? (
                        <span
                            role="button"
                            tabIndex={0}
                            onClick={handleClear}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') handleClear(e);
                            }}
                            aria-label="Hapus pilihan"
                            className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                        </span>
                    ) : null}
                    <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400" />
                </div>
            </button>

            {open && typeof document !== 'undefined'
                ? createPortal(
                      <div
                          ref={menuRef}
                          style={{
                              position: 'fixed',
                              top: `${menuPos.top}px`,
                              left: `${menuPos.left}px`,
                              width: `${menuPos.width}px`,
                              transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
                          }}
                          className="z-[9999] rounded-sm border border-slate-200 bg-white shadow-xl overflow-hidden"
                      >
                          <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/70">
                              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <input
                                  type="text"
                                  autoFocus
                                  value={query}
                                  onChange={(e) => setQuery(e.target.value)}
                                  onKeyDown={(e) => {
                                      if (e.key === 'Enter' && allowCustom && !multiple && trimmedQuery) {
                                          e.preventDefault();
                                          const exact = normalizedOptions.find(
                                              (opt) => opt.label.toLowerCase() === trimmedQuery.toLowerCase(),
                                          );
                                          handleSelect(exact ? exact.value : trimmedQuery);
                                      }
                                  }}
                                  placeholder={searchPlaceholder}
                                  className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                              />
                          </div>

                          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
                              {allowCustom && !multiple && trimmedQuery && !hasExactOption ? (
                                  <button
                                      type="button"
                                      onClick={() => handleSelect(trimmedQuery)}
                                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm text-left text-xs bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70 font-semibold transition-colors cursor-pointer"
                                  >
                                      <span className="truncate">Gunakan &ldquo;{trimmedQuery}&rdquo;</span>
                                      <span className="text-[10px] font-mono uppercase text-emerald-700 shrink-0">Input Baru</span>
                                  </button>
                              ) : null}
                              {filteredOptions.length === 0 && !(allowCustom && !multiple && trimmedQuery) ? (
                                  <p className="px-3 py-4 text-center text-xs text-slate-400">{emptyText}</p>
                              ) : (
                                  filteredOptions.map((opt) => {
                                      const isSelected = selectedValues.includes(opt.value);
                                      return (
                                          <button
                                              key={String(opt.value)}
                                              type="button"
                                              onClick={() => handleSelect(opt.value)}
                                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-sm text-left text-xs transition-colors cursor-pointer ${
                                                  isSelected
                                                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                                                      : 'text-slate-700 hover:bg-slate-50'
                                              }`}
                                          >
                                              <div className="min-w-0">
                                                  <p className="truncate">{opt.label}</p>
                                                  {opt.description ? (
                                                      <p className="text-[10px] text-slate-400 truncate">{opt.description}</p>
                                                  ) : null}
                                              </div>
                                              {isSelected ? <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" /> : null}
                                          </button>
                                      );
                                  })
                              )}
                          </div>
                      </div>,
                      document.body,
                  )
                : null}

            {error ? (
                <p className="text-[11px] font-medium text-rose-600">{error}</p>
            ) : hint ? (
                <p className="text-[11px] text-slate-500">{hint}</p>
            ) : null}
        </div>
    );
}
