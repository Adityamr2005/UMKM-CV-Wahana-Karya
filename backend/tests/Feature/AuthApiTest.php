<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    private const PASSWORD = 'StrongPass!2026';

    public function test_staff_login_issues_expiring_bearer_token_and_safe_user_resource(): void
    {
        config(['sanctum.expiration' => 480]);
        $staff = $this->staff();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => strtoupper($staff->email),
            'password' => self::PASSWORD,
        ])->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.id', $staff->id)
            ->assertJsonPath('data.user.name', $staff->name)
            ->assertJsonPath('data.user.email', $staff->email)
            ->assertJsonPath('data.user.role', 'staff')
            ->assertJsonMissingPath('data.user.password')
            ->assertJsonMissingPath('data.user.remember_token');
        $this->assertNoStore($response);

        $token = $response->json('data.access_token');
        $this->assertIsString($token);
        $this->assertNotSame('', $token);
        $this->assertSame(1, PersonalAccessToken::query()->where('tokenable_id', $staff->id)->count());
        $this->assertEqualsWithDelta(480, now()->diffInMinutes($response->json('data.expires_at')), 0.01);
        $this->assertStringNotContainsString(self::PASSWORD, $response->getContent());
    }

    public function test_login_validates_email_and_required_password_without_trimming_password(): void
    {
        $invalid = $this->postJson('/api/v1/auth/login', ['email' => 'not-an-email'])
            ->assertUnprocessable()->assertJsonPath('code', 'validation_error')
            ->assertJsonValidationErrors(['email', 'password']);
        $this->assertNoStore($invalid);

        $staff = $this->staff(['password' => Hash::make('  StrongPass!2026  ')]);
        $this->postJson('/api/v1/auth/login', [
            'email' => $staff->email,
            'password' => '  StrongPass!2026  ',
        ])->assertOk();
    }

    public function test_bad_credentials_unknown_email_and_non_staff_share_generic_401(): void
    {
        $staff = $this->staff();
        $user = User::factory()->create(['password' => Hash::make(self::PASSWORD)]);

        $wrongPassword = $this->postJson('/api/v1/auth/login', [
            'email' => $staff->email,
            'password' => 'wrong-password',
        ])->assertUnauthorized();
        $unknownEmail = $this->postJson('/api/v1/auth/login', [
            'email' => 'unknown@example.com',
            'password' => self::PASSWORD,
        ])->assertUnauthorized();
        $nonStaff = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => self::PASSWORD,
        ])->assertUnauthorized();

        foreach ([$wrongPassword, $unknownEmail, $nonStaff] as $response) {
            $response->assertJsonPath('status', 'error')
                ->assertJsonPath('code', 'unauthenticated')
                ->assertJsonPath('message', 'Autentikasi diperlukan atau kredensial tidak valid.')
                ->assertJsonMissingPath('data.access_token');
        }

        $this->assertSame($wrongPassword->json(), $unknownEmail->json());
        $this->assertSame($wrongPassword->json(), $nonStaff->json());
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_me_requires_bearer_auth_and_staff_role(): void
    {
        $unauthenticated = $this->getJson('/api/v1/auth/me')->assertUnauthorized()
            ->assertJsonPath('code', 'unauthenticated');
        $this->assertNoStore($unauthenticated);

        $user = User::factory()->create();
        $userToken = $user->createToken('test-user', ['staff:access']);
        $this->withToken($userToken->plainTextToken)->getJson('/api/v1/auth/me')->assertForbidden()
            ->assertJsonPath('code', 'forbidden')
            ->assertJsonPath('message', 'Anda tidak memiliki akses.');

        Auth::forgetGuards();
        $staff = $this->staff();
        $login = $this->postJson('/api/v1/auth/login', [
            'email' => $staff->email,
            'password' => self::PASSWORD,
        ])->assertOk();
        $token = $login->json('data.access_token');

        Auth::forgetGuards();
        $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk()
            ->assertJsonPath('data.role', 'staff')
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.remember_token');
    }

    public function test_staff_authorization_uses_current_database_role_and_token_ability(): void
    {
        $staff = $this->staff();
        $limitedToken = $staff->createToken('without-staff-ability', ['catalog:read']);
        $this->withToken($limitedToken->plainTextToken)->getJson('/api/v1/auth/me')->assertForbidden();

        $staffToken = $staff->createToken('staff-token', ['staff:access']);
        $staff->update(['role' => 'user']);
        $this->withToken($staffToken->plainTextToken)->getJson('/api/v1/auth/me')->assertForbidden();
    }

    public function test_logout_revokes_only_the_current_bearer_token(): void
    {
        $staff = $this->staff();
        $current = $staff->createToken('current', ['staff:access']);
        $other = $staff->createToken('other', ['staff:access']);

        $logout = $this->withToken($current->plainTextToken)->postJson('/api/v1/auth/logout')->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.message', 'Berhasil logout.');
        $this->assertNoStore($logout);

        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $current->accessToken->id]);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $other->accessToken->id]);
        Auth::forgetGuards();
        $this->withToken($current->plainTextToken)->getJson('/api/v1/auth/me')->assertUnauthorized();
        Auth::forgetGuards();
        $this->withToken($other->plainTextToken)->getJson('/api/v1/auth/me')->assertOk();
    }

    public function test_expired_bearer_token_is_rejected(): void
    {
        $staff = $this->staff();
        $expired = $staff->createToken('expired', ['staff:access'], now()->subMinute());

        $this->withToken($expired->plainTextToken)->getJson('/api/v1/auth/me')->assertUnauthorized()
            ->assertJsonPath('code', 'unauthenticated');
    }

    public function test_login_limit_applies_per_normalized_email_and_ip_and_keeps_retry_after(): void
    {
        config(['services.auth.login_rate_limit' => 5, 'services.auth.login_ip_rate_limit' => 100]);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => $attempt % 2 === 0 ? 'Missing@Example.com' : 'missing@example.com',
                'password' => 'wrong',
            ])->assertUnauthorized();
        }

        $limited = $this->postJson('/api/v1/auth/login', [
            'email' => 'MISSING@example.com',
            'password' => 'wrong',
        ])->assertTooManyRequests()
            ->assertJsonPath('code', 'too_many_requests')
            ->assertJsonPath('message', 'Terlalu banyak percobaan. Silakan coba kembali.')
            ->assertHeader('Retry-After');
        $this->assertNoStore($limited);
    }

    public function test_login_has_an_additional_ip_wide_limit_across_email_addresses(): void
    {
        config(['services.auth.login_rate_limit' => 100, 'services.auth.login_ip_rate_limit' => 2]);

        foreach (['one@example.com', 'two@example.com'] as $email) {
            $this->postJson('/api/v1/auth/login', ['email' => $email, 'password' => 'wrong'])->assertUnauthorized();
        }

        $this->postJson('/api/v1/auth/login', ['email' => 'three@example.com', 'password' => 'wrong'])
            ->assertTooManyRequests()->assertJsonPath('code', 'too_many_requests');
    }

    public function test_create_staff_command_creates_a_hashed_explicit_staff_account(): void
    {
        $this->artisan('catalog-iq:create-staff')
            ->expectsQuestion('Nama staf', 'Example Staff')
            ->expectsQuestion('Email staf', 'STAFF@example.com')
            ->expectsQuestion('Password (minimal 12 karakter, huruf besar/kecil, angka, simbol)', self::PASSWORD)
            ->expectsQuestion('Konfirmasi password', self::PASSWORD)
            ->expectsOutputToContain('Akun staf berhasil dibuat.')
            ->assertExitCode(0);

        $staff = User::query()->where('email', 'staff@example.com')->firstOrFail();
        $this->assertSame('staff', $staff->role);
        $this->assertTrue(Hash::check(self::PASSWORD, $staff->password));
    }

    public function test_create_staff_command_rejects_duplicate_without_overwriting_account(): void
    {
        $existing = $this->staff(['name' => 'Original Staff']);

        $this->artisan('catalog-iq:create-staff')
            ->expectsQuestion('Nama staf', 'Replacement Name')
            ->expectsQuestion('Email staf', strtoupper($existing->email))
            ->expectsOutputToContain('Akun yang ada tidak diubah.')
            ->assertExitCode(1);

        $this->assertSame('Original Staff', $existing->fresh()->name);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_new_user_database_role_defaults_to_user(): void
    {
        $id = DB::table('users')->insertGetId([
            'name' => 'Existing Account',
            'email' => 'existing@example.com',
            'password' => Hash::make(self::PASSWORD),
        ]);

        $this->assertDatabaseHas('users', ['id' => $id, 'role' => 'user']);
        $this->assertSame('user', User::query()->findOrFail($id)->role);
    }

    public function test_cors_preflight_allows_bearer_authorization_for_configured_frontend_origin(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/auth/me', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization,content-type',
        ]);

        $response->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
        $this->assertStringContainsStringIgnoringCase(
            'authorization',
            (string) $response->headers->get('Access-Control-Allow-Headers'),
        );
    }

    public function test_cors_does_not_grant_an_unconfigured_origin(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/auth/me', [], [], [], [
            'HTTP_ORIGIN' => 'https://unapproved.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization,content-type',
        ]);

        $response->assertNoContent()->assertHeaderMissing('Access-Control-Allow-Origin');
    }

    private function staff(array $attributes = []): User
    {
        return User::factory()->create(array_merge([
            'role' => 'staff',
            'password' => Hash::make(self::PASSWORD),
        ], $attributes));
    }

    private function assertNoStore(TestResponse $response): void
    {
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
    }
}
