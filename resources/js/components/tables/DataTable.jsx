import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flexRender } from '@tanstack/react-table';
import {
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useLegacyTable,
} from '@tanstack/react-table/legacy';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Download,
    FileSpreadsheet,
    FileText,
    Search,
    SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Badge, Button, Checkbox, Input, Select } from '../ui';
import { pickAllowedFields, sanitizeCode, sanitizeCsvCell } from '../../utils/security';
import { exportGenericTableToExcel, exportGenericTableToPdf } from '../../utils/tableExport';

function loadSavedColumnVisibility(storageKey, allowedIds) {
    if (!storageKey || typeof window === 'undefined') return {};
    try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const safeMap = pickAllowedFields(parsed, allowedIds);
        const normalized = {};
        for (const [key, value] of Object.entries(safeMap)) {
            if (typeof value === 'boolean') {
                normalized[key] = value;
            }
        }
        return normalized;
    } catch {
        return {};
    }
}

function clampPageSize(size) {
    const parsed = Number(size);
    if (!Number.isFinite(parsed)) return 10;
    return Math.min(200, Math.max(10, Math.trunc(parsed)));
}

export default function DataTable({
    title = null,
    subtitle = null,
    countLabel = 'Data',
    searchPlaceholder = 'Cari data...',
    data = [],
    columns = [],
    initialPageSize = 10,
    pageSize = null,
    onPageChange = null,
    onPageSizeChange = null,
    searchValue = undefined,
    onSearchChange = null,
    searchDebounceMs = 300,
    selectable = true,
    exportable = true,
    exportFilename = 'export-data.csv',
    filters = null,
    actions = null,
    onResetFilters = null,
    loading = false,
    skeletonRows = 10,
    serverSide = false,
    serverMeta = null,
    toolbarBadge = null,
    preferenceKey = null,
    persistColumns = true,
}) {
    const normalizedColumns = useMemo(
        () =>
            (columns || []).map((col, idx) => {
                if (col.accessorKey || col.id) {
                    return col;
                }
                const colKey = col.key || `col_${idx}`;
                return {
                    ...col,
                    id: colKey,
                    accessorKey: colKey,
                    header: col.header ?? col.label ?? colKey,
                    cell: col.cell ?? (col.render ? ({ row }) => col.render(row.original) : undefined),
                };
            }),
        [columns],
    );

    const allowedColumnIds = useMemo(
        () => normalizedColumns.map((col) => col.id || col.accessorKey).filter(Boolean),
        [normalizedColumns],
    );
    const colStorageKey = useMemo(() => {
        if (!persistColumns) return null;
        const rawKey = preferenceKey || exportFilename;
        if (!rawKey) return null;
        return `SMK_PRO_COLS_${sanitizeCode(rawKey, 64).replace(/[^A-Z0-9_]/g, '_')}`;
    }, [persistColumns, preferenceKey, exportFilename]);

    const resolvedInitialPageSize = clampPageSize(pageSize ?? initialPageSize);
    const resolvedCurrentPage = Math.max(1, Number(serverMeta?.currentPage ?? serverMeta?.current_page ?? 1));
    const resolvedLastPage = Math.max(1, Number(serverMeta?.lastPage ?? serverMeta?.last_page ?? 1));
    const resolvedPerPage = clampPageSize(
        serverMeta?.perPage ?? serverMeta?.per_page ?? pageSize ?? initialPageSize,
    );
    const resolvedOnPageChange = serverMeta?.onPageChange ?? onPageChange;
    const resolvedOnPerPageChange = serverMeta?.onPerPageChange ?? onPageSizeChange;
    const resolvedSearchProp = serverMeta?.searchValue ?? searchValue;
    const resolvedOnSearchChange = serverMeta?.onSearchChange ?? onSearchChange;

    const [globalFilter, setGlobalFilter] = useState('');
    const [localSearch, setLocalSearch] = useState(() =>
        typeof resolvedSearchProp === 'string' ? resolvedSearchProp : '',
    );
    const [sorting, setSorting] = useState([]);
    const [columnVisibility, setColumnVisibility] = useState(() =>
        loadSavedColumnVisibility(colStorageKey, allowedColumnIds),
    );
    const [rowSelection, setRowSelection] = useState({});
    const [columnMenuOpen, setColumnMenuOpen] = useState(false);
    const [pagination, setPagination] = useState({
        pageIndex: 0,
        pageSize: resolvedInitialPageSize,
    });
    const colMenuRef = useRef(null);
    const searchTimerRef = useRef(null);
    const lastCommittedSearchRef = useRef(
        typeof resolvedSearchProp === 'string' ? resolvedSearchProp : '',
    );

    useEffect(() => {
        if (typeof resolvedSearchProp !== 'string') return;
        if (resolvedSearchProp === lastCommittedSearchRef.current) return;
        setLocalSearch(resolvedSearchProp);
        lastCommittedSearchRef.current = resolvedSearchProp;
    }, [resolvedSearchProp]);

    useEffect(() => () => {
        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
        }
    }, []);

    useEffect(() => {
        if (!colStorageKey || typeof window === 'undefined') return;
        try {
            const safeToStore = pickAllowedFields(columnVisibility, allowedColumnIds);
            window.localStorage.setItem(colStorageKey, JSON.stringify(safeToStore));
        } catch {
            // Abaikan error kuota penyimpanan browser
        }
    }, [colStorageKey, columnVisibility, allowedColumnIds]);

    useEffect(() => {
        const handleOutside = (event) => {
            if (colMenuRef.current && !colMenuRef.current.contains(event.target)) {
                setColumnMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const enhancedColumns = useMemo(() => {
        if (!selectable) return normalizedColumns;
        const selectionColumn = {
            id: '_select',
            enableSorting: false,
            enableHiding: false,
            header: ({ table }) => (
                <div className="flex items-center justify-center">
                    <Checkbox
                        aria-label="Pilih semua baris pada halaman"
                        checked={table.getIsAllPageRowsSelected()}
                        onChange={table.getToggleAllPageRowsSelectedHandler()}
                    />
                </div>
            ),
            cell: ({ row }) => (
                <div className="flex items-center justify-center">
                    <Checkbox
                        aria-label="Pilih baris"
                        checked={row.getIsSelected()}
                        onChange={row.getToggleSelectedHandler()}
                    />
                </div>
            ),
        };
        return [selectionColumn, ...normalizedColumns];
    }, [normalizedColumns, selectable]);

    const hasServerSearchHandler = serverSide && typeof resolvedOnSearchChange === 'function';

    const table = useLegacyTable({
        data,
        columns: enhancedColumns,
        manualPagination: serverSide,
        pageCount: serverSide ? resolvedLastPage : undefined,
        state: {
            globalFilter: hasServerSearchHandler ? '' : globalFilter,
            sorting,
            columnVisibility,
            rowSelection,
            pagination: serverSide
                ? {
                      pageIndex: Math.max(0, resolvedCurrentPage - 1),
                      pageSize: resolvedPerPage,
                  }
                : pagination,
        },
        enableRowSelection: selectable,
        onGlobalFilterChange: (updater) => {
            if (hasServerSearchHandler) return;
            setGlobalFilter(updater);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        },
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onPaginationChange: serverSide ? () => {} : setPagination,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: serverSide ? undefined : getPaginationRowModel(),
    });

    const commitSearchValue = (nextValue) => {
        lastCommittedSearchRef.current = nextValue;
        if (hasServerSearchHandler) {
            resolvedOnSearchChange(nextValue);
        } else {
            table.setGlobalFilter(nextValue);
        }
    };

    const handleSearchInputChange = (nextValue) => {
        setLocalSearch(nextValue);
        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
        }
        searchTimerRef.current = window.setTimeout(() => {
            searchTimerRef.current = null;
            commitSearchValue(nextValue);
        }, searchDebounceMs);
    };

    const handleSearchReset = () => {
        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
        setLocalSearch('');
        commitSearchValue('');
    };

    const filteredRows = table.getFilteredRowModel().rows;
    const totalItems = serverSide ? Number(serverMeta?.total ?? data.length) : filteredRows.length;
    const selectedCount = table.getSelectedRowModel().rows.length;
    const pageCount = serverSide ? resolvedLastPage : Math.max(1, table.getPageCount());
    const currentPage = serverSide ? resolvedCurrentPage : pagination.pageIndex + 1;
    const activePageSize = serverSide ? resolvedPerPage : clampPageSize(pagination.pageSize);
    const showingFrom = serverSide
        ? Number(serverMeta?.from ?? (data.length ? (resolvedCurrentPage - 1) * resolvedPerPage + 1 : 0))
        : (totalItems === 0 ? 0 : pagination.pageIndex * activePageSize + 1);
    const showingTo = serverSide
        ? Number(serverMeta?.to ?? (data.length ? Math.min(totalItems, (resolvedCurrentPage - 1) * resolvedPerPage + data.length) : 0))
        : Math.min(totalItems, (pagination.pageIndex + 1) * activePageSize);
    const renderedSkeletonRows = Math.min(10, Math.max(5, Number(skeletonRows) || 10));

    const pages = useMemo(() => {
        if (pageCount <= 5) {
            return Array.from({ length: pageCount }, (_, i) => i + 1);
        }
        const result = [1];
        if (currentPage > 3) result.push('...');
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(pageCount - 1, currentPage + 1);
        for (let i = start; i <= end; i += 1) result.push(i);
        if (currentPage < pageCount - 2) result.push('...');
        result.push(pageCount);
        return result;
    }, [pageCount, currentPage]);

    const handleExportCsv = () => {
        const exportRows = filteredRows.map((row) => row.original);
        if (!exportRows.length) {
            toast.info('Tidak ada data untuk diexport.');
            return;
        }
        const headers = Object.keys(exportRows[0]).filter(
            (key) => typeof exportRows[0][key] !== 'object' || exportRows[0][key] === null,
        );
        const csvLines = [
            headers.map((header) => sanitizeCsvCell(header)).join(','),
            ...exportRows.map((row) =>
                headers
                    .map((header) => sanitizeCsvCell(row[header]))
                    .join(','),
            ),
        ];
        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = exportFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        toast.success(`File ${exportFilename} berhasil diunduh.`);
    };

    const buildTableExportPayload = () => {
        const exportRows = filteredRows.map((row) => row.original);
        if (!exportRows.length) {
            toast.info('Tidak ada data untuk diexport.');
            return null;
        }
        const visibleDataCols = table
            .getVisibleLeafColumns()
            .filter((col) => col.id !== '_select' && col.id !== 'actions' && col.id !== 'mapelLink');

        const colsToUse = visibleDataCols.length > 0
            ? visibleDataCols.map((col) => ({
                  header: typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id,
                  getValue: (orig) => {
                      if (typeof col.columnDef.exportValue === 'function') {
                          return col.columnDef.exportValue(orig);
                      }
                      if (typeof col.columnDef.accessorFn === 'function') {
                          return col.columnDef.accessorFn(orig);
                      }
                      if (col.columnDef.accessorKey) {
                          return orig[col.columnDef.accessorKey];
                      }
                      return orig[col.id] ?? '';
                  },
              }))
            : Object.keys(exportRows[0])
                  .filter((key) => typeof exportRows[0][key] !== 'object' || exportRows[0][key] === null)
                  .map((key) => ({ header: key, getValue: (orig) => orig[key] }));

        return {
            title: title || 'Laporan Rekapitulasi Data',
            subtitle: subtitle || '',
            filename: exportFilename,
            headers: colsToUse.map((c) => c.header),
            rows: exportRows.map((orig) => colsToUse.map((c) => c.getValue(orig) ?? '-')),
        };
    };

    const handleExportExcel = () => {
        const payload = buildTableExportPayload();
        if (!payload) return;
        exportGenericTableToExcel(payload);
        toast.success(`Laporan Excel untuk "${payload.title}" berhasil diunduh.`);
    };

    const handleExportPdf = () => {
        const payload = buildTableExportPayload();
        if (!payload) return;
        const ok = exportGenericTableToPdf(payload);
        if (ok) {
            toast.info('Pratinjau PDF rapi disiapkan — pilih "Save as PDF" pada dialog cetak.');
        } else {
            toast.error('Gagal membuka pratinjau cetak PDF.');
        }
    };

    const toggleableColumns = table
        .getAllLeafColumns()
        .filter((col) => col.id !== '_select' && col.getCanHide());

    return (
        <div className="bg-white dark:bg-slate-900 rounded-sm border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
            {/* Title + Count Badge + Action Row */}
            {(title || actions) ? (
                <div className="px-5 pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            {title ? <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm md:text-base">{title}</h3> : null}
                            <Badge tone="emerald" className="rounded-sm px-2 py-0.5 text-[11px]">
                                {totalItems} {countLabel}
                            </Badge>
                        </div>
                        {subtitle ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p> : null}
                    </div>
                    {actions ? <div className="flex items-center gap-2 flex-wrap">{actions}</div> : null}
                </div>
            ) : null}

            {/* Filter & Toolbar Bar (Image 2 Style) */}
            <div className="px-5 py-3 border-y border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        size="sm"
                        leftIcon={Search}
                        clearable
                        value={localSearch}
                        onChange={(e) => handleSearchInputChange(e.target.value)}
                        onClear={handleSearchReset}
                        placeholder={searchPlaceholder}
                        containerClassName="w-full sm:w-64"
                    />
                    {filters}
                </div>

                <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end">
                    {toolbarBadge}
                    <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300">
                        {selectedCount > 0 ? (
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{selectedCount} dipilih •</span>
                        ) : null}
                        <span className="font-semibold text-slate-800 dark:text-slate-100">
                            {totalItems} {countLabel}
                        </span>
                        <span className="text-slate-400 dark:text-slate-400">
                            ({serverSide ? `halaman ${currentPage}/${pageCount}` : `dari ${data.length} total`})
                        </span>
                    </div>

                    <div ref={colMenuRef} className="relative">
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={SlidersHorizontal}
                            onClick={() => setColumnMenuOpen((prev) => !prev)}
                        >
                            Kolom
                        </Button>
                        {columnMenuOpen ? (
                            <div className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-slate-900 rounded-sm border border-slate-200 dark:border-slate-700 shadow-lg p-2 z-30 space-y-1">
                                <div className="px-2 py-1 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                        Tampilkan Kolom
                                    </p>
                                    {Object.keys(columnVisibility).length > 0 ? (
                                        <button
                                            type="button"
                                            onClick={() => setColumnVisibility({})}
                                            className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 cursor-pointer"
                                        >
                                            Reset
                                        </button>
                                    ) : null}
                                </div>
                                <div className="max-h-56 overflow-y-auto pt-1 space-y-1">
                                    {toggleableColumns.map((column) => {
                                        const headerText =
                                            typeof column.columnDef.header === 'string'
                                                ? column.columnDef.header
                                                : column.id;
                                        return (
                                            <div key={column.id} className="px-2 py-1 rounded hover:bg-slate-50 dark:hover:bg-slate-800">
                                                <Checkbox
                                                    label={headerText}
                                                    checked={column.getIsVisible()}
                                                    onChange={column.getToggleVisibilityHandler()}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                                {colStorageKey ? (
                                    <p className="px-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400">
                                        Pengaturan tersimpan otomatis di browser.
                                    </p>
                                ) : null}
                            </div>
                        ) : null}
                    </div>

                    {exportable ? (
                        <div className="inline-flex items-center gap-1.5">
                            <Button
                                variant="soft-emerald"
                                size="sm"
                                leftIcon={FileSpreadsheet}
                                onClick={handleExportExcel}
                                title="Ekspor tabel rapi ke Excel (.xls)"
                                className="border-emerald-300 text-emerald-700 dark:border-emerald-800/80 dark:text-emerald-300"
                            >
                                <span className="hidden md:inline">Excel</span>
                            </Button>
                            <Button
                                variant="soft-rose"
                                size="sm"
                                leftIcon={FileText}
                                onClick={handleExportPdf}
                                title="Cetak / Ekspor tabel rapi ke PDF"
                                className="border-rose-300 text-rose-700 dark:border-rose-800/80 dark:text-rose-300"
                            >
                                <span className="hidden md:inline">PDF</span>
                            </Button>
                            <Button
                                variant="soft-blue"
                                size="sm"
                                leftIcon={Download}
                                onClick={handleExportCsv}
                                title="Unduh Data sebagai CSV"
                                className="border-blue-300 text-blue-700 dark:border-blue-800/80 dark:text-blue-300"
                            >
                                <span className="hidden sm:inline">CSV</span>
                            </Button>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* Responsive Table Container */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                    <thead className="bg-slate-50/60 dark:bg-slate-800/90 border-b border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-300 uppercase font-semibold text-[10px] tracking-wider select-none">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const canSort = header.column.getCanSort();
                                    const sorted = header.column.getIsSorted();
                                    const isSelectCol = header.id === '_select';
                                    const metaAlign = header.column.columnDef.meta?.align === 'right' ? 'text-right' : '';
                                    return (
                                        <th
                                            key={header.id}
                                            onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                                            className={`${isSelectCol ? 'w-11 px-3' : 'px-4'} py-3 whitespace-nowrap ${metaAlign} ${
                                                canSort ? 'cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-700/70 transition-colors' : ''
                                            }`}
                                        >
                                            <div className={`flex items-center gap-1.5 ${metaAlign ? 'justify-end' : ''} ${isSelectCol ? 'justify-center' : ''}`}>
                                                <span>
                                                    {header.isPlaceholder
                                                        ? null
                                                        : flexRender(header.column.columnDef.header, header.getContext())}
                                                </span>
                                                {canSort ? (
                                                    sorted === 'asc' ? (
                                                        <ArrowUp className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                                    ) : sorted === 'desc' ? (
                                                        <ArrowDown className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                                                    ) : (
                                                        <ArrowUpDown className="w-3 h-3 text-slate-300 dark:text-slate-500" />
                                                    )
                                                ) : null}
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {loading
                            ? Array.from({ length: renderedSkeletonRows }).map((_, rowIdx) => (
                                  <tr key={`skeleton-${rowIdx}`} className="animate-pulse">
                                      {table.getVisibleLeafColumns().map((column, colIdx) => {
                                          const isSelectCol = column.id === '_select';
                                          const widths = ['w-28', 'w-36', 'w-20', 'w-24', 'w-32'];
                                          return (
                                              <td key={`sk-${rowIdx}-${column.id}`} className={`${isSelectCol ? 'w-11 px-3' : 'px-4'} py-3.5`}>
                                                  {isSelectCol ? (
                                                      <div className="w-4 h-4 mx-auto rounded-sm bg-slate-200/80 dark:bg-slate-700" />
                                                  ) : (
                                                      <div className={`h-3.5 rounded-sm bg-slate-200/80 dark:bg-slate-700 ${widths[(rowIdx + colIdx) % widths.length]}`} />
                                                  )}
                                              </td>
                                          );
                                      })}
                                  </tr>
                              ))
                            : table.getRowModel().rows.map((row) => (
                                  <tr
                                      key={row.id}
                                      className={`transition-colors ${
                                          row.getIsSelected()
                                              ? 'bg-emerald-50/40 dark:bg-emerald-950/45'
                                              : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
                                      }`}
                                  >
                                      {row.getVisibleCells().map((cell) => {
                                          const isSelectCol = cell.column.id === '_select';
                                          const metaAlign = cell.column.columnDef.meta?.align === 'right' ? 'text-right' : '';
                                          return (
                                              <td
                                                  key={cell.id}
                                                  className={`${isSelectCol ? 'w-11 px-3' : 'px-4'} py-3 ${metaAlign}`}
                                              >
                                                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                              </td>
                                          );
                                      })}
                                  </tr>
                              ))}
                    </tbody>
                </table>

                {!loading && totalItems === 0 ? (
                    <div className="p-8 text-center">
                        <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                            <Search className="w-5 h-5" />
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm">Tidak ada data ditemukan</h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                            Kriteria pencarian tidak cocok dengan rekaman data mana pun.
                        </p>
                        <Button
                            variant="secondary"
                            size="sm"
                            className="mt-3"
                            onClick={() => {
                                handleSearchReset();
                                onResetFilters?.();
                            }}
                        >
                            Reset Filter Pencarian
                        </Button>
                    </div>
                ) : null}
            </div>

            {/* Footer Pagination (Image 2 Style) */}
            {!loading && totalItems > 0 ? (
                <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <p>
                            Menampilkan <span className="font-semibold text-slate-800">{showingFrom} - {showingTo}</span> dari{' '}
                            <span className="font-semibold text-slate-800">{totalItems}</span> total entri
                            {(hasServerSearchHandler ? (localSearch || resolvedSearchProp) : globalFilter) ? <span className="text-slate-400 italic"> (terfilter)</span> : null}
                        </p>
                        <span className="text-slate-200 hidden sm:inline">|</span>
                        <Select
                            inlinePrefix="Baris:"
                            size="sm"
                            value={activePageSize}
                            onChange={(e) => {
                                const nextSize = clampPageSize(e.target.value);
                                if (serverSide) {
                                    resolvedOnPerPageChange?.(nextSize);
                                } else {
                                    table.setPageSize(nextSize);
                                }
                            }}
                            options={[
                                { value: 10, label: '10' },
                                { value: 25, label: '25' },
                                { value: 50, label: '50' },
                                { value: 100, label: '100' },
                                { value: 200, label: '200' },
                            ]}
                        />
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
                        <span className="mr-1 text-xs text-slate-500">
                            Halaman <span className="font-semibold text-slate-800">{currentPage}</span> dari{' '}
                            <span className="font-semibold text-slate-800">{pageCount}</span>
                        </span>

                        <button
                            type="button"
                            onClick={() => (serverSide ? resolvedOnPageChange?.(1) : table.setPageIndex(0))}
                            disabled={serverSide ? currentPage <= 1 : !table.getCanPreviousPage()}
                            aria-label="Halaman Pertama"
                            title="Halaman Pertama"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronsLeft className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={() => (serverSide ? resolvedOnPageChange?.(Math.max(1, currentPage - 1)) : table.previousPage())}
                            disabled={serverSide ? currentPage <= 1 : !table.getCanPreviousPage()}
                            aria-label="Sebelumnya"
                            title="Sebelumnya"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                        </button>

                        {pages.map((p, idx) =>
                            p === '...' ? (
                                <span key={`dots-${idx}`} className="px-1.5 text-slate-400 select-none">
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => (serverSide ? resolvedOnPageChange?.(p) : table.setPageIndex(p - 1))}
                                    className={`min-w-[28px] h-7 px-2 inline-flex items-center justify-center rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                                        currentPage === p
                                            ? 'bg-slate-900 text-white border border-slate-900 dark:bg-emerald-600 dark:border-emerald-600 font-semibold shadow-2xs'
                                            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                    }`}
                                >
                                    {p}
                                </button>
                            ),
                        )}

                        <button
                            type="button"
                            onClick={() => (serverSide ? resolvedOnPageChange?.(Math.min(pageCount, currentPage + 1)) : table.nextPage())}
                            disabled={serverSide ? currentPage >= pageCount : !table.getCanNextPage()}
                            aria-label="Selanjutnya"
                            title="Selanjutnya"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={() => (serverSide ? resolvedOnPageChange?.(pageCount) : table.setPageIndex(pageCount - 1))}
                            disabled={serverSide ? currentPage >= pageCount : !table.getCanNextPage()}
                            aria-label="Halaman Terakhir"
                            title="Halaman Terakhir"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronsRight className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
