<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the main consolidated SMK Pro dashboard.
     */
    public function index(): Response
    {
        return Inertia::render('Dashboard/Index', [
            'metrics' => [
                'total_students' => 108,
                'boarders_count' => 86,
                'day_students_count' => 22,
                'attendance_rate' => '96.8%',
                'dorm_rooms' => 10,
                'active_permits' => 2,
            ],
            'recentStudents' => [
                ['name' => 'Randi Pangalila Putra', 'nis' => '2011027', 'rfid' => 'RFID-SMK-027', 'status' => 'MUKIM', 'initial' => 'R'],
                ['name' => 'Salsa Bila Ramadhani', 'nis' => '2011028', 'rfid' => 'RFID-SMK-028', 'status' => 'MUKIM', 'initial' => 'S'],
                ['name' => 'Muhammad Zaky Al-Faruq', 'nis' => '2011029', 'rfid' => 'RFID-SMK-029', 'status' => 'NON-MUKIM', 'initial' => 'M'],
                ['name' => 'Aisyah Nurul Izzah', 'nis' => '2011030', 'rfid' => 'RFID-SMK-030', 'status' => 'MUKIM', 'initial' => 'A'],
            ],
        ]);
    }
}
