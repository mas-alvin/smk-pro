<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        if (! extension_loaded('pdo_sqlite')) {
            config([
                'database.default' => 'mysql',
                'database.connections.mysql.database' => 'belajar-laravel',
            ]);
            DB::purge('mysql');
        }
    }

    /**
     * Test that the home page loads the Inertia dashboard shell with Redux-driven data.
     */
    public function test_home_page_renders_dashboard_successfully(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page): Assert => $page
            ->component('Dashboard/Index')
            ->where('institution.name', 'E-SMK AMT')
        );
    }

    /**
     * Test that /admin/dashboard renders Dashboard/Index backed by Redux state & TanStack Charts.
     */
    public function test_admin_dashboard_renders_all_widgets_and_data(): void
    {
        $response = $this->get('/admin/dashboard');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page): Assert => $page
            ->component('Dashboard/Index')
            ->where('auth.user.name', 'Super Admin')
            ->where('auth.user.role', 'Administrator Pusat')
        );

        $dashboardJsx = file_get_contents(resource_path('js/pages/Dashboard/Index.jsx'));
        $attendanceSliceJs = file_get_contents(resource_path('js/store/slices/attendanceSlice.js'));
        $barChartJsx = file_get_contents(resource_path('js/components/charts/ProgramBarChart.jsx'));
        $donutChartJsx = file_get_contents(resource_path('js/components/charts/CompositionDonutChart.jsx'));
        $this->assertNotFalse($dashboardJsx);
        $this->assertNotFalse($attendanceSliceJs);
        $this->assertNotFalse($barChartJsx);
        $this->assertNotFalse($donutChartJsx);
        $this->assertStringContainsString('useSelector', $dashboardJsx);
        $this->assertStringContainsString('Randi Pangalila Putra', $attendanceSliceJs);
        $this->assertStringContainsString('TOTAL ${studentSingular.toUpperCase()} AKTIF', $dashboardJsx);
        $this->assertStringContainsString('KEHADIRAN HARI INI', $dashboardJsx);
        $this->assertStringContainsString('groupBy', $barChartJsx);
        $this->assertStringContainsString("reduce: 'mean'", $barChartJsx);
        $this->assertStringContainsString('Pie Chart - Donut with Text', $donutChartJsx);
        $this->assertStringContainsString('Riwayat Aktivitas &amp; Kejadian Terbaru (History)', $dashboardJsx);
        $this->assertStringContainsString('Integrasi Gerbang &amp; Akademik Terpadu', $dashboardJsx);
        $this->assertStringNotContainsString('T.A. 2026/2027', $dashboardJsx);
        $this->assertStringNotContainsString('Lainnya', $dashboardJsx);
    }

    public function test_dashboard_summary_endpoint_returns_live_metrics(): void
    {
        $this->getJson('/admin/dashboard/summary')
            ->assertOk()
            ->assertJsonStructure([
                'metrics' => [
                    'total_students',
                    'boarders_count',
                    'day_students_count',
                    'attendance_rate',
                    'gate_taps_today',
                    'active_classes',
                    'active_permits',
                ],
                'recentActivities',
                'recentStudents',
            ]);
    }
}
