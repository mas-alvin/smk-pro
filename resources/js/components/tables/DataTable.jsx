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
    Search,
    SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Badge, Button, Checkbox, Input, Select } from '../ui';
import { sanitizeCsvCell } from '../../utils/security';

export default function DataTable({
    title = null,
    subtitle = null,
    countLabel = 'Data',
    searchPlaceholder = 'Cari data...',
    data = [],
    columns = [],
    initialPageSize = 10,
    selectable = true,
    exportable = true,
    exportFilename = 'export-data.csv',
    filters = null,
    actions = null,
    onResetFilters = null,
}) {
    const [globalFilter, setGlobalFilter] = useState('');
    const [sorting, setSorting] = useState([]);
    const [columnVisibility, setColumnVisibility] = useState({});
    const [rowSelection, setRowSelection] = useState({});
    const [columnMenuOpen, setColumnMenuOpen] = useState(false);
    const [pagination, setPagination] = useState({
        pageIndex: 0,
        pageSize: initialPageSize,
    });
    const colMenuRef = useRef(null);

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
        if (!selectable) return columns;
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
        return [selectionColumn, ...columns];
    }, [columns, selectable]);

    const table = useLegacyTable({
        data,
        columns: enhancedColumns,
        state: {
            globalFilter,
            sorting,
            columnVisibility,
            rowSelection,
            pagination,
        },
        enableRowSelection: selectable,
        onGlobalFilterChange: (updater) => {
            setGlobalFilter(updater);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
        },
        onSortingChange: setSorting,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        onPaginationChange: setPagination,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    const filteredRows = table.getFilteredRowModel().rows;
    const totalItems = filteredRows.length;
    const selectedCount = table.getSelectedRowModel().rows.length;
    const pageCount = Math.max(1, table.getPageCount());
    const currentPage = pagination.pageIndex + 1;
    const showingFrom = totalItems === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
    const showingTo = Math.min(totalItems, (pagination.pageIndex + 1) * pagination.pageSize);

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

    const toggleableColumns = table
        .getAllLeafColumns()
        .filter((col) => col.id !== '_select' && col.getCanHide());

    return (
        <div className="bg-white rounded-sm border border-slate-200/90 shadow-2xs overflow-hidden">
            {/* Title + Count Badge + Action Row */}
            {(title || actions) ? (
                <div className="px-5 pt-4 pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            {title ? <h3 className="font-bold text-slate-900 text-sm md:text-base">{title}</h3> : null}
                            <Badge tone="emerald" className="rounded-sm px-2 py-0.5 text-[11px]">
                                {totalItems} {countLabel}
                            </Badge>
                        </div>
                        {subtitle ? <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p> : null}
                    </div>
                    {actions ? <div className="flex items-center gap-2 flex-wrap">{actions}</div> : null}
                </div>
            ) : null}

            {/* Filter & Toolbar Bar (Image 2 Style) */}
            <div className="px-5 py-3 border-y border-slate-100 bg-white flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        size="sm"
                        leftIcon={Search}
                        clearable
                        value={globalFilter ?? ''}
                        onChange={(e) => table.setGlobalFilter(e.target.value)}
                        onClear={() => table.setGlobalFilter('')}
                        placeholder={searchPlaceholder}
                        containerClassName="w-full sm:w-64"
                    />
                    {filters}
                </div>

                <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end">
                    <div className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-sm border border-slate-200 bg-slate-50/70 text-[11px] text-slate-600">
                        {selectedCount > 0 ? (
                            <span className="font-semibold text-emerald-700">{selectedCount} dipilih •</span>
                        ) : null}
                        <span className="font-semibold text-slate-800">
                            {totalItems} {countLabel}
                        </span>
                        <span className="text-slate-400">(dari {data.length} total)</span>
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
                            <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-sm border border-slate-200 shadow-lg p-2 z-30 space-y-1">
                                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                                    Tampilkan Kolom
                                </p>
                                <div className="max-h-56 overflow-y-auto pt-1 space-y-1">
                                    {toggleableColumns.map((column) => {
                                        const headerText =
                                            typeof column.columnDef.header === 'string'
                                                ? column.columnDef.header
                                                : column.id;
                                        return (
                                            <div key={column.id} className="px-2 py-1 rounded hover:bg-slate-50">
                                                <Checkbox
                                                    label={headerText}
                                                    checked={column.getIsVisible()}
                                                    onChange={column.getToggleVisibilityHandler()}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}
                    </div>

                    {exportable ? (
                        <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={Download}
                            onClick={handleExportCsv}
                            title="Unduh Data sebagai CSV"
                        >
                            <span className="hidden sm:inline">Export</span>
                        </Button>
                    ) : null}
                </div>
            </div>

            {/* Responsive Table Container */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase font-semibold text-[10px] tracking-wider select-none">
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
                                                canSort ? 'cursor-pointer hover:bg-slate-100/70 transition-colors' : ''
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
                                                        <ArrowUp className="w-3 h-3 text-emerald-700" />
                                                    ) : sorted === 'desc' ? (
                                                        <ArrowDown className="w-3 h-3 text-emerald-700" />
                                                    ) : (
                                                        <ArrowUpDown className="w-3 h-3 text-slate-300" />
                                                    )
                                                ) : null}
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {table.getRowModel().rows.map((row) => (
                            <tr
                                key={row.id}
                                className={`transition-colors ${
                                    row.getIsSelected() ? 'bg-emerald-50/40' : 'hover:bg-slate-50/70'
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

                {totalItems === 0 ? (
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
                                table.setGlobalFilter('');
                                onResetFilters?.();
                            }}
                        >
                            Reset Filter Pencarian
                        </Button>
                    </div>
                ) : null}
            </div>

            {/* Footer Pagination (Image 2 Style) */}
            {totalItems > 0 ? (
                <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <p>
                            Menampilkan <span className="font-semibold text-slate-800">{showingFrom} - {showingTo}</span> dari{' '}
                            <span className="font-semibold text-slate-800">{totalItems}</span> total entri
                            {globalFilter ? <span className="text-slate-400 italic"> (terfilter)</span> : null}
                        </p>
                        <span className="text-slate-200 hidden sm:inline">|</span>
                        <Select
                            inlinePrefix="Baris:"
                            size="sm"
                            value={pagination.pageSize}
                            onChange={(e) => table.setPageSize(Number(e.target.value))}
                            options={[
                                { value: 5, label: '5' },
                                { value: 10, label: '10' },
                                { value: 25, label: '25' },
                                { value: 50, label: '50' },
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
                            onClick={() => table.setPageIndex(0)}
                            disabled={!table.getCanPreviousPage()}
                            aria-label="Halaman Pertama"
                            title="Halaman Pertama"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronsLeft className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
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
                                    onClick={() => table.setPageIndex(p - 1)}
                                    className={`min-w-[28px] h-7 px-2 inline-flex items-center justify-center rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                                        currentPage === p
                                            ? 'bg-slate-900 text-white border border-slate-900 font-semibold shadow-2xs'
                                            : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                    }`}
                                >
                                    {p}
                                </button>
                            ),
                        )}

                        <button
                            type="button"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            aria-label="Selanjutnya"
                            title="Selanjutnya"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                            type="button"
                            onClick={() => table.setPageIndex(pageCount - 1)}
                            disabled={!table.getCanNextPage()}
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
