<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('attendance_permissions')) {
            return;
        }

        Schema::table('attendance_permissions', function (Blueprint $table): void {
            if (! Schema::hasColumn('attendance_permissions', 'attachment_name')) {
                $table->string('attachment_name', 255)->nullable();
            }
            if (! Schema::hasColumn('attendance_permissions', 'attachment_path')) {
                $table->string('attachment_path', 500)->nullable();
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('attendance_permissions')) {
            return;
        }

        Schema::table('attendance_permissions', function (Blueprint $table): void {
            $drop = [];
            if (Schema::hasColumn('attendance_permissions', 'attachment_name')) {
                $drop[] = 'attachment_name';
            }
            if (Schema::hasColumn('attendance_permissions', 'attachment_path')) {
                $drop[] = 'attachment_path';
            }
            if ($drop !== []) {
                $table->dropColumn($drop);
            }
        });
    }
};
