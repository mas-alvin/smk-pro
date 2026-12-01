<x-app-shell
    title="Role & Hak Akses"
    :breadcrumb="[
        ['label' => 'Beranda', 'href' => route('admin.dashboard')],
        ['label' => 'Role & Hak Akses'],
    ]"
>
    <div x-data="{
        activeRole: 'wali_kelas',
        activeRoleName: 'Wali Kelas',
        activeRoleScope: 'Scoped per Rombel',
        activeRoleUsers: '18 pengguna aktif menggunakan role ini',
        searchQuery: '',
        campusFilter: 'all',
        showRoleModal: false,
        showAssignModal: false,
        selectedUser: '',
        selectRole(slug, name, scope, usersText) {
            this.activeRole = slug;
            this.activeRoleName = name;
            this.activeRoleScope = scope;
            this.activeRoleUsers = usersText;
        },
        matchUser(name, campus) {
            const q = this.searchQuery.trim().toLowerCase();
            if (this.campusFilter !== 'all' && campus !== this.campusFilter) return false;
            if (q && !name.toLowerCase().includes(q)) return false;
            return true;
        }
    }" class="space-y-6">
        <x-page-header
            variant="list"
            title="Role & Hak Akses"
            description="Pengelolaan matriks permission per modul serta penugasan multi-role pengguna lintas aplikasi SSO (SMK Core, Akademik, dan Absensi)."
        />

        <!-- 4 Stat Cards (Data Statis) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <x-stat-card title="ROLE TERDAFTAR" value="8" unit="Role" subtitle="Hierarki otorisasi lembaga" color="emerald">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </x-stat-card>
            <x-stat-card title="PERMISSION NODE" value="35" unit="Izin" subtitle="Lihat, Buat, Ubah, Hapus, Approve" color="blue">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
            </x-stat-card>
            <x-stat-card title="PENGGUNA MULTI-ROLE" value="14" unit="Akun" subtitle="Aktif di > 1 role atau aplikasi" color="purple">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            </x-stat-card>
            <x-stat-card title="APLIKASI SATELIT SSO" value="4" unit="Aplikasi" subtitle="OAuth 2.0 Data Center aktif" color="orange">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 00-9.78 2.096A4.001 4.001 0 003 15z" /></svg>
            </x-stat-card>
        </div>

        <!-- Card 1: Matriks Permission per Role (Pure Static HTML) -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <h2 class="font-bold text-slate-900 text-sm md:text-base">Matriks Permission per Role (SMK Core &amp; Akademik)</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Pilih role di bawah untuk mengatur izin aksi per modul. Pengaturan ini berlaku di aplikasi pusat &amp; akademik.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" @click="showRoleModal = true" class="px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">
                        + Tambah Role Baru
                    </button>
                    <button type="button" @click="window.showToast('Matriks permission untuk role ' + activeRoleName + ' berhasil disimpan.')" class="px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs cursor-pointer">
                        Simpan Matrix Permission
                    </button>
                </div>
            </div>

            <!-- Role Switcher Pills -->
            <div class="px-4 sm:px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
                <button type="button" @click="selectRole('super_admin', 'Super Admin Pusat', 'Global Lembaga', '2 pengguna aktif menggunakan role ini')"
                        :class="activeRole === 'super_admin' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'"
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5">
                    <span>Super Admin Pusat</span>
                    <span class="px-1.5 rounded-full text-[10px] bg-black/10">2</span>
                </button>
                <button type="button" @click="selectRole('wakakur', 'Wakil Kurikulum (Akademik)', 'Kampus Putra & Putri', '2 pengguna aktif menggunakan role ini')"
                        :class="activeRole === 'wakakur' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'"
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5">
                    <span>Wakil Kurikulum (Akademik)</span>
                    <span class="px-1.5 rounded-full text-[10px] bg-black/10">2</span>
                </button>
                <button type="button" @click="selectRole('wali_kelas', 'Wali Kelas', 'Scoped per Rombel', '18 pengguna aktif menggunakan role ini')"
                        :class="activeRole === 'wali_kelas' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'"
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5">
                    <span>Wali Kelas</span>
                    <span class="px-1.5 rounded-full text-[10px] bg-black/10">18</span>
                </button>
                <button type="button" @click="selectRole('guru_bk', 'Guru Bimbingan Konseling (BK)', 'Scoped per Kampus', '4 pengguna aktif menggunakan role ini')"
                        :class="activeRole === 'guru_bk' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'"
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5">
                    <span>Guru Bimbingan Konseling (BK)</span>
                    <span class="px-1.5 rounded-full text-[10px] bg-black/10">4</span>
                </button>
                <button type="button" @click="selectRole('pembina_kos', 'Pembina Asrama & Anak Kos', 'Scoped Hunian', '6 pengguna aktif menggunakan role ini')"
                        :class="activeRole === 'pembina_kos' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'"
                        class="px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5">
                    <span>Pembina Asrama &amp; Anak Kos</span>
                    <span class="px-1.5 rounded-full text-[10px] bg-black/10">6</span>
                </button>
            </div>

            <!-- Active Role Strip -->
            <div class="px-4 sm:px-5 py-2.5 bg-emerald-50/50 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2">
                    <span class="font-bold text-emerald-900" x-text="activeRoleName">Wali Kelas</span>
                    <span class="px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-700 text-[10px] font-semibold" x-text="activeRoleScope">Scoped per Rombel</span>
                </div>
                <span class="text-[11px] text-emerald-800" x-text="activeRoleUsers">18 pengguna aktif menggunakan role ini</span>
            </div>

            <!-- Panel: Wali Kelas (Default) -->
            <div x-show="activeRole === 'wali_kelas'">
                <div class="md:hidden divide-y divide-slate-100 text-xs">
                    <div class="p-4 space-y-2">
                        <p class="font-semibold text-slate-900">Akademik &amp; Jadwal</p>
                        <div class="grid grid-cols-2 gap-2">
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" checked class="rounded text-emerald-600"><span>Lihat</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" class="rounded text-emerald-600"><span>Buat</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" class="rounded text-emerald-600"><span>Ubah</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" class="rounded text-emerald-600"><span>Approve</span></label>
                        </div>
                    </div>
                    <div class="p-4 space-y-2">
                        <p class="font-semibold text-slate-900">Wali Kelas &amp; Bimbingan Konseling</p>
                        <div class="grid grid-cols-2 gap-2">
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" checked class="rounded text-emerald-600"><span>Lihat</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" checked class="rounded text-emerald-600"><span>Buat</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" checked class="rounded text-emerald-600"><span>Ubah</span></label>
                            <label class="flex items-center gap-2 p-2 rounded border border-slate-200 bg-slate-50"><input type="checkbox" checked class="rounded text-emerald-600"><span>Approve</span></label>
                        </div>
                    </div>
                </div>
                <div class="hidden md:block overflow-x-auto">
                    <table class="w-full text-left text-xs text-slate-600">
                        <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                            <tr>
                                <th class="px-5 py-3">Modul / Fitur Aplikasi</th>
                                <th class="px-4 py-3 text-center">Lihat</th>
                                <th class="px-4 py-3 text-center">Buat</th>
                                <th class="px-4 py-3 text-center">Ubah</th>
                                <th class="px-4 py-3 text-center">Hapus</th>
                                <th class="px-4 py-3 text-center">Approve / Ekspor</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100">
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Akademik &amp; Jadwal</p><p class="text-[11px] text-slate-400">Jadwal pelajaran, rombel, mapel, dan kalender</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Direktori Siswa &amp; Anak Kos</p><p class="text-[11px] text-slate-400">Data induk siswa, domisili kos/asrama, mutasi</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Guru &amp; Penugasan Kampus</p><p class="text-[11px] text-slate-400">Direktori guru, jadwal multi-lokasi, staf</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Wali Kelas &amp; Bimbingan Konseling</p><p class="text-[11px] text-slate-400">Perwalian kelas, konseling, poin kedisiplinan</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Kesiswaan, Perizinan &amp; Kos</p><p class="text-[11px] text-slate-400">Pengajuan izin, takzir, kamar asrama &amp; rumah kos</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Monitoring Presensi &amp; Gate</p><p class="text-[11px] text-slate-400">Rekap tap gerbang RFID dan kartu pintar civitas</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                            <tr class="hover:bg-slate-50/70"><td class="px-5 py-3.5"><p class="font-semibold text-slate-800">Pengaturan, Satelit SSO &amp; RBAC</p><p class="text-[11px] text-slate-400">Lembaga, client OAuth 2.0, role &amp; hak akses</p></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Panel: Super Admin Pusat -->
            <div x-show="activeRole === 'super_admin'" style="display: none;" class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr><th class="px-5 py-3">Modul / Fitur Aplikasi</th><th class="px-4 py-3 text-center">Lihat</th><th class="px-4 py-3 text-center">Buat</th><th class="px-4 py-3 text-center">Ubah</th><th class="px-4 py-3 text-center">Hapus</th><th class="px-4 py-3 text-center">Approve / Ekspor</th></tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Akademik &amp; Jadwal</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Direktori Siswa &amp; Anak Kos</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Guru &amp; Penugasan Kampus</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Wali Kelas &amp; Bimbingan Konseling</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Kesiswaan, Perizinan &amp; Kos</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Monitoring Presensi &amp; Gate</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Pengaturan, Satelit SSO &amp; RBAC</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td></tr>
                    </tbody>
                </table>
            </div>

            <!-- Panel: Wakakur / Guru BK / Pembina Kos -->
            <div x-show="activeRole === 'wakakur' || activeRole === 'guru_bk' || activeRole === 'pembina_kos'" style="display: none;" class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr><th class="px-5 py-3">Modul / Fitur Aplikasi</th><th class="px-4 py-3 text-center">Lihat</th><th class="px-4 py-3 text-center">Buat</th><th class="px-4 py-3 text-center">Ubah</th><th class="px-4 py-3 text-center">Hapus</th><th class="px-4 py-3 text-center">Approve / Ekspor</th></tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Akademik &amp; Jadwal</td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'wakakur' || activeRole === 'guru_bk'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Direktori Siswa &amp; Anak Kos</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Wali Kelas &amp; Bimbingan Konseling</td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole !== 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'wakakur'" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Kesiswaan, Perizinan &amp; Kos</td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'guru_bk' || activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                        <tr><td class="px-5 py-3.5 font-semibold text-slate-800">Monitoring Presensi &amp; Gate</td><td class="px-4 py-3.5 text-center"><input type="checkbox" checked class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" :checked="activeRole === 'pembina_kos'" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td><td class="px-4 py-3.5 text-center"><input type="checkbox" class="w-4 h-4 rounded text-emerald-600"></td></tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Card 2: Penugasan Multi-Role Pengguna & Scope (Pure Static HTML) -->
        <div class="bg-white rounded-lg border border-slate-200/90 shadow-2xs overflow-hidden">
            <div class="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h3 class="font-bold text-slate-800 text-sm md:text-base">Penugasan Multi-Role Pengguna &amp; Scope (SSO Data Center)</h3>
                    <p class="text-xs text-slate-500 mt-0.5">Satu akun dapat memiliki lebih dari satu role di aplikasi yang sama maupun role berbeda di SMK Absensi.</p>
                </div>

                <div class="flex items-center gap-2 sm:gap-2.5 flex-wrap w-full md:w-auto">
                    <div class="relative w-full sm:w-52">
                        <input type="text" x-model="searchQuery" placeholder="Cari nama pengguna..." class="bg-slate-50 border border-slate-200 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 w-full" />
                        <svg class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>
                    <select x-model="campusFilter" class="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <option value="all">Semua Kampus</option>
                        <option value="Putra">Kampus Putra</option>
                        <option value="Putri">Kampus Putri</option>
                        <option value="Putra & Putri">Putra &amp; Putri</option>
                    </select>
                    <button type="button" @click="selectedUser = ''; showAssignModal = true" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer transition-colors">
                        + Tetapkan Role Pengguna
                    </button>
                </div>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs text-slate-600">
                    <thead class="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                            <th class="px-5 py-3">Pengguna &amp; NIP</th>
                            <th class="px-5 py-3">Aplikasi Terhubung</th>
                            <th class="px-5 py-3">Role &amp; Scope Penugasan</th>
                            <th class="px-5 py-3">Kampus</th>
                            <th class="px-5 py-3">Status</th>
                            <th class="px-5 py-3 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <tr x-show="matchUser('Ahmad Fauzi, S.Kom.', 'Putra & Putri')" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">Ahmad Fauzi, S.Kom.</p><p class="text-[11px] text-slate-400 font-mono">198804152015051001</p></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">SMK Core &amp; Akademik + SMK Absensi</td>
                            <td class="px-5 py-3.5"><span class="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Wali Kelas (XII RPL 1) + Guru BK • Admin Absensi</span></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Putra &amp; Putri</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">ACTIVE</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedUser = 'Ahmad Fauzi, S.Kom.'; showAssignModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button></td>
                        </tr>
                        <tr x-show="matchUser('Siti Aminah, M.Kom.', 'Putra')" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">Siti Aminah, M.Kom.</p><p class="text-[11px] text-slate-400 font-mono">199002112016032004</p></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">SMK Core &amp; Akademik + SMK Absensi</td>
                            <td class="px-5 py-3.5"><span class="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Wali Kelas (XI RPL 1) • Guru Mapel</span></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Putra</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">ACTIVE</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedUser = 'Siti Aminah, M.Kom.'; showAssignModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button></td>
                        </tr>
                        <tr x-show="matchUser('H. Mulyadi, S.E.', 'Putra & Putri')" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">H. Mulyadi, S.E.</p><p class="text-[11px] text-slate-400 font-mono">197809102008011005</p></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Semua Aplikasi SSO</td>
                            <td class="px-5 py-3.5"><span class="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Super Admin Pusat • Kepala Unit SMK</span></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Putra &amp; Putri</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">ACTIVE</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedUser = 'H. Mulyadi, S.E.'; showAssignModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button></td>
                        </tr>
                        <tr x-show="matchUser('Fatimah Zahra, M.Pd.', 'Putri')" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">Fatimah Zahra, M.Pd.</p><p class="text-[11px] text-slate-400 font-mono">198905052015042001</p></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">SMK Core &amp; Akademik</td>
                            <td class="px-5 py-3.5"><span class="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Wakakur (Akademik) • Wali Kelas (XI TB 1)</span></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Putri</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">ACTIVE</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedUser = 'Fatimah Zahra, M.Pd.'; showAssignModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button></td>
                        </tr>
                        <tr x-show="matchUser('Ust. Fikri Hasan', 'Putra')" class="hover:bg-slate-50/70 transition-colors">
                            <td class="px-5 py-3.5"><p class="font-semibold text-slate-900">Ust. Fikri Hasan</p><p class="text-[11px] text-slate-400 font-mono">STF-2021009</p></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">SMK Core &amp; Akademik + SMK Absensi</td>
                            <td class="px-5 py-3.5"><span class="inline-block px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">Pembina Asrama &amp; Anak Kos • Petugas Piket</span></td>
                            <td class="px-5 py-3.5 text-xs font-medium text-slate-700">Putra</td>
                            <td class="px-5 py-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">ACTIVE</span></td>
                            <td class="px-5 py-3.5 text-right"><button type="button" @click="selectedUser = 'Ust. Fikri Hasan'; showAssignModal = true" class="text-xs text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer">Atur Multi-Role →</button></td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="p-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                <span>Menampilkan 1 sampai 5 dari 5 entri penugasan SSO</span>
                <div class="flex items-center gap-1.5">
                    <button type="button" disabled class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-400">Sebelumnya</button>
                    <button type="button" disabled class="px-2.5 py-1 rounded border border-slate-200 bg-white text-slate-400">Selanjutnya</button>
                </div>
            </div>
        </div>

        <!-- Modal Tambah Role Baru -->
        <div x-show="showRoleModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showRoleModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-md w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 class="font-bold text-slate-900 text-sm md:text-base">Tambah Role RBAC Baru</h3>
                    <button type="button" @click="showRoleModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Nama Role</label>
                        <input type="text" placeholder="Contoh: Operator Rapor / Koordinator PKL" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Slug Kode Role</label>
                            <input type="text" placeholder="operator_pkl" class="w-full bg-white border border-slate-200 rounded-md px-3 py-2 font-mono">
                        </div>
                        <div>
                            <label class="block font-semibold text-slate-700 mb-1">Batasan Scope</label>
                            <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                                <option>Global Lembaga</option>
                                <option>Scoped per Kampus</option>
                                <option>Scoped per Rombel</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showRoleModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showRoleModal = false; window.showToast('Role RBAC baru berhasil dibuat.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Role</button>
                </div>
            </div>
        </div>

        <!-- Modal Tetapkan Multi-Role Lintas Aplikasi -->
        <div x-show="showAssignModal" class="fixed inset-0 z-50 overflow-y-auto p-4 flex items-center justify-center" style="display: none;">
            <div @click="showAssignModal = false" class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"></div>
            <div class="relative bg-white rounded-lg max-w-lg w-full p-6 shadow-2xl border border-slate-200 z-10 text-xs">
                <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                        <h3 class="font-bold text-slate-900 text-sm md:text-base">Atur Penugasan Multi-Role Pengguna</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5" x-text="selectedUser || 'Tetapkan role SSO untuk SMK Core, Akademik & Absensi'"></p>
                    </div>
                    <button type="button" @click="showAssignModal = false" class="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">✕</button>
                </div>
                <div class="space-y-3 mt-4">
                    <div>
                        <label class="block font-semibold text-slate-700 mb-1">Pengguna (Akun SSO Data Center)</label>
                        <input type="text" x-model="selectedUser" placeholder="Cari nama guru atau staf..." class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                    </div>
                    <div class="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                        <p class="font-bold text-slate-800 text-[11px] uppercase tracking-wider">1. Role di SMK Core &amp; Akademik (Bisa &gt; 1 Role)</p>
                        <div class="grid grid-cols-2 gap-2">
                            <label class="flex items-center gap-2 bg-white p-2 rounded border border-slate-200 cursor-pointer"><input type="checkbox" checked class="rounded text-emerald-600"><span>Wali Kelas (XII RPL 1)</span></label>
                            <label class="flex items-center gap-2 bg-white p-2 rounded border border-slate-200 cursor-pointer"><input type="checkbox" checked class="rounded text-emerald-600"><span>Guru BK (Kampus Putra)</span></label>
                            <label class="flex items-center gap-2 bg-white p-2 rounded border border-slate-200 cursor-pointer"><input type="checkbox" class="rounded text-emerald-600"><span>Wakakur / Akademik</span></label>
                            <label class="flex items-center gap-2 bg-white p-2 rounded border border-slate-200 cursor-pointer"><input type="checkbox" class="rounded text-emerald-600"><span>Super Admin Pusat</span></label>
                        </div>
                    </div>
                    <div class="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
                        <p class="font-bold text-slate-800 text-[11px] uppercase tracking-wider">2. Role di Aplikasi SMK Absensi (SSO Terpisah)</p>
                        <select class="w-full bg-white border border-slate-200 rounded-md px-3 py-2">
                            <option>Admin Absensi (Akses Penuh)</option>
                            <option>Guru Pengampu Mapel</option>
                            <option>Petugas Piket Harian</option>
                            <option>Satpam Gerbang RFID</option>
                            <option>Pembina Asrama &amp; Kos</option>
                            <option>Tidak Memiliki Akses</option>
                        </select>
                    </div>
                </div>
                <div class="mt-5 flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" @click="showAssignModal = false" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer">Batal</button>
                    <button type="button" @click="showAssignModal = false; window.showToast('Penugasan multi-role lintas aplikasi berhasil disimpan.')" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-semibold cursor-pointer">Simpan Penugasan</button>
                </div>
            </div>
        </div>
    </div>
</x-app-shell>
