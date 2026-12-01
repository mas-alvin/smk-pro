<x-app-shell
    title="Matriks Pertemuan — {{ $code }}"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Absensi & Jurnal Mapel', 'href' => route('presensi.mapel')],
        ['label' => $code],
    ]"
>
    <div class="space-y-6">
        <x-page-header
            variant="detail"
            :backHref="route('presensi.mapel')"
            backTooltip="Kembali ke daftar mata pelajaran"
            title="{{ $code }} — Matriks Pertemuan Tatap Muka"
            description="Matriks kehadiran 16 rencana tatap muka. Klik kolom pertemuan (P1, P2, dst.) atau histori tanggal untuk melihat & memvalidasi absensi siswa dari tap gerbang."
        />

        <!-- Top Metadata Card + Histori Tanggal -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div class="lg:col-span-2 bg-white rounded-lg border border-slate-200/90 shadow-2xs p-5 space-y-4">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                        <h2 class="font-bold text-slate-900 text-sm md:text-base">Absensi Kelas: XII RPL 1 (Lab Komputer RPL 1)</h2>
                        <p class="text-xs text-slate-500 mt-0.5">Rekayasa Perangkat Lunak &bull; Kampus Putra</p>
                    </div>
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Tersinkron Tap Gerbang
                        </span>
                        <a href="{{ route('presensi.mapel.meeting', ['code' => $code, 'meeting' => 12]) }}" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs">
                            Buka Pertemuan ke-12 →
                        </a>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div class="space-y-2">
                        <div class="flex justify-between py-1 border-b border-slate-50"><span class="text-slate-500">Guru Pengampu</span><span class="font-semibold text-slate-800">Ahmad Fauzi, S.Kom</span></div>
                        <div class="flex justify-between py-1 border-b border-slate-50"><span class="text-slate-500">Status Tap Guru</span><span class="font-semibold text-emerald-700">Sudah Tap Gerbang (06:38 WIB)</span></div>
                        <div class="flex justify-between py-1"><span class="text-slate-500">Jadwal Mengajar</span><span class="font-medium text-slate-800">Selasa / 07:30–09:45 WIB</span></div>
                    </div>
                    <div class="space-y-2">
                        <div class="flex justify-between py-1 border-b border-slate-50"><span class="text-slate-500">Peserta Rombel</span><span class="font-semibold text-slate-800">32 Siswa</span></div>
                        <div class="flex justify-between py-1 border-b border-slate-50"><span class="text-slate-500">Target Tatap Muka</span><span class="font-semibold text-slate-800">16 Pertemuan (Min. 80%)</span></div>
                        <div class="pt-1">
                            <div class="flex justify-between text-[11px] font-semibold mb-1"><span class="text-slate-500">Realisasi Pertemuan</span><span class="text-emerald-700">12 dari 16 Pertemuan (75%)</span></div>
                            <div class="w-full bg-slate-200 h-2 rounded-full overflow-hidden"><div class="bg-emerald-500 h-full" style="width: 75%"></div></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Histori Tanggal Pertemuan -->
            <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-4 flex flex-col">
                <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-800 text-xs">Histori Tanggal Pertemuan</h3>
                        <p class="text-[11px] text-slate-500">Klik baris untuk buka detail pertemuan</p>
                    </div>
                    <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">12 Sesi</span>
                </div>
                <div class="mt-2.5 max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                    @foreach([12 => '01 Des 2026', 11 => '24 Nov 2026', 10 => '17 Nov 2026', 9 => '10 Nov 2026', 8 => '03 Nov 2026 (UTS)', 1 => '11 Sep 2026'] as $pNum => $pDate)
                        <a href="{{ route('presensi.mapel.meeting', ['code' => $code, 'meeting' => $pNum]) }}" class="py-2 px-2 -mx-2 rounded flex items-center justify-between gap-2 hover:bg-emerald-50/70 transition-colors">
                            <span class="font-semibold text-slate-700">ke-{{ $pNum }} &bull; {{ $pDate }}</span>
                            <span class="text-[10px] font-semibold text-emerald-700">Buka →</span>
                        </a>
                    @endforeach
                </div>
            </div>
        </div>

        <!-- Matriks Kehadiran Siswa (16 Rencana Tatap Muka) -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Matriks Kehadiran Siswa (16 Rencana Tatap Muka)</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Klik kolom P1 s.d. P16 untuk melihat daftar hadir &amp; menarik data tap gerbang pertemuan tersebut.</p>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-[11px] text-slate-600">
                    <thead class="bg-blue-600 text-white uppercase font-semibold text-[10px]">
                        <tr>
                            <th class="px-3 py-2.5">No</th>
                            <th class="px-3 py-2.5">NIS</th>
                            <th class="px-3 py-2.5 min-w-[160px]">Nama Siswa</th>
                            @for($p = 1; $p <= 16; $p++)
                                <th class="px-1.5 py-2.5 text-center {{ $p === 8 || $p === 16 ? 'bg-indigo-700' : ($p <= 12 ? 'bg-emerald-600' : 'bg-slate-500') }}">
                                    <a href="{{ route('presensi.mapel.meeting', ['code' => $code, 'meeting' => $p]) }}" class="block hover:underline">
                                        {{ $p === 8 ? 'UTS' : ($p === 16 ? 'UAS' : 'P' . $p) }}
                                    </a>
                                </th>
                            @endfor
                            <th class="px-2 py-2.5 text-center bg-emerald-700">H</th>
                            <th class="px-2 py-2.5 text-center bg-amber-600">I</th>
                            <th class="px-2 py-2.5 text-center bg-sky-600">S</th>
                            <th class="px-2 py-2.5 text-center bg-rose-600">A</th>
                            <th class="px-3 py-2.5 text-center">%</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-3 py-2.5 font-mono">1</td>
                            <td class="px-3 py-2.5 font-mono">2024001</td>
                            <td class="px-3 py-2.5 font-semibold text-slate-900">Randi Pangalila Putra</td>
                            @for($p = 1; $p <= 16; $p++)
                                <td class="px-1.5 py-2.5 text-center font-bold {{ $p <= 12 ? 'text-emerald-600' : 'text-slate-300' }}">{{ $p <= 12 ? '✓' : '-' }}</td>
                            @endfor
                            <td class="px-2 py-2.5 text-center font-bold text-emerald-700">12</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-3 py-2.5 text-center font-bold text-emerald-700">100%</td>
                        </tr>
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-3 py-2.5 font-mono">2</td>
                            <td class="px-3 py-2.5 font-mono">2024003</td>
                            <td class="px-3 py-2.5 font-semibold text-slate-900">Muhammad Zaky Al-Faruq</td>
                            @for($p = 1; $p <= 16; $p++)
                                <td class="px-1.5 py-2.5 text-center font-bold {{ $p === 12 ? 'text-indigo-600' : ($p <= 11 ? 'text-emerald-600' : 'text-slate-300') }}">{{ $p === 12 ? 'I' : ($p <= 11 ? '✓' : '-') }}</td>
                            @endfor
                            <td class="px-2 py-2.5 text-center font-bold text-emerald-700">11</td>
                            <td class="px-2 py-2.5 text-center font-bold text-indigo-700">1</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-3 py-2.5 text-center font-bold text-emerald-700">100%</td>
                        </tr>
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-3 py-2.5 font-mono">3</td>
                            <td class="px-3 py-2.5 font-mono">20260102</td>
                            <td class="px-3 py-2.5 font-semibold text-slate-900">Muhammad Ilham</td>
                            @for($p = 1; $p <= 16; $p++)
                                <td class="px-1.5 py-2.5 text-center font-bold {{ $p === 12 ? 'text-amber-600' : ($p <= 11 ? 'text-emerald-600' : 'text-slate-300') }}">{{ $p === 12 ? 'T' : ($p <= 11 ? '✓' : '-') }}</td>
                            @endfor
                            <td class="px-2 py-2.5 text-center font-bold text-emerald-700">12</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-3 py-2.5 text-center font-bold text-emerald-700">100%</td>
                        </tr>
                        <tr class="hover:bg-slate-50/70">
                            <td class="px-3 py-2.5 font-mono">4</td>
                            <td class="px-3 py-2.5 font-mono">20260105</td>
                            <td class="px-3 py-2.5 font-semibold text-slate-900">Bagus Setiawan</td>
                            @for($p = 1; $p <= 16; $p++)
                                <td class="px-1.5 py-2.5 text-center font-bold {{ $p === 12 ? 'text-rose-600' : ($p <= 11 ? 'text-emerald-600' : 'text-slate-300') }}">{{ $p === 12 ? 'A' : ($p <= 11 ? '✓' : '-') }}</td>
                            @endfor
                            <td class="px-2 py-2.5 text-center font-bold text-emerald-700">11</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center">0</td>
                            <td class="px-2 py-2.5 text-center font-bold text-rose-600">1</td>
                            <td class="px-3 py-2.5 text-center font-bold text-amber-700">91.7%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</x-app-shell>
