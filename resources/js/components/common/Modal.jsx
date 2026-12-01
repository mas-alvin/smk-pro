import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
    open,
    onClose,
    title,
    subtitle = null,
    maxWidth = 'max-w-md',
    children,
}) {
    useEffect(() => {
        if (!open) return undefined;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" role="dialog" aria-modal="true">
            <div onClick={onClose} className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" />
            <div className={`relative bg-white rounded-sm ${maxWidth} w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 text-xs`}>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                        <h3 className="font-bold text-slate-900 text-sm md:text-base">{title}</h3>
                        {subtitle ? <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p> : null}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup modal"
                        className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <div className="mt-4">{children}</div>
            </div>
        </div>
    );
}
