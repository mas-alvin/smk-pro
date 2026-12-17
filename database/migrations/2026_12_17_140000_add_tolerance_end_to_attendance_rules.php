<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('attendance_rules', 'tolerance_end')) {
            Schema::table('attendance_rules', function (Blueprint $table): void {
                $table->time('tolerance_end')->nullable()->after('on_time_end');
            });

            DB::table('attendance_rules')
                ->select(['id', 'on_time_end', 'max_check_in', 'tolerance_end'])
                ->orderBy('id')
                ->get()
                ->each(function (object $row): void {
                    if ($row->tolerance_end !== null || ! $row->on_time_end) {
                        return;
                    }

                    $onTime = Carbon::createFromFormat('H:i:s', substr((string) $row->on_time_end, 0, 8));
                    $candidate = $onTime->copy()->addMinutes(15);
                    if ($row->max_check_in) {
                        $maxIn = Carbon::createFromFormat('H:i:s', substr((string) $row->max_check_in, 0, 8));
                        if ($maxIn->lt($onTime)) {
                            $candidate = $onTime->copy();
                        } elseif ($candidate->gt($maxIn)) {
                            $candidate = $maxIn->copy();
                        }
                    }

                    DB::table('attendance_rules')
                        ->where('id', $row->id)
                        ->update(['tolerance_end' => $candidate->format('H:i:s')]);
                });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('attendance_rules', 'tolerance_end')) {
            Schema::table('attendance_rules', function (Blueprint $table): void {
                $table->dropColumn('tolerance_end');
            });
        }
    }
};
