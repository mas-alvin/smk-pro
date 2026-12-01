<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AkademikTest extends TestCase
{
    /**
     * Test that the /akademik portal renders Akademik/Jadwal via Inertia with Redux state.
     */
    public function test_akademik_portal_renders_successfully(): void
    {
        $response = $this->get('/akademik');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page): Assert => $page
            ->component('Akademik/Jadwal')
            ->where('selectedClassFilter', 'all')
        );

        $jadwalJsx = file_get_contents(resource_path('js/pages/Akademik/Jadwal.jsx'));
        $academicSliceJs = file_get_contents(resource_path('js/store/slices/academicSlice.js'));
        $this->assertNotFalse($jadwalJsx);
        $this->assertNotFalse($academicSliceJs);
        $this->assertStringContainsString('Master Matriks Jadwal Mingguan KBM', $jadwalJsx);
        $this->assertStringContainsString('Filter Kelas', $jadwalJsx);
        $this->assertStringContainsString('Pemrograman Web', $jadwalJsx);
        $this->assertStringContainsString('Pemrograman Web & Perangkat Bergerak', $academicSliceJs);
        $this->assertStringNotContainsString('Module: Academic 2.0', $jadwalJsx);
    }

    /**
     * Test that each specific academic sub-route renders its dedicated Inertia React component.
     */
    public function test_all_akademik_sub_routes_render_successfully(): void
    {
        foreach ([
            '/akademik/jadwal' => 'Akademik/Jadwal',
            '/akademik/tahun-ajaran' => 'Akademik/TahunAjaran',
            '/akademik/jurusan' => 'Akademik/Jurusan',
            '/akademik/rombel' => 'Akademik/Rombel',
            '/akademik/mapel' => 'Akademik/Mapel',
            '/akademik/kalender' => 'Akademik/Kalender',
            '/akademik/kenaikan' => 'Akademik/KenaikanKelulusan',
        ] as $url => $component) {
            $this->get($url)
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page): Assert => $page->component($component));
        }
    }

    /**
     * Test that /admin/akademik resolves cleanly.
     */
    public function test_admin_akademik_alias_resolves_successfully(): void
    {
        $this->get('/admin/akademik')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page->component('Akademik/Jadwal'));
    }
}
