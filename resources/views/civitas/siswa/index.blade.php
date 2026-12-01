@php
    $terms = config('institution.terms');
    $studentSingular = $terms['student'];
    $studentGroup = $terms['student_group'];
    $studentDir = $terms['student_directory'];
    $dormBoarder = $terms['dorm_boarder'];
    $dormDay = $terms['dorm_day'];
@endphp

<x-app-shell
    :title="$studentDir"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => $studentDir],
    ]"
>
    <div x-data="{
        showAddModal: false,
        newStudent: { name: '', nis: '', nisn: '', gender: 'L', campus: 'Putra', rombel: 'X RPL 1', type: 'Mukim', dorm: '' }
    }" class="space-y-6">
        <x-page-header
            variant="list"
            :title="$studentDir"
            description="Daftar induk {{ strtolower($studentSingular) }} aktif yang terintegrasi dengan rombongan belajar, kartu RFID, dan akun SSO."
        />

        <!-- KPI Summary -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="TOTAL {{ strtoupper($studentSingular) }} AKTIF"
                         value="{{ $stats['total_siswa'] }}"
                         unit="{{ $studentSingular }}"
                         subtitle="{{ $stats['siswa_putra'] }} Putra • {{ $stats['siswa_putri'] }} Putri"
                         color="emerald">
                <svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="KARTU RFID AKTIF"
                         value="{{ $stats['rfid_terdaftar'] }}"
                         unit="{{ $stats['rfid_coverage'] }}"
                         subtitle="Terhubung ke Terminal Gerbang"
                         color="blue">
                <svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
            </x-stat-card>

            <x-stat-card title="{{ strtoupper($dormBoarder) }}"
                         value="{{ $stats['santri_mukim'] }}"
                         unit="{{ $studentSingular }}"
                         subtitle="Menempati gedung {{ strtolower($terms['dorm_section']) }}"
                         color="purple">
                <svg class="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3" />
                </svg>
            </x-stat-card>

            <x-stat-card title="{{ strtoupper($dormDay) }}"
                         value="{{ $stats['santri_non_mukim'] }}"
                         unit="{{ $studentSingular }}"
                         subtitle="Peserta didik reguler harian"
                         color="orange">
                <svg class="w-5 h-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
            </x-stat-card>
        </div>

        <!-- DataTable -->
        <x-datatable title="Daftar Induk {{ $studentSingular }}"
                     subtitle="Klik nama {{ strtolower($studentSingular) }} atau tombol detail untuk membuka profil lengkap."
                     searchPlaceholder="Cari nama, NIS, RFID..."
                     :items="$students"
                     :perPage="5"
                     defaultSort="name"
                     exportFilename="direktori-siswa.csv">
            <x-slot:filters>
                <select x-model="filters.campus"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Kampus</option>
                    <option value="Putra">Kampus Putra</option>
                    <option value="Putri">Kampus Putri</option>
                </select>

                <select x-model="filters.type"
                        class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Domisili</option>
                    <option value="Mukim">{{ $dormBoarder }}</option>
                    <option value="Non-Mukim">{{ $dormDay }}</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button type="button" @click="showAddModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                    + Tambah {{ $studentSingular }}
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('name')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Nama {{ $studentSingular }}</span>
                            <span class="text-slate-400" x-show="sortColumn === 'name'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('nis')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>NIS / NISN</span>
                            <span class="text-slate-400" x-show="sortColumn === 'nis'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Kelas &amp; Kampus</th>
                    <th class="px-5 py-3">Status Tempat Tinggal</th>
                    <th class="px-5 py-3">Kartu RFID</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="s in paginatedItems" :key="s.id || s.nis">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5">
                        <a :href="'{{ url('/civitas/siswa') }}/' + s.id" class="flex items-center gap-3 group">
                            <div class="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0"
                                 :class="s.gender === 'L' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'"
                                 x-text="s.name.substring(0, 1)">
                            </div>
                            <div>
                                <p class="font-semibold text-slate-900 group-hover:text-emerald-700 leading-snug transition-colors" x-text="s.name"></p>
                                <p class="text-[11px] text-slate-400 font-mono" x-text="s.sso_account"></p>
                            </div>
                        </a>
                    </td>
                    <td class="px-5 py-3.5 font-mono">
                        <span class="font-semibold text-slate-800" x-text="s.nis"></span>
                        <p class="text-[10px] text-slate-400" x-text="'NISN: ' + s.nisn"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="font-semibold text-slate-800" x-text="s.rombel"></span>
                        <p class="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <span class="inline-block w-1.5 h-1.5 rounded-full"
                                  :class="s.campus === 'Putra' ? 'bg-blue-500' : 'bg-purple-500'"></span>
                            <span x-text="'Kampus ' + s.campus"></span>
                        </p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="s.type === 'Mukim' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'"
                              x-text="s.type === 'Mukim' ? '{{ $dormBoarder }}' : '{{ $dormDay }}'">
                        </span>
                        <p class="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs" x-text="s.dorm"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80" x-text="s.rfid_uid"></span>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="s.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : (s.status === 'Tugas Luar' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-700 border border-amber-200')"
                              x-text="s.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <a :href="'{{ url('/civitas/siswa') }}/' + s.id"
                           class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800">
                            <span>Detail</span>
                        </a>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tambah -->
        <div x-show="showAddModal"
             class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <div @click="showAddModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl border border-slate-200 overflow-hidden z-10">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-semibold text-slate-900 text-base">Tambah {{ $studentSingular }} Baru</h3>
                    <button @click="showAddModal = false" type="button" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-4 mt-4 text-xs">
                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Nama Lengkap</label>
                        <input type="text" placeholder="Contoh: Muhammad Ilham Pratama" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">NIS</label>
                            <input type="text" placeholder="Contoh: 2026010" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                        <div>
                            <label class="block font-medium text-slate-700 mb-1">NISN</label>
                            <input type="text" placeholder="Contoh: 0098765432" class="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-hidden" />
                        </div>
                    </div>
                </div>
                <div class="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button @click="showAddModal = false" type="button" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-xs cursor-pointer">Batal</button>
                    <button @click="showAddModal = false" type="button" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-md text-xs shadow-xs cursor-pointer">Simpan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
