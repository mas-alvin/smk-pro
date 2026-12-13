<?php
// PATH: smk/routes/web.php  (TIMPA FILE LAMA)

use App\Http\Controllers\AcademicCalendarEventController;
use App\Http\Controllers\AcademicScheduleController;
use App\Http\Controllers\AcademicYearController;
use App\Http\Controllers\AnalyticsDashboardController;
use App\Http\Controllers\AttendancePermissionController;
use App\Http\Controllers\AttendanceRuleController;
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
use App\Http\Controllers\StudentController;
use App\Http\Controllers\StudentMutationController;
use App\Http\Controllers\StudentPointController;
use App\Http\Controllers\SubjectController;
use App\Http\Controllers\SystemSettingController;
use App\Http\Controllers\TeacherAssignmentController;
use App\Http\Controllers\TeacherController;
use App\Http\Controllers\Auth\SsoController;
use App\Http\Middleware\SsoAuthenticate;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| SSO (callback dari aplikasi auth)
|--------------------------------------------------------------------------
| Route di luar middleware SSO agar tidak terjadi redirect loop.
| - /auth/login    : dibuka oleh auth (application/launch) -> redirect ke authorize
| - /auth/callback : menerima ?code=&state= dari auth
| - /auth/logout   : logout lokal + revoke token
*/
Route::prefix('auth')->group(function () {
    Route::get('/login', [SsoController::class, 'redirectToProvider'])->name('sso.login');
    Route::get('/callback', [SsoController::class, 'callback'])->name('auth.callback');
    Route::get('/logout', [SsoController::class, 'logout'])->name('sso.logout');
});

/*
|--------------------------------------------------------------------------
| Seluruh route aplikasi SMK wajib login SSO
|--------------------------------------------------------------------------
*/
Route::middleware(SsoAuthenticate::class)->group(function () {
    // Dashboard Utama (Pure React Redux State)
    Route::get('/', [AnalyticsDashboardController::class, 'index'])->name('home');
    Route::get('/admin/dashboard', [AnalyticsDashboardController::class, 'index'])->name('admin.dashboard');
    Route::get('/admin/dashboard/summary', [AnalyticsDashboardController::class, 'summary'])->name('admin.dashboard.summary');
    Route::get('/profil', [ProfileController::class, 'index'])->name('profil');
    Route::post('/profil', [ProfileController::class, 'update'])->name('profil.update');
    Route::put('/profil/password', [ProfileController::class, 'updatePassword'])->name('profil.password');

    // Modul SMK Akademik & Kurikulum (Pure React Redux State)
    Route::prefix('akademik')->name('akademik.')->group(function () {
        Route::get('/', [AcademicScheduleController::class, 'index'])->name('index');
        Route::get('/jadwal', [AcademicScheduleController::class, 'index'])->name('jadwal');
        Route::get('/jadwal/matrix', [AcademicScheduleController::class, 'matrix'])->name('jadwal.matrix');
        Route::get('/jadwal/records', [AcademicScheduleController::class, 'records'])->name('jadwal.records');
        Route::post('/jadwal/hari-libur', [AcademicScheduleController::class, 'updateWeeklyHoliday'])->name('jadwal.weekly-holiday');
        Route::post('/jadwal/kelola-jp', [AcademicScheduleController::class, 'updateJpSlots'])->name('jadwal.jp-slots');
        Route::get('/jadwal/{schedule}', [AcademicScheduleController::class, 'show'])->whereNumber('schedule')->name('jadwal.show');
        Route::post('/jadwal', [AcademicScheduleController::class, 'store'])->name('jadwal.store');
        Route::put('/jadwal/{schedule}', [AcademicScheduleController::class, 'update'])->whereNumber('schedule')->name('jadwal.update');
        Route::delete('/jadwal/{schedule}', [AcademicScheduleController::class, 'destroy'])->whereNumber('schedule')->name('jadwal.destroy');

        Route::get('/tahun-ajaran', [AcademicYearController::class, 'index'])->name('tahun-ajaran');
        Route::get('/tahun-ajaran/records', [AcademicYearController::class, 'records'])->name('tahun-ajaran.records');
        Route::get('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'show'])->whereNumber('academicYear')->name('tahun-ajaran.show');
        Route::post('/tahun-ajaran', [AcademicYearController::class, 'store'])->name('tahun-ajaran.store');
        Route::put('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'update'])->whereNumber('academicYear')->name('tahun-ajaran.update');
        Route::patch('/tahun-ajaran/{academicYear}/activate', [AcademicYearController::class, 'activate'])->whereNumber('academicYear')->name('tahun-ajaran.activate');
        Route::delete('/tahun-ajaran/{academicYear}', [AcademicYearController::class, 'destroy'])->whereNumber('academicYear')->name('tahun-ajaran.destroy');
        Route::get('/jurusan', [MajorController::class, 'index'])->name('jurusan');
        Route::get('/jurusan/records', [MajorController::class, 'records'])->name('jurusan.records');
        Route::get('/jurusan/{major}', [MajorController::class, 'show'])->whereNumber('major')->name('jurusan.show');
        Route::post('/jurusan', [MajorController::class, 'store'])->name('jurusan.store');
        Route::put('/jurusan/{major}', [MajorController::class, 'update'])->whereNumber('major')->name('jurusan.update');
        Route::delete('/jurusan/{major}', [MajorController::class, 'destroy'])->whereNumber('major')->name('jurusan.destroy');
        Route::get('/rombel', [SchoolClassController::class, 'index'])->name('rombel');
        Route::get('/rombel/records', [SchoolClassController::class, 'records'])->name('rombel.records');
        Route::get('/rombel/{schoolClass}', [SchoolClassController::class, 'show'])->whereNumber('schoolClass')->name('rombel.show');
        Route::post('/rombel', [SchoolClassController::class, 'store'])->name('rombel.store');
        Route::put('/rombel/{schoolClass}', [SchoolClassController::class, 'update'])->whereNumber('schoolClass')->name('rombel.update');
        Route::delete('/rombel/{schoolClass}', [SchoolClassController::class, 'destroy'])->whereNumber('schoolClass')->name('rombel.destroy');
        Route::get('/mapel', [SubjectController::class, 'index'])->name('mapel');
        Route::get('/mapel/records', [SubjectController::class, 'records'])->name('mapel.records');
        Route::get('/mapel/{subject}', [SubjectController::class, 'show'])->whereNumber('subject')->name('mapel.show');
        Route::post('/mapel', [SubjectController::class, 'store'])->name('mapel.store');
        Route::put('/mapel/{subject}', [SubjectController::class, 'update'])->whereNumber('subject')->name('mapel.update');
        Route::delete('/mapel/{subject}', [SubjectController::class, 'destroy'])->whereNumber('subject')->name('mapel.destroy');
        Route::get('/kalender', [AcademicCalendarEventController::class, 'index'])->name('kalender');
        Route::get('/kalender/records', [AcademicCalendarEventController::class, 'records'])->name('kalender.records');
        Route::get('/kalender/month', [AcademicCalendarEventController::class, 'month'])->name('kalender.month');
        Route::get('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'show'])->whereNumber('calendarEvent')->name('kalender.show');
        Route::post('/kalender', [AcademicCalendarEventController::class, 'store'])->name('kalender.store');
        Route::put('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'update'])->whereNumber('calendarEvent')->name('kalender.update');
        Route::delete('/kalender/{calendarEvent}', [AcademicCalendarEventController::class, 'destroy'])->whereNumber('calendarEvent')->name('kalender.destroy');
        Route::get('/kenaikan', [PromotionGraduationController::class, 'index'])->name('kenaikan');
        Route::get('/kenaikan/candidates', [PromotionGraduationController::class, 'candidates'])->name('kenaikan.candidates');
        Route::get('/kenaikan/history', [PromotionGraduationController::class, 'history'])->name('kenaikan.history');
        Route::get('/kenaikan/history/{id}', [PromotionGraduationController::class, 'showHistoryDetail'])->whereNumber('id')->name('kenaikan.history.show');
        Route::post('/kenaikan/promote', [PromotionGraduationController::class, 'promote'])->name('kenaikan.promote');
        Route::post('/kenaikan/graduate', [PromotionGraduationController::class, 'graduate'])->name('kenaikan.graduate');
        Route::inertia('/sesi', 'Akademik/Jadwal')->name('sesi');
    });

    // Modul Manajemen Pengguna & Civitas
    Route::prefix('civitas')->name('civitas.')->group(function () {
        // 1. Siswa
        Route::get('/siswa', [StudentController::class, 'index'])->name('siswa.index');
        Route::get('/siswa/records', [StudentController::class, 'records'])->name('siswa.records');
        Route::post('/siswa', [StudentController::class, 'store'])->name('siswa.store');
        Route::get('/siswa/{student}/detail', [StudentController::class, 'showDetail'])->name('siswa.detail');
        Route::put('/siswa/{student}', [StudentController::class, 'update'])->whereNumber('student')->name('siswa.update');
        Route::post('/siswa/{student}/rfid', [StudentController::class, 'pairRfid'])->whereNumber('student')->name('siswa.rfid.pair');
        Route::delete('/siswa/{student}', [StudentController::class, 'destroy'])->whereNumber('student')->name('siswa.destroy');

        Route::get('/siswa/rfid/records', [PersonCredentialController::class, 'records'])->name('siswa.rfid.records');
        Route::get('/siswa/rfid/{credential}', [PersonCredentialController::class, 'show'])->whereNumber('credential')->name('siswa.rfid.show');
        Route::post('/siswa/rfid', [PersonCredentialController::class, 'store'])->name('siswa.rfid.store');
        Route::put('/siswa/rfid/{credential}', [PersonCredentialController::class, 'update'])->whereNumber('credential')->name('siswa.rfid.update');
        Route::patch('/siswa/rfid/{credential}/unlink', [PersonCredentialController::class, 'unlink'])->whereNumber('credential')->name('siswa.rfid.unlink');
        Route::patch('/siswa/rfid/{credential}/toggle-block', [PersonCredentialController::class, 'toggleBlock'])->whereNumber('credential')->name('siswa.rfid.toggle-block');

        Route::get('/siswa/mutasi', [StudentMutationController::class, 'index'])->name('siswa.mutasi');
        Route::get('/siswa/mutasi/records', [StudentMutationController::class, 'records'])->name('siswa.mutasi.records');
        Route::get('/siswa/mutasi/{mutation}', [StudentMutationController::class, 'show'])->whereNumber('mutation')->name('siswa.mutasi.show');
        Route::post('/siswa/mutasi', [StudentMutationController::class, 'store'])->name('siswa.mutasi.store');

        Route::get('/siswa/rfid', fn () => abort(404));
        Route::get('/siswa/{id}', [StudentController::class, 'showPage'])->name('siswa.show');

        // 2. Guru & Asatidz
        Route::get('/guru', [TeacherController::class, 'index'])->name('guru.index');
        Route::get('/guru/records', [TeacherController::class, 'records'])->name('guru.records');
        Route::post('/guru', [TeacherController::class, 'store'])->name('guru.store');
        Route::get('/guru/{teacher}/detail', [TeacherController::class, 'showDetail'])->name('guru.detail');
        Route::put('/guru/{teacher}', [TeacherController::class, 'update'])->whereNumber('teacher')->name('guru.update');
        Route::delete('/guru/{teacher}', [TeacherController::class, 'destroy'])->whereNumber('teacher')->name('guru.destroy');

        Route::get('/guru/penugasan', [TeacherAssignmentController::class, 'index'])->name('guru.penugasan');
        Route::get('/guru/penugasan/records', [TeacherAssignmentController::class, 'records'])->name('guru.penugasan.records');
        Route::get('/guru/penugasan/prefill', [TeacherAssignmentController::class, 'prefill'])->name('guru.penugasan.prefill');
        Route::get('/guru/penugasan/{assignment}', [TeacherAssignmentController::class, 'show'])->whereNumber('assignment')->name('guru.penugasan.show');
        Route::post('/guru/penugasan', [TeacherAssignmentController::class, 'store'])->name('guru.penugasan.store');

        Route::get('/guru/wali-bk', [HomeroomAssignmentController::class, 'index'])->name('guru.wali-bk');
        Route::get('/guru/wali-bk/records', [HomeroomAssignmentController::class, 'records'])->name('guru.wali-bk.records');
        Route::get('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'show'])->whereNumber('homeroomAssignment')->name('guru.wali-bk.show');
        Route::post('/guru/wali-bk', [HomeroomAssignmentController::class, 'store'])->name('guru.wali-bk.store');
        Route::delete('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'destroy'])->whereNumber('homeroomAssignment')->name('guru.wali-bk.destroy');

        Route::get('/guru/{id}', [TeacherController::class, 'showPage'])->name('guru.show');

        // 3. Pengurus & Staf
        Route::get('/staf', [StaffController::class, 'index'])->name('staf.index');
        Route::get('/staf/records', [StaffController::class, 'records'])->name('staf.records');
        Route::get('/staf/{staff}', [StaffController::class, 'show'])->whereNumber('staff')->name('staf.show');
        Route::post('/staf', [StaffController::class, 'store'])->name('staf.store');
        Route::put('/staf/{staff}', [StaffController::class, 'update'])->whereNumber('staff')->name('staf.update');
        Route::delete('/staf/{staff}', [StaffController::class, 'destroy'])->whereNumber('staff')->name('staf.destroy');
    });

    // Modul Kesiswaan & Kedisiplinan
    Route::prefix('kesiswaan')->name('kesiswaan.')->group(function () {
        Route::get('/', [AttendancePermissionController::class, 'index'])->name('index');
        Route::get('/perizinan', [AttendancePermissionController::class, 'index'])->name('perizinan');
        Route::get('/perizinan/records', [AttendancePermissionController::class, 'records'])->name('perizinan.records');
        Route::post('/perizinan', [AttendancePermissionController::class, 'store'])->name('perizinan.store');
        Route::get('/perizinan/{permission}', [AttendancePermissionController::class, 'show'])->whereNumber('permission')->name('perizinan.show');
        Route::patch('/perizinan/{permission}/decide', [AttendancePermissionController::class, 'decide'])->whereNumber('permission')->name('perizinan.decide');

        Route::get('/perizinan/jenis', [PermissionTypeController::class, 'index'])->name('perizinan.jenis');
        Route::get('/perizinan/jenis/records', [PermissionTypeController::class, 'records'])->name('perizinan.jenis.records');
        Route::get('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'show'])->whereNumber('permissionType')->name('perizinan.jenis.show');
        Route::post('/perizinan/jenis', [PermissionTypeController::class, 'store'])->name('perizinan.jenis.store');
        Route::patch('/perizinan/jenis/{permissionType}/toggle', [PermissionTypeController::class, 'toggleActive'])->whereNumber('permissionType')->name('perizinan.jenis.toggle');
        Route::delete('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'destroy'])->whereNumber('permissionType')->name('perizinan.jenis.destroy');
        Route::get('/prestasi', [StudentPointController::class, 'prestasiIndex'])->name('prestasi');
        Route::get('/prestasi/kategori', [PointCategoryController::class, 'achievementIndex'])->name('prestasi.kategori');
        Route::get('/prestasi/kategori/records', [PointCategoryController::class, 'achievementRecords'])->name('prestasi.kategori.records');
        Route::get('/prestasi/kategori/{category}', [PointCategoryController::class, 'showAchievement'])->whereNumber('category')->name('prestasi.kategori.show');
        Route::post('/prestasi/kategori', [PointCategoryController::class, 'storeAchievement'])->name('prestasi.kategori.store');
        Route::delete('/prestasi/kategori/{category}', [PointCategoryController::class, 'destroyAchievement'])->whereNumber('category')->name('prestasi.kategori.destroy');
        Route::get('/prestasi/peringkat', [StudentPointController::class, 'prestasiPeringkat'])->name('prestasi.peringkat');

        Route::get('/pelanggaran', [StudentPointController::class, 'pelanggaranIndex'])->name('pelanggaran');
        Route::get('/pelanggaran/kategori', [PointCategoryController::class, 'violationIndex'])->name('pelanggaran.kategori');
        Route::get('/pelanggaran/kategori/records', [PointCategoryController::class, 'violationRecords'])->name('pelanggaran.kategori.records');
        Route::get('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'showViolation'])->whereNumber('category')->name('pelanggaran.kategori.show');
        Route::post('/pelanggaran/kategori', [PointCategoryController::class, 'storeViolation'])->name('pelanggaran.kategori.store');
        Route::delete('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'destroyViolation'])->whereNumber('category')->name('pelanggaran.kategori.destroy');
        Route::get('/pelanggaran/akumulasi', [StudentPointController::class, 'pelanggaranAkumulasi'])->name('pelanggaran.akumulasi');

        Route::get('/takzir', [StudentPointController::class, 'takzirIndex'])->name('takzir');
        Route::get('/persetujuan-bk', [StudentPointController::class, 'bkApprovalIndex'])->name('persetujuan-bk');

        Route::get('/poin/records', [StudentPointController::class, 'records'])->name('poin.records');
        Route::get('/poin/leaderboard', [StudentPointController::class, 'leaderboard'])->name('poin.leaderboard');
        Route::get('/poin/{transaction}', [StudentPointController::class, 'show'])->whereNumber('transaction')->name('poin.show');
        Route::post('/poin', [StudentPointController::class, 'store'])->name('poin.store');
        Route::patch('/poin/{transaction}/toggle-status', [StudentPointController::class, 'toggleStatus'])->whereNumber('transaction')->name('poin.toggle-status');
        Route::patch('/poin/{transaction}/decision', [StudentPointController::class, 'decide'])->whereNumber('transaction')->name('poin.decision');
        Route::delete('/poin/{transaction}', [StudentPointController::class, 'destroy'])->whereNumber('transaction')->name('poin.destroy');

        Route::get('/asrama', [DormitoryController::class, 'index'])->name('asrama');
        Route::get('/asrama/records', [DormitoryController::class, 'records'])->name('asrama.records');
        Route::get('/asrama/{dormitory}', [DormitoryController::class, 'show'])->whereNumber('dormitory')->name('asrama.show');
        Route::post('/asrama', [DormitoryController::class, 'store'])->name('asrama.store');
        Route::delete('/asrama/{dormitory}', [DormitoryController::class, 'destroy'])->whereNumber('dormitory')->name('asrama.destroy');
    });

    // Modul Presensi Terpadu, RFID Gerbang & Otomatisasi
    Route::prefix('presensi')->name('presensi.')->group(function () {
        Route::get('/', [GateAttendanceController::class, 'monitoring'])->name('index');
        Route::get('/rekap', [BkFollowUpController::class, 'index'])->name('rekap');
        Route::get('/rekap/records', [BkFollowUpController::class, 'records'])->name('rekap.records');
        Route::get('/rekap/siswa', [BkFollowUpController::class, 'studentRecap'])->name('rekap.siswa');
        Route::get('/rekap/siswa/records', [BkFollowUpController::class, 'studentRecapRecords'])->name('rekap.siswa.records');
        Route::get('/rekap/guru', [BkFollowUpController::class, 'teacherRecap'])->name('rekap.guru');
        Route::get('/rekap/guru/records', [BkFollowUpController::class, 'teacherRecapRecords'])->name('rekap.guru.records');
        Route::get('/rekap/{followUp}', [BkFollowUpController::class, 'show'])->whereNumber('followUp')->name('rekap.show');
        Route::post('/rekap', [BkFollowUpController::class, 'store'])->name('rekap.store');
        Route::delete('/rekap/{followUp}', [BkFollowUpController::class, 'destroy'])->whereNumber('followUp')->name('rekap.destroy');

        Route::get('/siswa', [GateAttendanceController::class, 'siswa'])->name('siswa');
        Route::get('/guru', [GateAttendanceController::class, 'guru'])->name('guru');
        Route::get('/harian/records', [GateAttendanceController::class, 'dailyRecords'])->name('harian.records');
        Route::get('/harian/{attendance}', [GateAttendanceController::class, 'showDaily'])->whereNumber('attendance')->name('harian.show');
        Route::post('/harian', [GateAttendanceController::class, 'storeManual'])->name('harian.store');

        Route::get('/mapel', [LessonJournalController::class, 'index'])->name('mapel');
        Route::get('/mapel/records', [LessonJournalController::class, 'schedules'])->name('mapel.records');
        Route::post('/mapel/pertemuan', [LessonJournalController::class, 'storeMeeting'])->name('mapel.meeting.store');
        Route::post('/mapel/pertemuan/{meeting}/absensi', [LessonJournalController::class, 'saveMeetingAttendance'])->whereNumber('meeting')->name('mapel.meeting.attendance');
        Route::post('/mapel/{code}/pertemuan/{meeting}/simpan', [LessonJournalController::class, 'saveOrCreateByCode'])->whereNumber('meeting')->name('mapel.meeting.save');
        Route::get('/mapel/{code}/records', [LessonJournalController::class, 'subjectMeetings'])->name('mapel.subject.records');
        Route::get('/mapel/{code}/matrix', [LessonJournalController::class, 'subjectMatrix'])->name('mapel.subject.matrix');
        Route::get('/mapel/{code}/pertemuan/{meeting}/detail', [LessonJournalController::class, 'meetingDetail'])->whereNumber('meeting')->name('mapel.meeting.detail');
        Route::get('/mapel/{code}', [LessonJournalController::class, 'showSubject'])->name('mapel.show');
        Route::get('/mapel/{code}/pertemuan/{meeting}', [LessonJournalController::class, 'showMeeting'])->whereNumber('meeting')->name('mapel.meeting');

        Route::get('/rfid', [GateAttendanceController::class, 'rfid'])->name('rfid');
        Route::get('/gate', [GateAttendanceController::class, 'gate'])->name('gate');
        Route::get('/gate/records', [GateAttendanceController::class, 'gateRecords'])->name('gate.records');
        Route::post('/gate/tap', [GateAttendanceController::class, 'tap'])->name('gate.tap');
        Route::patch('/gate/devices/{device}/toggle', [GateAttendanceController::class, 'toggleDevice'])->whereNumber('device')->name('gate.device.toggle');

        Route::get('/otomatis', [AutomaticAttendanceController::class, 'index'])->name('otomatis');
        Route::get('/otomatis/records', [AutomaticAttendanceController::class, 'records'])->name('otomatis.records');
        Route::get('/otomatis/{rule}', [AutomaticAttendanceController::class, 'show'])->whereNumber('rule')->name('otomatis.show');
        Route::post('/otomatis', [AutomaticAttendanceController::class, 'store'])->name('otomatis.store');
        Route::patch('/otomatis/{rule}/toggle', [AutomaticAttendanceController::class, 'toggleActive'])->whereNumber('rule')->name('otomatis.toggle');
        Route::delete('/otomatis/{rule}', [AutomaticAttendanceController::class, 'destroy'])->whereNumber('rule')->name('otomatis.destroy');

        Route::get('/jadwal', [AttendanceRuleController::class, 'index'])->name('jadwal');
        Route::get('/jadwal/records', [AttendanceRuleController::class, 'records'])->name('jadwal.records');
        Route::post('/jadwal', [AttendanceRuleController::class, 'store'])->name('jadwal.store');
        Route::put('/jadwal/{rule}', [AttendanceRuleController::class, 'update'])->whereNumber('rule')->name('jadwal.update');
        Route::delete('/jadwal/{rule}', [AttendanceRuleController::class, 'destroy'])->whereNumber('rule')->name('jadwal.destroy');
        Route::post('/jadwal/run-cron', [AttendanceRuleController::class, 'runCron'])->name('jadwal.run-cron');
        Route::post('/jadwal/{rule}/run-cron', [AttendanceRuleController::class, 'runCron'])->whereNumber('rule')->name('jadwal.rule.run-cron');

        Route::get('/notifikasi', [NotificationLogController::class, 'index'])->name('notifikasi');
        Route::get('/notifikasi/records', [NotificationLogController::class, 'records'])->name('notifikasi.records');
        Route::get('/notifikasi/{log}', [NotificationLogController::class, 'show'])->whereNumber('log')->name('notifikasi.show');
        Route::patch('/notifikasi/{log}/resend', [NotificationLogController::class, 'resend'])->whereNumber('log')->name('notifikasi.resend');
    });

    // Modul Pengaturan & Master Sistem
    Route::prefix('pengaturan')->name('pengaturan.')->group(function () {
        Route::get('/', [SystemSettingController::class, 'setting'])->name('index');

        Route::get('/lembaga', [SystemSettingController::class, 'lembaga'])->name('lembaga');
        Route::get('/lembaga/records', [SystemSettingController::class, 'lembagaRecords'])->name('lembaga.records');
        Route::post('/lembaga', [SystemSettingController::class, 'storeLembaga'])->name('lembaga.store');
        Route::delete('/lembaga/{unit}', [SystemSettingController::class, 'destroyLembaga'])->whereNumber('unit')->name('lembaga.destroy');

        Route::get('/satelit', [SystemSettingController::class, 'satelit'])->name('satelit');
        Route::get('/satelit/records', [SystemSettingController::class, 'satelitRecords'])->name('satelit.records');
        Route::post('/satelit', [SystemSettingController::class, 'storeSatelit'])->name('satelit.store');
        Route::patch('/satelit/{app}/toggle', [SystemSettingController::class, 'toggleSatelit'])->whereNumber('app')->name('satelit.toggle');

        Route::get('/rbac', [RbacController::class, 'index'])->name('rbac');
        Route::get('/rbac/records', [RbacController::class, 'records'])->name('rbac.records');
        Route::get('/rbac/roles/{role}', [RbacController::class, 'showRole'])->whereNumber('role')->name('rbac.roles.show');
        Route::post('/rbac/roles', [RbacController::class, 'storeRole'])->name('rbac.roles.store');
        Route::put('/rbac/roles/{role}', [RbacController::class, 'updateRole'])->whereNumber('role')->name('rbac.roles.update');
        Route::post('/rbac/assign', [RbacController::class, 'assignUser'])->name('rbac.assign');
        Route::delete('/rbac/assign/{assignment}', [RbacController::class, 'revokeAssignment'])->whereNumber('assignment')->name('rbac.revoke');

        Route::get('/setting', [SystemSettingController::class, 'setting'])->name('setting');
        Route::get('/setting/records', [SystemSettingController::class, 'settingRecords'])->name('setting.records');
        Route::put('/setting', [SystemSettingController::class, 'updateSettings'])->name('setting.update');

        Route::get('/kartu', [CardTemplateController::class, 'index'])->name('kartu');
        Route::get('/kartu/records', [CardTemplateController::class, 'records'])->name('kartu.records');
        Route::get('/kartu/aktif', [CardTemplateController::class, 'activeTemplates'])->name('kartu.aktif');
        Route::get('/kartu/{template}', [CardTemplateController::class, 'show'])->whereNumber('template')->name('kartu.show');
        Route::post('/kartu', [CardTemplateController::class, 'store'])->name('kartu.store');
        Route::post('/kartu/{template}', [CardTemplateController::class, 'update'])->whereNumber('template')->name('kartu.update');
        Route::patch('/kartu/{template}/activate', [CardTemplateController::class, 'activate'])->whereNumber('template')->name('kartu.activate');
        Route::delete('/kartu/{template}', [CardTemplateController::class, 'destroy'])->whereNumber('template')->name('kartu.destroy');
    });

    // Direct alias routes for quick navigation
    Route::get('/siswa', [StudentController::class, 'index']);
    Route::get('/guru', [TeacherController::class, 'index']);
    Route::get('/staf', [StaffController::class, 'index']);
    Route::get('/setting', [SystemSettingController::class, 'setting']);

    // Admin Alias Routes
    Route::prefix('admin/akademik')->group(function () {
        Route::get('/', [AcademicScheduleController::class, 'index']);
        Route::get('/jadwal', [AcademicScheduleController::class, 'index']);
        Route::get('/tahun-ajaran', [AcademicYearController::class, 'index']);
        Route::get('/jurusan', [MajorController::class, 'index']);
        Route::get('/rombel', [SchoolClassController::class, 'index']);
        Route::get('/mapel', [SubjectController::class, 'index']);
        Route::get('/kalender', [AcademicCalendarEventController::class, 'index']);
        Route::get('/kenaikan', [PromotionGraduationController::class, 'index']);
    });

    // Data dari backoffice (data center) via Guzzle - perantara untuk frontend
    Route::prefix('backoffice-api')->name('backoffice.')->group(function () {
        Route::get('/ping', [BackofficeStudentController::class, 'ping'])->name('ping');
        Route::get('/institutions', [BackofficeStudentController::class, 'institutions'])->name('institutions');
        Route::get('/students', [BackofficeStudentController::class, 'records'])->name('students');
        Route::get('/students/{id}', [BackofficeStudentController::class, 'show'])->whereNumber('id')->name('students.show');
    });
});
// Modul Manajemen Pengguna & Civitas
Route::prefix('civitas')->name('civitas.')->group(function () {
    // 1. Siswa
    Route::get('/siswa', [StudentController::class, 'index'])->name('siswa.index');
    Route::get('/siswa/records', [StudentController::class, 'records'])->name('siswa.records');
    Route::post('/siswa', [StudentController::class, 'store'])->name('siswa.store');
    Route::get('/siswa/{student}/detail', [StudentController::class, 'showDetail'])->name('siswa.detail');
    Route::put('/siswa/{student}', [StudentController::class, 'update'])->whereNumber('student')->name('siswa.update');
    Route::post('/siswa/{student}/rfid', [StudentController::class, 'pairRfid'])->whereNumber('student')->name('siswa.rfid.pair');
    Route::delete('/siswa/{student}', [StudentController::class, 'destroy'])->whereNumber('student')->name('siswa.destroy');

    Route::get('/siswa/rfid/records', [PersonCredentialController::class, 'records'])->name('siswa.rfid.records');
    Route::get('/siswa/rfid/{credential}', [PersonCredentialController::class, 'show'])->whereNumber('credential')->name('siswa.rfid.show');
    Route::post('/siswa/rfid', [PersonCredentialController::class, 'store'])->name('siswa.rfid.store');
    Route::put('/siswa/rfid/{credential}', [PersonCredentialController::class, 'update'])->whereNumber('credential')->name('siswa.rfid.update');
    Route::patch('/siswa/rfid/{credential}/unlink', [PersonCredentialController::class, 'unlink'])->whereNumber('credential')->name('siswa.rfid.unlink');
    Route::patch('/siswa/rfid/{credential}/toggle-block', [PersonCredentialController::class, 'toggleBlock'])->whereNumber('credential')->name('siswa.rfid.toggle-block');

    Route::get('/siswa/mutasi', [StudentMutationController::class, 'index'])->name('siswa.mutasi');
    Route::get('/siswa/mutasi/records', [StudentMutationController::class, 'records'])->name('siswa.mutasi.records');
    Route::get('/siswa/mutasi/{mutation}', [StudentMutationController::class, 'show'])->whereNumber('mutation')->name('siswa.mutasi.show');
    Route::post('/siswa/mutasi', [StudentMutationController::class, 'store'])->name('siswa.mutasi.store');

    Route::get('/siswa/rfid', fn () => abort(404));
    Route::get('/siswa/{id}', [StudentController::class, 'showPage'])->name('siswa.show');

    // 2. Guru & Asatidz
    Route::get('/guru', [TeacherController::class, 'index'])->name('guru.index');
    Route::get('/guru/records', [TeacherController::class, 'records'])->name('guru.records');
    Route::post('/guru', [TeacherController::class, 'store'])->name('guru.store');
    Route::get('/guru/{teacher}/detail', [TeacherController::class, 'showDetail'])->name('guru.detail');
    Route::put('/guru/{teacher}', [TeacherController::class, 'update'])->whereNumber('teacher')->name('guru.update');
    Route::delete('/guru/{teacher}', [TeacherController::class, 'destroy'])->whereNumber('teacher')->name('guru.destroy');

    Route::get('/guru/penugasan', [TeacherAssignmentController::class, 'index'])->name('guru.penugasan');
    Route::get('/guru/penugasan/records', [TeacherAssignmentController::class, 'records'])->name('guru.penugasan.records');
    Route::get('/guru/penugasan/prefill', [TeacherAssignmentController::class, 'prefill'])->name('guru.penugasan.prefill');
    Route::get('/guru/penugasan/{assignment}', [TeacherAssignmentController::class, 'show'])->whereNumber('assignment')->name('guru.penugasan.show');
    Route::post('/guru/penugasan', [TeacherAssignmentController::class, 'store'])->name('guru.penugasan.store');

    Route::get('/guru/wali-bk', [HomeroomAssignmentController::class, 'index'])->name('guru.wali-bk');
    Route::get('/guru/wali-bk/records', [HomeroomAssignmentController::class, 'records'])->name('guru.wali-bk.records');
    Route::get('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'show'])->whereNumber('homeroomAssignment')->name('guru.wali-bk.show');
    Route::post('/guru/wali-bk', [HomeroomAssignmentController::class, 'store'])->name('guru.wali-bk.store');
    Route::delete('/guru/wali-bk/{homeroomAssignment}', [HomeroomAssignmentController::class, 'destroy'])->whereNumber('homeroomAssignment')->name('guru.wali-bk.destroy');

    Route::get('/guru/{id}', [TeacherController::class, 'showPage'])->name('guru.show');

    // 3. Pengurus & Staf
    Route::get('/staf', [StaffController::class, 'index'])->name('staf.index');
    Route::get('/staf/records', [StaffController::class, 'records'])->name('staf.records');
    Route::get('/staf/{staff}', [StaffController::class, 'show'])->whereNumber('staff')->name('staf.show');
    Route::post('/staf', [StaffController::class, 'store'])->name('staf.store');
    Route::put('/staf/{staff}', [StaffController::class, 'update'])->whereNumber('staff')->name('staf.update');
    Route::delete('/staf/{staff}', [StaffController::class, 'destroy'])->whereNumber('staff')->name('staf.destroy');
});

// Modul Kesiswaan & Kedisiplinan
Route::prefix('kesiswaan')->name('kesiswaan.')->group(function () {
    Route::get('/', [AttendancePermissionController::class, 'index'])->name('index');
    Route::get('/perizinan', [AttendancePermissionController::class, 'index'])->name('perizinan');
    Route::get('/perizinan/records', [AttendancePermissionController::class, 'records'])->name('perizinan.records');
    Route::post('/perizinan', [AttendancePermissionController::class, 'store'])->name('perizinan.store');
    Route::get('/perizinan/{permission}', [AttendancePermissionController::class, 'show'])->whereNumber('permission')->name('perizinan.show');
    Route::patch('/perizinan/{permission}/decide', [AttendancePermissionController::class, 'decide'])->whereNumber('permission')->name('perizinan.decide');

    Route::get('/perizinan/jenis', [PermissionTypeController::class, 'index'])->name('perizinan.jenis');
    Route::get('/perizinan/jenis/records', [PermissionTypeController::class, 'records'])->name('perizinan.jenis.records');
    Route::get('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'show'])->whereNumber('permissionType')->name('perizinan.jenis.show');
    Route::post('/perizinan/jenis', [PermissionTypeController::class, 'store'])->name('perizinan.jenis.store');
    Route::patch('/perizinan/jenis/{permissionType}/toggle', [PermissionTypeController::class, 'toggleActive'])->whereNumber('permissionType')->name('perizinan.jenis.toggle');
    Route::delete('/perizinan/jenis/{permissionType}', [PermissionTypeController::class, 'destroy'])->whereNumber('permissionType')->name('perizinan.jenis.destroy');
    Route::get('/prestasi', [StudentPointController::class, 'prestasiIndex'])->name('prestasi');
    Route::get('/prestasi/kategori', [PointCategoryController::class, 'achievementIndex'])->name('prestasi.kategori');
    Route::get('/prestasi/kategori/records', [PointCategoryController::class, 'achievementRecords'])->name('prestasi.kategori.records');
    Route::get('/prestasi/kategori/{category}', [PointCategoryController::class, 'showAchievement'])->whereNumber('category')->name('prestasi.kategori.show');
    Route::post('/prestasi/kategori', [PointCategoryController::class, 'storeAchievement'])->name('prestasi.kategori.store');
    Route::delete('/prestasi/kategori/{category}', [PointCategoryController::class, 'destroyAchievement'])->whereNumber('category')->name('prestasi.kategori.destroy');
    Route::get('/prestasi/peringkat', [StudentPointController::class, 'prestasiPeringkat'])->name('prestasi.peringkat');

    Route::get('/pelanggaran', [StudentPointController::class, 'pelanggaranIndex'])->name('pelanggaran');
    Route::get('/pelanggaran/kategori', [PointCategoryController::class, 'violationIndex'])->name('pelanggaran.kategori');
    Route::get('/pelanggaran/kategori/records', [PointCategoryController::class, 'violationRecords'])->name('pelanggaran.kategori.records');
    Route::get('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'showViolation'])->whereNumber('category')->name('pelanggaran.kategori.show');
    Route::post('/pelanggaran/kategori', [PointCategoryController::class, 'storeViolation'])->name('pelanggaran.kategori.store');
    Route::delete('/pelanggaran/kategori/{category}', [PointCategoryController::class, 'destroyViolation'])->whereNumber('category')->name('pelanggaran.kategori.destroy');
    Route::get('/pelanggaran/akumulasi', [StudentPointController::class, 'pelanggaranAkumulasi'])->name('pelanggaran.akumulasi');

    Route::get('/takzir', [StudentPointController::class, 'takzirIndex'])->name('takzir');
    Route::get('/persetujuan-bk', [StudentPointController::class, 'bkApprovalIndex'])->name('persetujuan-bk');

    Route::get('/poin/records', [StudentPointController::class, 'records'])->name('poin.records');
    Route::get('/poin/leaderboard', [StudentPointController::class, 'leaderboard'])->name('poin.leaderboard');
    Route::get('/poin/{transaction}', [StudentPointController::class, 'show'])->whereNumber('transaction')->name('poin.show');
    Route::post('/poin', [StudentPointController::class, 'store'])->name('poin.store');
    Route::patch('/poin/{transaction}/toggle-status', [StudentPointController::class, 'toggleStatus'])->whereNumber('transaction')->name('poin.toggle-status');
    Route::patch('/poin/{transaction}/decision', [StudentPointController::class, 'decide'])->whereNumber('transaction')->name('poin.decision');
    Route::delete('/poin/{transaction}', [StudentPointController::class, 'destroy'])->whereNumber('transaction')->name('poin.destroy');

    Route::get('/asrama', [DormitoryController::class, 'index'])->name('asrama');
    Route::get('/asrama/records', [DormitoryController::class, 'records'])->name('asrama.records');
    Route::get('/asrama/{dormitory}', [DormitoryController::class, 'show'])->whereNumber('dormitory')->name('asrama.show');
    Route::post('/asrama', [DormitoryController::class, 'store'])->name('asrama.store');
    Route::delete('/asrama/{dormitory}', [DormitoryController::class, 'destroy'])->whereNumber('dormitory')->name('asrama.destroy');
});

// Modul Presensi Terpadu, RFID Gerbang & Otomatisasi
Route::prefix('presensi')->name('presensi.')->group(function () {
    Route::get('/', [GateAttendanceController::class, 'monitoring'])->name('index');
    Route::get('/rekap', [BkFollowUpController::class, 'index'])->name('rekap');
    Route::get('/rekap/records', [BkFollowUpController::class, 'records'])->name('rekap.records');
    Route::get('/rekap/siswa', [BkFollowUpController::class, 'studentRecap'])->name('rekap.siswa');
    Route::get('/rekap/siswa/records', [BkFollowUpController::class, 'studentRecapRecords'])->name('rekap.siswa.records');
    Route::get('/rekap/guru', [BkFollowUpController::class, 'teacherRecap'])->name('rekap.guru');
    Route::get('/rekap/guru/records', [BkFollowUpController::class, 'teacherRecapRecords'])->name('rekap.guru.records');
    Route::get('/rekap/{followUp}', [BkFollowUpController::class, 'show'])->whereNumber('followUp')->name('rekap.show');
    Route::post('/rekap', [BkFollowUpController::class, 'store'])->name('rekap.store');
    Route::delete('/rekap/{followUp}', [BkFollowUpController::class, 'destroy'])->whereNumber('followUp')->name('rekap.destroy');

    Route::get('/siswa', [GateAttendanceController::class, 'siswa'])->name('siswa');
    Route::get('/guru', [GateAttendanceController::class, 'guru'])->name('guru');
    Route::get('/harian/records', [GateAttendanceController::class, 'dailyRecords'])->name('harian.records');
    Route::get('/harian/{attendance}', [GateAttendanceController::class, 'showDaily'])->whereNumber('attendance')->name('harian.show');
    Route::post('/harian', [GateAttendanceController::class, 'storeManual'])->name('harian.store');

    Route::get('/mapel', [LessonJournalController::class, 'index'])->name('mapel');
    Route::get('/mapel/records', [LessonJournalController::class, 'schedules'])->name('mapel.records');
    Route::post('/mapel/pertemuan', [LessonJournalController::class, 'storeMeeting'])->name('mapel.meeting.store');
    Route::post('/mapel/pertemuan/{meeting}/absensi', [LessonJournalController::class, 'saveMeetingAttendance'])->whereNumber('meeting')->name('mapel.meeting.attendance');
    Route::post('/mapel/{code}/pertemuan/{meeting}/simpan', [LessonJournalController::class, 'saveOrCreateByCode'])->whereNumber('meeting')->name('mapel.meeting.save');
    Route::get('/mapel/{code}/records', [LessonJournalController::class, 'subjectMeetings'])->name('mapel.subject.records');
    Route::get('/mapel/{code}/matrix', [LessonJournalController::class, 'subjectMatrix'])->name('mapel.subject.matrix');
    Route::get('/mapel/{code}/pertemuan/{meeting}/detail', [LessonJournalController::class, 'meetingDetail'])->whereNumber('meeting')->name('mapel.meeting.detail');
    Route::get('/mapel/{code}', [LessonJournalController::class, 'showSubject'])->name('mapel.show');
    Route::get('/mapel/{code}/pertemuan/{meeting}', [LessonJournalController::class, 'showMeeting'])->whereNumber('meeting')->name('mapel.meeting');

    Route::get('/rfid', [GateAttendanceController::class, 'rfid'])->name('rfid');
    Route::get('/timeline', [GateAttendanceController::class, 'timeline'])->name('timeline');
    Route::get('/timeline/data', [GateAttendanceController::class, 'timelineData'])->name('timeline.data');
    Route::get('/gate', [GateAttendanceController::class, 'gate'])->name('gate');
    Route::get('/gate/records', [GateAttendanceController::class, 'gateRecords'])->name('gate.records');
    Route::post('/gate/tap', [GateAttendanceController::class, 'tap'])->name('gate.tap');
    Route::patch('/gate/devices/{device}/toggle', [GateAttendanceController::class, 'toggleDevice'])->whereNumber('device')->name('gate.device.toggle');

    Route::get('/otomatis', [AutomaticAttendanceController::class, 'index'])->name('otomatis');
    Route::get('/otomatis/records', [AutomaticAttendanceController::class, 'records'])->name('otomatis.records');
    Route::get('/otomatis/{rule}', [AutomaticAttendanceController::class, 'show'])->whereNumber('rule')->name('otomatis.show');
    Route::post('/otomatis', [AutomaticAttendanceController::class, 'store'])->name('otomatis.store');
    Route::patch('/otomatis/{rule}/toggle', [AutomaticAttendanceController::class, 'toggleActive'])->whereNumber('rule')->name('otomatis.toggle');
    Route::delete('/otomatis/{rule}', [AutomaticAttendanceController::class, 'destroy'])->whereNumber('rule')->name('otomatis.destroy');

    Route::get('/jadwal', [AttendanceRuleController::class, 'index'])->name('jadwal');
    Route::get('/jadwal/records', [AttendanceRuleController::class, 'records'])->name('jadwal.records');
    Route::post('/jadwal', [AttendanceRuleController::class, 'store'])->name('jadwal.store');
    Route::put('/jadwal/{rule}', [AttendanceRuleController::class, 'update'])->whereNumber('rule')->name('jadwal.update');
    Route::delete('/jadwal/{rule}', [AttendanceRuleController::class, 'destroy'])->whereNumber('rule')->name('jadwal.destroy');
    Route::post('/jadwal/run-cron', [AttendanceRuleController::class, 'runCron'])->name('jadwal.run-cron');
    Route::post('/jadwal/{rule}/run-cron', [AttendanceRuleController::class, 'runCron'])->whereNumber('rule')->name('jadwal.rule.run-cron');

    Route::get('/notifikasi', [NotificationLogController::class, 'index'])->name('notifikasi');
    Route::get('/notifikasi/records', [NotificationLogController::class, 'records'])->name('notifikasi.records');
    Route::get('/notifikasi/{log}', [NotificationLogController::class, 'show'])->whereNumber('log')->name('notifikasi.show');
    Route::patch('/notifikasi/{log}/resend', [NotificationLogController::class, 'resend'])->whereNumber('log')->name('notifikasi.resend');
});

// Modul Pengaturan & Master Sistem
Route::prefix('pengaturan')->name('pengaturan.')->group(function () {
    Route::get('/', [SystemSettingController::class, 'setting'])->name('index');

    Route::get('/lembaga', [SystemSettingController::class, 'lembaga'])->name('lembaga');
    Route::get('/lembaga/records', [SystemSettingController::class, 'lembagaRecords'])->name('lembaga.records');
    Route::post('/lembaga', [SystemSettingController::class, 'storeLembaga'])->name('lembaga.store');
    Route::delete('/lembaga/{unit}', [SystemSettingController::class, 'destroyLembaga'])->whereNumber('unit')->name('lembaga.destroy');

    Route::get('/satelit', [SystemSettingController::class, 'satelit'])->name('satelit');
    Route::get('/satelit/records', [SystemSettingController::class, 'satelitRecords'])->name('satelit.records');
    Route::post('/satelit', [SystemSettingController::class, 'storeSatelit'])->name('satelit.store');
    Route::patch('/satelit/{app}/toggle', [SystemSettingController::class, 'toggleSatelit'])->whereNumber('app')->name('satelit.toggle');

    Route::get('/rbac', [RbacController::class, 'index'])->name('rbac');
    Route::get('/rbac/records', [RbacController::class, 'records'])->name('rbac.records');
    Route::get('/rbac/roles/{role}', [RbacController::class, 'showRole'])->whereNumber('role')->name('rbac.roles.show');
    Route::post('/rbac/roles', [RbacController::class, 'storeRole'])->name('rbac.roles.store');
    Route::put('/rbac/roles/{role}', [RbacController::class, 'updateRole'])->whereNumber('role')->name('rbac.roles.update');
    Route::post('/rbac/assign', [RbacController::class, 'assignUser'])->name('rbac.assign');
    Route::delete('/rbac/assign/{assignment}', [RbacController::class, 'revokeAssignment'])->whereNumber('assignment')->name('rbac.revoke');

    Route::get('/setting', [SystemSettingController::class, 'setting'])->name('setting');
    Route::get('/setting/records', [SystemSettingController::class, 'settingRecords'])->name('setting.records');
    Route::put('/setting', [SystemSettingController::class, 'updateSettings'])->name('setting.update');

    Route::get('/kartu', [CardTemplateController::class, 'index'])->name('kartu');
    Route::get('/kartu/records', [CardTemplateController::class, 'records'])->name('kartu.records');
    Route::get('/kartu/aktif', [CardTemplateController::class, 'activeTemplates'])->name('kartu.aktif');
    Route::get('/kartu/{template}', [CardTemplateController::class, 'show'])->whereNumber('template')->name('kartu.show');
    Route::post('/kartu', [CardTemplateController::class, 'store'])->name('kartu.store');
    Route::post('/kartu/{template}', [CardTemplateController::class, 'update'])->whereNumber('template')->name('kartu.update');
    Route::patch('/kartu/{template}/activate', [CardTemplateController::class, 'activate'])->whereNumber('template')->name('kartu.activate');
    Route::delete('/kartu/{template}', [CardTemplateController::class, 'destroy'])->whereNumber('template')->name('kartu.destroy');
});

// Direct alias routes for quick navigation
Route::get('/siswa', [StudentController::class, 'index']);
Route::get('/guru', [TeacherController::class, 'index']);
Route::get('/staf', [StaffController::class, 'index']);
Route::get('/setting', [SystemSettingController::class, 'setting']);

// Admin Alias Routes
Route::prefix('admin/akademik')->group(function () {
    Route::get('/', [AcademicScheduleController::class, 'index']);
    Route::get('/jadwal', [AcademicScheduleController::class, 'index']);
    Route::get('/tahun-ajaran', [AcademicYearController::class, 'index']);
    Route::get('/jurusan', [MajorController::class, 'index']);
    Route::get('/rombel', [SchoolClassController::class, 'index']);
    Route::get('/mapel', [SubjectController::class, 'index']);
    Route::get('/kalender', [AcademicCalendarEventController::class, 'index']);
    Route::get('/kenaikan', [PromotionGraduationController::class, 'index']);
});
