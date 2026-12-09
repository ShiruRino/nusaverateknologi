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
        Schema::create('content_snapshot_media', function (Blueprint $table) {
            $table
                ->foreignId('snapshot_id')
                ->constrained('content_snapshots')
                ->cascadeOnDelete();
            $table
                ->foreignId('media_id')
                ->constrained('media')
                ->restrictOnDelete();

            $table->primary(['snapshot_id', 'media_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('content_snapshot_media');
    }
};
