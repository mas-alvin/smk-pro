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

// Global dashboard state
export function dashboard() {
    return {
        mobileSidebarOpen: false,
        sidebarCollapsed: false,
        searchQuery: '',
        searchOpen: false,

        toggleSidebar() {
            this.sidebarCollapsed = !this.sidebarCollapsed;
        },

        toggleMobileSidebar() {
            this.mobileSidebarOpen = !this.mobileSidebarOpen;
        },

        init() {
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

// Expose directly on window for seamless Alpine inline binding
window.dashboard = dashboard;
window.programBarChart = programBarChart;
window.donutInteractiveChart = donutInteractiveChart;

// Register Alpine components
Alpine.data('dashboard', dashboard);
Alpine.data('programBarChart', programBarChart);
Alpine.data('donutInteractiveChart', donutInteractiveChart);

Alpine.start();
