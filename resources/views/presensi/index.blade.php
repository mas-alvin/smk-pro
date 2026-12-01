@php
    $terms = config('institution.terms');
    $studentSingular = $terms['student'];
@endphp

<x-app-shell
    title="Monitoring Presensi"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Monitoring Presensi'],
    ]"
>
    <div x-data="{ showInputModal: false, showDormModal: false, showDetailModal: false, selectedRecord: null }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Monitoring Presensi"
            description="Rekapitulasi kehadiran {{ strtolower($studentSingular) }}, anak kos/asrama, guru, dan staf terhubung terminal RFID."
        />

        <!-- KPI Summary -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TINGKAT KEHADIRAN" value="{{ $stats['attendance_rate'] }}" subtitle="Populasi {{ $studentSingular }} Hari Ini" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="HADIR TEPAT WAKTU" value="{{ $stats['on_time'] }}" unit="Orang" subtitle="Sebelum Pukul 06:45 WIB" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="TERLAMBAT" value="{{ $stats['late'] }}" unit="{{ $studentSingular }}" subtitle="Lewat Batas Toleransi" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </x-stat-card>
            <x-stat-card title="IZIN RESMI &amp; DINAS" value="{{ $stats['excused'] }}" unit="Orang" subtitle="Dispensasi &amp; Tugas Luar" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </x-stat-card>
        </div>

        <!-- DataTable -->
        <x-datatable title="Log Event Presensi Gerbang"
                     subtitle="Perekaman UID kartu dan identifikasi terminal gerbang masuk dan keluar."
                     searchPlaceholder="Cari nama, NIS, terminal..."
                     :items="$records"
                     :perPage="5"
                     defaultSort="tap_in"
                     exportFilename="rekap-presensi-harian.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>

                <select x-model="filters.residence_type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Domisili</option>
                    <option value="Anak Kos">Anak Kos</option>
                    <option value="Asrama">Asrama</option>
                    <option value="Reguler">Reguler</option>
                    <option value="Guru / Staf">Guru / Staf</option>
                </select>

                <select x-model="filters.status"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="PRESENT">Hadir</option>
                    <option value="LATE">Terlambat</option>
                    <option value="OFFICIAL_DUTY">Tugas Luar</option>
                    <option value="SICK">Sakit</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showDormModal = true" class="px-3 py-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-md text-xs font-semibold cursor-pointer transition-colors">
                    Absen Anak Kos &amp; Asrama
                </button>
                <button type="button" @click="showInputModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Input / Koreksi Presensi
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama &amp; Identitas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Domisili / Hunian</th>
                    <th class="px-5 py-3">UID Kartu RFID</th>
                    <th @click="sortBy('tap_in')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Tap Masuk</span>
                            <span class="text-slate-400" x-show="sortColumn === 'tap_in'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Tap Keluar</th>
                    <th class="px-5 py-3">Terminal Gerbang</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="r in paginatedItems" :key="r.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="r.name"></p>
                        <p class="text-[11px] text-slate-400" x-text="r.role + ' (' + r.id_number + ')'"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold border"
                              :class="r.residence_type === 'Asrama' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : (r.residence_type === 'Anak Kos' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200')"
                              x-text="r.residence_type"></span>
                        <p class="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]" x-text="r.residence_detail"></p>
                    </td>
                    <td class="px-5 py-3.5 font-mono text-xs text-slate-700" x-text="r.rfid_uid"></td>
                    <td class="px-5 py-3.5 font-semibold text-emerald-700" x-text="r.tap_in"></td>
                    <td class="px-5 py-3.5 text-slate-500" x-text="r.tap_out"></td>
                    <td class="px-5 py-3.5">
                        <span class="text-xs text-slate-600" x-text="r.gate"></span>
                        <p class="text-[10px] font-semibold" :class="r.campus === 'Putra' ? 'text-blue-600' : 'text-purple-600'" x-text="'Kampus ' + r.campus"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold border"
                              :class="{
                                  'bg-emerald-50 text-emerald-700 border-emerald-200': r.status === 'PRESENT',
                                  'bg-orange-50 text-orange-700 border-orange-200': r.status === 'LATE',
                                  'bg-purple-50 text-purple-700 border-purple-200': r.status === 'OFFICIAL_DUTY',
                                  'bg-blue-50 text-blue-700 border-blue-200': r.status === 'SICK'
                              }"
                              x-text="r.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <button type="button"
                                @click="selectedRecord = r; showDetailModal = true"
                                class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">
                            Verifikasi →
                        </button>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Input / Koreksi Presensi -->
        <div x-show="showInputModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showInputModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Input / Koreksi Presensi Manual</h3>
                    <button type="button" @click="showInputModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kategori Hunian</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Siswa Reguler</option>
                                <option>Anak Kos</option>
                                <option>Asrama</option>
                                <option>Guru / Staf</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Status Baru</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option value="PRESENT">Hadir (PRESENT)</option>
                                <option value="LATE">Terlambat (LATE)</option>
                                <option value="SICK">Sakit (SICK)</option>
                                <option value="OFFICIAL_DUTY">Tugas Luar</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Civitas / NIS / NIP</label>
                        <input type="text" placeholder="Contoh: Randi Pangalila Putra (2024001)" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Catatan Verifikator</label>
                        <textarea rows="2" placeholder="Alasan koreksi status atau keterlambatan..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2"></textarea>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showInputModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showInputModal = false; window.showToast('Koreksi status presensi berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Status</button>
                </div>
            </div>
        </div>

        <!-- Modal Absen Anak Kos & Asrama -->
        <div x-show="showDormModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showDormModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-2xl w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Absensi Anak Kos &amp; Penghuni Asrama</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5">Rekam status kehadiran jam malam &amp; keberangkatan sekolah anak kos/asrama.</p>
                    </div>
                    <button type="button" @click="showDormModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Sesi Monitoring</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
                                <option>Apel Malam (21:00 WIB)</option>
                                <option>Berangkat Sekolah (06:15 WIB)</option>
                                <option>Cek Akhir Pekan</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kelompok Hunian</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
                                <option>Semua (Anak Kos &amp; Asrama)</option>
                                <option>Anak Kos Mitra</option>
                                <option>Asrama Sekolah</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Penanggung Jawab</label>
                            <input type="text" value="Pembina Kesiswaan / Wali Kos" class="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5">
                        </div>
                    </div>
                    <div class="max-h-72 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                        @foreach($dormResidents ?? [] as $res)
                            <div class="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <span class="font-semibold text-slate-800">{{ $res['name'] }}</span>
                                        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">{{ $res['type'] }}</span>
                                    </div>
                                    <p class="text-[11px] text-slate-500">{{ $res['class'] }} &bull; {{ $res['location'] }} &bull; {{ $res['curator'] }}</p>
                                </div>
                                <select class="border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white">
                                    <option value="PRESENT" @selected(($res['status'] ?? '') === 'PRESENT')>Hadir di Kos / Kamar</option>
                                    <option value="LATE" @selected(($res['status'] ?? '') === 'LATE')>Terlambat Jam Malam</option>
                                    <option value="SICK" @selected(($res['status'] ?? '') === 'SICK')>Sakit / Izin Istirahat</option>
                                    <option value="ABSENT">Belum Kembali (Alpa)</option>
                                </select>
                            </div>
                        @endforeach
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showDormModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Tutup</button>
                    <button type="button" @click="showDormModal = false; window.showToast('Checklist absensi anak kos & asrama berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Absensi Hunian</button>
                </div>
            </div>
        </div>

        <!-- Modal Verifikasi Detail Row -->
        <div x-show="showDetailModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showDetailModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Verifikasi Kehadiran</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedRecord ? (selectedRecord.name + ' • ' + selectedRecord.residence_type) : ''"></p>
                    </div>
                    <button type="button" @click="showDetailModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div class="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                        <p><strong class="text-slate-700">Domisili:</strong> <span x-text="selectedRecord?.residence_detail || '-'"></span></p>
                        <p><strong class="text-slate-700">UID RFID:</strong> <span class="font-mono" x-text="selectedRecord?.rfid_uid || '-'"></span></p>
                        <p><strong class="text-slate-700">Gerbang:</strong> <span x-text="selectedRecord?.gate || '-'"></span></p>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Ubah Status Kehadiran</label>
                        <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                            <option value="PRESENT">Hadir Tepat Waktu (PRESENT)</option>
                            <option value="LATE">Terlambat (LATE)</option>
                            <option value="SICK">Sakit (SICK)</option>
                            <option value="OFFICIAL_DUTY">Tugas Luar</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Catatan Verifikasi</label>
                        <textarea rows="2" placeholder="Catatan wali kelas / pengelola kos..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2"></textarea>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showDetailModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Tutup</button>
                    <button type="button" @click="showDetailModal = false; window.showToast('Verifikasi kehadiran berhasil diperbarui.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Verifikasi</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
