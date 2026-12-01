@php
    $terms = config('institution.terms');
@endphp

<x-app-shell
    :title="$terms['discipline_menu']"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => $terms['discipline_menu']],
    ]"
>
    <div x-data="{ showViolationModal: false }" class="space-y-6">
        <x-page-header
            variant="list"
            :title="$terms['discipline_menu']"
            description="Pencatatan pelanggaran tata tertib dan tindak lanjut pembinaan oleh guru BK serta kesiswaan."
        />

        <!-- 4 KPI Metrics Grid with w-[3px] left border -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <x-stat-card title="TOTAL PELANGGARAN" value="{{ $stats['total_violations'] }}" unit="Kasus" subtitle="Semester Gasal" color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="DALAM PEMBINAAN" value="{{ $stats['active_cases'] }}" unit="Santri" subtitle="Sanksi & Takzir Berjalan" color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="TAKZIR SELESAI" value="{{ $stats['resolved_cases'] }}" unit="Siswa" subtitle="Telah Dituntaskan" color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="POIN MAKSIMUM" value="{{ $stats['highest_points'] }}" unit="Poin" subtitle="Ambang Batas Panggilan: 50" color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- Interactive DataTable for Disiplin & Takzir -->
        <x-datatable title="Buku Pelanggaran & Catatan Kedisiplinan"
                     subtitle="Perekaman poin pelanggaran santri terintegrasi data kehadiran dan bimbingan konseling."
                     searchPlaceholder="Cari nama santri, kasus, sanksi..."
                     :items="$violations"
                     :perPage="5"
                     defaultSort="date"
                     exportFilename="catatan-takzir-santri.csv">
            <x-slot:filters>
                <select x-model="filters.category"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kategori</option>
                    <option value="Ringan">Pelanggaran Ringan</option>
                    <option value="Sedang">Pelanggaran Sedang</option>
                    <option value="Berat">Pelanggaran Berat</option>
                </select>

                <select x-model="filters.status"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="Dalam Pembinaan">Dalam Pembinaan</option>
                    <option value="Selesai Dibina">Selesai Dibina</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showViolationModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Catat Pelanggaran
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('id')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Kode Kasus</span>
                            <span class="text-slate-400" x-show="sortColumn === 'id'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('student_name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Santri & Kelas</span>
                            <span class="text-slate-400" x-show="sortColumn === 'student_name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Bentuk Pelanggaran</th>
                    <th class="px-5 py-3">Kategori & Poin</th>
                    <th class="px-5 py-3">Bentuk Takzir / Sanksi</th>
                    <th class="px-5 py-3">Pembina / BK</th>
                    <th class="px-5 py-3">Status</th>
                </tr>
            </x-slot:head>

            <template x-for="v in paginatedItems" :key="v.id">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono text-slate-700 font-semibold" x-text="v.id"></td>
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900" x-text="v.student_name"></p>
                        <p class="text-[11px] text-slate-400" x-text="v.class + ' • Kampus ' + v.campus"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-700">
                        <p class="font-medium" x-text="v.violation"></p>
                        <p class="text-[10px] text-slate-400 mt-0.5" x-text="'Tanggal: ' + v.date"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="v.category === 'Sedang' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-700'"
                              x-text="v.category">
                        </span>
                        <span class="ml-1 text-[11px] font-bold text-rose-600" x-text="'+' + v.points + ' Poin'"></span>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600">
                        <p class="text-xs font-medium" x-text="v.sanction"></p>
                    </td>
                    <td class="px-5 py-3.5 text-slate-600" x-text="v.counselor"></td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="v.status === 'Selesai Dibina' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
                              x-text="v.status">
                        </span>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Catat Pelanggaran -->
        <div x-show="showViolationModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showViolationModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Catat Pelanggaran &amp; Pembinaan</h3>
                    <button type="button" @click="showViolationModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Siswa &amp; Kelas</label>
                        <input type="text" placeholder="Ketik nama siswa atau NIS..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Kategori</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Ringan (+10 Poin)</option>
                                <option>Sedang (+25 Poin)</option>
                                <option>Berat (+50 Poin)</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Jenis Kasus</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Terlambat Jam Malam Kos / Asrama</option>
                                <option>Terlambat Tap Pagi Gerbang</option>
                                <option>Tidak Hadir / Bolos Pelajaran</option>
                                <option>Pelanggaran Tata Tertib Sekolah</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Tindak Lanjut / Sanksi Pembinaan</label>
                        <textarea rows="2" placeholder="Contoh: Pemanggilan wali & tugas piket..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2"></textarea>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showViolationModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showViolationModal = false; window.showToast('Catatan pelanggaran berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Catatan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
