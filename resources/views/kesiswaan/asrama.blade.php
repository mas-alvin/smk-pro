<x-layouts.app :title="'Manajemen Asrama & Kamar - Kesiswaan'">
    <div class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div class="flex items-start gap-3">
                <div class="w-10 h-10 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-xs border border-purple-400/30">
                    <svg class="w-5 h-5 text-purple-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                </div>
                <div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <h2 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">Manajemen Asrama & Alokasi Kamar</h2>
                        <span class="text-[10px] font-mono px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-300 rounded-md font-semibold">
                            Santri Mukim Terintegrasi
                        </span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">
                        Pemetaan gedung asrama pondok putra & putri, pemantauan kapasitas kamar, dan penunjukan musyrif/lurah asrama.
                    </p>
                </div>
            </div>

            <button type="button" class="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-colors self-start lg:self-auto">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                <span>Tambah Kamar</span>
            </button>
        </div>

        <!-- 4 KPI Metrics Grid with w-[3px] left border -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <x-stat-card title="TOTAL GEDUNG ASRAMA" value="{{ $stats['total_dorms'] }}" unit="Gedung" subtitle="Putra & Putri" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            </x-stat-card>

            <x-stat-card title="KAPASITAS TOTAL" value="{{ $stats['total_capacity'] }}" unit="Bed" subtitle="Daya Tampung Maksimal" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="SANTRI MUKIM" value="{{ $stats['mukim_students'] }}" unit="Santri" subtitle="Aktif Tinggal di Pondok" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="OKUPANSI KAMAR" value="{{ $stats['occupancy_rate'] }}" unit="Terisi" subtitle="Sisa 48 Bed Tersedia" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Interactive DataTable for Asrama -->
        <x-datatable title="Daftar Kamar Asrama Pondok Pesantren"
                     subtitle="Pemantauan alokasi kamar tidur santri, kapasitas bed, dan musyrif pembina kamar."
                     searchPlaceholder="Cari gedung, kamar, musyrif..."
                     :items="$dormitories"
                     :perPage="5"
                     defaultSort="code"
                     exportFilename="daftar-kamar-asrama.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Asrama Putra</option>
                    <option value="Putri">Asrama Putri</option>
                </select>
            </x-slot:filters>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('code')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode Kamar</span>
                            <span class="text-slate-400" x-show="sortColumn === 'code'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('room_name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama Kamar & Blok</span>
                            <span class="text-slate-400" x-show="sortColumn === 'room_name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Lokasi Gedung</th>
                    <th @click="sortBy('capacity')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kapasitas Bed</span>
                            <span class="text-slate-400" x-show="sortColumn === 'capacity'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Musyrif Pembina</th>
                    <th class="px-5 py-3">Ketersediaan</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="d in paginatedItems" :key="d.code">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono text-slate-700 font-semibold" x-text="d.code"></td>
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="d.room_name"></p>
                        <p class="text-[11px] text-slate-400" x-text="'Kampus ' + d.campus"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600" x-text="d.building"></td>
                    <td class="px-5 py-3.5">
                        <span class="font-bold text-slate-800" x-text="d.occupied + ' / ' + d.capacity"></span>
                        <span class="text-[11px] text-slate-400"> Santri</span>
                    </td>
                    <td class="px-5 py-3.5 font-medium text-slate-700" x-text="d.supervisor"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="d.status === 'Kapasitas Penuh' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'"
                              x-text="d.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <button type="button" class="text-xs text-purple-600 hover:text-purple-800 font-semibold cursor-pointer">
                            Kelola Kamar →
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>
    </div>
</x-layouts.app>
