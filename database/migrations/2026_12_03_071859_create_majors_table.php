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
        Schema::create('majors', function (Blueprint $table): void {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('code', 20)->unique();
            $table->string('name', 150);
            $table->string('field', 120)->nullable()->index();
            $table->string('campus_scope', 40)->default('Putra & Putri');
            $table->string('head_name', 150);
            $table->string('accreditation', 30)->default('A (Unggul)');
            $table->unsignedSmallInteger('spmb_quota')->default(72);
            $table->string('status', 20)->default('ACTIVE')->index();
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('majors');
    }
};
