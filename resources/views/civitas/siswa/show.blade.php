@php
    $terms = config('institution.terms');
    $studentSingular = $terms['student'];
    $studentGroup = $terms['student_group'];
    $studentDir = $terms['student_directory'];
    $dormStatus = $student['type'] === 'Mukim' ? $terms['dorm_boarder'] : $terms['dorm_day'];
@endphp

<x-app-shell
    :title="$student['name'] . ' — Detail ' . $studentSingular"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => $studentDir, 'href' => route('civitas.siswa.index')],
        ['label' => $student['name']],
    ]"
>
    <div x-data="{ tab: 'profil' }" class="space-y-6">
        <x-page-header
            variant="detail"
            :backHref="route('civitas.siswa.index')"
            backTooltip="Kembali ke daftar"
            :title="$student['name']"
            description="NIS {{ $student['nis'] }} • NISN {{ $student['nisn'] }} • {{ $student['rombel'] }} (Kampus {{ $student['campus'] }})"
            :primaryAction="['label' => 'Edit Data', 'onClick' => 'tab = \'profil\'']"
            :secondaryActions="[
                ['label' => 'Cetak Kartu RFID', 'href' => route('civitas.siswa.rfid')],
                ['label' => 'Riwayat Perizinan', 'href' => route('kesiswaan.perizinan')],
            ]"
        />

        <!-- Detail Segmented Tabs -->
        <div class="border-b border-slate-200 flex items-center gap-1 overflow-x-auto">
            <button type="button"
                    @click="tab = 'profil'"
                    class="px-4 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer"
                    :class="tab === 'profil' ? 'border-emerald-600 text-emerald-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'">
                Profil &amp; Identitas
            </button>
            <button type="button"
                    @click="tab = 'akademik'"
                    class="px-4 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer"
                    :class="tab === 'akademik' ? 'border-emerald-600 text-emerald-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'">
                Rombel &amp; Akademik
            </button>
            <button type="button"
                    @click="tab = 'presensi'"
                    class="px-4 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer"
                    :class="tab === 'presensi' ? 'border-emerald-600 text-emerald-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'">
                Kartu RFID &amp; Presensi
            </button>
        </div>

        <!-- Tab 1: Profil -->
        <div x-show="tab === 'profil'" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2 bg-white rounded-lg border border-slate-200/90 p-6 shadow-2xs space-y-4">
                <h2 class="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">Informasi Utama {{ $studentSingular }}</h2>
                <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                        <dt class="text-slate-500">Nama Lengkap</dt>
                        <dd class="font-semibold text-slate-900 mt-0.5">{{ $student['name'] }}</dd>
                    </div>
                    <div>
                        <dt class="text-slate-500">Akun SSO</dt>
                        <dd class="font-mono text-slate-800 mt-0.5">{{ $student['sso_account'] }}</dd>
                    </div>
                    <div>
                        <dt class="text-slate-500">NIS / NISN</dt>
                        <dd class="font-mono text-slate-800 mt-0.5">{{ $student['nis'] }} / {{ $student['nisn'] }}</dd>
                    </div>
                    <div>
                        <dt class="text-slate-500">Kampus &amp; Rombel</dt>
                        <dd class="font-semibold text-slate-800 mt-0.5">{{ $student['rombel'] }} (Kampus {{ $student['campus'] }})</dd>
                    </div>
                    <div>
                        <dt class="text-slate-500">Status Tempat Tinggal</dt>
                        <dd class="font-semibold text-emerald-700 mt-0.5">{{ $dormStatus }}</dd>
                    </div>
                    <div>
                        <dt class="text-slate-500">Keterangan Domisili</dt>
                        <dd class="text-slate-800 mt-0.5">{{ $student['dorm'] }}</dd>
                    </div>
                </dl>
            </div>

            <div class="bg-white rounded-lg border border-slate-200/90 p-6 shadow-2xs space-y-4">
                <h2 class="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">Identitas Kartu Pintar</h2>
                <div class="space-y-3 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="text-slate-500">UID RFID</span>
                        <span class="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800">{{ $student['rfid_uid'] }}</span>
                    </div>
                    <div class="flex items-center justify-between">
                        <span class="text-slate-500">Status</span>
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">{{ $student['status'] }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Tab 2: Akademik -->
        <div x-show="tab === 'akademik'" class="bg-white rounded-lg border border-slate-200/90 p-6 shadow-2xs text-xs space-y-3" style="display: none;">
            <h2 class="text-sm font-semibold text-slate-900">Riwayat Penempatan Rombongan Belajar</h2>
            <p class="text-slate-600">Terdaftar aktif pada kelas <span class="font-semibold text-slate-900">{{ $student['rombel'] }}</span> (Tahun Ajaran 2026/2027).</p>
        </div>

        <!-- Tab 3: Presensi -->
        <div x-show="tab === 'presensi'" class="bg-white rounded-lg border border-slate-200/90 p-6 shadow-2xs text-xs space-y-3" style="display: none;">
            <h2 class="text-sm font-semibold text-slate-900">Ringkasan Kehadiran Gerbang</h2>
            <p class="text-slate-600">Kartu RFID <span class="font-mono font-semibold">{{ $student['rfid_uid'] }}</span> berstatus aktif dan tersinkronisasi dengan terminal gerbang Kampus {{ $student['campus'] }}.</p>
        </div>
    </div>
</x-app-shell>
