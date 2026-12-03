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
        Schema::create('teacher_profiles', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('person_id')->unique()->constrained('people')->cascadeOnDelete();
            $table->string('teacher_category', 80)->default('Guru Produktif Kejuruan');
            $table->string('main_subject', 140);
            $table->string('role_title', 140)->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('education', 120)->nullable();
            $table->string('employment_status', 80)->nullable();
            $table->string('join_year', 20)->nullable();
            $table->string('birth_place', 120)->nullable();
            $table->string('birth_date', 60)->nullable();
            $table->string('address', 255)->nullable();
            $table->string('sso_account', 160)->nullable();
            $table->boolean('cross_campus')->default(false);
            $table->mediumText('photo')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teacher_profiles');
    }
};
