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
