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
        Schema::create('subjects', function (Blueprint $table): void {
            $table->id();
            $table->string('subject_code', 40)->unique();
            $table->string('subject_name', 120);
            $table->foreignId('major_id')->nullable()->constrained('majors')->nullOnDelete();
            $table->string('subject_type', 40)->index();
            $table->unsignedSmallInteger('weekly_hours')->default(4);
            $table->string('lead_teacher_name', 140);
            $table->text('description')->nullable();
            $table->string('status', 20)->default('ACTIVE')->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('subjects');
    }
};
