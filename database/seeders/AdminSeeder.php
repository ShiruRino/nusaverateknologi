<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (! app()->environment('local')) {
            throw new \RuntimeException(
                'AdminSeeder is restricted to local development',
            );
        }

        $email = $this->command->ask('Admin email');
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new \RuntimeException('invalid email address');
        }

        if (User::where('email', $email)->exists()) {
            $this->command->warn('Admin already exists');

            return;
        }

        $password = $this->command->secret('admin password');

        if (! is_string($password) || strlen($password) < 12) {
            throw new \RuntimeException(
                'password must contain at least 12 characters',
            );
        }

        User::create([
            'name' => 'admin',
            'email' => "$email",
            'password' => Hash::make($password),
            'email_verified_at' => now(),
        ]);

        $this->command->info('admin create successfully');
    }
}
