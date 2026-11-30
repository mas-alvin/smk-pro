<x-layouts.app :title="'Sesi KBM & Jurnal Mengajar - SMK Akademik'">
    <div x-data="sesiKbmPortal()" class="space-y-5">
        <!-- Sub-Header & KPIs -->
        <x-akademik.header activeTab="sesi" :stats="$stats" :activeYear="$activeYear" :campuses="$campuses" />

        <!-- Notice Box: Penjelasan Blueprint Gate != Class -->
        <div class="bg-gradient-to-r from-blue-50/80 to-emerald-50/80 border border-blue-200/90 rounded-lg p-4 flex items-start gap-3.5 shadow-2xs">
            <div class="p-1.5 rounded-md bg-blue-100 text-blue-700 shrink-0 mt-0.5">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </div>
            <div class="text-xs">
                <p class="font-bold text-slate-800 text-sm">Prinsip Sinkronisasi Absensi Sesi Pembelajaran (SMK Blueprint)</p>
                <p class="text-slate-600 mt-1 leading-relaxed">
                    Tap RFID di gerbang sekolah <strong class="text-slate-800">bukan bukti otomatis</strong> siswa hadir di semua jam pelajaran.
                    Guru pengampu bertanggung jawab memverifikasi absensi pada sesi KBM dengan menekan tombol <span class="font-semibold text-emerald-800 bg-white/80 px-1.5 py-0.5 rounded border border-emerald-300">"Ambil Status Kehadiran Siswa"</span> untuk mengimpor rekomendasi dari gerbang dan dispensasi izin/tugas luar resmi.
                </p>
            </div>
        </div>

        <!-- List Sesi KBM Hari Ini -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @foreach($todaySessions as $session)
                <div class="bg-white rounded-lg border border-slate-200/90 p-5 shadow-2xs hover:shadow-xs transition-all duration-200 flex flex-col justify-between">
                    <!-- Top Info -->
                    <div>
                        <div class="flex items-start justify-between gap-3">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                        {{ $session['class_name'] }}
                                    </span>
                                    <span class="text-[11px] text-slate-500 font-medium">
                                        {{ $session['campus'] }}
                                    </span>
                                </div>
                                <h3 class="font-bold text-slate-900 text-base mt-1.5 leading-snug">
                                    {{ $session['subject_name'] }}
                                </h3>
                                <p class="text-xs text-slate-500 font-mono mt-0.5">{{ $session['subject_code'] }}</p>
                            </div>

                            <div>
                                @if($session['status'] === 'IN_PROGRESS')
                                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-300">
                                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                        BERLANGSUNG
                                    </span>
                                @elseif($session['status'] === 'COMPLETED')
                                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-300">
                                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                        FINALISASI
                                    </span>
                                @else
                                    <span class="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                                        TERJADWAL
                                    </span>
                                @endif
                            </div>
                        </div>

                        <!-- Session Meta Details -->
                        <div class="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-md border border-slate-100">
                            <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span class="font-semibold text-slate-800">{{ $session['start_time'] }} - {{ $session['end_time'] }}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span class="truncate">{{ $session['room_name'] }}</span>
                            </div>
                            <div class="flex items-center gap-2 col-span-2">
                                <svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                                <span class="truncate font-medium text-slate-700">Guru: {{ $session['teacher_name'] }}</span>
                            </div>
                        </div>

                        <!-- Jurnal Brief -->
                        <div class="mt-3 text-xs">
                            <span class="font-semibold text-slate-700">Materi:</span>
                            <p class="text-slate-600 line-clamp-1 mt-0.5">{{ $session['learning_material'] }}</p>
                        </div>
                    </div>

                    <!-- Bottom Attendance Pills & Action -->
                    <div class="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                        <div class="flex items-center gap-1.5 text-[11px]">
                            <span class="px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold rounded" title="Siswa Hadir">
                                {{ $session['attendance_summary']['present'] }} Hadir
                            </span>
                            @if($session['attendance_summary']['official_duty'] > 0)
                                <span class="px-2 py-0.5 bg-blue-50 text-blue-700 font-semibold rounded" title="Tugas Luar / Dispensasi">
                                    {{ $session['attendance_summary']['official_duty'] }} Tugas
                                </span>
                            @endif
                            @if($session['attendance_summary']['absent'] > 0)
                                <span class="px-2 py-0.5 bg-rose-50 text-rose-700 font-semibold rounded" title="Alpa">
                                    {{ $session['attendance_summary']['absent'] }} Alpa
                                </span>
                            @endif
                        </div>

                        <!-- Trigger Button to Open Interactive Verification Modal -->
                        <button type="button"
                                @click="openSessionModal({{ json_encode($session) }})"
                                class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-xs transition-colors cursor-pointer">
                            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            <span>Buka Jurnal & Absensi</span>
                        </button>
                    </div>
                </div>
            @endforeach
        </div>

        <!-- ======================================================== -->
        <!-- INTERACTIVE MODAL: Buka Jurnal & Absensi Kelas           -->
        <!-- ======================================================== -->
        <div x-show="sessionModalOpen"
             class="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-10 flex items-center justify-center"
             role="dialog"
             aria-modal="true"
             style="display: none;">
            <!-- Backdrop -->
            <div x-show="sessionModalOpen"
                 x-transition:enter="ease-out duration-200"
                 x-transition:enter-start="opacity-0"
                 x-transition:enter-end="opacity-100"
                 x-transition:leave="ease-in duration-150"
                 x-transition:leave-start="opacity-100"
                 x-transition:leave-end="opacity-0"
                 @click="sessionModalOpen = false"
                 class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"></div>

            <!-- Modal Content Dialog Card (Clean rounded-lg) -->
            <div x-show="sessionModalOpen"
                 x-transition:enter="ease-out duration-200"
                 x-transition:enter-start="opacity-0 scale-95"
                 x-transition:enter-end="opacity-100 scale-100"
                 x-transition:leave="ease-in duration-150"
                 x-transition:leave-start="opacity-100 scale-100"
                 x-transition:leave-end="opacity-0 scale-95"
                 class="relative w-full max-w-4xl bg-white rounded-lg shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[90vh]">

                <!-- Modal Header -->
                <div class="px-6 py-4 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between shrink-0">
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-mono font-bold px-2 py-0.5 bg-white/20 rounded text-emerald-100" x-text="currentSession.class_name">XII RPL 1</span>
                            <span class="text-xs text-emerald-200 font-medium" x-text="currentSession.start_time + ' - ' + currentSession.end_time">07:30 - 09:45</span>
                        </div>
                        <h3 class="text-base font-bold mt-1 text-white" x-text="currentSession.subject_name">
                            Pemrograman Web & Perangkat Bergerak
                        </h3>
                        <p class="text-xs text-emerald-200/80">Guru: <span x-text="currentSession.teacher_name">Ahmad Fauzi, S.Kom</span> • Ruang: <span x-text="currentSession.room_name">Lab Komputer RPL 1</span></p>
                    </div>

                    <button @click="sessionModalOpen = false" class="text-white/70 hover:text-white p-1 rounded-md hover:bg-white/10 cursor-pointer">
                        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <!-- Modal Body (Scrollable) -->
                <div class="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
                    <!-- Form 1: Jurnal Mengajar -->
                    <div class="bg-slate-50/80 border border-slate-200/80 rounded-md p-4 space-y-3">
                        <div class="flex items-center justify-between">
                            <h4 class="font-bold text-slate-800 text-xs flex items-center gap-1.5 uppercase tracking-wider">
                                <svg class="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                Formulir Jurnal Mengajar Guru
                            </h4>
                            <span class="text-[10px] font-semibold text-slate-500">Status Jurnal: <strong class="text-amber-600">DRAFT</strong></span>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Materi Pembelajaran Pokok</label>
                                <input type="text"
                                       x-model="journalMaterial"
                                       class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                                       placeholder="Contoh: Implementasi REST API & JWT di Laravel">
                            </div>
                            <div>
                                <label class="block font-semibold text-slate-700 mb-1">Tujuan & Indikator Ketercapaian</label>
                                <input type="text"
                                       x-model="journalObjective"
                                       class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                                       placeholder="Contoh: Siswa mampu mengonfigurasi routing dan controller API">
                            </div>
                        </div>

                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Catatan KBM & Perilaku Siswa (Opsional)</label>
                            <textarea rows="2"
                                      class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                                      placeholder="Catatan tambahan jalannya sesi KBM, evaluasi, atau kendala perangkat..."></textarea>
                        </div>
                    </div>

                    <!-- Form 2: Absensi Siswa Terintegrasi Gerbang & Izin -->
                    <div class="space-y-3">
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                                <h4 class="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                                    <svg class="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                    Daftar Presensi Siswa Roster
                                </h4>
                                <p class="text-xs text-slate-500 mt-0.5">
                                    Status dapat diambil otomatis dari integrasi tap gerbang RFID dan izin tugas resmi.
                                </p>
                            </div>

                            <!-- TOMBOL SAKTI: Ambil Status Kehadiran Siswa -->
                            <button type="button"
                                    @click="syncGateAttendance()"
                                    :disabled="isSyncing"
                                    class="inline-flex items-center gap-2 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-md text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50">
                                <svg class="w-4 h-4" :class="isSyncing ? 'animate-spin' : ''" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                </svg>
                                <span x-text="isSyncing ? 'Menghubungkan Gate & Izin...' : '⚡ Ambil Status Kehadiran Siswa'"></span>
                            </button>
                        </div>

                        <!-- Toast Notification saat disinkronkan -->
                        <div x-show="syncSuccess"
                             x-transition
                             class="p-3 bg-emerald-50 border border-emerald-300 rounded-md text-emerald-800 text-xs flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                                </svg>
                                <span><strong>Sinkronisasi Berhasil:</strong> Data gerbang RFID dan dispensasi tugas resmi telah dihitung menjadi rekomendasi awal!</span>
                            </div>
                            <button @click="syncSuccess = false" class="text-emerald-700 hover:text-emerald-900 font-bold">×</button>
                        </div>

                        <!-- Table Roster Siswa & Absensi -->
                        <div class="border border-slate-200 rounded-md overflow-hidden shadow-2xs">
                            <table class="w-full text-left text-xs text-slate-600">
                                <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-semibold text-[10px]">
                                    <tr>
                                        <th class="px-4 py-2.5">Siswa</th>
                                        <th class="px-4 py-2.5">Tap Gerbang RFID</th>
                                        <th class="px-4 py-2.5">Izin / Tugas Resmi</th>
                                        <th class="px-4 py-2.5">Rekomendasi</th>
                                        <th class="px-4 py-2.5">Status Final Guru</th>
                                        <th class="px-4 py-2.5">Alasan Perubahan</th>
                                    </tr>
                                </thead>
                                <tbody class="divide-y divide-slate-100 bg-white">
                                    <template x-for="(student, index) in roster" :key="index">
                                        <tr class="hover:bg-slate-50/80 transition-colors">
                                            <!-- Siswa -->
                                            <td class="px-4 py-2.5">
                                                <div class="font-semibold text-slate-800" x-text="student.name"></div>
                                                <div class="text-[10px] text-slate-400 font-mono" x-text="student.nis"></div>
                                            </td>

                                            <!-- Tap Gerbang -->
                                            <td class="px-4 py-2.5">
                                                <span class="text-[11px] font-mono"
                                                      :class="student.gate_status === 'PRESENT' ? 'text-emerald-700 font-semibold' : (student.gate_status === 'LATE' ? 'text-amber-700 font-semibold' : 'text-slate-400')"
                                                      x-text="student.gate_tap"></span>
                                            </td>

                                            <!-- Izin Resmi -->
                                            <td class="px-4 py-2.5">
                                                <template x-if="student.permission">
                                                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 inline-block"
                                                          x-text="student.permission"></span>
                                                </template>
                                                <template x-if="!student.permission">
                                                    <span class="text-slate-300">-</span>
                                                </template>
                                            </td>

                                            <!-- Rekomendasi -->
                                            <td class="px-4 py-2.5">
                                                <span class="px-2 py-0.5 rounded text-[10px] font-bold"
                                                      :class="{
                                                          'bg-emerald-100 text-emerald-800': student.recommended_status === 'PRESENT',
                                                          'bg-blue-100 text-blue-800': student.recommended_status === 'OFFICIAL_DUTY',
                                                          'bg-amber-100 text-amber-800': student.recommended_status === 'LATE',
                                                          'bg-rose-100 text-rose-800': student.recommended_status === 'ABSENT'
                                                      }"
                                                      x-text="student.recommended_status"></span>
                                            </td>

                                            <!-- Status Final Guru (Dropdown) -->
                                            <td class="px-4 py-2.5">
                                                <select x-model="student.final_status"
                                                        @change="handleStatusChange(student)"
                                                        class="bg-white border border-slate-300 rounded px-2 py-1 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                                                        :class="{
                                                            'text-emerald-700': student.final_status === 'PRESENT',
                                                            'text-blue-700': student.final_status === 'OFFICIAL_DUTY',
                                                            'text-amber-700': student.final_status === 'LATE',
                                                            'text-rose-700': student.final_status === 'ABSENT'
                                                        }">
                                                    <option value="PRESENT">Hadir (PRESENT)</option>
                                                    <option value="LATE">Terlambat (LATE)</option>
                                                    <option value="OFFICIAL_DUTY">Tugas Luar (OFFICIAL_DUTY)</option>
                                                    <option value="SICK">Sakit (SICK)</option>
                                                    <option value="LEAVE">Izin (LEAVE)</option>
                                                    <option value="ABSENT">Alpa (ABSENT)</option>
                                                </select>
                                            </td>

                                            <!-- Catatan / Alasan Override -->
                                            <td class="px-4 py-2.5">
                                                <input type="text"
                                                       x-model="student.override_reason"
                                                       :disabled="student.final_status === student.recommended_status"
                                                       :placeholder="student.final_status !== student.recommended_status ? 'Wajib isi alasan perubahan...' : '-'"
                                                       class="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-[11px] disabled:opacity-40 focus:bg-white focus:outline-hidden">
                                            </td>
                                        </tr>
                                    </template>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <!-- Modal Footer Actions -->
                <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                    <button type="button"
                            @click="sessionModalOpen = false"
                            class="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-md text-xs font-semibold cursor-pointer">
                        Batal
                    </button>

                    <div class="flex items-center gap-2">
                        <button type="button"
                                @click="saveDraft()"
                                class="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md text-xs font-semibold cursor-pointer">
                            Simpan Draft
                        </button>
                        <button type="button"
                                @click="finalizeSession()"
                                class="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer">
                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>🔒 Finalisasi Absensi & Submit Jurnal</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Script Portal Sesi KBM (Alpine) -->
    <script>
    document.addEventListener('alpine:init', () => {
        Alpine.data('sesiKbmPortal', () => ({
            sessionModalOpen: false,
            isSyncing: false,
            syncSuccess: false,
            currentSession: {},
            journalMaterial: '',
            journalObjective: '',
            roster: @json($sampleRoster),

            openSessionModal(session) {
                this.currentSession = session;
                this.journalMaterial = session.learning_material || '';
                this.journalObjective = session.learning_objective || '';
                this.syncSuccess = false;
                this.sessionModalOpen = true;
            },

            syncGateAttendance() {
                this.isSyncing = true;
                setTimeout(() => {
                    this.isSyncing = false;
                    this.syncSuccess = true;
                }, 600);
            },

            handleStatusChange(student) {
                if (student.final_status !== student.recommended_status) {
                    student.is_overridden = true;
                    if (!student.override_reason) {
                        student.override_reason = 'Dikonfirmasi langsung oleh guru pengampu di kelas';
                    }
                } else {
                    student.is_overridden = false;
                    student.override_reason = null;
                }
            },

            saveDraft() {
                alert('Jurnal dan absensi berhasil disimpan sebagai DRAFT.');
                this.sessionModalOpen = false;
            },

            finalizeSession() {
                alert('Absensi berhasil difinalisasi dan jurnal disubmit ke Waka Kurikulum.');
                this.sessionModalOpen = false;
            }
        }));
    });
    </script>
</x-layouts.app>
