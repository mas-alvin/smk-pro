import React, { useState } from 'react';
import { Search, UserCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from '../../../components/common/Modal';
import { Badge, Button, Input } from '../../../components/ui';

export async function postJson(url, body = {}) {
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
        },
        body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    // Sesi SSO perlu diperbarui: ikuti ke halaman SSO, lalu kembali ke halaman Siswa
    if (res.status === 401 && json.redirect) window.location.assign(json.redirect);
    if (!res.ok) throw new Error(json.message || `Permintaan gagal (${res.status}).`);
    return json;
}

export function syncSummaryText(sync) {
    const base = `Sinkronisasi: ${sync.created} baru, ${sync.updated} diperbarui, ${sync.unchanged} tetap`;
    return sync.issues.length ? `${base}, ${sync.issues.length} perlu dicek: ${sync.issues.slice(0, 3).join(' ')}` : `${base}.`;
}

const STATUS = {
    eligible: ['Bisa diterima', 'emerald'],
    admitted: ['Diterima', 'emerald'],
    already_enrolled: ['Sudah aktif', 'blue'],
    already_graduated: ['Sudah pernah lulus', 'amber'],
    not_graduated: ['Belum lulus', 'amber'],
    active_elsewhere: ['Aktif di lembaga lain', 'amber'],
    ambiguous: ['Nomor ganda, pilih salah satu', 'amber'],
    not_found: ['Tidak ditemukan', 'rose'],
    error: ['Gagal', 'rose'],
};

function StatusBadge({ status }) {
    const [label, tone] = STATUS[status] || [status, 'slate'];
    return <Badge tone={tone}>{label}</Badge>;
}

export default function AdmissionModal({ labelStudent, onClose, onChanged }) {
    const [input, setInput] = useState('');
    const [sourceCode, setSourceCode] = useState('');
    const [notes, setNotes] = useState('');
    const [checked, setChecked] = useState(null); // hasil check
    const [selected, setSelected] = useState(() => new Set());
    const [result, setResult] = useState(null); // hasil confirm
    const [busy, setBusy] = useState(false);

    const identifiers = [...new Set(input.split(/[\s,;]+/).filter(Boolean))];
    const source = sourceCode.trim() || null;

    const run = async (task) => {
        setBusy(true);
        try {
            await task();
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    };

    const handleCheck = (e) => {
        e.preventDefault();
        if (!identifiers.length || identifiers.length > 500) {
            toast.error('Isi 1 sampai 500 nomor NIK/NIS/NISN.');
            return;
        }
        run(async () => {
            const { data } = await postJson('/civitas/siswa/admission/check', { identifiers, source_institution_code: source });
            setChecked(data);
            setResult(null);
            setSelected(new Set(data.eligible_student_ids || []));
        });
    };

    const handleConfirm = () => run(async () => {
        const json = await postJson('/civitas/siswa/admission/confirm', {
            student_ids: [...selected],
            notes: notes.trim() || null,
            source_institution_code: source,
        });
        setResult(json);
        setChecked(null);
        setSelected(new Set());
        onChanged();
    });

    const toggle = (id) => setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });

    // Nomor ganda dipecah menjadi satu baris per kandidat
    const rows = (checked?.items || []).flatMap((item) => (
        item.candidates
            ? item.candidates.map((student) => ({ ...item, student, selectable: true }))
            : [{ ...item, selectable: item.status === 'eligible' }]
    ));

    return (
        <Modal
            open
            onClose={busy ? () => {} : onClose}
            title={`Penerimaan ${labelStudent} Baru`}
            subtitle="Cari lulusan lembaga asal, lalu konfirmasi penerimaannya."
            maxWidth="max-w-3xl"
        >
            <div className="space-y-4">
                <form onSubmit={handleCheck} className="space-y-2">
                    <label htmlFor="admission-identifiers" className="block font-semibold text-slate-700">
                        NIK / NIS / NISN (pisahkan dengan baris baru atau koma)
                    </label>
                    <textarea
                        id="admission-identifiers"
                        rows={3}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        className="w-full rounded-sm border border-slate-200 p-2 font-mono text-xs"
                    />
                    <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                        <div className="flex-1">
                            <Input
                                label="Kode lembaga asal (opsional)"
                                placeholder="mis. SMP-AMT"
                                value={sourceCode}
                                onChange={(e) => {
                                    setSourceCode(e.target.value);
                                    setChecked(null);
                                }}
                            />
                        </div>
                        <Button type="submit" size="sm" leftIcon={Search} loading={busy}>
                            Cek {identifiers.length > 0 ? `${identifiers.length} nomor` : ''}
                        </Button>
                    </div>
                </form>

                {checked && (
                    <>
                        <div className="max-h-64 overflow-auto border border-slate-200 rounded-sm divide-y divide-slate-100">
                            {rows.map((row) => (
                                <label key={`${row.identifier}-${row.student?.id ?? 'x'}`} className="flex items-center gap-3 p-2">
                                    <input
                                        type="checkbox"
                                        disabled={!row.selectable || busy}
                                        checked={row.selectable && selected.has(row.student.id)}
                                        onChange={() => toggle(row.student.id)}
                                    />
                                    <span className="flex-1 min-w-0">
                                        <span className="block font-semibold text-slate-800 truncate">
                                            {row.student?.full_name || row.identifier}
                                        </span>
                                        <span className="block text-[11px] text-slate-500 truncate">
                                            {row.student
                                                ? [row.identifier, row.student.source_enrollment?.institution, row.student.birth_date].filter(Boolean).join(' • ')
                                                : row.message}
                                        </span>
                                    </span>
                                    <StatusBadge status={row.status} />
                                </label>
                            ))}
                        </div>
                        <Input label="Catatan (opsional)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Penerimaan siswa baru 2027/2028" />
                        <div className="flex justify-end">
                            <Button size="sm" leftIcon={UserCheck} disabled={!selected.size} loading={busy} onClick={handleConfirm}>
                                Terima {selected.size} {labelStudent}
                            </Button>
                        </div>
                    </>
                )}

                {result && (
                    <div className="space-y-2">
                        <p className="font-semibold text-slate-800">{result.data.message}</p>
                        <div className="max-h-56 overflow-auto border border-slate-200 rounded-sm divide-y divide-slate-100">
                            {result.data.items.map((item) => (
                                <div key={item.student_id} className="flex items-center gap-3 p-2">
                                    <span className="flex-1 min-w-0 truncate">{item.full_name || `ID ${item.student_id}: ${item.message}`}</span>
                                    <StatusBadge status={item.status} />
                                </div>
                            ))}
                        </div>
                        {result.sync && <p className="text-slate-600">{syncSummaryText(result.sync)}</p>}
                        {result.sync_error && <p className="text-rose-600">{result.sync_error}</p>}
                        {result.sync?.created > 0 && <p className="text-amber-700">Siswa baru belum punya rombel. Atur rombel lewat Edit.</p>}
                    </div>
                )}
            </div>
        </Modal>
    );
}