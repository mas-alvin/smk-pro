<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('people', 'deleted_at')) {
            Schema::table('people', function (Blueprint $table): void {
                $table->softDeletes();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('people', 'deleted_at')) {
            Schema::table('people', function (Blueprint $table): void {
                $table->dropSoftDeletes();
            });
        }
    }
};
