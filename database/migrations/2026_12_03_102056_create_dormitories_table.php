<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('dormitories', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('building', 120);
            $table->string('room_name', 140);
            $table->string('campus', 30);
            $table->unsignedSmallInteger('capacity')->default(16);
            $table->unsignedSmallInteger('occupied')->default(0);
            $table->string('supervisor', 120);
            $table->string('status', 60)->default('Tersedia');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('dormitories');
    }
};
