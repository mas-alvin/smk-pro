<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AkademikTest extends TestCase
{
    /**
     * Test that the /akademik portal renders Akademik/Jadwal via Inertia with expected metrics & classes.
     */
    public function test_akademik_portal_renders_successfully(): void
    {
        $response = $this->get('/akademik');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page): Assert => $page
            ->component('Akademik/Jadwal')
            ->where('stats.total_classes', 18)
            ->where('stats.total_subjects', 34)
            ->where('stats.active_teachers', 28)
            ->where('stats.weekly_schedules', 72)
            ->where('selectedClassFilter', 'all')
            ->has('classes', 7)
        );

        $jadwalJsx = file_get_contents(resource_path('js/pages/Akademik/Jadwal.jsx'));
        $this->assertNotFalse($jadwalJsx);
        $this->assertStringContainsString('Master Matriks Jadwal Mingguan KBM', $jadwalJsx);
        $this->assertStringContainsString('Filter Kelas', $jadwalJsx);
        $this->assertStringContainsString('Pemrograman Web', $jadwalJsx);
        $this->assertStringNotContainsString('Module: Academic 2.0', $jadwalJsx);
    }

    /**
     * Test that each specific academic sub-route renders its dedicated Inertia React component.
     */
    public function test_all_akademik_sub_routes_render_successfully(): void
    {
        $this->get('/akademik/jadwal')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Akademik/Jadwal')
                ->has('classes')
                ->has('stats')
            );

        $this->get('/akademik/rombel')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Akademik/Rombel')
                ->has('classes', 7)
                ->has('stats')
            );

        $this->get('/akademik/mapel')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Akademik/Mapel')
                ->has('subjects', 7)
                ->where('subjects.0.name', 'Pemrograman Web & Perangkat Bergerak')
            );

        $this->get('/akademik/kalender')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Akademik/Kalender')
            );
    }

    /**
     * Test that /admin/akademik resolves cleanly.
     */
    public function test_admin_akademik_alias_resolves_successfully(): void
    {
        $this->get('/admin/akademik')
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page): Assert => $page
                ->component('Akademik/Jadwal')
                ->has('classes')
            );
    }
}
