<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    /**
     * Test that the home page loads the Inertia dashboard shell with Redux-driven data.
     */
    public function test_home_page_renders_dashboard_successfully(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page): Assert => $page
            ->component('Dashboard/Index')
            ->where('institution.name', "E-Al-Mujtama'")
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
}
