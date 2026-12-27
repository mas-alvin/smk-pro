import React from 'react';
import Modal from './Modal';
import { Button } from '../ui';

export default function DeleteConfirmModal({
    open,
    onClose,
    onConfirm,
    title = 'Konfirmasi Hapus Data',
    subtitle = 'Tindakan ini perlu dikonfirmasi terlebih dahulu.',
    itemLabel = '',
    description = null,
    confirmText = 'Ya, Hapus Data',
    loading = false,
}) {
    return (
        <Modal
            open={Boolean(open)}
            onClose={onClose}
            title={title}
            subtitle={subtitle}
            maxWidth="max-w-md"
        >
            <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                    {description || (
                        <>
                            Apakah Anda yakin ingin menghapus{' '}
                            <span className="font-bold text-slate-900">{itemLabel || 'data ini'}</span>?
                            Data yang sudah dihapus tidak akan tampil lagi pada daftar aktif.
                        </>
                    )}
                </p>
                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                    <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
                        Batal
                    </Button>
                    <Button variant="danger" size="sm" loading={loading} onClick={onConfirm}>
                        {confirmText}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
