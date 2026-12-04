<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Person;
use App\Models\Semester;
use App\Models\StudentPoint;
use App\Models\User;
use App\Models\ViolationCategory;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StudentPointAndDormitoryCrudTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUpTraits(): array
    {
        if (! extension_loaded('pdo_sqlite')) {
            config([
                'database.default' => 'mysql',
                'database.connections.mysql.database' => 'belajar-laravel',
            ]);
            DB::purge('mysql');
        }

        return parent::setUpTraits();
    }

    public function test_achievement_and_violation_categories_crud_and_lazy_detail(): void
    {
        $user = User::factory()->create();

        $createAchievement = $this->actingAs($user)->postJson('/kesiswaan/prestasi/kategori', [
            'name' => 'Juara Lomba Coding Nasional',
            'level' => 'Provinsi / Nasional',
            'default_points' => 50,
            'description' => 'Apresiasi prestasi lomba pemrograman tingkat nasional.',
        ]);

        $createAchievement->assertCreated()
            ->assertJsonPath('data.name', 'Juara Lomba Coding Nasional');

        $achievementId = $createAchievement->json('data.id');

        $this->actingAs($user)
            ->getJson('/kesiswaan/prestasi/kategori/records?page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->getJson("/kesiswaan/prestasi/kategori/{$achievementId}")
            ->assertOk()
            ->assertJsonPath('data.description', 'Apresiasi prestasi lomba pemrograman tingkat nasional.');

        $this->actingAs($user)
            ->deleteJson("/kesiswaan/prestasi/kategori/{$achievementId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $achievementId);

        $this->assertDatabaseMissing('achievement_categories', ['id' => $achievementId]);

        $createViolation = $this->actingAs($user)->postJson('/kesiswaan/pelanggaran/kategori', [
            'name' => 'Merusak Fasilitas Sekolah',
            'severity' => 'Berat',
            'default_points' => 40,
            'default_sanction' => 'Penggantian fasilitas dan pembinaan orang tua.',
        ]);

        $createViolation->assertCreated()
            ->assertJsonPath('data.name', 'Merusak Fasilitas Sekolah');

        $violationId = $createViolation->json('data.id');

        $this->actingAs($user)
            ->getJson("/kesiswaan/pelanggaran/kategori/{$violationId}")
            ->assertOk()
            ->assertJsonPath('data.default_sanction', 'Penggantian fasilitas dan pembinaan orang tua.');

        $this->actingAs($user)
            ->deleteJson("/kesiswaan/pelanggaran/kategori/{$violationId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $violationId);

        $this->assertDatabaseMissing('violation_categories', ['id' => $violationId]);
    }

    public function test_student_point_transactions_update_header_and_leaderboard(): void
    {
        $user = User::factory()->create();
        $student = Person::factory()->create([
            'person_type' => 'STUDENT',
            'full_name' => 'Ahmad Test Poin',
            'unit_placement' => 'Putra',
            'status' => 'ACTIVE',
        ]);

        AcademicYear::query()->firstOrCreate(
            ['is_active' => true],
            ['name' => '2026/2027', 'is_active' => true],
        );

        $semester = Semester::query()->firstOrCreate(
            ['is_active' => true],
            ['name' => 'Semester Ganjil 2026/2027', 'is_active' => true],
        );

        $violationCategory = ViolationCategory::factory()->create([
            'name' => 'Terlambat Apel',
            'severity' => 'Ringan',
            'default_points' => 15,
        ]);

        $createRes = $this->actingAs($user)->postJson('/kesiswaan/poin', [
            'person_id' => $student->id,
            'kind' => 'PELANGGARAN',
            'category_id' => $violationCategory->id,
            'title' => 'Terlambat Apel Pagi',
            'points' => 15,
            'handler_name' => 'Ustadz Pembina',
            'sanction' => 'Membaca istighfar dan piket kelas.',
            'recorded_at' => now()->toDateString(),
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.title', 'Terlambat Apel Pagi')
            ->assertJsonPath('data.status', 'Menunggu BK')
            ->assertJsonPath('detail.sanction', 'Membaca istighfar dan piket kelas.');

        $txId = $createRes->json('data.id');

        // Sebelum disetujui BK, poin pelanggaran belum masuk saldo siswa
        $this->assertDatabaseHas('student_points', [
            'person_id' => $student->id,
            'violation_points' => 0,
        ]);

        // Setujui oleh BK -> masuk ke poin pelanggaran siswa
        $this->actingAs($user)
            ->patchJson("/kesiswaan/poin/{$txId}/decision", [
                'decision' => 'APPROVE',
                'notes' => 'Membaca istighfar dan piket kelas.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'Disetujui BK');

        $this->assertDatabaseHas('student_points', [
            'person_id' => $student->id,
            'violation_points' => 15,
        ]);

        $this->actingAs($user)
            ->getJson('/kesiswaan/poin/records?kind=PELANGGARAN&page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary', 'category_options', 'student_options']);

        $this->actingAs($user)
            ->getJson("/kesiswaan/poin/{$txId}")
            ->assertOk()
            ->assertJsonPath('data.sanction', 'Membaca istighfar dan piket kelas.');

        $this->actingAs($user)
            ->patchJson("/kesiswaan/poin/{$txId}/toggle-status")
            ->assertOk()
            ->assertJsonPath('data.status', 'Selesai Dibina');

        $this->actingAs($user)
            ->getJson('/kesiswaan/poin/leaderboard?kind=PELANGGARAN&page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->deleteJson("/kesiswaan/poin/{$txId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $txId);

        $header = StudentPoint::query()
            ->where('person_id', $student->id)
            ->first();

        $this->assertNotNull($header);
        $this->assertSame(0, (int) $header->violation_points);
    }

    public function test_dormitory_crud_and_lazy_notes(): void
    {
        $user = User::factory()->create();

        $createRes = $this->actingAs($user)->postJson('/kesiswaan/asrama', [
            'code' => 'ASR-TEST-99',
            'building' => 'Gedung Al-Kindi',
            'room_name' => 'Kamar 99',
            'campus' => 'Putra',
            'capacity' => 24,
            'occupied' => 18,
            'supervisor' => 'Ustadz Hanif',
            'notes' => 'Kipas angin dan lemari dalam kondisi baik.',
        ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.code', 'ASR-TEST-99');

        $dormId = $createRes->json('data.id');

        $this->actingAs($user)
            ->getJson('/kesiswaan/asrama/records?campus=Putra&page=1&per_page=10')
            ->assertOk()
            ->assertJsonStructure(['data', 'meta', 'summary']);

        $this->actingAs($user)
            ->getJson("/kesiswaan/asrama/{$dormId}")
            ->assertOk()
            ->assertJsonPath('data.notes', 'Kipas angin dan lemari dalam kondisi baik.');

        $this->actingAs($user)
            ->deleteJson("/kesiswaan/asrama/{$dormId}")
            ->assertOk()
            ->assertJsonPath('deleted_id', $dormId);

        $this->assertDatabaseMissing('dormitories', ['id' => $dormId]);
    }
}
