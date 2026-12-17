import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Move, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import Modal from './Modal';
import { Button } from '../ui';

const ASPECT_PRESETS = {
    '3:4': { label: 'Pas Foto (3:4)', ratio: 3 / 4, viewW: 270, viewH: 360, outW: 450, outH: 600 },
    '1:1': { label: 'Persegi (1:1)', ratio: 1, viewW: 320, viewH: 320, outW: 480, outH: 480 },
    '4:3': { label: 'Lanskap (4:3)', ratio: 4 / 3, viewW: 360, viewH: 270, outW: 600, outH: 450 },
};

function clampOffset(nextX, nextY, naturalSize, rotation, preset, zoom) {
    if (!naturalSize.width || !naturalSize.height) return { x: 0, y: 0 };
    const isSwapped = rotation % 180 !== 0;
    const rotW = isSwapped ? naturalSize.height : naturalSize.width;
    const rotH = isSwapped ? naturalSize.width : naturalSize.height;
    const baseScale = Math.max(preset.viewW / rotW, preset.viewH / rotH);
    const totalScale = baseScale * zoom;
    const maxX = Math.max(0, (rotW * totalScale - preset.viewW) / 2);
    const maxY = Math.max(0, (rotH * totalScale - preset.viewH) / 2);
    return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
}

export default function ImageCropModal({
    open,
    imageSrc,
    onClose,
    onConfirm,
    title = 'Sesuaikan & Crop Foto Profil',
    subtitle = 'Seret foto untuk mengatur posisi, lalu atur zoom sebelum menyimpan.',
    defaultAspect = '3:4',
}) {
    const [aspectKey, setAspectKey] = useState(defaultAspect);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [isDragging, setIsDragging] = useState(false);

    const imgRef = useRef(null);
    const dragRef = useRef(null);

    const preset = ASPECT_PRESETS[aspectKey] || ASPECT_PRESETS['3:4'];

    useEffect(() => {
        if (!open) return;
        setAspectKey(ASPECT_PRESETS[defaultAspect] ? defaultAspect : '3:4');
        setZoom(1);
        setRotation(0);
        setOffset({ x: 0, y: 0 });
        setNaturalSize({ width: 0, height: 0 });
    }, [open, imageSrc, defaultAspect]);

    const handleImageLoad = (e) => {
        const img = e.currentTarget;
        if (!img?.naturalWidth || !img?.naturalHeight) return;
        setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
        setOffset({ x: 0, y: 0 });
    };

    const layoutMetrics = useMemo(() => {
        if (!naturalSize.width || !naturalSize.height) {
            return { drawW: preset.viewW, drawH: preset.viewH, totalScale: 1 };
        }
        const isSwapped = rotation % 180 !== 0;
        const rotW = isSwapped ? naturalSize.height : naturalSize.width;
        const rotH = isSwapped ? naturalSize.width : naturalSize.height;
        const baseScale = Math.max(preset.viewW / rotW, preset.viewH / rotH);
        const totalScale = baseScale * zoom;
        return {
            drawW: naturalSize.width * totalScale,
            drawH: naturalSize.height * totalScale,
            totalScale,
        };
    }, [naturalSize, rotation, preset, zoom]);

    const updateZoom = useCallback((nextZoom) => {
        const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom)));
        setZoom(clampedZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, naturalSize, rotation, preset, clampedZoom));
    }, [naturalSize, rotation, preset]);

    const handleRotate = () => {
        const nextRot = (rotation + 90) % 360;
        setRotation(nextRot);
        setOffset((prev) => clampOffset(prev.x, prev.y, naturalSize, nextRot, preset, zoom));
    };

    const handleAspectChange = (nextKey) => {
        const nextPreset = ASPECT_PRESETS[nextKey] || ASPECT_PRESETS['3:4'];
        setAspectKey(nextKey);
        setOffset((prev) => clampOffset(prev.x, prev.y, naturalSize, rotation, nextPreset, zoom));
    };

    const handlePointerDown = (e) => {
        e.preventDefault();
        setIsDragging(true);
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: offset.x,
            origY: offset.y,
        };
    };

    useEffect(() => {
        if (!isDragging) return undefined;

        const handlePointerMove = (e) => {
            if (!dragRef.current) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            setOffset(
                clampOffset(
                    dragRef.current.origX + dx,
                    dragRef.current.origY + dy,
                    naturalSize,
                    rotation,
                    preset,
                    zoom,
                ),
            );
        };

        const handlePointerUp = () => {
            dragRef.current = null;
            setIsDragging(false);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
        };
    }, [isDragging, naturalSize, rotation, preset, zoom]);

    const handleConfirmCrop = () => {
        const img = imgRef.current;
        if (!img || !naturalSize.width || !naturalSize.height) return;

        const canvas = document.createElement('canvas');
        canvas.width = preset.outW;
        canvas.height = preset.outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const scaleFactor = preset.outW / preset.viewW;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, preset.outW, preset.outH);

        ctx.save();
        ctx.translate(
            preset.outW / 2 + offset.x * scaleFactor,
            preset.outH / 2 + offset.y * scaleFactor,
        );
        ctx.rotate((rotation * Math.PI) / 180);

        const drawW = layoutMetrics.drawW * scaleFactor;
        const drawH = layoutMetrics.drawH * scaleFactor;
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onConfirm?.(croppedDataUrl);
    };

    return (
        <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-xl">
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {Object.entries(ASPECT_PRESETS).map(([key, item]) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => handleAspectChange(key)}
                                className={`px-2.5 py-1.5 rounded-sm border text-xs font-semibold transition-colors cursor-pointer ${
                                    aspectKey === key
                                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <Button type="button" variant="outline" size="xs" leftIcon={RotateCw} onClick={handleRotate}>
                        Putar 90°
                    </Button>
                </div>

                <div className="flex justify-center rounded-sm border border-slate-200 dark:border-slate-800 bg-slate-950/90 p-4 overflow-hidden">
                    <div
                        onPointerDown={handlePointerDown}
                        style={{ width: `${preset.viewW}px`, height: `${preset.viewH}px` }}
                        className="relative overflow-hidden rounded-sm border-2 border-emerald-500 bg-slate-900 cursor-move touch-none select-none shadow-lg"
                    >
                        {imageSrc ? (
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Area Crop Foto"
                                onLoad={handleImageLoad}
                                draggable={false}
                                style={{
                                    width: `${layoutMetrics.drawW}px`,
                                    height: `${layoutMetrics.drawH}px`,
                                    maxWidth: 'none',
                                    maxHeight: 'none',
                                    position: 'absolute',
                                    left: '50%',
                                    top: '50%',
                                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) rotate(${rotation}deg)`,
                                    transformOrigin: 'center center',
                                }}
                            />
                        ) : null}

                        {/* Rule-of-thirds overlay guide */}
                        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                            {Array.from({ length: 9 }).map((_, idx) => (
                                <div key={idx} className="border border-white/20" />
                            ))}
                        </div>

                        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
                            <Move className="w-3 h-3" />
                            <span>Geser foto</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 px-1">
                    <button
                        type="button"
                        onClick={() => updateZoom(zoom - 0.15)}
                        className="p-1.5 rounded-sm border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Perkecil"
                    >
                        <ZoomOut className="w-4 h-4" />
                    </button>
                    <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.05"
                        value={zoom}
                        onChange={(e) => updateZoom(e.target.value)}
                        className="flex-1 accent-emerald-600 cursor-pointer"
                    />
                    <button
                        type="button"
                        onClick={() => updateZoom(zoom + 0.15)}
                        className="p-1.5 rounded-sm border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Perbesar"
                    >
                        <ZoomIn className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-right font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {Math.round(zoom * 100)}%
                    </span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <Button type="button" variant="outline" onClick={onClose}>
                        Batal
                    </Button>
                    <Button type="button" leftIcon={Check} onClick={handleConfirmCrop} disabled={!naturalSize.width}>
                        Simpan Hasil Crop
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
