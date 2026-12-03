import React, { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from './Modal';
import { Badge, Button, Select } from '../ui';

const FALLBACK_LAYOUTS = {
    PORTRAIT: {
        photo: { label: 'Foto Profil', x: 30, y: 18, fontSize: 12, color: '#0f172a', visible: true },
        full_name: { label: 'Nama Lengkap', x: 12, y: 55, fontSize: 14, color: '#0f172a', visible: true },
        identity_number: { label: 'NISN / NIP', x: 12, y: 63, fontSize: 11, color: '#334155', visible: true },
        class_or_unit: { label: 'Kelas / Unit', x: 12, y: 70, fontSize: 11, color: '#047857', visible: true },
        rfid_uid: { label: 'UID Kartu RFID', x: 12, y: 78, fontSize: 10, color: '#475569', visible: true },
        qr_code: { label: 'QR Code', x: 70, y: 76, fontSize: 10, color: '#0f172a', visible: true },
    },
    LANDSCAPE: {
        photo: { label: 'Foto Profil', x: 7, y: 26, fontSize: 12, color: '#0f172a', visible: true },
        full_name: { label: 'Nama Lengkap', x: 35, y: 28, fontSize: 15, color: '#0f172a', visible: true },
        identity_number: { label: 'NISN / NIP', x: 35, y: 42, fontSize: 11, color: '#334155', visible: true },
        class_or_unit: { label: 'Kelas / Unit', x: 35, y: 54, fontSize: 11, color: '#047857', visible: true },
        rfid_uid: { label: 'UID Kartu RFID', x: 35, y: 68, fontSize: 10, color: '#475569', visible: true },
        qr_code: { label: 'QR Code', x: 78, y: 58, fontSize: 10, color: '#0f172a', visible: true },
    },
};

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function buildQrSvgString(seedText = 'SMK-PRO') {
    let hash = 2166136261;
    const str = String(seedText || 'SMK-PRO');
    for (let i = 0; i < str.length; i += 1) {
        hash ^= str.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const cells = [];
    for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
            const isCorner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
            const bit = ((hash >>> ((r * 7 + c) % 24)) & 1) === 1;
            if (isCorner || bit) {
                cells.push(`<rect x="${c * 6 + 4}" y="${r * 6 + 4}" width="5" height="5" fill="#0f172a" />`);
            }
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" width="48" height="48"><rect width="50" height="50" fill="#ffffff" rx="3"/>${cells.join('')}</svg>`;
}

export default function CardPrintModal({ open, onClose, person, targetType = 'STUDENT' }) {
    const [templates, setTemplates] = useState([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [extraDetail, setExtraDetail] = useState(null);

    useEffect(() => {
        if (!open) return undefined;
        let cancelled = false;
        setIsLoading(true);
        setExtraDetail(null);

        const templatePromise = fetch(`/pengaturan/kartu/aktif?target_type=${encodeURIComponent(targetType)}`, {
            headers: { Accept: 'application/json' },
        })
            .then((r) => (r.ok ? r.json() : { data: [] }))
            .catch(() => ({ data: [] }));

        const needDetail = person?.id && !person?.photo;
        const detailUrl =
            targetType === 'TEACHER'
                ? `/civitas/guru/${person.id}/detail`
                : `/civitas/siswa/${person.id}/detail`;

        const detailPromise = needDetail
            ? fetch(detailUrl, { headers: { Accept: 'application/json' } })
                  .then((r) => (r.ok ? r.json() : { data: null }))
                  .catch(() => ({ data: null }))
            : Promise.resolve({ data: null });

        Promise.all([templatePromise, detailPromise]).then(([tplRes, detRes]) => {
            if (cancelled) return;
            const list = tplRes?.data || [];
            setTemplates(list);
            const activeOne = list.find((t) => t.is_active) || list[0];
            setSelectedTemplateId(activeOne ? String(activeOne.id) : 'default');
            if (detRes?.data) {
                setExtraDetail(detRes.data);
            }
            setIsLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [open, person?.id, person?.photo, targetType]);

    const activeTemplate = useMemo(() => {
        const found = templates.find((t) => String(t.id) === String(selectedTemplateId));
        if (found) return found;
        return {
            id: 'default',
            name: 'Template Default Sistem',
            orientation: 'LANDSCAPE',
            target_type: targetType,
            background_image_path: null,
            layout_config_json: FALLBACK_LAYOUTS.LANDSCAPE,
            is_active: true,
        };
    }, [templates, selectedTemplateId, targetType]);

    const orientation = activeTemplate.orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE';
    const layout = useMemo(() => {
        const fallback = FALLBACK_LAYOUTS[orientation] || FALLBACK_LAYOUTS.LANDSCAPE;
        const raw = activeTemplate.layout_config_json;
        if (!raw || typeof raw !== 'object') return fallback;
        return { ...fallback, ...raw };
    }, [activeTemplate, orientation]);

    const resolvedPerson = useMemo(() => {
        const photo = extraDetail?.photo || person?.photo || '/images/default-avatar.svg';
        const fullName = person?.full_name || extraDetail?.full_name || '-';
        const identity = person?.identity_number || extraDetail?.identity_number || '-';
        const classOrUnit =
            targetType === 'TEACHER'
                ? `${person?.main_subject || extraDetail?.main_subject || 'Pendidik'} • Unit ${person?.unit_placement || '-'}`
                : `${person?.class_name || extraDetail?.class_name || '-'} • Unit ${person?.unit_placement || '-'}`;
        const rfidUid = extraDetail?.rfid_uid || person?.rfid_uid || 'BELUM-TAUT';

        return { photo, fullName, identity, classOrUnit, rfidUid };
    }, [person, extraDetail, targetType]);

    const handlePrint = () => {
        const printWin = window.open('', '_blank', 'width=640,height=640');
        if (!printWin) {
            toast.error('Pop-up diblokir browser. Izinkan pop-up untuk mencetak kartu.');
            return;
        }

        const isPortrait = orientation === 'PORTRAIT';
        const widthMm = isPortrait ? 54 : 85.6;
        const heightMm = isPortrait ? 85.6 : 54;
        const bgUrl = activeTemplate.background_image_path
            ? new URL(activeTemplate.background_image_path, window.location.origin).href
            : '';
        const photoUrl = resolvedPerson.photo.startsWith('data:')
            ? resolvedPerson.photo
            : new URL(resolvedPerson.photo, window.location.origin).href;

        const fieldHtml = (key, text, bold = false) => {
            const cfg = layout[key];
            if (!cfg || cfg.visible === false) return '';
            return `<div style="position:absolute;left:${Number(cfg.x) || 0}%;top:${Number(cfg.y) || 0}%;font-size:${Number(cfg.fontSize) || 11}px;color:${escapeHtml(cfg.color || '#0f172a')};font-weight:${bold ? '700' : '600'};line-height:1.2;max-width:65%;word-break:break-word;">${escapeHtml(text)}</div>`;
        };

        const photoCfg = layout.photo;
        const photoHtml =
            photoCfg && photoCfg.visible !== false
                ? `<div style="position:absolute;left:${Number(photoCfg.x) || 7}%;top:${Number(photoCfg.y) || 24}%;width:${isPortrait ? '38%' : '22%'};aspect-ratio:1/1;border-radius:4px;overflow:hidden;border:1.5px solid #cbd5e1;background:#f8fafc;"><img src="${photoUrl}" style="width:100%;height:100%;object-fit:cover;" /></div>`
                : '';

        const qrCfg = layout.qr_code;
        const qrHtml =
            qrCfg && qrCfg.visible !== false
                ? `<div style="position:absolute;left:${Number(qrCfg.x) || 75}%;top:${Number(qrCfg.y) || 60}%;width:42px;height:42px;background:#fff;padding:2px;border-radius:3px;border:1px solid #cbd5e1;">${buildQrSvgString(resolvedPerson.identity + resolvedPerson.rfidUid)}</div>`
                : '';

        printWin.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Cetak Kartu - ${escapeHtml(resolvedPerson.fullName)}</title>
<style>
  @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 16px; display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #f1f5f9; }
  .card { position: relative; width: ${widthMm}mm; height: ${heightMm}mm; overflow: hidden; border-radius: 3mm; background: #ffffff; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(15,23,42,.12); }
  @media print {
    body { padding: 0; background: #ffffff; }
    .card { box-shadow: none; border: none; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="card">
    ${bgUrl ? `<img src="${bgUrl}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" />` : `<div style="position:absolute;inset:0;background:linear-gradient(135deg,#ecfdf5 0%,#ffffff 60%,#f8fafc 100%);"><div style="height:22%;background:#044735;color:#fff;padding:6px 10px;font-size:9px;font-weight:700;letter-spacing:0.06em;">KARTU IDENTITAS E-SMK AMT PRO</div></div>`}
    ${photoHtml}
    ${fieldHtml('full_name', resolvedPerson.fullName, true)}
    ${fieldHtml('identity_number', `${targetType === 'TEACHER' ? 'NIP' : 'NISN'}: ${resolvedPerson.identity}`)}
    ${fieldHtml('class_or_unit', resolvedPerson.classOrUnit)}
    ${fieldHtml('rfid_uid', `RFID: ${resolvedPerson.rfidUid}`)}
    ${qrHtml}
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`);
        printWin.document.close();
    };

    const previewWidthClass = orientation === 'PORTRAIT' ? 'w-[243px] h-[388px]' : 'w-full max-w-[388px] aspect-[86/54]';

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Cetak Kartu ${targetType === 'TEACHER' ? 'Guru / Pendidik' : 'Siswa'}`}
            subtitle={resolvedPerson.fullName}
            maxWidth="max-w-xl"
        >
            <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <Select
                        label="Pilih Template Kartu"
                        value={selectedTemplateId}
                        onChange={(e) => setSelectedTemplateId(e.target.value)}
                        options={
                            templates.length > 0
                                ? templates.map((t) => ({
                                      value: String(t.id),
                                      label: `${t.name} (${t.orientation})${t.is_active ? ' — Aktif' : ''}`,
                                  }))
                                : [{ value: 'default', label: 'Template Default Sistem (LANDSCAPE)' }]
                        }
                    />
                    <div className="flex items-center gap-2 pb-1">
                        <Badge tone={orientation === 'LANDSCAPE' ? 'blue' : 'purple'}>{orientation}</Badge>
                        <Badge tone="emerald" dot>
                            {activeTemplate.is_active ? 'Template Aktif' : 'Pratinjau Manual'}
                        </Badge>
                    </div>
                </div>

                {isLoading ? (
                    <div className="h-56 animate-pulse rounded-sm bg-slate-100 border border-slate-200" />
                ) : (
                    <div className="rounded-sm border border-slate-200 bg-slate-100 p-4 flex justify-center overflow-x-auto">
                        <div className={`relative overflow-hidden rounded-sm border border-slate-300 bg-white shadow-md shrink-0 ${previewWidthClass}`}>
                            {activeTemplate.background_image_path ? (
                                <img
                                    src={activeTemplate.background_image_path}
                                    alt={activeTemplate.name}
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-linear-to-br from-emerald-50 via-white to-slate-50">
                                    <div className="h-[20%] bg-[#044735] px-3 flex items-center text-[10px] font-bold tracking-wider text-white">
                                        KARTU IDENTITAS E-SMK AMT PRO
                                    </div>
                                </div>
                            )}

                            {layout.photo && layout.photo.visible !== false ? (
                                <div
                                    style={{ left: `${layout.photo.x}%`, top: `${layout.photo.y}%` }}
                                    className={`absolute overflow-hidden rounded-sm border border-slate-300 bg-slate-50 shadow-2xs ${
                                        orientation === 'PORTRAIT' ? 'w-20 h-20' : 'w-16 h-16'
                                    }`}
                                >
                                    <img
                                        src={resolvedPerson.photo}
                                        alt={resolvedPerson.fullName}
                                        onError={(e) => {
                                            e.currentTarget.src = '/images/default-avatar.svg';
                                        }}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            ) : null}

                            {['full_name', 'identity_number', 'class_or_unit', 'rfid_uid'].map((key) => {
                                const cfg = layout[key];
                                if (!cfg || cfg.visible === false) return null;
                                const textMap = {
                                    full_name: resolvedPerson.fullName,
                                    identity_number: `${targetType === 'TEACHER' ? 'NIP' : 'NISN'}: ${resolvedPerson.identity}`,
                                    class_or_unit: resolvedPerson.classOrUnit,
                                    rfid_uid: `RFID: ${resolvedPerson.rfidUid}`,
                                };
                                return (
                                    <div
                                        key={key}
                                        style={{
                                            left: `${cfg.x}%`,
                                            top: `${cfg.y}%`,
                                            fontSize: `${cfg.fontSize || 11}px`,
                                            color: cfg.color || '#0f172a',
                                        }}
                                        className={`absolute leading-tight max-w-[65%] ${key === 'full_name' ? 'font-bold' : 'font-semibold'}`}
                                    >
                                        {textMap[key]}
                                    </div>
                                );
                            })}

                            {layout.qr_code && layout.qr_code.visible !== false ? (
                                <div
                                    style={{ left: `${layout.qr_code.x}%`, top: `${layout.qr_code.y}%` }}
                                    className="absolute w-11 h-11 rounded-sm bg-white p-0.5 border border-slate-300"
                                    dangerouslySetInnerHTML={{
                                        __html: buildQrSvgString(resolvedPerson.identity + resolvedPerson.rfidUid),
                                    }}
                                />
                            ) : null}
                        </div>
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Tutup
                    </Button>
                    <Button type="button" variant="primary" leftIcon={Printer} onClick={handlePrint}>
                        Cetak / Simpan PDF
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
