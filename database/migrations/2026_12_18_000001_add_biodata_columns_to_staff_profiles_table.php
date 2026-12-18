<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('staff_profiles', function (Blueprint $table): void {
            if (! Schema::hasColumn('staff_profiles', 'birth_place')) {
                $table->string('birth_place', 120)->nullable()->after('phone');
            }
            if (! Schema::hasColumn('staff_profiles', 'birth_date')) {
                $table->string('birth_date', 60)->nullable()->after('birth_place');
            }
            if (! Schema::hasColumn('staff_profiles', 'education')) {
                $table->string('education', 120)->nullable()->after('birth_date');
            }
            if (! Schema::hasColumn('staff_profiles', 'address')) {
                $table->string('address', 255)->nullable()->after('education');
            }
            if (! Schema::hasColumn('staff_profiles', 'employment_status')) {
                $table->string('employment_status', 80)->nullable()->after('address');
            }
            if (! Schema::hasColumn('staff_profiles', 'join_year')) {
                $table->string('join_year', 20)->nullable()->after('employment_status');
            }
            if (! Schema::hasColumn('staff_profiles', 'sso_account')) {
                $table->string('sso_account', 160)->nullable()->after('join_year');
            }
            if (! Schema::hasColumn('staff_profiles', 'photo')) {
                $table->longText('photo')->nullable()->after('sso_account');
            }
        });
    }

    public function down(): void
    {
        Schema::table('staff_profiles', function (Blueprint $table): void {
            $cols = array_filter([
                Schema::hasColumn('staff_profiles', 'birth_place') ? 'birth_place' : null,
                Schema::hasColumn('staff_profiles', 'birth_date') ? 'birth_date' : null,
                Schema::hasColumn('staff_profiles', 'education') ? 'education' : null,
                Schema::hasColumn('staff_profiles', 'address') ? 'address' : null,
                Schema::hasColumn('staff_profiles', 'employment_status') ? 'employment_status' : null,
                Schema::hasColumn('staff_profiles', 'join_year') ? 'join_year' : null,
                Schema::hasColumn('staff_profiles', 'sso_account') ? 'sso_account' : null,
                Schema::hasColumn('staff_profiles', 'photo') ? 'photo' : null,
            ]);
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
