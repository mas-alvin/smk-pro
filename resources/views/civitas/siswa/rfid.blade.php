@php
    $terms = config('institution.terms');
@endphp

<x-app-shell
    title="Kartu RFID"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Kartu RFID'],
    ]"
>
    <div x-data="{
        showAssignModal: false,
        showCardActionModal: false,
        selectedCard: null,
        readerActive: false
    }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Kartu RFID"
            description="Registrasi UID kartu pintar, status aktif, dan pemantauan terminal gerbang."
            :primaryAction="['label' => 'Tautkan Kartu Baru', 'onClick' => 'showAssignModal = true']"
            :secondaryActions="[
                ['label' => $terms['student_directory'], 'href' => route('civitas.siswa.index')],
                ['label' => 'Mutasi & Alumni', 'href' => route('civitas.siswa.mutasi')],
            ]"
        />

        <!-- RFID Hardware Alert / Information Box -->
        <div class="bg-gradient-to-r from-blue-50/80 to-slate-50/80 border border-blue-200/90 rounded-lg p-4 flex items-start gap-3.5 shadow-2xs">
            <div class="p-2 rounded-md bg-blue-100 text-blue-700 shrink-0 mt-0.5">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
            </div>
            <div class="text-xs">
                <p class="font-bold text-slate-800 text-sm">Standarisasi Keamanan Kartu RFID & Terminal Gerbang</p>
                <p class="text-slate-600 mt-1 leading-relaxed">
                    Sistem menggunakan kartu frekuensi <strong class="text-slate-800">13.56 MHz (ISO 14443A)</strong> Mifare Classic 1K / Ultralight C dengan enkripsi UID unik.
                    Setiap tap gerbang diverifikasi secara real-time melalui terminal Satpam di Gate Utama Putra & Gate Utama Putri. Kartu yang dilaporkan hilang dapat diblokir seketika untuk mencegah penyalahgunaan akses gerbang.
                </p>
            </div>
        </div>

        <!-- RFID Cards Interactive DataTable Component -->
        <x-datatable title="Daftar Kartu RFID Terdaftar"
                     subtitle="Pemantauan nomor UID kartu, pemilik aktif, dan riwayat aktivitas terminal."
                     searchPlaceholder="Cari UID atau nama pemilik..."
                     :items="$cards"
                     :perPage="5"
                     defaultSort="uid"
                     exportFilename="daftar-kartu-rfid.csv">
            <x-slot:filters>
                <select x-model="filters.status" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 cursor-pointer">
                    <option value="all">Semua Status</option>
                    <option value="Aktif">Aktif</option>
                    <option value="Belum Ditautkan">Belum Ditautkan</option>
                    <option value="Terblokir">Terblokir</option>
                </select>
            </x-slot:filters>

            <x-slot:actions>
                <button @click="showAssignModal = true" type="button" class="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors">
                    <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Tautkan Kartu Baru</span>
                </button>
            </x-slot:actions>

            <x-slot:head>
                <tr>
                    <th @click="sortBy('uid')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>UID Hex Kartu</span>
                            <span class="text-slate-400" x-show="sortColumn === 'uid'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th @click="sortBy('owner')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Pemegang Kartu</span>
                            <span class="text-slate-400" x-show="sortColumn === 'owner'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Tipe Kartu</th>
                    <th @click="sortBy('issued_at')" class="px-5 py-3 cursor-pointer hover:bg-slate-100/70 transition-colors">
                        <div class="flex items-center gap-1.5">
                            <span>Tanggal Terbit</span>
                            <span class="text-slate-400" x-show="sortColumn === 'issued_at'" x-text="sortDirection === 'asc' ? '↑' : '↓'"></span>
                        </div>
                    </th>
                    <th class="px-5 py-3">Aktivitas Tap Terakhir</th>
                    <th class="px-5 py-3">Status</th>
                    <th class="px-5 py-3 text-right">Aksi</th>
                </tr>
            </x-slot:head>

            <template x-for="c in paginatedItems" :key="c.uid">
                <tr class="hover:bg-slate-50/70 transition-colors">
                    <td class="px-5 py-3.5 font-mono font-bold text-slate-800">
                        <div class="flex items-center gap-2">
                            <span class="w-2.5 h-2.5 rounded-full"
                                  :class="c.status === 'Aktif' ? 'bg-emerald-500' : (c.status === 'Terblokir' ? 'bg-rose-500' : 'bg-amber-400')"></span>
                            <span x-text="c.uid"></span>
                        </div>
                    </td>
                    <td class="px-5 py-3.5">
                        <p class="font-semibold text-slate-900 leading-snug" x-text="c.owner"></p>
                        <p class="text-[11px] text-slate-400" x-text="c.role"></p>
                    </td>
                    <td class="px-5 py-3.5 font-medium text-slate-700" x-text="c.type"></td>
                    <td class="px-5 py-3.5 text-slate-500" x-text="c.issued_at"></td>
                    <td class="px-5 py-3.5">
                        <p class="font-medium text-slate-800" x-text="c.last_tap"></p>
                        <p class="text-[10px] text-slate-400 truncate max-w-xs" x-text="c.terminal"></p>
                    </td>
                    <td class="px-5 py-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold"
                              :class="c.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : (c.status === 'Terblokir' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-amber-50 text-amber-700 border border-amber-200')"
                              x-text="c.status">
                        </span>
                    </td>
                    <td class="px-5 py-3.5 text-right">
                        <template x-if="c.status === 'Aktif'">
                            <button type="button" @click="selectedCard = c; showCardActionModal = true" class="px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50 rounded font-medium border border-rose-200 cursor-pointer transition-colors">
                                Blokir Kartu
                            </button>
                        </template>
                        <template x-if="c.status === 'Terblokir'">
                            <button type="button" @click="selectedCard = c; showCardActionModal = true" class="px-2 py-1 text-[11px] text-emerald-600 hover:bg-emerald-50 rounded font-medium border border-emerald-200 cursor-pointer transition-colors">
                                Buka Blokir
                            </button>
                        </template>
                        <template x-if="c.status === 'Belum Ditautkan'">
                            <button type="button" @click="showAssignModal = true" class="px-2 py-1 text-[11px] text-blue-600 hover:bg-blue-50 rounded font-medium border border-blue-200 cursor-pointer transition-colors">
                                Tautkan Siswa
                            </button>
                        </template>
                    </td>
                </tr>
            </template>
        </x-datatable>

        <!-- Modal Tautkan Kartu -->
        <div x-show="showAssignModal"
             class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <div @click="showAssignModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 overflow-hidden z-10">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Registrasi / Tautkan Kartu RFID</h3>
                    <button @click="showAssignModal = false" class="text-slate-400 hover:text-slate-600 p-1">
                        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div class="space-y-4 mt-4 text-xs">
                    <div class="p-4 bg-slate-50 rounded-lg border border-slate-200 text-center">
                        <div class="w-12 h-12 mx-auto rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                            <svg class="w-6 h-6 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <p class="font-bold text-slate-800">Menunggu Tap Pembaca USB RFID...</p>
                        <p class="text-[11px] text-slate-500 mt-1">Tempelkan fisik kartu pada card reader meja admin</p>
                    </div>

                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Nomor UID Hex</label>
                        <input type="text" placeholder="Contoh: D4:88:99:A1" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden" />
                    </div>

                    <div>
                        <label class="block font-medium text-slate-700 mb-1">Pilih Pemilik Kartu</label>
                        <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden">
                            <option>Pilih Siswa / Guru / Staf...</option>
                            <option>Randi Pangalila Putra (XII RPL 1)</option>
                            <option>Salsa Bila Ramadhani (XI TKJ 2)</option>
                            <option>Ahmad Fauzi, S.Kom. (Guru RPL)</option>
                        </select>
                    </div>
                </div>

                <div class="mt-6 flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                    <button @click="showAssignModal = false" type="button" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-md text-xs cursor-pointer">
                        Batal
                    </button>
                    <button @click="showAssignModal = false; window.showToast('Kartu RFID berhasil ditautkan ke data civitas.')" type="button" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md text-xs shadow-xs cursor-pointer">
                        Simpan Penautan
                    </button>
                </div>
            </div>
        </div>

        <!-- Modal Kelola Status Kartu -->
        <div x-show="showCardActionModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showCardActionModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Kelola Status Kartu RFID</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedCard ? (selectedCard.owner + ' • UID ' + selectedCard.uid) : ''"></p>
                    </div>
                    <button type="button" @click="showCardActionModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Aksi Kartu</label>
                        <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                            <option>Blokir Kartu (Hilang / Rusak)</option>
                            <option>Aktifkan Kembali Kartu</option>
                            <option>Ganti UID Kartu Baru</option>
                        </select>
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Alasan / Catatan Petugas</label>
                        <textarea rows="2" placeholder="Alasan pemblokiran atau penggantian kartu..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2"></textarea>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showCardActionModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showCardActionModal = false; window.showToast('Perubahan status kartu RFID berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Konfirmasi</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
