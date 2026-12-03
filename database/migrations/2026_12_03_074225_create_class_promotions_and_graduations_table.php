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
        Schema::create('class_promotions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->foreignId('from_class_id')->constrained('classes')->restrictOnDelete();
            $table->foreignId('to_class_id')->constrained('classes')->restrictOnDelete();
            $table->unsignedInteger('promoted_count');
            $table->foreignId('executed_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('executed_by_name', 120)->nullable();
            $table->timestamp('executed_at');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['academic_year_id', 'executed_at']);
        });

        Schema::create('graduation_batches', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('academic_year_id')->constrained('academic_years')->cascadeOnDelete();
            $table->uuid('educational_unit_uuid')->nullable();
            $table->string('generation_label', 100);
            $table->unsignedInteger('total_graduated');
            $table->foreignId('decided_by_person_id')->nullable()->constrained('people')->nullOnDelete();
            $table->string('decided_by_name', 120)->nullable();
            $table->timestamp('graduated_at');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['academic_year_id', 'graduated_at']);
        });

        Schema::create('graduation_batch_students', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('graduation_batch_id')->constrained('graduation_batches')->cascadeOnDelete();
            $table->foreignId('person_id')->constrained('people')->cascadeOnDelete();
            $table->foreignId('last_class_id')->constrained('classes')->restrictOnDelete();
            $table->string('career_status', 40)->default('BELUM_TERDATA');
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['graduation_batch_id', 'person_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('graduation_batch_students');
        Schema::dropIfExists('graduation_batches');
        Schema::dropIfExists('class_promotions');
    }
};
