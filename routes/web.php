<?php
// PATH: smk/routes/web.php  (TIMPA FILE LAMA)

use App\Http\Controllers\AcademicCalendarEventController;
use App\Http\Controllers\AcademicScheduleController;
use App\Http\Controllers\AcademicYearController;
use App\Http\Controllers\AnalyticsDashboardController;
use App\Http\Controllers\AttendancePermissionController;
use App\Http\Controllers\AttendanceRuleController;
use App\Http\Controllers\Auth\SsoController;
use App\Http\Controllers\AutomaticAttendanceController;
use App\Http\Controllers\BackofficeApi\BackofficeStudentController;
use App\Http\Controllers\BkFollowUpController;
use App\Http\Controllers\CardTemplateController;
use App\Http\Controllers\DormitoryController;
use App\Http\Controllers\GateAttendanceController;
use App\Http\Controllers\HomeroomAssignmentController;
use App\Http\Controllers\LessonJournalController;
use App\Http\Controllers\MajorController;
use App\Http\Controllers\NotificationLogController;
use App\Http\Controllers\PermissionTypeController;
use App\Http\Controllers\PersonCredentialController;
use App\Http\Controllers\PointCategoryController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PromotionGraduationController;
use App\Http\Controllers\RbacController;
use App\Http\Controllers\SchoolClassController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StudentAdmissionController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\StudentMutationController;
use App\Http\Controllers\StudentPointController;
use App\Http\Controllers\SubjectController;
use App\Http\Controllers\SystemSettingController;
use App\Http\Controllers\TeacherAssignmentController;
use App\Http\Controllers\TeacherController;
use App\Http\Middleware\SsoAuthenticate;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::get('/login', [SsoController::class, 'redirectToProvider'])->name('sso.login')->withoutMiddleware('sso');
    Route::get('/callback', [SsoController::class, 'callback'])->name('auth.callback')->withoutMiddleware('sso');
    Route::get('/logout', [SsoController::class, 'logout'])->name('sso.logout')->withoutMiddleware('sso');
    Route::get('/applications', [SsoController::class, 'applications'])->middleware('sso')->name('sso.applications');
});

Route::middleware('sso')->group(function () {
    // Dashboard Utama & Profil Akun
    Route::get('/', [AnalyticsDashboardController::class, 'index'])->middleware('permission:dashboard.view')->name('home');
    Route::get('/admin/dashboard', [AnalyticsDashboardController::class, 'index'])->middleware('permission:dashboard.view')->name('admin.dashboard');
    Route::get('/admin/dashboard/summary', [AnalyticsDashboardController::class, 'summary'])->middleware('permission:dashboard.view')->name('admin.dashboard.summary');
    Route::get('/profil', [ProfileController::class, 'index'])->middleware('permission:profil.view')->name('profil');
    Route::post('/profil', [ProfileController::class, 'update'])->middleware('permission:profil.update')->name('profil.update');
    Route::put('/profil/password', [ProfileController::class, 'updatePassword'])->middleware('permission:profil.update')->name('profil.password');

    // Modul SMK Akademik & Kurikulum
    Route::prefix('akademik')->name('akademik.')->group(function () {
        Route::get('/', [AcademicScheduleController::class, 'index'])->middleware('permission:akademik.jadwal.view')->name('index');
        Route::get('/jadwal', [AcademicScheduleController::class, 'index'])->middleware('permission:akademik.jadwal.view')->name('jadwal');
        Route::get('/jadwal/matrix', [AcademicScheduleController::class, 'matrix'])->middleware('permission:akademik.jadwal.view')->name('jadwal.matrix');
        Route::get('/jadwal/records', [AcademicScheduleController::class, 'records'])->middleware('permission:akademik.jadwal.view')->name('jadwal.records');
        Route::post('/jadwal/hari-libur', [AcademicScheduleController::class, 'updateWeeklyHoliday'])->middleware('permission:akademik.jadwal.settings')->name('jadwal.weekly-holiday');
        Route::post('/jadwal/kelola-jp', [AcademicScheduleController::class, 'updateJpSlots'])->middleware('permission:akademik.jadwal.settings')->name('jadwal.jp-slots');
        Route::get('/jadwal/{schedule}', [AcademicScheduleController::class, 'show'])->whereNumber('schedule')->middleware('permission:akademik.jadwal.view')->name('jadwal.show');
        Route::post('/jadwal', [AcademicScheduleController::class, 'store'])->middleware('permission:akademik.jadwal.create')->name('jadwal.store');
        Route::put('/jadwal/{schedule}', [AcademicScheduleController::class, 'update'])->whereNumber('schedule')->middleware('permission:akademik.jadwal.update')->name('jadwal.update');
        Route::delete('/jadwal/{schedule}', [AcademicScheduleController::class, 'destroy'])->whereNumber('schedule')->middleware('permission:akademik.jadwal.delete')->name('jadwal.destroy');

        Route::get('/tahun-ajaran', [AcademicYearController::class, 'index'])->middleware('permission:akademik.tahun_ajaran.view')->name('tahun-ajaran');
        Route::get('/tahun-ajaran/records', [AcademicYearController::class, 'records'])->middleware('permission:akademik.tahun_ajaran.view')->name('tahun-ajaran.records');
        Route::get('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'show'])->whereNumber('academicYear')->middleware('permission:akademik.tahun_ajaran.view')->name('tahun-ajaran.show');
        Route::post('/tahun-ajaran', [AcademicYearController::class, 'store'])->middleware('permission:akademik.tahun_ajaran.create')->name('tahun-ajaran.store');
        Route::put('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'update'])->whereNumber('academicYear')->middleware('permission:akademik.tahun_ajaran.update')->name('tahun-ajaran.update');
        Route::patch('/tahun-ajaran/{academicYear}/activate', [AcademicYearController::class, 'activate'])->whereNumber('academicYear')->middleware('permission:akademik.tahun_ajaran.activate')->name('tahun-ajaran.activate');
        Route::delete('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'destroy'])->whereNumber('academicYear')->middleware('permission:akademik.tahun_ajaran.delete')->name('tahun-ajaran.destroy');

        Route::get('/jurusan', [MajorController::class, 'index'])->middleware('permission:akademik.jurusan.view')->name('jurusan');
        Route::get('/jurusan/records', [MajorController::class, 'records'])->middleware('permission:akademik.jurusan.view')->name('jurusan.records');
        Route::get('/jurusan/{major}', [MajorController::class, 'show'])->whereNumber('major')->middleware('permission:akademik.jurusan.view')->name('jurusan.show');
        Route::post('/jurusan', [MajorController::class, 'store'])->middleware('permission:akademik.jurusan.create')->name('jurusan.store');
        Route::put('/jurusan/{major}', [MajorController::class, 'update'])->whereNumber('major')->middleware('permission:akademik.jurusan.update')->name('jurusan.update');
        Route::delete('/jurusan/{major}', [MajorController::class, 'destroy'])->whereNumber('major')->middleware('permission:akademik.jurusan.delete')->name('jurusan.destroy');

        Route::get('/rombel', [SchoolClassController::class, 'index'])->middleware('permission:akademik.rombel.view')->name('rombel');
        Route::get('/rombel/records', [SchoolClassController::class, 'records'])->middleware('permission:akademik.rombel.view')->name('rombel.records');
        Route::get('/rombel/{schoolClass}', [SchoolClassController::class, 'show'])->whereNumber('schoolClass')->middleware('permission:akademik.rombel.view')->name('rombel.show');
        Route::post('/rombel', [SchoolClassController::class, 'store'])->middleware('permission:akademik.rombel.create')->name('rombel.store');
        Route::put('/rombel/{schoolClass}', [SchoolClassController::class, 'update'])->whereNumber('schoolClass')->middleware('permission:akademik.rombel.update')->name('rombel.update');
        Route::delete('/rombel/{schoolClass}', [SchoolClassController::class, 'destroy'])->whereNumber('schoolClass')->middleware('permission:akademik.rombel.delete')->name('rombel.destroy');

        Route::get('/mapel', [SubjectController::class, 'index'])->middleware('permission:akademik.mapel.view')->name('mapel');
        Route::get('/mapel/records', [SubjectController::class, 'records'])->middleware('permission:akademik.mapel.view')->name('mapel.records');
        Route::get('/mapel/{subject}', [SubjectController::class, 'show'])->whereNumber('subject')->middleware('permission:akademik.mapel.view')->name('mapel.show');
        Route::post('/mapel', [SubjectController::class, 'store'])->middleware('permission:akademik.mapel.create')->name('mapel.store');
        Route::put('/mapel/{subject}', [SubjectController::class, 'update'])->whereNumber('subject')->middleware('permission:akademik.mapel.update')->name('mapel.update');
        Route::delete('/mapel/{subject}', [SubjectController::class, 'destroy'])->whereNumber('subject')->middleware('permission:akademik.mapel.delete')->name('mapel.destroy');

        Route::get('/kalender', [AcademicCalendarEventController::class, 'index'])->middleware('permission:akademik.kalender.view')->name('kalender');
        Route::get('/kalender/records', [AcademicCalendarEventController::class, 'records'])->middleware('permission:akademik.kalender.view')->name('kalender.records');
        Route::get('/kalender/month', [AcademicCalendarEventController::class, 'month'])->middleware('permission:akademik.kalender.view')->name('kalender.month');
        Route::get('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'show'])->whereNumber('calendarEvent')->middleware('permission:akademik.kalender.view')->name('kalender.show');
        Route::post('/kalender', [AcademicCalendarEventController::class, 'store'])->middleware('permission:akademik.kalender.create')->name('kalender.store');
        Route::put('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'update'])->whereNumber('calendarEvent')->middleware('permission:akademik.kalender.update')->name('kalender.update');
        Route::delete('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'destroy'])->whereNumber('calendarEvent')->middleware('permission:akademik.kalender.delete')->name('kalender.destroy');

        Route::get('/kenaikan', [PromotionGraduationController::class, 'index'])->middleware('permission:akademik.kenaikan.view')->name('kenaikan');
        Route::get('/kenaikan/candidates', [PromotionGraduationController::class, 'candidates'])->middleware('permission:akademik.kenaikan.view')->name('kenaikan.candidates');
        Route::get('/kenaikan/history', [PromotionGraduationController::class, 'history'])->middleware('permission:akademik.kenaikan.view')->name('kenaikan.history');
        Route::get('/kenaikan/history/{id}', [PromotionGraduationController::class, 'showHistoryDetail'])->whereNumber('id')->middleware('permission:akademik.kenaikan.view')->name('kenaikan.history.show');
        Route::post('/kenaikan/promote', [PromotionGraduationController::class, 'promote'])->middleware('permission:akademik.kenaikan.promote')->name('kenaikan.promote');
        Route::post('/kenaikan/graduate', [PromotionGraduationController::class, 'graduate'])->middleware('permission:akademik.kenaikan.graduate')->name('kenaikan.graduate');
        Route::inertia('/sesi', 'Akademik/Jadwal')->middleware('permission:akademik.jadwal.view')->name('sesi');
    });

    // Modul Manajemen Pengguna & Civitas
    Route::prefix('civitas')->name('civitas.')->group(function () {
        // 1. Siswa
        Route::get('/siswa', [StudentController::class, 'index'])->middleware('permission:civitas.siswa.view')->name('siswa.index');
        Route::get('/siswa/records', [StudentController::class, 'records'])->middleware('permission:civitas.siswa.view')->name('siswa.records');
        Route::post('/siswa/admission/check', [StudentAdmissionController::class, 'check'])->middleware('permission:civitas.siswa.create')->name('siswa.admission.check');
        Route::post('/siswa/admission/confirm', [StudentAdmissionController::class, 'confirm'])->middleware('permission:civitas.siswa.create')->name('siswa.admission.confirm');
        Route::post('/siswa/sync', [StudentAdmissionController::class, 'sync'])->middleware('permission:civitas.siswa.create')->name('siswa.sync');
        Route::post('/siswa', [StudentController::class, 'store'])->middleware('permission:civitas.siswa.create')->name('siswa.store');
        Route::get('/siswa/{student}/detail', [StudentController::class, 'showDetail'])->middleware('permission:civitas.siswa.view')->name('siswa.detail');
        Route::put('/siswa/{student}', [StudentController::class, 'update'])->whereNumber('student')->middleware('permission:civitas.siswa.update')->name('siswa.update');
        Route::post('/siswa/{student}/rfid', [StudentController::class, 'pairRfid'])->whereNumber('student')->middleware('permission:civitas.siswa.update')->name('siswa.rfid.pair');
        Route::delete('/siswa/{student}', [StudentController::class, 'destroy'])->whereNumber('student')->middleware('permission:civitas.siswa.delete')->name('siswa.destroy');

        Route::get('/siswa/rfid/records', [PersonCredentialController::class, 'records'])->middleware('permission:civitas.siswa.view')->name('siswa.rfid.records');
        Route::get('/siswa/rfid/{credential}', [PersonCredentialController::class, 'show'])->whereNumber('credential')->middleware('permission:civitas.siswa.view')->name('siswa.rfid.show');
        Route::post('/siswa/rfid', [PersonCredentialController::class, 'store'])->middleware('permission:civitas.siswa.update')->name('siswa.rfid.store');
        Route::put('/siswa/rfid/{credential}', [PersonCredentialController::class, 'update'])->whereNumber('credential')->middleware('permission:civitas.siswa.update')->name('siswa.rfid.update');
        Route::patch('/siswa/rfid/{credential}/unlink', [PersonCredentialController::class, 'unlink'])->whereNumber('credential')->middleware('permission:civitas.siswa.update')->name('siswa.rfid.unlink');
        Route::patch('/siswa/rfid/{credential}/toggle-block', [PersonCredentialController::class, 'toggleBlock'])->whereNumber('credential')->middleware('permission:civitas.siswa.update')->name('siswa.rfid.toggle-block');

        Route::get('/siswa/mutasi', [StudentMutationController::class, 'index'])->middleware('permission:civitas.mutasi.view')->name('siswa.mutasi');
        Route::get('/siswa/mutasi/records', [StudentMutationController::class, 'records'])->middleware('permission:civitas.mutasi.view')->name('siswa.mutasi.records');
        Route::get('/siswa/mutasi/{mutation}', [StudentMutationController::class, 'show'])->whereNumber('mutation')->middleware('permission:civitas.mutasi.view')->name('siswa.mutasi.show');
        Route::post('/siswa/mutasi', [StudentMutationController::class, 'store'])->middleware('permission:civitas.mutasi.create')->name('siswa.mutasi.store');

        Route::get('/siswa/rfid', fn () => abort(404));
        Route::get('/siswa/{id}', [StudentController::class, 'showPage'])->middleware('permission:civitas.siswa.view')->name('siswa.show');

        // 2. Guru & Asatidz
        Route::get('/guru', [TeacherController::class, 'index'])->middleware('permission:civitas.guru.view')->name('guru.index');
        Route::get('/guru/records', [TeacherController::class, 'records'])->middleware('permission:civitas.guru.view')->name('guru.records');
        Route::post('/guru', [TeacherController::class, 'store'])->middleware('permission:civitas.guru.create')->name('guru.store');
        Route::get('/guru/{teacher}/detail', [TeacherController::class, 'showDetail'])->middleware('permission:civitas.guru.view')->name('guru.detail');
        Route::put('/guru/{teacher}', [TeacherController::class, 'update'])->whereNumber('teacher')->middleware('permission:civitas.guru.update')->name('guru.update');
        Route::delete('/guru/{teacher}', [TeacherController::class, 'destroy'])->whereNumber('teacher')->middleware('permission:civitas.guru.delete')->name('guru.destroy');

        Route::get('/guru/penugasan', [TeacherAssignmentController::class, 'index'])->middleware('permission:civitas.penugasan.view')->name('guru.penugasan');
        Route::get('/guru/penugasan/records', [TeacherAssignmentController::class, 'records'])->middleware('permission:civitas.penugasan.view')->name('guru.penugasan.records');
        Route::get('/guru/penugasan/prefill', [TeacherAssignmentController::class, 'prefill'])->middleware('permission:civitas.penugasan.view')->name('guru.penugasan.prefill');
        Route::get('/guru/penugasan/{assignment}', [TeacherAssignmentController::class, 'show'])->whereNumber('assignment')->middleware('permission:civitas.penugasan.view')->name('guru.penugasan.show');
        Route::post('/guru/penugasan', [TeacherAssignmentController::class, 'store'])->middleware('permission:civitas.penugasan.create')->name('guru.penugasan.store');

        Route::get('/guru/wali-bk', [HomeroomAssignmentController::class, 'index'])->middleware('permission:civitas.wali_bk.view')->name('guru.wali-bk');
        Route::get('/guru/wali-bk/records', [HomeroomAssignmentController::class, 'records'])->middleware('permission:civitas.wali_bk.view')->name('guru.wali-bk.records');
        Route::get('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'show'])->whereNumber('homeroomAssignment')->middleware('permission:civitas.wali_bk.view')->name('guru.wali-bk.show');
        Route::post('/guru/wali-bk', [HomeroomAssignmentController::class, 'store'])->middleware('permission:civitas.wali_bk.create')->name('guru.wali-bk.store');
        Route::delete('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'destroy'])->whereNumber('homeroomAssignment')->middleware('permission:civitas.wali_bk.delete')->name('guru.wali-bk.destroy');

        Route::get('/guru/{id}', [TeacherController::class, 'showPage'])->middleware('permission:civitas.guru.view')->name('guru.show');

        // 3. Pengurus & Staf
        Route::get('/staf', [StaffController::class, 'index'])->middleware('permission:civitas.staf.view')->name('staf.index');
        Route::get('/staf/records', [StaffController::class, 'records'])->middleware('permission:civitas.staf.view')->name('staf.records');
        Route::get('/staf/{staff}/detail', [StaffController::class, 'showDetail'])->middleware('permission:civitas.staf.view')->name('staf.detail');
        Route::get('/staf/{staff}', [StaffController::class, 'show'])->whereNumber('staff')->middleware('permission:civitas.staf.view')->name('staf.show');
        Route::post('/staf', [StaffController::class, 'store'])->middleware('permission:civitas.staf.create')->name('staf.store');
        Route::put('/staf/{staff}', [StaffController::class, 'update'])->whereNumber('staff')->middleware('permission:civitas.staf.update')->name('staf.update');
        Route::delete('/staf/{staff}', [StaffController::class, 'destroy'])->whereNumber('staff')->middleware('permission:civitas.staf.delete')->name('staf.destroy');
        Route::get('/staf/{id}', [StaffController::class, 'showPage'])->middleware('permission:civitas.staf.view')->name('staf.page');
    });

    // Modul Kesiswaan & Kedisiplinan
    Route::prefix('kesiswaan')->name('kesiswaan.')->group(function () {
        Route::get('/', [AttendancePermissionController::class, 'index'])->middleware('permission:kesiswaan.perizinan.view')->name('index');
        Route::get('/perizinan', [AttendancePermissionController::class, 'index'])->middleware('permission:kesiswaan.perizinan.view')->name('perizinan');
        Route::get('/perizinan/records', [AttendancePermissionController::class, 'records'])->middleware('permission:kesiswaan.perizinan.view')->name('perizinan.records');
        Route::post('/perizinan', [AttendancePermissionController::class, 'store'])->middleware('permission:kesiswaan.perizinan.create')->name('perizinan.store');
        Route::get('/perizinan/{permission}/attachment', [AttendancePermissionController::class, 'attachment'])->whereNumber('permission')->middleware('permission:kesiswaan.perizinan.view')->name('perizinan.attachment');
        Route::get('/perizinan/{permission}', [AttendancePermissionController::class, 'show'])->whereNumber('permission')->middleware('permission:kesiswaan.perizinan.view')->name('perizinan.show');
        Route::patch('/perizinan/{permission}/decide', [AttendancePermissionController::class, 'decide'])->whereNumber('permission')->middleware('permission:kesiswaan.persetujuan_bk.approve')->name('perizinan.decide');

        Route::get('/perizinan/jenis', [PermissionTypeController::class, 'index'])->middleware('permission:kesiswaan.perizinan_jenis.view')->name('perizinan.jenis');
        Route::get('/perizinan/jenis/records', [PermissionTypeController::class, 'records'])->middleware('permission:kesiswaan.perizinan_jenis.view')->name('perizinan.jenis.records');
        Route::get('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'show'])->whereNumber('permissionType')->middleware('permission:kesiswaan.perizinan_jenis.view')->name('perizinan.jenis.show');
        Route::post('/perizinan/jenis', [PermissionTypeController::class, 'store'])->middleware('permission:kesiswaan.perizinan_jenis.create')->name('perizinan.jenis.store');
        Route::patch('/perizinan/jenis/{permissionType}/toggle', [PermissionTypeController::class, 'toggleActive'])->whereNumber('permissionType')->middleware('permission:kesiswaan.perizinan_jenis.update')->name('perizinan.jenis.toggle');
        Route::delete('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'destroy'])->whereNumber('permissionType')->middleware('permission:kesiswaan.perizinan_jenis.delete')->name('perizinan.jenis.destroy');

        Route::get('/prestasi', [StudentPointController::class, 'prestasiIndex'])->middleware('permission:kesiswaan.prestasi.view')->name('prestasi');
        Route::get('/prestasi/kategori', [PointCategoryController::class, 'achievementIndex'])->middleware('permission:kesiswaan.prestasi_kategori.view')->name('prestasi.kategori');
        Route::get('/prestasi/kategori/records', [PointCategoryController::class, 'achievementRecords'])->middleware('permission:kesiswaan.prestasi_kategori.view')->name('prestasi.kategori.records');
        Route::get('/prestasi/kategori/{category}', [PointCategoryController::class, 'showAchievement'])->whereNumber('category')->middleware('permission:kesiswaan.prestasi_kategori.view')->name('prestasi.kategori.show');
        Route::post('/prestasi/kategori', [PointCategoryController::class, 'storeAchievement'])->middleware('permission:kesiswaan.prestasi_kategori.create')->name('prestasi.kategori.store');
        Route::delete('/prestasi/kategori/{category}', [PointCategoryController::class, 'destroyAchievement'])->whereNumber('category')->middleware('permission:kesiswaan.prestasi_kategori.delete')->name('prestasi.kategori.destroy');
        Route::get('/prestasi/peringkat', [StudentPointController::class, 'prestasiPeringkat'])->middleware('permission:kesiswaan.prestasi_peringkat.view')->name('prestasi.peringkat');

        Route::get('/pelanggaran', [StudentPointController::class, 'pelanggaranIndex'])->middleware('permission:kesiswaan.pelanggaran.view')->name('pelanggaran');
        Route::get('/pelanggaran/kategori', [PointCategoryController::class, 'violationIndex'])->middleware('permission:kesiswaan.pelanggaran_kategori.view')->name('pelanggaran.kategori');
        Route::get('/pelanggaran/kategori/records', [PointCategoryController::class, 'violationRecords'])->middleware('permission:kesiswaan.pelanggaran_kategori.view')->name('pelanggaran.kategori.records');
        Route::get('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'showViolation'])->whereNumber('category')->middleware('permission:kesiswaan.pelanggaran_kategori.view')->name('pelanggaran.kategori.show');
        Route::post('/pelanggaran/kategori', [PointCategoryController::class, 'storeViolation'])->middleware('permission:kesiswaan.pelanggaran_kategori.create')->name('pelanggaran.kategori.store');
        Route::delete('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'destroyViolation'])->whereNumber('category')->middleware('permission:kesiswaan.pelanggaran_kategori.delete')->name('pelanggaran.kategori.destroy');
        Route::get('/pelanggaran/akumulasi', [StudentPointController::class, 'pelanggaranAkumulasi'])->middleware('permission:kesiswaan.pelanggaran_akumulasi.view')->name('pelanggaran.akumulasi');

        Route::get('/takzir', [StudentPointController::class, 'takzirIndex'])->middleware('permission:kesiswaan.pelanggaran.view')->name('takzir');
        Route::get('/persetujuan-bk', [StudentPointController::class, 'bkApprovalIndex'])->middleware('permission:kesiswaan.persetujuan_bk.view')->name('persetujuan-bk');

        Route::get('/poin/records', [StudentPointController::class, 'records'])->middleware('permission:kesiswaan.prestasi.view,kesiswaan.pelanggaran.view,kesiswaan.persetujuan_bk.view')->name('poin.records');
        Route::get('/poin/leaderboard', [StudentPointController::class, 'leaderboard'])->middleware('permission:kesiswaan.prestasi_peringkat.view,kesiswaan.pelanggaran_akumulasi.view')->name('poin.leaderboard');
        Route::get('/poin/{transaction}', [StudentPointController::class, 'show'])->whereNumber('transaction')->middleware('permission:kesiswaan.prestasi.view,kesiswaan.pelanggaran.view')->name('poin.show');
        Route::post('/poin', [StudentPointController::class, 'store'])->middleware('permission:kesiswaan.prestasi.create,kesiswaan.pelanggaran.create')->name('poin.store');
        Route::patch('/poin/{transaction}/toggle-status', [StudentPointController::class, 'toggleStatus'])->whereNumber('transaction')->middleware('permission:kesiswaan.persetujuan_bk.approve')->name('poin.toggle-status');
        Route::patch('/poin/{transaction}/decision', [StudentPointController::class, 'decide'])->whereNumber('transaction')->middleware('permission:kesiswaan.persetujuan_bk.approve')->name('poin.decision');
        Route::delete('/poin/{transaction}', [StudentPointController::class, 'destroy'])->whereNumber('transaction')->middleware('permission:kesiswaan.prestasi.delete,kesiswaan.pelanggaran.delete')->name('poin.destroy');

        Route::get('/asrama', [DormitoryController::class, 'index'])->middleware('permission:civitas.penugasan.view')->name('asrama');
        Route::get('/asrama/records', [DormitoryController::class, 'records'])->middleware('permission:civitas.penugasan.view')->name('asrama.records');
        Route::get('/asrama/{dormitory}', [DormitoryController::class, 'show'])->whereNumber('dormitory')->middleware('permission:civitas.penugasan.view')->name('asrama.show');
        Route::post('/asrama', [DormitoryController::class, 'store'])->middleware('permission:civitas.penugasan.create')->name('asrama.store');
        Route::delete('/asrama/{dormitory}', [DormitoryController::class, 'destroy'])->whereNumber('dormitory')->middleware('permission:civitas.penugasan.delete')->name('asrama.destroy');
    });

    // Modul Presensi Terpadu, RFID Gerbang & Otomatisasi
    Route::prefix('presensi')->name('presensi.')->group(function () {
        Route::get('/', [GateAttendanceController::class, 'monitoring'])->middleware('permission:presensi.monitoring.view')->name('index');
        Route::get('/rekap', [BkFollowUpController::class, 'index'])->middleware('permission:presensi.rekap_bk.view')->name('rekap');
        Route::get('/rekap/records', [BkFollowUpController::class, 'records'])->middleware('permission:presensi.rekap_bk.view')->name('rekap.records');
        Route::get('/rekap/siswa', [BkFollowUpController::class, 'studentRecap'])->middleware('permission:presensi.rekap_siswa.view')->name('rekap.siswa');
        Route::get('/rekap/siswa/records', [BkFollowUpController::class, 'studentRecapRecords'])->middleware('permission:presensi.rekap_siswa.view')->name('rekap.siswa.records');
        Route::get('/rekap/guru', [BkFollowUpController::class, 'teacherRecap'])->middleware('permission:presensi.rekap_guru.view')->name('rekap.guru');
        Route::get('/rekap/guru/records', [BkFollowUpController::class, 'teacherRecapRecords'])->middleware('permission:presensi.rekap_guru.view')->name('rekap.guru.records');
        Route::get('/rekap/{followUp}', [BkFollowUpController::class, 'show'])->whereNumber('followUp')->middleware('permission:presensi.rekap_bk.view')->name('rekap.show');
        Route::post('/rekap', [BkFollowUpController::class, 'store'])->middleware('permission:presensi.rekap_bk.create')->name('rekap.store');
        Route::delete('/rekap/{followUp}', [BkFollowUpController::class, 'destroy'])->whereNumber('followUp')->middleware('permission:presensi.rekap_bk.delete')->name('rekap.destroy');

        Route::get('/siswa', [GateAttendanceController::class, 'siswa'])->middleware('permission:presensi.siswa.view')->name('siswa');
        Route::get('/guru', [GateAttendanceController::class, 'guru'])->middleware('permission:presensi.guru.view')->name('guru');
        Route::get('/harian/records', [GateAttendanceController::class, 'dailyRecords'])->middleware('permission:presensi.siswa.view,presensi.guru.view,presensi.monitoring.view')->name('harian.records');
        Route::get('/harian/{attendance}', [GateAttendanceController::class, 'showDaily'])->whereNumber('attendance')->middleware('permission:presensi.siswa.view,presensi.guru.view')->name('harian.show');
        Route::post('/harian', [GateAttendanceController::class, 'storeManual'])->middleware('permission:presensi.siswa.update,presensi.guru.update')->name('harian.store');

        Route::get('/mapel', [LessonJournalController::class, 'index'])->middleware('permission:presensi.mapel.view')->name('mapel');
        Route::get('/label', [LessonJournalController::class, 'labelRecap'])->middleware('permission:presensi.mapel.view')->name('label');
        Route::get('/label/records', [LessonJournalController::class, 'labelRecapRecords'])->middleware('permission:presensi.mapel.view')->name('label.records');
        Route::get('/mapel/records', [LessonJournalController::class, 'schedules'])->middleware('permission:presensi.mapel.view')->name('mapel.records');
        Route::post('/mapel/labels', [LessonJournalController::class, 'storeLabel'])->middleware('permission:presensi.mapel.manage_labels')->name('mapel.labels.store');
        Route::delete('/mapel/labels/{label}', [LessonJournalController::class, 'destroyLabel'])->whereNumber('label')->middleware('permission:presensi.mapel.manage_labels')->name('mapel.labels.destroy');
        Route::post('/mapel/pertemuan', [LessonJournalController::class, 'storeMeeting'])->middleware('permission:presensi.mapel.manage_meetings')->name('mapel.meeting.store');
        Route::post('/mapel/jadwal/{schedule}/konfigurasi-pertemuan', [LessonJournalController::class, 'updateMeetingConfig'])->whereNumber('schedule')->middleware('permission:presensi.mapel.manage_meetings')->name('mapel.meeting.config');
        Route::patch('/mapel/pertemuan/{meeting}/status-guru', [LessonJournalController::class, 'updateTeacherStatus'])->whereNumber('meeting')->middleware('permission:presensi.mapel.manage_meetings')->name('mapel.meeting.teacher-status');
        Route::post('/mapel/pertemuan/{meeting}/absensi', [LessonJournalController::class, 'saveMeetingAttendance'])->whereNumber('meeting')->middleware('permission:presensi.mapel.fill_journal')->name('mapel.meeting.attendance');
        Route::post('/mapel/{code}/pertemuan/{meeting}/labels', [LessonJournalController::class, 'syncStudentLabels'])->whereNumber('meeting')->middleware('permission:presensi.mapel.manage_labels')->name('mapel.meeting.labels.sync');
        Route::post('/mapel/{code}/pertemuan/{meeting}/simpan', [LessonJournalController::class, 'saveOrCreateByCode'])->whereNumber('meeting')->middleware('permission:presensi.mapel.fill_journal')->name('mapel.meeting.save');
        Route::post('/mapel/{code}/pertemuan/{meeting}/reset', [LessonJournalController::class, 'resetMeetingAttendance'])->whereNumber('meeting')->middleware('permission:presensi.mapel.fill_journal')->name('mapel.meeting.reset');
        Route::get('/mapel/{code}/records', [LessonJournalController::class, 'subjectMeetings'])->middleware('permission:presensi.mapel.view')->name('mapel.subject.records');
        Route::get('/mapel/{code}/matrix', [LessonJournalController::class, 'subjectMatrix'])->middleware('permission:presensi.mapel.view')->name('mapel.subject.matrix');
        Route::get('/mapel/{code}/pertemuan/{meeting}/detail', [LessonJournalController::class, 'meetingDetail'])->whereNumber('meeting')->middleware('permission:presensi.mapel.view')->name('mapel.meeting.detail');
        Route::get('/mapel/{code}', [LessonJournalController::class, 'showSubject'])->middleware('permission:presensi.mapel.view')->name('mapel.show');
        Route::get('/mapel/{code}/pertemuan/{meeting}', [LessonJournalController::class, 'showMeeting'])->whereNumber('meeting')->middleware('permission:presensi.mapel.view')->name('mapel.meeting');

        Route::get('/timeline', [GateAttendanceController::class, 'timeline'])->middleware('permission:presensi.timeline.view')->name('timeline');
        Route::get('/timeline/data', [GateAttendanceController::class, 'timelineData'])->middleware('permission:presensi.timeline.view')->name('timeline.data');
        Route::get('/timeline/photo/{person}', [GateAttendanceController::class, 'photo'])->whereNumber('person')->middleware('permission:presensi.timeline.view')->name('timeline.photo');
        Route::get('/gate', [GateAttendanceController::class, 'gate'])->middleware('permission:presensi.gate.view')->name('gate');
        Route::get('/gate/records', [GateAttendanceController::class, 'gateRecords'])->middleware('permission:presensi.gate.view')->name('gate.records');
        Route::post('/gate/tap', [GateAttendanceController::class, 'tap'])->middleware('permission:presensi.timeline.tap_manual,presensi.gate.update')->name('gate.tap');
        Route::patch('/gate/devices/{device}/toggle', [GateAttendanceController::class, 'toggleDevice'])->whereNumber('device')->middleware('permission:presensi.gate.update')->name('gate.device.toggle');

        Route::get('/otomatis', [AutomaticAttendanceController::class, 'index'])->middleware('permission:presensi.otomatis.view')->name('otomatis');
        Route::get('/otomatis/records', [AutomaticAttendanceController::class, 'records'])->middleware('permission:presensi.otomatis.view')->name('otomatis.records');
        Route::get('/otomatis/{rule}', [AutomaticAttendanceController::class, 'show'])->whereNumber('rule')->middleware('permission:presensi.otomatis.view')->name('otomatis.show');
        Route::post('/otomatis', [AutomaticAttendanceController::class, 'store'])->middleware('permission:presensi.otomatis.create')->name('otomatis.store');
        Route::patch('/otomatis/{rule}/toggle', [AutomaticAttendanceController::class, 'toggleActive'])->whereNumber('rule')->middleware('permission:presensi.otomatis.update')->name('otomatis.toggle');
        Route::delete('/otomatis/{rule}', [AutomaticAttendanceController::class, 'destroy'])->whereNumber('rule')->middleware('permission:presensi.otomatis.delete')->name('otomatis.destroy');

        Route::get('/jadwal', [AttendanceRuleController::class, 'index'])->middleware('permission:presensi.jadwal.view')->name('jadwal');
        Route::get('/jadwal/records', [AttendanceRuleController::class, 'records'])->middleware('permission:presensi.jadwal.view')->name('jadwal.records');
        Route::post('/jadwal', [AttendanceRuleController::class, 'store'])->middleware('permission:presensi.jadwal.create')->name('jadwal.store');
        Route::put('/jadwal/{rule}', [AttendanceRuleController::class, 'update'])->whereNumber('rule')->middleware('permission:presensi.jadwal.update')->name('jadwal.update');
        Route::delete('/jadwal/{rule}', [AttendanceRuleController::class, 'destroy'])->whereNumber('rule')->middleware('permission:presensi.jadwal.delete')->name('jadwal.destroy');
        Route::post('/jadwal/run-cron', [AttendanceRuleController::class, 'runCron'])->middleware('permission:presensi.jadwal.update')->name('jadwal.run-cron');
        Route::post('/jadwal/{rule}/run-cron', [AttendanceRuleController::class, 'runCron'])->whereNumber('rule')->middleware('permission:presensi.jadwal.update')->name('jadwal.rule.run-cron');

        Route::get('/notifikasi', [NotificationLogController::class, 'index'])->middleware('permission:presensi.notifikasi.view')->name('notifikasi');
        Route::get('/notifikasi/records', [NotificationLogController::class, 'records'])->middleware('permission:presensi.notifikasi.view')->name('notifikasi.records');
        Route::get('/notifikasi/{log}', [NotificationLogController::class, 'show'])->whereNumber('log')->middleware('permission:presensi.notifikasi.view')->name('notifikasi.show');
        Route::patch('/notifikasi/{log}/resend', [NotificationLogController::class, 'resend'])->whereNumber('log')->middleware('permission:presensi.notifikasi.send')->name('notifikasi.resend');
    });

    // Modul Pengaturan & Master Sistem
    Route::prefix('pengaturan')->name('pengaturan.')->group(function () {
        Route::get('/', [SystemSettingController::class, 'setting'])->middleware('permission:pengaturan.setting.view')->name('index');

        Route::get('/rbac', [RbacController::class, 'index'])->middleware('permission:pengaturan.rbac.view')->name('rbac');
        Route::get('/rbac/records', [RbacController::class, 'records'])->middleware('permission:pengaturan.rbac.view')->name('rbac.records');
        Route::get('/rbac/roles/{role}', [RbacController::class, 'showRole'])->whereNumber('role')->middleware('permission:pengaturan.rbac.view')->name('rbac.roles.show');
        Route::post('/rbac/roles', [RbacController::class, 'storeRole'])->middleware('permission:pengaturan.rbac.create_role')->name('rbac.roles.store');
        Route::put('/rbac/roles/{role}', [RbacController::class, 'updateRole'])->whereNumber('role')->middleware('permission:pengaturan.rbac.update_role')->name('rbac.roles.update');
        Route::post('/rbac/assign', [RbacController::class, 'assignUser'])->middleware('permission:pengaturan.rbac.assign')->name('rbac.assign');
        Route::post('/rbac/sync-personnel', [RbacController::class, 'syncPersonnel'])->middleware('permission:pengaturan.rbac.assign')->name('rbac.sync-personnel');
        Route::delete('/rbac/assign/{assignment}', [RbacController::class, 'revokeAssignment'])->whereNumber('assignment')->middleware('permission:pengaturan.rbac.assign')->name('rbac.revoke');
        Route::delete('/rbac/users/{userId}/roles', [RbacController::class, 'revokeUserRoles'])->whereNumber('userId')->middleware('permission:pengaturan.rbac.assign')->name('rbac.revoke-user');

        Route::get('/setting', [SystemSettingController::class, 'setting'])->middleware('permission:pengaturan.setting.view')->name('setting');
        Route::get('/setting/records', [SystemSettingController::class, 'settingRecords'])->middleware('permission:pengaturan.setting.view')->name('setting.records');
        Route::put('/setting', [SystemSettingController::class, 'updateSettings'])->middleware('permission:pengaturan.setting.update')->name('setting.update');
        Route::post('/setting/backup-now', [SystemSettingController::class, 'backupNow'])->middleware('permission:pengaturan.setting.backup')->name('setting.backup.now');
        Route::get('/setting/backup/download', [SystemSettingController::class, 'downloadBackup'])->middleware('permission:pengaturan.setting.backup')->name('setting.backup.download');

        Route::get('/kartu', [CardTemplateController::class, 'index'])->middleware('permission:pengaturan.kartu.view')->name('kartu');
        Route::get('/kartu/records', [CardTemplateController::class, 'records'])->middleware('permission:pengaturan.kartu.view')->name('kartu.records');
        Route::get('/kartu/aktif', [CardTemplateController::class, 'activeTemplates'])->middleware('permission:pengaturan.kartu.view,civitas.siswa.print_card,civitas.guru.print_card,civitas.staf.print_card')->name('kartu.aktif');
        Route::get('/kartu/{template}', [CardTemplateController::class, 'show'])->whereNumber('template')->middleware('permission:pengaturan.kartu.view')->name('kartu.show');
        Route::post('/kartu', [CardTemplateController::class, 'store'])->middleware('permission:pengaturan.kartu.create')->name('kartu.store');
        Route::post('/kartu/{template}', [CardTemplateController::class, 'update'])->whereNumber('template')->middleware('permission:pengaturan.kartu.update')->name('kartu.update');
        Route::patch('/kartu/{template}/activate', [CardTemplateController::class, 'activate'])->whereNumber('template')->middleware('permission:pengaturan.kartu.activate')->name('kartu.activate');
        Route::delete('/kartu/{template}', [CardTemplateController::class, 'destroy'])->whereNumber('template')->middleware('permission:pengaturan.kartu.delete')->name('kartu.destroy');
    });

    // Direct alias routes
    Route::get('/siswa', [StudentController::class, 'index'])->middleware('permission:civitas.siswa.view');
    Route::get('/guru', [TeacherController::class, 'index'])->middleware('permission:civitas.guru.view');
    Route::get('/staf', [StaffController::class, 'index'])->middleware('permission:civitas.staf.view');
    Route::get('/setting', [SystemSettingController::class, 'setting'])->middleware('permission:pengaturan.setting.view');

    // Admin Alias Routes
    Route::prefix('admin/akademik')->group(function () {
        Route::get('/', [AcademicScheduleController::class, 'index'])->middleware('permission:akademik.jadwal.view');
        Route::get('/jadwal', [AcademicScheduleController::class, 'index'])->middleware('permission:akademik.jadwal.view');
        Route::get('/tahun-ajaran', [AcademicYearController::class, 'index'])->middleware('permission:akademik.tahun_ajaran.view');
        Route::get('/jurusan', [MajorController::class, 'index'])->middleware('permission:akademik.jurusan.view');
        Route::get('/rombel', [SchoolClassController::class, 'index'])->middleware('permission:akademik.rombel.view');
        Route::get('/mapel', [SubjectController::class, 'index'])->middleware('permission:akademik.mapel.view');
        Route::get('/kalender', [AcademicCalendarEventController::class, 'index'])->middleware('permission:akademik.kalender.view');
        Route::get('/kenaikan', [PromotionGraduationController::class, 'index'])->middleware('permission:akademik.kenaikan.view');
    });
});