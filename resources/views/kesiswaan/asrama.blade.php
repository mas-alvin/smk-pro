@php
    $terms = config('institution.terms');
@endphp

<x-app-shell
    :title="$terms['dorm_section']"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => $terms['dorm_section']],
    ]"
>
    <div x-data="{ showRoomModal: false, showRollCallModal: false, selectedRoom: null }" class="space-y-6">
        <x-page-header
            variant="list"
            :title="$terms['dorm_section']"
            description="Pemetaan gedung asrama, rumah kos mitra putra dan putri, kapasitas kamar, serta absensi malam penghuni."
        />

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

            <x-slot:actions>
                <button type="button" @click="selectedRoom = null; showRollCallModal = true" class="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-semibold cursor-pointer transition-colors">
                    Absen Anak Kos &amp; Asrama
                </button>
                <button type="button" @click="showRoomModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Tambah Kamar / Kos
                </button>
            </x-slot:actions>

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
                        <button type="button"
                                @click="selectedRoom = d; showRollCallModal = true"
                                class="text-xs text-purple-600 hover:text-purple-800 font-semibold cursor-pointer">
                            Absen &amp; Kelola →
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah Kamar / Rumah Kos -->
        <div x-show="showRoomModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showRoomModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Unit Kamar Asrama / Kos Mitra</h3>
                    <button type="button" @click="showRoomModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jenis Hunian</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Asrama Sekolah</option>
                                <option>Rumah Kos Mitra</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Lokasi Kampus</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Putra</option>
                                <option>Putri</option>
                            </select>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kode Unit / Kamar</label>
                            <input type="text" placeholder="KOS-PA-01 / A-204" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kapasitas Bed</label>
                            <input type="number" value="8" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Kamar / Alamat Rumah Kos</label>
                        <input type="text" placeholder="Contoh: Kos Putra Pak Hendra - Jl. Melati 12" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Pembina / Pemilik Kos</label>
                        <input type="text" placeholder="Contoh: Bapak Hendra / Ustadz Fikri" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showRoomModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showRoomModal = false; window.showToast('Data kamar / unit kos baru berhasil ditambahkan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Unit</button>
                </div>
            </div>
        </div>

        <!-- Modal Absen Malam Anak Kos & Penghuni Asrama -->
        <div x-show="showRollCallModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showRollCallModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-xl w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Absen Penghuni Anak Kos &amp; Asrama</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedRoom ? (selectedRoom.room_name + ' • Pembina: ' + selectedRoom.supervisor) : 'Semua Unit Kos & Asrama Aktif'"></p>
                    </div>
                    <button type="button" @click="showRollCallModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Sesi Absensi</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Cek Jam Malam (21:00 WIB)</option>
                                <option>Absen Berangkat Pagi (06:15 WIB)</option>
                                <option>Laporan Izin Pulang Akhir Pekan</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Tanggal</label>
                            <input type="date" value="2026-12-01" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                        </div>
                    </div>
                    <div class="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
                        @foreach([
                            ['name' => 'Randi Pangalila Putra', 'class' => 'XII RPL 1', 'unit' => 'Anak Kos'],
                            ['name' => 'Faris Dimas Hidayatullah', 'class' => 'XI TKJ 1', 'unit' => 'Anak Kos'],
                            ['name' => 'Salsa Bila Ramadhani', 'class' => 'XI TKJ 2', 'unit' => 'Asrama'],
                            ['name' => 'Aisyah Putri Azzahra', 'class' => 'X TB 1', 'unit' => 'Anak Kos'],
                        ] as $resident)
                            <div class="p-3 flex items-center justify-between gap-2">
                                <div>
                                    <p class="font-semibold text-slate-800">{{ $resident['name'] }}</p>
                                    <p class="text-[11px] text-slate-500">{{ $resident['class'] }} &bull; {{ $resident['unit'] }}</p>
                                </div>
                                <select class="border border-slate-200 rounded-md px-2.5 py-1.5 text-xs bg-white">
                                    <option>Ada di Kamar</option>
                                    <option>Izin Keluar / Pulang</option>
                                    <option>Terlambat Jam Malam</option>
                                    <option>Alpa / Tanpa Kabar</option>
                                </select>
                            </div>
                        @endforeach
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showRollCallModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Tutup</button>
                    <button type="button" @click="showRollCallModal = false; window.showToast('Absensi penghuni kos & asrama berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Absen</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
