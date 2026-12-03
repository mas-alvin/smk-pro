<?php

namespace Tests\Feature;

use App\Models\AcademicCalendarEvent;
use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AcademicCalendarEventCrudTest extends TestCase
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

    public function test_kalender_page_renders_inertia_component(): void
    {
        $this->get(route('akademik.kalender'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Akademik/Kalender'));
    }

    public function test_records_and_month_endpoints_project_only_required_columns(): void
    {
        AcademicCalendarEvent::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2037/2038']);
        AcademicCalendarEvent::factory()->count(6)->create([
            'academic_year_id' => $year->id,
            'start_date' => '2026-12-05',
            'end_date' => '2026-12-08',
            'description' => 'Catatan panjang agenda tidak ikut di list',
        ]);

        $response = $this->getJson(route('akademik.kalender.records', ['page' => 1, 'per_page' => 10]));
        $response->assertOk()
            ->assertJsonPath('meta.total', 6)
            ->assertJsonPath('meta.last_page', 1)
            ->assertJsonCount(6, 'data')
            ->assertJsonPath('meta.selected_columns', AcademicCalendarEvent::LIST_COLUMNS);

        $firstRow = $response->json('data.0');
        $this->assertArrayHasKey('title', $firstRow);
        $this->assertArrayNotHasKey('description', $firstRow);

        $this->getJson(route('akademik.kalender.month', ['year' => 2026, 'month' => 12]))
            ->assertOk()
            ->assertJsonCount(6, 'data');
    }

    public function test_can_create_relational_rombel_targets_lazy_show_update_and_delete(): void
    {
        AcademicCalendarEvent::query()->delete();

        $year = AcademicYear::factory()->active()->create(['name' => '2038/2039']);
        $major = Major::query()->where('code', 'TBS')->first() ?? Major::factory()->create(['code' => 'TBS']);
        $schoolClass = SchoolClass::factory()->create([
            'academic_year_id' => $year->id,
            'major_id' => $major->id,
            'class_code' => 'XI-TBS-TEST',
            'class_name' => 'XI TBS Test',
        ]);

        $createResponse = $this->postJson(route('akademik.kalender.store'), [
            'academic_year_id' => $year->id,
            'title' => 'Magang Garmen Terpadu',
            'event_type' => 'PKL',
            'scope_type' => 'ROMBEL',
            'class_ids' => [$schoolClass->id],
            'start_date' => '2026-12-10',
            'end_date' => '2026-12-20',
            'affects_attendance' => true,
            'attendance_impact_label' => 'Bebas Tap Gerbang (Khusus Rombel Terpilih)',
            'description' => 'Deskripsi agenda magang.',
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.target_label', 'Rombel: XI TBS Test');

        $eventId = $createResponse->json('data.id');
        $this->assertDatabaseHas('academic_calendar_event_classes', [
            'event_id' => $eventId,
            'class_id' => $schoolClass->id,
        ]);

        // Lazy delta fetch: ONLY id & description
        $showResponse = $this->getJson(route('akademik.kalender.show', $eventId))
            ->assertOk()
            ->assertJsonPath('data.id', $eventId)
            ->assertJsonPath('data.description', 'Deskripsi agenda magang.')
            ->assertJsonPath('selected_columns', AcademicCalendarEvent::LAZY_DETAIL_COLUMNS);

        $this->assertArrayNotHasKey('title', $showResponse->json('data'));

        $this->putJson(route('akademik.kalender.update', $eventId), [
            'title' => 'Magang Garmen Diperbarui',
            'event_type' => 'PKL',
            'scope_type' => 'ALL',
            'start_date' => '2026-12-10',
            'end_date' => '2026-12-22',
            'affects_attendance' => true,
            'attendance_impact_label' => 'Bebas Tap Gerbang (Otomatis PKL/Magang)',
            'description' => 'Deskripsi terbaru.',
        ])->assertOk()
            ->assertJsonPath('data.target_label', 'Semua Kelas & Jurusan');

        $this->assertDatabaseMissing('academic_calendar_event_classes', [
            'event_id' => $eventId,
        ]);

        $this->deleteJson(route('akademik.kalender.destroy', $eventId))->assertOk();
        $this->assertDatabaseMissing('academic_calendar_events', ['id' => $eventId]);
    }
}
