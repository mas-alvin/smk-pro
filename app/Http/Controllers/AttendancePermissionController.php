<?php

namespace App\Http\Controllers;

use App\Http\Requests\DecideAttendancePermissionRequest;
use App\Http\Requests\StoreAttendancePermissionRequest;
use App\Http\Resources\AttendancePermissionResource;
use App\Models\AttendancePermission;
use App\Services\AttendancePermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendancePermissionController extends Controller
{
    public function __construct(private readonly AttendancePermissionService $service) {}

    public function index(): Response
    {
        return Inertia::render('Kesiswaan/Perizinan');
    }

    public function records(Request $request): JsonResponse
    {
        $perPage = $request->integer('per_page', 10);
        $status = $request->string('status', 'all')->toString();
        $search = $request->string('search', '')->toString();

        $result = $this->service->getPaginatedRecords($perPage, $status, $search);
        $paginator = $result['paginator'];

        return response()->json([
            'data' => AttendancePermissionResource::collection($paginator->items())->resolve(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
                'selected_columns' => $result['selected_columns'],
            ],
            'summary' => $result['summary'],
            'type_options' => $result['type_options'],
            'student_options' => $result['student_options'],
        ]);
    }

    public function show(AttendancePermission $permission): JsonResponse
    {
        $detail = $this->service->getLazyDetail($permission);

        return response()->json([
            'data' => $detail,
            'selected_columns' => $detail['selected_columns'],
        ]);
    }

    public function store(StoreAttendancePermissionRequest $request): JsonResponse
    {
        $result = $this->service->create($request->validated(), $request->user()?->name);

        return response()->json([
            'message' => 'Pengajuan perizinan siswa berhasil disimpan.',
            'data' => AttendancePermissionResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ], 201);
    }

    public function decide(DecideAttendancePermissionRequest $request, AttendancePermission $permission): JsonResponse
    {
        $result = $this->service->decide($permission, $request->validated(), $request->user()?->name);

        $msg = $result['record']->status === 'APPROVED'
            ? "Izin {$result['record']->permission_code} disetujui dan disinkronkan ke gerbang RFID."
            : "Pengajuan izin {$result['record']->permission_code} ditolak.";

        return response()->json([
            'message' => $msg,
            'data' => AttendancePermissionResource::make($result['record'])->resolve(),
            'detail' => $result['detail'],
            'summary' => $result['summary'],
        ]);
    }
}
