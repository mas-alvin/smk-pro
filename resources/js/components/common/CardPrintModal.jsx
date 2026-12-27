import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from './Modal';
import { Badge, Button, Select } from '../ui';
import {
    buildCardDownloadFilename,
    buildQrMatrix,
    buildQrSvgString,
    CARD_DIMENSIONS,
    DEFAULT_CARD_LAYOUTS,
    formatBirthPlaceDate,
    normalizeCardLayout,
} from '../../utils/cardLayout';

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function loadCanvasImage(src) {
    return new Promise((resolve, reject) => {
        if (!src) {
            reject(new Error('Sumber gambar kosong'));
            return;
        }
        const img = new Image();
        if (!src.startsWith('data:') && !src.startsWith('blob:')) {
            img.crossOrigin = 'anonymous';
        }
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = src;
    });
}

function drawRoundedRectPath(ctx, x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawImageCover(ctx, img, dx, dy, dWidth, dHeight) {
    const imgRatio = img.width / Math.max(1, img.height);
    const boxRatio = dWidth / Math.max(1, dHeight);
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
    } else if (imgRatio < boxRatio) {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dWidth, dHeight);
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text ?? '').split(/\s+/);
    let line = '';
    let cursorY = y;
    for (let i = 0; i < words.length; i += 1) {
        const testLine = line ? `${line} ${words[i]}` : words[i];
        const { width } = ctx.measureText(testLine);
        if (width > maxWidth && line) {
            ctx.fillText(line, x, cursorY);
            line = words[i];
            cursorY += lineHeight;
        } else {
            line = testLine;
        }
    }
    if (line) {
        ctx.fillText(line, x, cursorY);
    }
}

export default function CardPrintModal({ open, onClose, person, targetType = 'STUDENT' }) {
    const [templates, setTemplates] = useState([]);
    const [selectedTemplateId, setSelectedTemplateId] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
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

        const needDetail = Boolean(
            person?.id &&
            (!person?.photo ||
                person?.birth_place === undefined ||
                person?.birth_date === undefined ||
                (targetType !== 'TEACHER' && person?.major_name === undefined)),
        );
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
    }, [open, person?.id, person?.photo, person?.birth_place, person?.birth_date, person?.major_name, targetType]);

    const activeTemplate = useMemo(() => {
        const found = templates.find((t) => String(t.id) === String(selectedTemplateId));
        if (found) return found;
        return {
            id: 'default',
            name: 'Template Default Sistem',
            orientation: 'LANDSCAPE',
            target_type: targetType,
            background_image_path: null,
            layout_config_json: DEFAULT_CARD_LAYOUTS.LANDSCAPE,
            is_active: true,
        };
    }, [templates, selectedTemplateId, targetType]);

    const orientation = activeTemplate.orientation === 'PORTRAIT' ? 'PORTRAIT' : 'LANDSCAPE';
    const cardDim = CARD_DIMENSIONS[orientation];
    const layout = useMemo(
        () => normalizeCardLayout(activeTemplate.layout_config_json, orientation),
        [activeTemplate.layout_config_json, orientation],
    );

    const resolvedPerson = useMemo(() => {
        const photo = extraDetail?.photo || person?.photo || '/images/default-avatar.svg';
        const fullName = person?.full_name || extraDetail?.full_name || '-';
        const identity = person?.identity_number || extraDetail?.identity_number || '-';
        const unitLabel = person?.unit_placement || extraDetail?.unit_placement || '-';
        const classOrUnit =
            targetType === 'TEACHER'
                ? `${person?.main_subject || extraDetail?.main_subject || 'Pendidik'} • Unit ${unitLabel}`
                : `${person?.class_name || extraDetail?.class_name || '-'} • Unit ${unitLabel}`;
        const major =
            targetType === 'TEACHER'
                ? (person?.main_subject || extraDetail?.main_subject || 'Pendidik')
                : (person?.major_name || extraDetail?.major_name || '-');
        const birthPlaceDate = formatBirthPlaceDate(
            person?.birth_place ?? extraDetail?.birth_place,
            person?.birth_date ?? extraDetail?.birth_date,
        );
        const rfidUid = extraDetail?.rfid_uid || person?.rfid_uid || 'BELUM-TAUT';

        return { photo, fullName, identity, classOrUnit, major, birthPlaceDate, rfidUid };
    }, [person, extraDetail, targetType]);

    const textFieldValues = useMemo(
        () => ({
            full_name: resolvedPerson.fullName,
            identity_number: `${targetType === 'TEACHER' ? 'NIP' : 'NISN'}: ${resolvedPerson.identity}`,
            class_or_unit: resolvedPerson.classOrUnit,
            major: resolvedPerson.major,
            birth_place_date: resolvedPerson.birthPlaceDate,
            rfid_uid: `RFID: ${resolvedPerson.rfidUid}`,
        }),
        [resolvedPerson, targetType],
    );

    const previewWidthPx = orientation === 'PORTRAIT' ? 243 : 388;
    const previewHeightPx = orientation === 'PORTRAIT' ? 388 : 243;
    const previewScale = previewWidthPx / cardDim.width;

    const photoCfg = layout.photo;
    const qrCfg = layout.qr_code;
    const isPhotoBehind = photoCfg?.layer === 'behind';

    const handleDownloadImage = async () => {
        if (isDownloading) return;
        setIsDownloading(true);
        try {
            const canvas = document.createElement('canvas');
            canvas.width = cardDim.exportWidth;
            canvas.height = cardDim.exportHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas tidak didukung browser.');

            const scale = cardDim.exportWidth / cardDim.width;

            // 1. Dasar kartu putih
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const drawBackgroundOrDefault = async () => {
                if (activeTemplate.background_image_path) {
                    const bgUrl = new URL(activeTemplate.background_image_path, window.location.origin).href;
                    const bgImg = await loadCanvasImage(bgUrl);
                    drawImageCover(ctx, bgImg, 0, 0, canvas.width, canvas.height);
                } else {
                    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
                    grad.addColorStop(0, '#ecfdf5');
                    grad.addColorStop(0.6, '#ffffff');
                    grad.addColorStop(1, '#f8fafc');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.fillStyle = '#044735';
                    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.2);
                    ctx.fillStyle = '#ffffff';
                    ctx.font = `bold ${Math.round(11 * scale)}px sans-serif`;
                    ctx.textBaseline = 'middle';
                    ctx.fillText('KARTU IDENTITAS E-SMK MT PRO', 24, canvas.height * 0.1);
                }
            };

            const drawPhoto = async () => {
                if (!photoCfg || photoCfg.visible === false) return;
                const px = (Number(photoCfg.x) / 100) * canvas.width;
                const py = (Number(photoCfg.y) / 100) * canvas.height;
                const pw = (Number(photoCfg.width || 24) / 100) * canvas.width;
                const ph = (Number(photoCfg.height || 44) / 100) * canvas.height;
                const radiusPct = Number(photoCfg.borderRadius ?? 6);
                const radiusPx = (Math.min(pw, ph) * radiusPct) / 100;

                ctx.save();
                drawRoundedRectPath(ctx, px, py, pw, ph, radiusPx);
                ctx.clip();
                ctx.fillStyle = '#f8fafc';
                ctx.fillRect(px, py, pw, ph);

                try {
                    const photoSrc = resolvedPerson.photo.startsWith('data:')
                        ? resolvedPerson.photo
                        : new URL(resolvedPerson.photo, window.location.origin).href;
                    const photoImg = await loadCanvasImage(photoSrc);
                    drawImageCover(ctx, photoImg, px, py, pw, ph);
                } catch {
                    try {
                        const fallbackImg = await loadCanvasImage(new URL('/images/default-avatar.svg', window.location.origin).href);
                        drawImageCover(ctx, fallbackImg, px, py, pw, ph);
                    } catch {
                        // Biarkan kotak netral jika gambar gagal dimuat
                    }
                }
                ctx.restore();

                if (!isPhotoBehind) {
                    ctx.save();
                    drawRoundedRectPath(ctx, px, py, pw, ph, radiusPx);
                    ctx.strokeStyle = '#cbd5e1';
                    ctx.lineWidth = Math.max(1.5, scale);
                    ctx.stroke();
                    ctx.restore();
                }
            };

            if (isPhotoBehind && activeTemplate.background_image_path) {
                await drawPhoto();
                await drawBackgroundOrDefault();
            } else {
                await drawBackgroundOrDefault();
                await drawPhoto();
            }

            // 3. Teks identitas
            Object.entries(textFieldValues).forEach(([key, text]) => {
                const cfg = layout[key];
                if (!cfg || cfg.visible === false) return;
                const tx = (Number(cfg.x) / 100) * canvas.width;
                const ty = (Number(cfg.y) / 100) * canvas.height;
                const fontSize = Math.round(Number(cfg.fontSize || 11) * scale);
                ctx.fillStyle = cfg.color || '#0f172a';
                ctx.font = `${key === 'full_name' ? '700' : '600'} ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
                ctx.textBaseline = 'top';
                drawWrappedText(ctx, text, tx, ty, canvas.width * 0.65, fontSize * 1.25);
            });

            // 4. QR Code
            if (qrCfg && qrCfg.visible !== false) {
                const qx = (Number(qrCfg.x) / 100) * canvas.width;
                const qy = (Number(qrCfg.y) / 100) * canvas.height;
                const qSize = Math.round(Number(qrCfg.size || 52) * scale);
                const pad = Math.max(4, qSize * 0.08);

                ctx.save();
                ctx.fillStyle = '#ffffff';
                drawRoundedRectPath(ctx, qx, qy, qSize, qSize, 6);
                ctx.fill();
                ctx.strokeStyle = '#cbd5e1';
                ctx.lineWidth = Math.max(1, scale * 0.8);
                ctx.stroke();

                const matrix = buildQrMatrix(resolvedPerson.identity + resolvedPerson.rfidUid);
                const cellArea = qSize - pad * 2;
                const cellSize = cellArea / matrix.length;
                ctx.fillStyle = '#0f172a';
                matrix.forEach((row, rIdx) => {
                    row.forEach((filled, cIdx) => {
                        if (filled) {
                            ctx.fillRect(qx + pad + cIdx * cellSize, qy + pad + rIdx * cellSize, cellSize * 0.88, cellSize * 0.88);
                        }
                    });
                });
                ctx.restore();
            }

            const filename = buildCardDownloadFilename(resolvedPerson.fullName, resolvedPerson.identity, 'png');
            const dataUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = dataUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success(`Kartu berhasil diunduh sebagai "${filename}".`);
        } catch (err) {
            toast.error(err.message || 'Gagal mengunduh gambar kartu.');
        } finally {
            setIsDownloading(false);
        }
    };

    const handlePrint = () => {
        const printWin = window.open('', '_blank', 'width=640,height=640');
        if (!printWin) {
            toast.error('Pop-up diblokir browser. Izinkan pop-up untuk mencetak kartu.');
            return;
        }

        const bgUrl = activeTemplate.background_image_path
            ? new URL(activeTemplate.background_image_path, window.location.origin).href
            : '';
        const photoUrl = resolvedPerson.photo.startsWith('data:')
            ? resolvedPerson.photo
            : new URL(resolvedPerson.photo, window.location.origin).href;

        const fieldHtml = (key, text, bold = false) => {
            const cfg = layout[key];
            if (!cfg || cfg.visible === false) return '';
            return `<div style="position:absolute;z-index:30;left:${Number(cfg.x) || 0}%;top:${Number(cfg.y) || 0}%;font-size:${Number(cfg.fontSize) || 11}px;color:${escapeHtml(cfg.color || '#0f172a')};font-weight:${bold ? '700' : '600'};line-height:1.2;max-width:65%;word-break:break-word;">${escapeHtml(text)}</div>`;
        };

        const photoHtml =
            photoCfg && photoCfg.visible !== false
                ? `<div style="position:absolute;z-index:${isPhotoBehind ? 10 : 20};left:${Number(photoCfg.x) || 7}%;top:${Number(photoCfg.y) || 22}%;width:${Number(photoCfg.width) || 24}%;height:${Number(photoCfg.height) || 44}%;border-radius:${Number(photoCfg.borderRadius ?? 6)}%;overflow:hidden;${isPhotoBehind ? '' : 'border:1.5px solid #cbd5e1;'}background:#f8fafc;"><img src="${photoUrl}" style="width:100%;height:100%;object-fit:cover;" /></div>`
                : '';

        const bgHtml = bgUrl
            ? `<img src="${bgUrl}" style="position:absolute;z-index:${isPhotoBehind ? 20 : 0};inset:0;width:100%;height:100%;object-fit:cover;" />`
            : `<div style="position:absolute;z-index:0;inset:0;background:linear-gradient(135deg,#ecfdf5 0%,#ffffff 60%,#f8fafc 100%);"><div style="height:22%;background:#044735;color:#fff;padding:6px 10px;font-size:9px;font-weight:700;letter-spacing:0.06em;">KARTU IDENTITAS E-SMK MT PRO</div></div>`;

        const qrSize = Number(qrCfg?.size || 52);
        const qrHtml =
            qrCfg && qrCfg.visible !== false
                ? `<div style="position:absolute;z-index:30;left:${Number(qrCfg.x) || 75}%;top:${Number(qrCfg.y) || 60}%;width:${qrSize}px;height:${qrSize}px;background:#fff;padding:2px;border-radius:3px;border:1px solid #cbd5e1;">${buildQrSvgString(resolvedPerson.identity + resolvedPerson.rfidUid)}</div>`
                : '';

        const docTitle = `${resolvedPerson.fullName} - ${resolvedPerson.identity}`;

        printWin.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: ${cardDim.widthMm}mm ${cardDim.heightMm}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 16px; display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: #f1f5f9; }
  .card { position: relative; width: ${cardDim.widthMm}mm; height: ${cardDim.heightMm}mm; overflow: hidden; border-radius: 3mm; background: #ffffff; border: 1px solid #cbd5e1; box-shadow: 0 4px 12px rgba(15,23,42,.12); }
  @media print {
    body { padding: 0; background: #ffffff; }
    .card { box-shadow: none; border: none; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="card">
    ${isPhotoBehind ? `${photoHtml}${bgHtml}` : `${bgHtml}${photoHtml}`}
    ${fieldHtml('full_name', textFieldValues.full_name, true)}
    ${fieldHtml('identity_number', textFieldValues.identity_number)}
    ${fieldHtml('class_or_unit', textFieldValues.class_or_unit)}
    ${fieldHtml('major', textFieldValues.major)}
    ${fieldHtml('birth_place_date', textFieldValues.birth_place_date)}
    ${fieldHtml('rfid_uid', textFieldValues.rfid_uid)}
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

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={`Cetak & Unduh Kartu ${targetType === 'TEACHER' ? 'Guru / Pendidik' : 'Siswa'}`}
            subtitle={`${resolvedPerson.fullName} • ${resolvedPerson.identity}`}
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
                    <div className="flex items-center gap-2 pb-1 flex-wrap">
                        <Badge tone={orientation === 'LANDSCAPE' ? 'blue' : 'purple'}>{orientation}</Badge>
                        <Badge tone="emerald" dot>
                            {activeTemplate.is_active ? 'Template Aktif' : 'Pratinjau Manual'}
                        </Badge>
                    </div>
                </div>

                {isLoading ? (
                    <div className="h-56 animate-pulse rounded-sm bg-slate-100 border border-slate-200" />
                ) : (
                    <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950/60 p-4 flex justify-center overflow-x-auto">
                        <div
                            style={{ width: `${previewWidthPx}px`, height: `${previewHeightPx}px` }}
                            className="relative overflow-hidden rounded-sm border border-slate-300 bg-white shadow-md shrink-0"
                        >
                            {/* Foto Profil */}
                            {photoCfg && photoCfg.visible !== false ? (
                                <div
                                    style={{
                                        left: `${photoCfg.x}%`,
                                        top: `${photoCfg.y}%`,
                                        width: `${photoCfg.width || 24}%`,
                                        height: `${photoCfg.height || 44}%`,
                                        borderRadius: `${photoCfg.borderRadius ?? 6}%`,
                                    }}
                                    className={`absolute overflow-hidden bg-slate-50 ${
                                        isPhotoBehind ? 'z-10' : 'z-20 border border-slate-300 shadow-2xs'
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

                            {/* Template / Bingkai */}
                            {activeTemplate.background_image_path ? (
                                <img
                                    src={activeTemplate.background_image_path}
                                    alt={activeTemplate.name}
                                    className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                                        isPhotoBehind ? 'z-20' : 'z-0'
                                    }`}
                                />
                            ) : (
                                <div className="absolute inset-0 z-0 bg-linear-to-br from-emerald-50 via-white to-slate-50">
                                    <div className="h-[20%] bg-[#044735] px-3 flex items-center text-[10px] font-bold tracking-wider text-white">
                                        KARTU IDENTITAS E-SMK MT PRO
                                    </div>
                                </div>
                            )}

                            {/* Teks Identitas */}
                            {Object.entries(textFieldValues).map(([key, value]) => {
                                const cfg = layout[key];
                                if (!cfg || cfg.visible === false) return null;
                                return (
                                    <div
                                        key={key}
                                        style={{
                                            left: `${cfg.x}%`,
                                            top: `${cfg.y}%`,
                                            fontSize: `${Math.round((cfg.fontSize || 11) * previewScale)}px`,
                                            color: cfg.color || '#0f172a',
                                        }}
                                        className={`absolute z-30 leading-tight max-w-[65%] break-words ${
                                            key === 'full_name' ? 'font-bold' : 'font-semibold'
                                        }`}
                                    >
                                        {value}
                                    </div>
                                );
                            })}

                            {/* QR Code */}
                            {qrCfg && qrCfg.visible !== false ? (
                                <div
                                    style={{
                                        left: `${qrCfg.x}%`,
                                        top: `${qrCfg.y}%`,
                                        width: `${Math.round((qrCfg.size || 52) * previewScale)}px`,
                                        height: `${Math.round((qrCfg.size || 52) * previewScale)}px`,
                                    }}
                                    className="absolute z-30 rounded-sm bg-white p-0.5 border border-slate-300"
                                    dangerouslySetInnerHTML={{
                                        __html: buildQrSvgString(resolvedPerson.identity + resolvedPerson.rfidUid),
                                    }}
                                />
                            ) : null}
                        </div>
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Nama file unduhan: <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{buildCardDownloadFilename(resolvedPerson.fullName, resolvedPerson.identity, 'png')}</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                        <Button type="button" variant="secondary" onClick={onClose}>
                            Tutup
                        </Button>
                        <Button type="button" variant="soft-emerald" leftIcon={Download} loading={isDownloading} onClick={handleDownloadImage}>
                            Download Kartu (PNG)
                        </Button>
                        <Button type="button" variant="primary" leftIcon={Printer} onClick={handlePrint}>
                            Cetak / Simpan PDF
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
