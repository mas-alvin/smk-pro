<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('institution_units', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique('inst_units_code_uq');
            $table->string('kind', 20)->default('CAMPUS');
            $table->string('name', 160);
            $table->string('npsn', 40)->nullable();
            $table->string('level', 120)->nullable();
            $table->string('leader', 120)->nullable();
            $table->string('address', 255)->nullable();
            $table->unsignedInteger('students_count')->default(0);
            $table->string('status', 20)->default('ACTIVE');
            $table->timestamps();
        });

        Schema::create('satellite_apps', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique('sat_apps_code_uq');
            $table->string('name', 160);
            $table->string('client_id', 120);
            $table->string('redirect_uri', 255);
            $table->string('scope', 255);
            $table->string('connected_devices', 80)->nullable();
            $table->string('status', 20)->default('ACTIVE');
            $table->timestamps();
        });

        Schema::create('rbac_roles', function (Blueprint $table) {
            $table->id();
            $table->string('role_code', 50)->unique('rbac_roles_code_uq');
            $table->string('role_name', 100);
            $table->string('scope_label', 120)->default('Global');
            $table->json('permissions_json');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('rbac_user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('rbac_role_id')->constrained('rbac_roles')->cascadeOnDelete();
            $table->string('unit_scope', 80)->default('Semua Unit');
            $table->string('status', 20)->default('ACTIVE');
            $table->timestamps();

            $table->unique(['user_id', 'rbac_role_id'], 'rbac_user_role_uq');
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->id();
            $table->string('setting_key', 80)->unique('sys_settings_key_uq');
            $table->string('setting_group', 50)->default('GENERAL');
            $table->string('label', 120);
            $table->text('setting_value')->nullable();
            $table->string('value_type', 20)->default('string');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('rbac_user_roles');
        Schema::dropIfExists('rbac_roles');
        Schema::dropIfExists('satellite_apps');
        Schema::dropIfExists('institution_units');
    }
};
