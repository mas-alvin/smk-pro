import Alpine from 'alpinejs';
import Chart from 'chart.js/auto';

window.Alpine = Alpine;
window.Chart = Chart;

// Global bar chart component logic
export function programBarChart() {
    return {
        chart: null,
        activeFilter: 'all',

        datasets: {
            all: {
                labels: [
                    "Tahfidz Al-Qur'an",
                    "Kitab Kuning Salaf",
                    "Rekayasa Perangkat Lunak",
                    "Teknik Jaringan & Komputer",
                    "Tata Busana & Kriya"
                ],
                putra: [48, 56, 64, 58, 18],
                putri: [42, 38, 46, 32, 52],
            },
            smk: {
                labels: [
                    "Rekayasa Perangkat Lunak",
                    "Teknik Jaringan & Komputer",
                    "Tata Busana & Kriya"
                ],
                putra: [64, 58, 18],
                putri: [46, 32, 52],
            },
            pondok: {
                labels: [
                    "Tahfidz Al-Qur'an",
                    "Kitab Kuning Salaf"
                ],
                putra: [48, 56],
                putri: [42, 38],
            }
        },

        init() {
            this.$nextTick(() => {
                this.renderChart();
            });
        },

        setFilter(filter) {
            this.activeFilter = filter;
            const data = this.datasets[filter];
            if (this.chart) {
                this.chart.data.labels = data.labels;
                this.chart.data.datasets[0].data = data.putra;
                this.chart.data.datasets[1].data = data.putri;
                this.chart.update();
            }
        },

        renderChart() {
            if (!this.$refs.chartCanvas) return;
            const ctx = this.$refs.chartCanvas.getContext('2d');
            const data = this.datasets[this.activeFilter];

            if (this.chart) {
                this.chart.destroy();
            }

            this.chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.labels,
                    datasets: [
                        {
                            label: 'Santri Putra (Laki-laki)',
                            data: data.putra,
                            backgroundColor: '#2563eb',
                            borderRadius: 4,
                            barPercentage: 0.65,
                            categoryPercentage: 0.7,
                        },
                        {
                            label: 'Santri Putri (Perempuan)',
                            data: data.putri,
                            backgroundColor: '#059669',
                            borderRadius: 4,
                            barPercentage: 0.65,
                            categoryPercentage: 0.7,
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: '#1e293b',
                            padding: 10,
                            titleFont: { size: 12, weight: '600' },
                            bodyFont: { size: 12 },
                            cornerRadius: 6,
                            callbacks: {
                                label: function(context) {
                                    return ` ${context.dataset.label}: ${context.parsed.y} Orang`;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            title: {
                                display: true,
                                text: 'Program Pendidikan & Kejuruan',
                                color: '#64748b',
                                font: { size: 11, weight: '500' },
                                padding: { top: 8 }
                            },
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#64748b',
                                font: { size: 10 }
                            }
                        },
                        y: {
                            min: 0,
                            max: 70,
                            ticks: {
                                stepSize: 10,
                                color: '#94a3b8',
                                font: { size: 10 }
                            },
                            title: {
                                display: true,
                                text: 'Jumlah Santri (Orang)',
                                color: '#64748b',
                                font: { size: 11, weight: '500' }
                            },
                            grid: {
                                color: '#f1f5f9'
                            }
                        }
                    }
                }
            });
        }
    };
}

// Global donut chart component logic
export function donutInteractiveChart() {
    return {
        chart: null,
        activeIdx: 0,
        centerValue: 86,
        centerLabel: 'SANTRI',
        selectedLabel: 'Santri Mukim',

        items: [
            { label: 'Santri Mukim', value: 86, color: '#00a86b', unit: 'SANTRI' },
            { label: 'Santri Non-Mukim', value: 22, color: '#2563eb', unit: 'SANTRI' },
            { label: 'Pendaftar PSB', value: 4, color: '#f59e0b', unit: 'BERKAS' },
            { label: 'Kamar Asrama', value: 10, color: '#8b5cf6', unit: 'KAMAR' },
            { label: 'Izin Santri', value: 2, color: '#06b6d4', unit: 'PENGAJUAN' }
        ],

        init() {
            this.$nextTick(() => {
                this.renderChart();
            });
        },

        selectItem(idx) {
            this.activeIdx = idx;
            const item = this.items[idx];
            this.selectedLabel = item.label;
            this.centerValue = item.value;
            this.centerLabel = item.unit;
        },

        renderChart() {
            if (!this.$refs.donutCanvas) return;
            const ctx = this.$refs.donutCanvas.getContext('2d');
            const self = this;

            if (this.chart) {
                this.chart.destroy();
            }

            this.chart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: this.items.map(i => i.label),
                    datasets: [{
                        data: this.items.map(i => i.value),
                        backgroundColor: this.items.map(i => i.color),
                        borderWidth: 2,
                        borderColor: '#ffffff',
                        hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '72%',
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: '#1e293b',
                            padding: 10,
                            titleFont: { size: 12, weight: '600' },
                            bodyFont: { size: 12 },
                            cornerRadius: 6,
                            callbacks: {
                                label: function(context) {
                                    const val = context.raw;
                                    const label = context.label;
                                    return ` ${label}: ${val}`;
                                }
                            }
                        }
                    },
                    onHover: (event, chartElement) => {
                        if (chartElement.length > 0) {
                            const idx = chartElement[0].index;
                            self.selectItem(idx);
                        }
                    }
                }
            });
        }
    };
}

// Global dashboard shell state
export function dashboard() {
    const isTabletViewport = () => window.innerWidth >= 1024 && window.innerWidth < 1280;
    const savedState = localStorage.getItem('sidebar_collapsed');
    const initialCollapsed = savedState !== null ? savedState === 'true' : isTabletViewport();

    return {
        mobileSidebarOpen: false,
        sidebarCollapsed: initialCollapsed,
        searchQuery: '',
        searchOpen: false,

        toggleSidebar() {
            this.sidebarCollapsed = !this.sidebarCollapsed;
            localStorage.setItem('sidebar_collapsed', this.sidebarCollapsed ? 'true' : 'false');
            document.documentElement.classList.toggle('sidebar-is-collapsed', this.sidebarCollapsed);
        },

        toggleMobileSidebar() {
            this.mobileSidebarOpen = !this.mobileSidebarOpen;
        },

        init() {
            document.documentElement.classList.toggle('sidebar-is-collapsed', this.sidebarCollapsed);

            this.$watch('sidebarCollapsed', (val) => {
                localStorage.setItem('sidebar_collapsed', val ? 'true' : 'false');
                document.documentElement.classList.toggle('sidebar-is-collapsed', val);
            });

            window.addEventListener('resize', () => {
                if (localStorage.getItem('sidebar_collapsed') === null) {
                    this.sidebarCollapsed = isTabletViewport();
                }
            });

            window.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                    e.preventDefault();
                    this.searchOpen = true;
                    this.$nextTick(() => {
                        const input = document.getElementById('search-input-modal');
                        if (input) input.focus();
                    });
                }
                if (e.key === 'Escape') {
                    this.searchOpen = false;
                }
            });
        }
    };
}

// Global Reusable Interactive DataTable Engine
export function dataTable(config = {}) {
    return {
        items: config.items || [],
        searchQuery: '',
        perPage: config.perPage || 5,
        currentPage: 1,
        sortColumn: config.defaultSort || '',
        sortDirection: config.defaultDirection || 'asc',
        selected: [],
        selectAll: false,
        filters: config.filters || {},

        init() {
            this.$watch('searchQuery', () => { this.currentPage = 1; });
            this.$watch('perPage', () => { this.currentPage = 1; });
        },

        get filteredItems() {
            let data = Array.isArray(this.items) ? [...this.items] : [];

            // Apply custom filters
            if (this.filters) {
                for (const [key, value] of Object.entries(this.filters)) {
                    if (value && value !== 'all') {
                        data = data.filter(item => {
                            if (item[key] === undefined || item[key] === null) return false;
                            return String(item[key]).toLowerCase() === String(value).toLowerCase();
                        });
                    }
                }
            }

            // Apply global search across all item properties
            if (this.searchQuery && this.searchQuery.trim() !== '') {
                const q = this.searchQuery.toLowerCase().trim();
                data = data.filter(item => {
                    return Object.entries(item).some(([k, val]) => {
                        if (val === null || val === undefined) return false;
                        return String(val).toLowerCase().includes(q);
                    });
                });
            }

            // Apply column sorting
            if (this.sortColumn) {
                data.sort((a, b) => {
                    let aVal = a[this.sortColumn] ?? '';
                    let bVal = b[this.sortColumn] ?? '';
                    if (typeof aVal === 'string') aVal = aVal.toLowerCase();
                    if (typeof bVal === 'string') bVal = bVal.toLowerCase();

                    if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
                    if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
                    return 0;
                });
            }

            return data;
        },

        get totalItems() {
            return this.filteredItems.length;
        },

        get totalPages() {
            return Math.max(1, Math.ceil(this.totalItems / this.perPage));
        },

        get paginatedItems() {
            const start = (this.currentPage - 1) * this.perPage;
            return this.filteredItems.slice(start, start + this.perPage);
        },

        get showingFrom() {
            if (this.totalItems === 0) return 0;
            return (this.currentPage - 1) * this.perPage + 1;
        },

        get showingTo() {
            return Math.min(this.currentPage * this.perPage, this.totalItems);
        },

        get pages() {
            const current = this.currentPage;
            const total = this.totalPages;
            if (total <= 7) {
                return Array.from({ length: total }, (_, i) => i + 1);
            }
            if (current <= 4) {
                return [1, 2, 3, 4, 5, '...', total];
            }
            if (current >= total - 3) {
                return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
            }
            return [1, '...', current - 1, current, current + 1, '...', total];
        },

        sortBy(column) {
            if (this.sortColumn === column) {
                this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                this.sortColumn = column;
                this.sortDirection = 'asc';
            }
        },

        setPage(page) {
            if (typeof page === 'number' && page >= 1 && page <= this.totalPages) {
                this.currentPage = page;
            }
        },

        prevPage() {
            if (this.currentPage > 1) {
                this.currentPage--;
            }
        },

        nextPage() {
            if (this.currentPage < this.totalPages) {
                this.currentPage++;
            }
        },

        toggleSelectAll() {
            if (this.selectAll) {
                this.selected = this.paginatedItems.map(item => item.id || item.nis || item.uid || item.nip);
            } else {
                this.selected = [];
            }
        },

        exportCsv(filename = 'export-data.csv') {
            if (!this.filteredItems.length) return;
            const headers = Object.keys(this.filteredItems[0]).filter(k => typeof this.filteredItems[0][k] !== 'object');
            const csvRows = [];
            csvRows.push(headers.join(','));
            for (const row of this.filteredItems) {
                const values = headers.map(header => {
                    const val = String(row[header] ?? '').replace(/"/g, '""');
                    return `"${val}"`;
                });
                csvRows.push(values.join(','));
            }
            const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.setAttribute('hidden', '');
            a.setAttribute('href', url);
            a.setAttribute('download', filename);
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    };
}

// Expose directly on window for seamless Alpine inline binding
window.dashboard = dashboard;
window.dataTable = dataTable;
window.programBarChart = programBarChart;
window.donutInteractiveChart = donutInteractiveChart;
window.showToast = function (message) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'pointer-events-auto flex items-center gap-2.5 bg-slate-900 text-white text-xs font-medium px-3.5 py-2.5 rounded-lg shadow-lg border border-slate-700/80 transition-opacity duration-200';
    toast.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span><span>${String(message).replace(/</g, '&lt;')}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 220);
    }, 2800);
};

// Register Alpine components
Alpine.data('dashboard', dashboard);
Alpine.data('dataTable', dataTable);
Alpine.data('programBarChart', programBarChart);
Alpine.data('donutInteractiveChart', donutInteractiveChart);

Alpine.start();

function escapeHtml(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * Shared search, multi-filter, and pagination handler for static HTML tables.
 */
function initStaticTableControllers() {
    document.querySelectorAll('[data-static-table]').forEach((root) => {
        const tbody = root.querySelector('tbody');
        const searchInput = root.querySelector('[data-static-search]');
        const filters = Array.from(root.querySelectorAll('select[data-static-filter]'));
        const summaryEl = root.querySelector('[data-static-summary]');
        const prevBtn = root.querySelector('[data-static-prev]');
        const nextBtn = root.querySelector('[data-static-next]');
        const perPage = parseInt(root.getAttribute('data-per-page') || '5', 10) || 5;
        let currentPage = 1;

        const apply = () => {
            if (!tbody) return;
            const rows = Array.from(tbody.querySelectorAll('tr[data-static-row]'));
            const q = String(searchInput?.value || '').trim().toLowerCase();

            const matched = rows.filter((tr) => {
                for (const sel of filters) {
                    const key = sel.getAttribute('data-static-filter');
                    const val = sel.value;
                    if (val && val !== 'all') {
                        const rowVal = (tr.getAttribute(`data-${key}`) || '').toLowerCase();
                        if (!rowVal.includes(val.toLowerCase())) return false;
                    }
                }
                if (q !== '' && !tr.textContent.toLowerCase().includes(q)) return false;
                return true;
            });

            const total = matched.length;
            const totalPages = Math.max(1, Math.ceil(total / perPage));
            if (currentPage > totalPages) currentPage = totalPages;
            const startIdx = (currentPage - 1) * perPage;

            rows.forEach((tr) => tr.classList.add('hidden'));
            matched.slice(startIdx, startIdx + perPage).forEach((tr) => tr.classList.remove('hidden'));

            if (summaryEl) {
                summaryEl.textContent = total === 0
                    ? 'Tidak ada data yang sesuai filter (0 total entri).'
                    : `Menampilkan ${startIdx + 1} sampai ${Math.min(startIdx + perPage, total)} dari ${total} total entri (Hal ${currentPage}/${totalPages})`;
            }
            if (prevBtn) prevBtn.disabled = currentPage <= 1;
            if (nextBtn) nextBtn.disabled = currentPage >= totalPages;
        };

        searchInput?.addEventListener('input', () => { currentPage = 1; apply(); });
        filters.forEach((sel) => sel.addEventListener('change', () => { currentPage = 1; apply(); }));
        prevBtn?.addEventListener('click', () => { if (currentPage > 1) { currentPage--; apply(); } });
        nextBtn?.addEventListener('click', () => { currentPage++; apply(); });
        root.addEventListener('static-table:refresh', () => { currentPage = 1; apply(); });

        apply();
    });
}

function bumpStatCard(root, selector, delta = 1) {
    const el = (root || document).querySelector(`[data-kpi-${selector}]`);
    if (!el) return;
    const n = parseInt(String(el.textContent || '0').replace(/\D/g, ''), 10) || 0;
    el.textContent = String(Math.max(0, n + delta));
}

function initKalenderAkademikForm() {
    const form = document.querySelector('[data-kalender-form]');
    const tableRoot = document.getElementById('kalender-static-table');
    if (!form || !tableRoot) return;
    const tbody = tableRoot.querySelector('tbody');

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = form.querySelector('[name="title"]')?.value.trim() || 'Agenda Baru';
        const category = form.querySelector('[name="category"]')?.value || 'PKL';
        const startDate = form.querySelector('[name="start_date"]')?.value || '';
        const endDate = form.querySelector('[name="end_date"]')?.value || startDate;
        const scopeType = form.querySelector('[name="scope_type"]')?.value || 'ALL';
        const impact = form.querySelector('[name="impact"]')?.value || 'Bebas Tap Gerbang';

        let targetLabel = 'Semua Kelas & Jurusan';
        if (scopeType === 'JURUSAN') {
            const majors = Array.from(form.querySelectorAll('input[name="majors[]"]:checked')).map((el) => el.value);
            targetLabel = majors.length ? `Jurusan: ${majors.join(', ')}` : 'Jurusan Tertentu';
        } else if (scopeType === 'TINGKAT') {
            const grade = form.querySelector('[name="grade_level"]')?.value || 'Kelas XII';
            targetLabel = `Seluruh ${grade}`;
        } else if (scopeType === 'ROMBEL') {
            const rombels = Array.from(form.querySelectorAll('input[name="rombels[]"]:checked')).map((el) => el.value);
            targetLabel = rombels.length ? `Rombel: ${rombels.join(', ')}` : 'Rombel Pilihan';
        }

        const badgeMap = {
            PKL: { text: 'PKL / Magang', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            EXAM: { text: 'Ujian / Asesmen', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
            HOLIDAY: { text: 'Libur Sekolah', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
            EVENT: { text: 'Kegiatan Sekolah', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
        };
        const badge = badgeMap[category] || badgeMap.EVENT;
        const rangeText = startDate === endDate ? startDate : `${startDate} s.d. ${endDate}`;

        const tr = document.createElement('tr');
        tr.setAttribute('data-static-row', '');
        tr.setAttribute('data-category', category);
        tr.setAttribute('data-scope', scopeType);
        tr.className = 'hover:bg-slate-50/70 bg-emerald-50/30 transition-colors';
        tr.innerHTML = `
            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">${escapeHtml(title)}</div><div class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(impact)}</div></td>
            <td class="px-5 py-3.5 font-mono text-slate-700 text-[11px] whitespace-nowrap">${escapeHtml(rangeText)}</td>
            <td class="px-5 py-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">${escapeHtml(targetLabel)}</span></td>
            <td class="px-5 py-3.5"><span class="px-2.5 py-0.5 rounded text-[11px] font-semibold border ${badge.cls}">${escapeHtml(badge.text)}</span></td>
            <td class="px-5 py-3.5 text-right"><button type="button" data-remove-row class="text-rose-600 hover:text-rose-800 font-semibold text-xs cursor-pointer">Hapus</button></td>
        `;
        tbody?.prepend(tr);
        bumpStatCard(document, 'kal-total', 1);
        if (category === 'PKL') bumpStatCard(document, 'kal-pkl', 1);
        tableRoot.dispatchEvent(new Event('static-table:refresh'));
        window.showToast(`Agenda "${title}" berhasil ditambahkan ke kalender akademik.`);
        form.reset();
        window.dispatchEvent(new CustomEvent('close-kalender-modal'));
    });

    tableRoot.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-remove-row]');
        if (!btn) return;
        btn.closest('tr')?.remove();
        tableRoot.dispatchEvent(new Event('static-table:refresh'));
        window.showToast('Agenda kalender dihapus.');
    });
}

function initPresensiOtomatis() {
    const root = document.getElementById('otomatis-static-table');
    const form = document.querySelector('[data-otomatis-form]');
    if (!root) return;
    const tbody = root.querySelector('tbody');

    root.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('[data-toggle-auto-status]');
        if (toggleBtn) {
            const active = toggleBtn.getAttribute('data-active') === '1';
            const next = !active;
            toggleBtn.setAttribute('data-active', next ? '1' : '0');
            toggleBtn.textContent = next ? 'Aktif' : 'Nonaktif';
            toggleBtn.className = next
                ? 'px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer'
                : 'px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-slate-100 text-slate-600 border-slate-200 cursor-pointer';
            window.showToast(`Aturan presensi otomatis diubah menjadi ${next ? 'Aktif' : 'Nonaktif'}.`);
        }
    });

    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const student = form.querySelector('[name="student_name"]')?.value.trim() || 'Siswa Terpilih';
        const activity = form.querySelector('[name="activity"]')?.value || 'Piket Dapur Pesantren';
        const days = Array.from(form.querySelectorAll('input[name="days[]"]:checked')).map((el) => el.value);
        const startDate = form.querySelector('[name="start_date"]')?.value || '';
        const endDate = form.querySelector('[name="end_date"]')?.value || '';
        const statusEffect = form.querySelector('[name="status_effect"]')?.value || 'Hadir Otomatis (Bebas Telat)';

        if (!days.length) {
            window.showToast('Pilih minimal satu hari berlaku terlebih dahulu.');
            return;
        }

        const isForever = !startDate && !endDate;
        const periodHtml = isForever
            ? '<span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Terus-Menerus (Tanpa Batas)</span>'
            : `<span class="font-mono text-[11px] text-slate-700">${escapeHtml(startDate || 'Sekarang')} s.d. ${escapeHtml(endDate || 'Seterusnya')}</span>`;

        const tr = document.createElement('tr');
        tr.setAttribute('data-static-row', '');
        tr.setAttribute('data-period', isForever ? 'FOREVER' : 'RANGE');
        tr.setAttribute('data-days', days.join(','));
        tr.className = 'hover:bg-slate-50/70 bg-emerald-50/30 transition-colors';
        tr.innerHTML = `
            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">${escapeHtml(student)}</div><div class="text-[11px] text-slate-400">Terjadwal Khusus</div></td>
            <td class="px-5 py-3.5 text-slate-700 font-medium">${escapeHtml(activity)}</td>
            <td class="px-5 py-3.5"><div class="flex flex-wrap gap-1">${days.map((d) => `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">${escapeHtml(d)}</span>`).join('')}</div></td>
            <td class="px-5 py-3.5">${periodHtml}</td>
            <td class="px-5 py-3.5 text-[11px] text-emerald-700 font-semibold">${escapeHtml(statusEffect)}</td>
            <td class="px-5 py-3.5 text-right"><button type="button" data-toggle-auto-status data-active="1" class="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 cursor-pointer">Aktif</button></td>
        `;
        tbody?.prepend(tr);
        bumpStatCard(document, 'auto-rules', 1);
        if (isForever) bumpStatCard(document, 'auto-forever', 1);
        root.dispatchEvent(new Event('static-table:refresh'));
        window.showToast(`Aturan presensi otomatis untuk ${student} disimpan.`);
        form.reset();
        window.dispatchEvent(new CustomEvent('close-otomatis-modal'));
    });
}

function initJadwalPresensi() {
    const root = document.getElementById('jadwal-presensi-root');
    if (!root) return;

    const minIn = root.querySelector('[data-rule-min-in]');
    const onTimeIn = root.querySelector('[data-rule-ontime-in]');
    const maxIn = root.querySelector('[data-rule-max-in]');
    const minOut = root.querySelector('[data-rule-min-out]');
    const maxOut = root.querySelector('[data-rule-max-out]');
    const simTime = root.querySelector('[data-sim-time]');
    const simDir = root.querySelector('[data-sim-dir]');
    const simResult = root.querySelector('[data-sim-result]');

    const evaluateTime = () => {
        if (!simTime || !simDir || !simResult) return;
        const t = simTime.value || '07:15';
        const dir = simDir.value || 'CHECK_IN';
        const vMinIn = minIn?.value || '06:30';
        const vOnTime = onTimeIn?.value || '07:00';
        const vMaxIn = maxIn?.value || '07:30';
        const vMinOut = minOut?.value || '15:00';
        const vMaxOut = maxOut?.value || '17:30';

        let cls = 'bg-emerald-50 border-emerald-200 text-emerald-800';
        let title = '';
        let desc = '';

        if (dir === 'CHECK_IN') {
            if (t < vMinIn) {
                cls = 'bg-rose-50 border-rose-200 text-rose-800';
                title = `DITOLAK READER (${t} WIB)`;
                desc = `Sebelum jam minimal check-in (${vMinIn} WIB), siswa belum diperbolehkan melakukan tap masuk.`;
            } else if (t <= vOnTime) {
                cls = 'bg-emerald-50 border-emerald-200 text-emerald-800';
                title = `HADIR TEPAT WAKTU (${t} WIB)`;
                desc = `Tap berada dalam jendela masuk normal (${vMinIn} – ${vOnTime} WIB).`;
            } else if (t <= vMaxIn) {
                cls = 'bg-amber-50 border-amber-200 text-amber-800';
                title = `DITERIMA DENGAN STATUS TERLAMBAT (${t} WIB)`;
                desc = `Melewati jam masuk (${vOnTime}) namun masih dalam batas maksimal check-in (${vMaxIn} WIB) — status tercatat TERLAMBAT.`;
            } else {
                cls = 'bg-rose-50 border-rose-200 text-rose-800';
                title = `MELEWATI BATAS CHECK-IN (${t} WIB)`;
                desc = `Sudah lewat batas maksimal check-in (${vMaxIn} WIB). Tercatat TERLAMBAT BERAT / perlu verifikasi piket.`;
            }
        } else {
            if (t < vMinOut) {
                cls = 'bg-amber-50 border-amber-200 text-amber-800';
                title = `PULANG TERLALU AWAL (${t} WIB)`;
                desc = `Sebelum jam minimal check-out (${vMinOut} WIB). Wajib memiliki surat izin pulang cepat.`;
            } else if (t <= vMaxOut) {
                cls = 'bg-blue-50 border-blue-200 text-blue-800';
                title = `CHECK-OUT VALID (${t} WIB)`;
                desc = `Berada dalam rentang pulang (${vMinOut} – ${vMaxOut} WIB).`;
            } else {
                cls = 'bg-rose-50 border-rose-200 text-rose-800';
                title = `MELEWATI BATAS MAKSIMAL CHECK-OUT (${t} WIB)`;
                desc = `Melewati batas akhir check-out (${vMaxOut} WIB). Gerbang telah terkunci / tercatat melewati jam pulang.`;
            }
        }

        simResult.className = `rounded-lg border p-3.5 text-xs transition-colors ${cls}`;
        simResult.innerHTML = `<p class="font-bold">${escapeHtml(title)}</p><p class="mt-1 opacity-90">${escapeHtml(desc)}</p>`;
    };

    [minIn, onTimeIn, maxIn, minOut, maxOut, simTime, simDir].forEach((el) => {
        el?.addEventListener('change', evaluateTime);
        el?.addEventListener('input', evaluateTime);
    });

    root.querySelectorAll('[data-sim-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (simDir) simDir.value = btn.getAttribute('data-dir') || 'CHECK_IN';
            if (simTime) simTime.value = btn.getAttribute('data-time') || '07:00';
            evaluateTime();
        });
    });

    evaluateTime();
}

function initPrestasiPoin() {
    const root = document.getElementById('prestasi-static-table');
    const achievementForm = document.querySelector('[data-prestasi-form]');
    const violationForm = document.querySelector('[data-pelanggaran-form]');
    if (!root) return;
    const tbody = root.querySelector('tbody');

    const appendCaseRow = ({ student, className, type, title, points, handler }) => {
        if (!tbody) return;
        const isPos = type === 'PRESTASI';
        const tr = document.createElement('tr');
        tr.setAttribute('data-static-row', '');
        tr.setAttribute('data-kind', type);
        tr.setAttribute('data-class', className);
        tr.className = 'hover:bg-slate-50/70 bg-emerald-50/30 transition-colors';
        tr.innerHTML = `
            <td class="px-5 py-3.5"><div class="font-semibold text-slate-900">${escapeHtml(student)}</div><div class="text-[11px] text-slate-400">${escapeHtml(className)}</div></td>
            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold border ${isPos ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}">${isPos ? 'PRESTASI' : 'PELANGGARAN'}</span></td>
            <td class="px-5 py-3.5 text-slate-800 font-medium">${escapeHtml(title)}</td>
            <td class="px-5 py-3.5 font-mono font-bold ${isPos ? 'text-emerald-700' : 'text-rose-600'}">${isPos ? '+' : '-'}${escapeHtml(points)} Poin</td>
            <td class="px-5 py-3.5 text-[11px] text-slate-600">${escapeHtml(handler)}</td>
            <td class="px-5 py-3.5 text-[11px] text-slate-500">Hari ini</td>
        `;
        tbody.prepend(tr);
        bumpStatCard(document, isPos ? 'poin-prestasi' : 'poin-pelanggaran', 1);
        root.dispatchEvent(new Event('static-table:refresh'));
    };

    achievementForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const student = achievementForm.querySelector('[name="student_name"]')?.value.trim() || 'Muhammad Zaky';
        const className = achievementForm.querySelector('[name="class_name"]')?.value || 'XII RPL 1';
        const title = achievementForm.querySelector('[name="title"]')?.value.trim() || 'Juara Lomba';
        const points = achievementForm.querySelector('[name="points"]')?.value || '25';
        const handler = achievementForm.querySelector('[name="handler"]')?.value.trim() || 'Waka Kesiswaan';
        appendCaseRow({ student, className, type: 'PRESTASI', title, points, handler });
        window.showToast(`Prestasi (+${points} poin) untuk ${student} tercatat.`);
        achievementForm.reset();
        window.dispatchEvent(new CustomEvent('close-prestasi-modals'));
    });

    violationForm?.addEventListener('submit', (e) => {
        e.preventDefault();
        const student = violationForm.querySelector('[name="student_name"]')?.value.trim() || 'Faris Dimas';
        const className = violationForm.querySelector('[name="class_name"]')?.value || 'XI TKJ 1';
        const title = violationForm.querySelector('[name="title"]')?.value.trim() || 'Pelanggaran Tata Tertib';
        const points = violationForm.querySelector('[name="points"]')?.value || '15';
        const handler = violationForm.querySelector('[name="handler"]')?.value.trim() || 'Guru BK & Takzir';
        appendCaseRow({ student, className, type: 'PELANGGARAN', title, points, handler });
        window.showToast(`Pelanggaran (-${points} poin) untuk ${student} tercatat.`);
        violationForm.reset();
        window.dispatchEvent(new CustomEvent('close-prestasi-modals'));
    });
}

function initUnifiedMapelMeeting() {
    const root = document.getElementById('subject-attendance-root');
    if (!root) return;
    const syncBtn = root.querySelector('[data-sync-gate-btn]');
    const syncTimestamp = root.querySelector('[data-sync-timestamp]');
    const rows = Array.from(root.querySelectorAll('tbody tr[data-static-row]'));

    const recount = () => {
        let present = 0; let late = 0; let excused = 0; let absent = 0;
        rows.forEach((tr) => {
            const st = tr.querySelector('[data-mapel-status]')?.value || tr.getAttribute('data-status') || 'ABSENT';
            tr.setAttribute('data-status', st);
            if (st === 'PRESENT') present++;
            else if (st === 'LATE') late++;
            else if (st === 'SICK' || st === 'LEAVE') excused++;
            else absent++;
        });
        const setKpi = (key, val) => {
            const el = root.querySelector(`[data-kpi-${key}]`);
            if (el) el.textContent = String(val);
        };
        setKpi('present', present);
        setKpi('late', late);
        setKpi('excused', excused);
        setKpi('absent', absent);
    };

    root.addEventListener('change', (e) => {
        if (e.target.matches('[data-mapel-status]')) recount();
    });

    syncBtn?.addEventListener('click', () => {
        let syncedCount = 0;
        rows.forEach((tr) => {
            const gateState = tr.getAttribute('data-gate-status');
            const select = tr.querySelector('[data-mapel-status]');
            const noteInput = tr.querySelector('[data-mapel-note]');
            if (select && gateState) {
                select.value = gateState;
                if (noteInput && gateState === 'ABSENT' && !noteInput.value) {
                    noteInput.value = 'Belum ada tap gerbang (Otomatis Alpa)';
                }
                syncedCount++;
            }
        });
        recount();
        if (syncTimestamp) syncTimestamp.textContent = `Sinkron gerbang: ${new Date().toTimeString().slice(0, 8)} WIB`;
        window.showToast(`Berhasil menarik ${syncedCount} status kehadiran siswa dari tap gerbang.`);
    });

    recount();
}

function initUnifiedRfidGateKiosk() {
    const root = document.getElementById('rfid-gate-kiosk');
    if (!root) return;

    const clockEl = root.querySelector('[data-kiosk-clock]');
    const dateEl = root.querySelector('[data-kiosk-date]');
    const terminalSel = root.querySelector('[data-kiosk-terminal]');
    const dirSel = root.querySelector('[data-kiosk-direction]');
    const simTimeSel = root.querySelector('[data-kiosk-sim-time]');
    const form = root.querySelector('[data-kiosk-form]');
    const uidInput = root.querySelector('[data-kiosk-uid-input]');
    const fullscreenBtn = root.querySelector('[data-kiosk-fullscreen-btn]');
    const bannerEl = root.querySelector('[data-result-banner]');
    const headlineEl = root.querySelector('[data-result-headline]');
    const subheadlineEl = root.querySelector('[data-result-subheadline]');
    const dirPillEl = root.querySelector('[data-result-direction-pill]');
    const avatarEl = root.querySelector('[data-result-avatar]');
    const nameEl = root.querySelector('[data-result-name]');
    const metaEl = root.querySelector('[data-result-meta]');
    const uidEl = root.querySelector('[data-result-uid]');
    const timeEl = root.querySelector('[data-result-time]');
    const gateEl = root.querySelector('[data-result-gate]');
    const notifEl = root.querySelector('[data-result-notif]');
    const logTable = document.getElementById('rfid-presensi-log');
    const tbody = logTable?.querySelector('tbody');

    const updateClock = () => {
        const now = new Date();
        if (clockEl) clockEl.textContent = now.toTimeString().slice(0, 8);
        if (dateEl) dateEl.textContent = `${now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} • WIB`;
    };
    updateClock();
    setInterval(updateClock, 1000);

    const directory = new Map();
    root.querySelectorAll('[data-sample-tap]').forEach((btn) => {
        const uid = (btn.getAttribute('data-uid') || '').toUpperCase();
        directory.set(uid, {
            uid,
            name: btn.getAttribute('data-name') || '',
            number: btn.getAttribute('data-number') || '',
            type: btn.getAttribute('data-type') || 'SISWA',
            unit: btn.getAttribute('data-unit') || '',
            status: btn.getAttribute('data-status') || 'ON_TIME',
            statusLabel: btn.getAttribute('data-status-label') || 'Hadir Tepat Waktu',
            notif: btn.getAttribute('data-notif') || '',
        });
    });

    const lastTaps = new Map();
    const processTap = (rec) => {
        const term = terminalSel?.value || 'GATE-PUTRA-01';
        const dir = dirSel?.value === 'CHECK_OUT' ? 'CHECK_OUT' : 'CHECK_IN';
        const simTime = simTimeSel?.value || '';
        const tapClock = simTime ? `${simTime}:00 WIB` : `${new Date().toTimeString().slice(0, 8)} WIB`;

        let st = rec.status;
        let label = rec.statusLabel;
        let notif = rec.notif;

        // Check jadwal presensi minimal (06:30), normal (07:00), telat maks (07:30) when simulating time
        if (simTime && dir === 'CHECK_IN' && st !== 'BLOCKED' && st !== 'UNKNOWN') {
            if (simTime < '06:30') {
                st = 'REJECTED';
                label = 'Ditolak: Sebelum 06:30 WIB (Belum Buka)';
                notif = 'Jam minimal check-in adalah 06:30 WIB';
            } else if (simTime <= '07:00') {
                st = 'ON_TIME';
                label = 'Hadir Tepat Waktu';
                notif = rec.type === 'SISWA' ? 'WA & App Wali Terkirim + Siap Mapel' : 'Penugasan Guru Aktif';
            } else if (simTime <= '07:30') {
                st = 'LATE';
                label = 'Terlambat (Dalam Batas 07:30)';
                notif = 'Status otomatis TERLAMBAT • Notif ke Wali';
            } else {
                st = 'LATE';
                label = 'Terlambat Melewati 07:30 WIB';
                notif = 'Perlu verifikasi piket • Notif ke Wali';
            }
        }

        const key = `${term}:${rec.uid}`;
        const prev = lastTaps.get(key) || 0;
        const nowMs = Date.now();
        if (!rec.isManual && st !== 'BLOCKED' && st !== 'UNKNOWN' && st !== 'REJECTED' && nowMs - prev < 15000) {
            st = 'REJECTED';
            label = 'Ditolak: Debounce 15s (Duplikat)';
            notif = 'Tap ganda < 15 detik diabaikan sistem';
        } else {
            lastTaps.set(key, nowMs);
            if (st === 'BLOCKED' || st === 'UNKNOWN') st = 'REJECTED';
            else if (dir === 'CHECK_OUT' && !simTime) {
                st = 'CHECK_OUT';
                label = 'Pulang / Check-Out Tercatat';
                notif = rec.type === 'SISWA' ? 'Notif Pulang Terkirim ke Wali' : 'Tap Keluar Pegawai Tercatat';
            }
        }

        const bgMap = {
            ON_TIME: ['bg-emerald-600', 'PRESENSI GERBANG DITERIMA', 'bg-emerald-100 text-emerald-700'],
            LATE: ['bg-amber-500', 'PRESENSI TERLAMBAT TERCATAT', 'bg-amber-100 text-amber-800'],
            CHECK_OUT: ['bg-blue-600', 'PRESENSI PULANG TERCATAT', 'bg-blue-100 text-blue-700'],
            REJECTED: ['bg-rose-600', 'TAP KARTU DITOLAK READER', 'bg-rose-100 text-rose-700'],
        };
        const [bannerBg, headTxt, avCls] = bgMap[st] || bgMap.ON_TIME;

        if (bannerEl) bannerEl.className = `p-4 sm:p-5 ${bannerBg} text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors`;
        if (headlineEl) headlineEl.textContent = headTxt;
        if (subheadlineEl) subheadlineEl.textContent = label;
        if (dirPillEl) dirPillEl.textContent = st === 'REJECTED' ? 'REJECTED' : dir;
        if (avatarEl) {
            avatarEl.className = `w-16 h-16 rounded-2xl ${avCls} flex items-center justify-center font-bold text-xl shrink-0`;
            avatarEl.textContent = rec.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'RF';
        }
        if (nameEl) nameEl.textContent = rec.name;
        if (metaEl) metaEl.textContent = `${rec.number} • ${rec.unit}`;
        if (uidEl) uidEl.textContent = rec.uid;
        if (timeEl) timeEl.textContent = tapClock;
        if (gateEl) gateEl.textContent = term;
        if (notifEl) notifEl.textContent = notif;

        if (st === 'REJECTED') bumpStatCard(root, 'gate-alerts', 1);
        else {
            bumpStatCard(root, 'gate-valid', 1);
            if (st === 'LATE') bumpStatCard(root, 'gate-alerts', 1);
            bumpStatCard(root, rec.type === 'GURU' ? 'gate-teachers' : 'gate-students', 1);
        }

        if (tbody) {
            const tr = document.createElement('tr');
            tr.setAttribute('data-static-row', '');
            tr.setAttribute('data-type', rec.type);
            tr.setAttribute('data-status', st);
            tr.className = 'hover:bg-slate-50/70 bg-emerald-50/30 transition-colors';
            tr.innerHTML = `
                <td class="px-5 py-3 font-mono font-semibold text-slate-800 whitespace-nowrap">${escapeHtml(tapClock)}</td>
                <td class="px-5 py-3"><div class="font-semibold text-slate-900">${escapeHtml(rec.name)}</div><div class="text-[11px] text-slate-400">${escapeHtml(rec.number)} &bull; ${escapeHtml(rec.unit)}</div></td>
                <td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">${escapeHtml(rec.type)}</span></td>
                <td class="px-5 py-3 font-mono text-slate-700">${escapeHtml(rec.uid)}</td>
                <td class="px-5 py-3 text-[11px]">${escapeHtml(term)} (${escapeHtml(dir)})</td>
                <td class="px-5 py-3"><span class="px-2 py-0.5 rounded text-[10px] font-semibold border border-slate-200 bg-white text-slate-800">${escapeHtml(label)}</span></td>
                <td class="px-5 py-3 text-[11px] text-slate-500">${escapeHtml(notif)}</td>
            `;
            tbody.prepend(tr);
            logTable?.dispatchEvent(new Event('static-table:refresh'));
        }

        window.showToast(`${rec.name}: ${label}`);
        uidInput?.focus();
    };

    root.querySelectorAll('[data-sample-tap]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const rec = directory.get((btn.getAttribute('data-uid') || '').toUpperCase());
            if (rec) processTap(rec);
        });
    });

    form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = String(uidInput?.value || '').trim().toUpperCase();
        if (!uid) return;
        const found = directory.get(uid);
        processTap(found || {
            uid,
            name: 'Kartu Tidak Terdaftar',
            number: 'UID Belum Dikenali',
            type: 'SISWA',
            unit: 'Silakan daftarkan di Data Siswa RFID',
            status: 'UNKNOWN',
            statusLabel: 'Ditolak: Kartu Tidak Terdaftar',
            notif: 'Registrasikan kartu terlebih dahulu',
        });
        if (uidInput) uidInput.value = '';
    });

    document.querySelector('[data-kiosk-manual-form]')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const mf = e.currentTarget;
        processTap({
            uid: 'MANUAL-GATE',
            name: mf.querySelector('[name="manual_name"]')?.value.trim() || 'Siswa Manual',
            number: mf.querySelector('[name="manual_number"]')?.value.trim() || 'NIS 2026',
            type: mf.querySelector('[name="manual_type"]')?.value || 'SISWA',
            unit: 'Input Manual Satpam (Tanpa Kartu)',
            status: 'ON_TIME',
            statusLabel: 'Hadir Manual Gerbang',
            notif: 'Source: MANUAL • Notif Wali Terkirim',
            isManual: true,
        });
        mf.reset();
        window.dispatchEvent(new CustomEvent('close-rfid-manual-modal'));
    });

    fullscreenBtn?.addEventListener('click', async () => {
        try {
            if (!document.fullscreenElement) await root.requestFullscreen();
            else await document.exitFullscreen();
        } catch {
            window.showToast('Mode layar penuh diblokir browser.');
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initStaticTableControllers();
    initKalenderAkademikForm();
    initPresensiOtomatis();
    initJadwalPresensi();
    initPrestasiPoin();
    initUnifiedMapelMeeting();
    initUnifiedRfidGateKiosk();
});
