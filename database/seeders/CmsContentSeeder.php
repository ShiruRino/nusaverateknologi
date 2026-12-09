<?php

namespace Database\Seeders;

use App\Models\ContentDocument;
use App\Models\ContentSnapshot;
use App\Models\Media;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Seeds the fixed CMS document registry, initial development media on the private
 * local disk, and initial published + draft snapshots derived from NSV-02 public fixtures
 * and docs/content-schema.md (schema_version = 1).
 *
 * NOTE (Unverified Legacy Development Placeholders):
 * - Contact email, Bambu Apus studio address, and map coordinates are legacy placeholders
 *   retained for local development and must be verified via Admin CMS before production launch.
 * - Legalitas image (legalitas-nusavera.png) and team activity photos (team/1..3.png) are
 *   development placeholders pending final assets.
 * - Social links are seeded with is_active: false until official accounts are confirmed.
 * - Home `clients` section defaults to is_visible: false until verified client logos exist.
 */
class CmsContentSeeder extends Seeder
{
    public const string MEDIA_DISK = 'local';

    public const string MEDIA_PREFIX = 'media/seed/';

    /**
     * Catalog of initial seed assets located under public/images/public/.
     *
     * @var array<string, array{source: string, mime_type: string, alt_text: string}>
     */
    private const array MEDIA_CATALOG = [
        'logo' => [
            'source' => 'nusavera-header-v9.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera Teknologi',
        ],
        'marker' => [
            'source' => 'marker.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera Studio Marker',
        ],
        'hero_city' => [
            'source' => 'hero_city.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera digital engineering city skyline backdrop',
        ],
        'about_hero' => [
            'source' => 'about-technology-v8.jpg',
            'mime_type' => 'image/jpeg',
            'alt_text' => 'Nusavera technology systems and engineering showcase',
        ],
        'legalitas' => [
            'source' => 'legalitas-nusavera.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Legalitas PT Nusavera Teknologi',
        ],
        'team_1' => [
            'source' => 'team/1.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera meeting activity',
        ],
        'team_2' => [
            'source' => 'team/2.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera collaboration activity',
        ],
        'team_3' => [
            'source' => 'team/3.png',
            'mime_type' => 'image/png',
            'alt_text' => 'Nusavera discussion activity',
        ],
        'tech_html' => [
            'source' => 'tech/html.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'HTML5',
        ],
        'tech_css' => [
            'source' => 'tech/css.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'CSS3',
        ],
        'tech_javascript' => [
            'source' => 'tech/javascript.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'JavaScript',
        ],
        'tech_laravel' => [
            'source' => 'tech/laravel.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Laravel',
        ],
        'tech_flutter' => [
            'source' => 'tech/flutter.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Flutter',
        ],
        'tech_react' => [
            'source' => 'tech/react.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'React',
        ],
        'tech_tailwind' => [
            'source' => 'tech/tailwind.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Tailwind CSS',
        ],
        'tech_mysql' => [
            'source' => 'tech/mysql.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'MySQL',
        ],
        'tech_postgres' => [
            'source' => 'tech/postgres.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'PostgreSQL',
        ],
        'tech_goravel' => [
            'source' => 'tech/goravel.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Goravel',
        ],
        'tech_sql_server' => [
            'source' => 'tech/sql-server.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'SQL Server',
        ],
        'tech_tailscale' => [
            'source' => 'tech/tailscale.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Tailscale',
        ],
        'tech_cloudflare' => [
            'source' => 'tech/cloudflare.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Cloudflare',
        ],
        'tech_mikrotik' => [
            'source' => 'tech/mikrotik.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Mikrotik',
        ],
        'tech_oracle' => [
            'source' => 'tech/oracle.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Oracle',
        ],
        'tech_dell' => [
            'source' => 'tech/dell.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Dell',
        ],
        'tech_tableau' => [
            'source' => 'tech/tableau.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Tableau',
        ],
        'tech_developer' => [
            'source' => 'tech/developer.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Developer',
        ],
        'tech_inertia' => [
            'source' => 'tech/inertia.svg',
            'mime_type' => 'image/svg+xml',
            'alt_text' => 'Inertia.js',
        ],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $mediaFiles = $this->prepareMediaFiles();

        DB::transaction(function () use ($mediaFiles): void {
            $mediaIds = $this->seedMediaRecords($mediaFiles);
            $payloads = $this->buildPayloads($mediaIds);
            $now = now();

            foreach (ContentDocument::REGISTRY as $key => $type) {
                $document = ContentDocument::query()->firstOrCreate(
                    ['key' => $key],
                    ['type' => $type],
                );

                $payload = $payloads[$key];
                $referencedMediaIds = self::extractMediaIds($payload);

                foreach (
                    [
                        ContentSnapshot::STATE_PUBLISHED,
                        ContentSnapshot::STATE_DRAFT,
                    ] as $state
                ) {
                    $existingSnapshot = ContentSnapshot::query()
                        ->where('document_id', $document->id)
                        ->where('state', $state)
                        ->first();

                    if ($existingSnapshot !== null) {
                        continue;
                    }

                    $snapshot = ContentSnapshot::query()->create([
                        'document_id' => $document->id,
                        'state' => $state,
                        'content' => $payload,
                        'updated_by' => null,
                        'published_at' => $state === ContentSnapshot::STATE_PUBLISHED
                                ? $now
                                : null,
                    ]);

                    $snapshot->media()->sync($referencedMediaIds);
                }
            }
        });
    }

    /**
     * Recursively extract all unique non-null integer media IDs referenced in a snapshot payload.
     *
     * @param  array<array-key, mixed>  $payload
     * @return list<int>
     */
    public static function extractMediaIds(array $payload): array
    {
        $ids = [];

        $walk = static function (array $node) use (&$walk, &$ids): void {
            foreach ($node as $key => $value) {
                if (is_array($value)) {
                    $walk($value);

                    continue;
                }

                if (
                    is_string($key) &&
                    ($key === 'media_id' || str_ends_with($key, '_media_id')) &&
                    is_int($value)
                ) {
                    $ids[$value] = $value;
                }
            }
        };

        $walk($payload);

        return array_values($ids);
    }

    /**
     * Copy verified seed assets into the private local disk without overwriting existing files.
     *
     * @return array<string, array{path: string, original_name: string, mime_type: string, size: int, alt_text: string}>
     */
    private function prepareMediaFiles(): array
    {
        $disk = Storage::disk(self::MEDIA_DISK);
        $prepared = [];

        foreach (self::MEDIA_CATALOG as $alias => $item) {
            $sourcePath = public_path('images/public/'.$item['source']);

            if (! is_file($sourcePath)) {
                throw new RuntimeException(
                    sprintf('Seed media asset not found: %s', $sourcePath),
                );
            }

            $contents = file_get_contents($sourcePath);

            if ($contents === false) {
                throw new RuntimeException(
                    sprintf('Failed reading seed media asset: %s', $sourcePath),
                );
            }

            $targetPath = self::MEDIA_PREFIX.$item['source'];

            if (! $disk->exists($targetPath)) {
                $stored = $disk->put($targetPath, $contents);

                if (! $stored) {
                    throw new RuntimeException(
                        sprintf(
                            'Failed storing seed media asset: %s',
                            $targetPath,
                        ),
                    );
                }
            }

            $size = $disk->size($targetPath);

            $prepared[$alias] = [
                'path' => $targetPath,
                'original_name' => basename($item['source']),
                'mime_type' => $item['mime_type'],
                'size' => $size > 0 ? $size : strlen($contents),
                'alt_text' => $item['alt_text'],
            ];
        }

        return $prepared;
    }

    /**
     * Create or retrieve Media records idempotently without overwriting existing metadata.
     *
     * @param  array<string, array{path: string, original_name: string, mime_type: string, size: int, alt_text: string}>  $mediaFiles
     * @return array<string, int>
     */
    private function seedMediaRecords(array $mediaFiles): array
    {
        $mediaIds = [];

        foreach ($mediaFiles as $alias => $file) {
            $media = Media::query()->firstOrCreate(
                [
                    'disk' => self::MEDIA_DISK,
                    'path' => $file['path'],
                ],
                [
                    'original_name' => $file['original_name'],
                    'mime_type' => $file['mime_type'],
                    'size' => $file['size'],
                    'alt_text' => $file['alt_text'],
                ],
            );

            $mediaIds[$alias] = $media->id;
        }

        return $mediaIds;
    }

    /**
     * Build schema-aligned JSON payloads for all four fixed CMS documents.
     *
     * @param  array<string, int>  $mediaIds
     * @return array<string, array<string, mixed>>
     */
    private function buildPayloads(array $mediaIds): array
    {
        return [
            ContentDocument::KEY_SITE_SETTINGS => $this->buildSiteSettingsPayload(
                $mediaIds,
            ),
            ContentDocument::KEY_HOME => $this->buildHomePayload($mediaIds),
            ContentDocument::KEY_ABOUT => $this->buildAboutPayload($mediaIds),
            ContentDocument::KEY_CONTACT => $this->buildContactPayload(),
        ];
    }

    /**
     * @param  array<string, int>  $mediaIds
     * @return array<string, mixed>
     */
    private function buildSiteSettingsPayload(array $mediaIds): array
    {
        return [
            'schema_version' => 1,
            'branding' => [
                'site_name' => 'Nusavera Teknologi',
                'header_write_label' => '01. Write',
                'header_cta_label' => 'Contact',
                'copyright_text' => '© Nusavera 2026 / All rights reserved.',
                'logo_media_id' => $mediaIds['logo'],
                'logo_alt' => 'Nusavera Teknologi',
            ],
            'contact' => [
                'email' => 'info@nusaverateknologi.com',
                'phone_or_whatsapp' => null,
                'studio_address' => 'Jalan Raya Mabes Hankam Nomor 26, RT 002, RW 003, BAMBU APUS, CIPAYUNG, KOTA ADM. JAKARTA TIMUR, DKI JAKARTA 13890',
                'google_maps_url' => 'https://maps.app.goo.gl/c6nTBqaqK3DY4ss28',
            ],
            'map' => [
                'latitude' => -6.3097693680230815,
                'longitude' => 106.89909379934392,
                'zoom' => 15,
                'popup_text' => 'Nusavera - Indonesia remote studio.',
                'marker_media_id' => $mediaIds['marker'],
                'marker_alt' => 'Nusavera Studio Marker',
            ],
            'social_links' => [
                [
                    'id' => '660e8400-e29b-41d4-a716-446655440001',
                    'platform' => 'linkedin',
                    'label' => 'LinkedIn',
                    'url' => 'https://linkedin.com',
                    'is_active' => false,
                ],
                [
                    'id' => '660e8400-e29b-41d4-a716-446655440002',
                    'platform' => 'instagram',
                    'label' => 'Instagram',
                    'url' => 'https://instagram.com',
                    'is_active' => false,
                ],
                [
                    'id' => '660e8400-e29b-41d4-a716-446655440003',
                    'platform' => 'github',
                    'label' => 'GitHub',
                    'url' => 'https://github.com',
                    'is_active' => false,
                ],
                [
                    'id' => '660e8400-e29b-41d4-a716-446655440004',
                    'platform' => 'whatsapp',
                    'label' => 'WhatsApp',
                    'url' => 'https://whatsapp.com',
                    'is_active' => false,
                ],
            ],
        ];
    }

    /**
     * @param  array<string, int>  $mediaIds
     * @return array<string, mixed>
     */
    private function buildHomePayload(array $mediaIds): array
    {
        return [
            'schema_version' => 1,
            'seo' => [
                'title' => 'Nusavera - Secure Digital Product Studio',
                'description' => 'Nusavera helps businesses build secure, scalable websites, applications, dashboards, custom systems, marketplace platforms, and API integrations.',
            ],
            'page_subtitle' => 'Nusavera',
            'sections' => [
                [
                    'id' => '11111111-1111-4111-8111-111111110001',
                    'type' => 'hero_carousel',
                    'layout' => 'legacy_split',
                    'is_visible' => true,
                    'data' => [
                        'autoplay_ms' => 4500,
                        'show_code_panel' => true,
                        'location_badge_label' => 'Based In Indonesia',
                        'location_badge_url' => 'https://www.google.com/maps/',
                        'coordinate_lat' => '-6.200000',
                        'coordinate_lng' => '106.816666',
                        'explore_label' => 'Explore services',
                        'explore_url' => '#services',
                        'slides' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110101',
                                'is_active' => true,
                                'eyebrow' => 'Nusavera Software Studio',
                                'title' => 'Transforming Ideas into',
                                'title_highlight' => 'Secure Digital Products',
                                'subtitle' => 'Nusavera membantu bisnis membangun website, aplikasi mobile, dashboard, custom system, dan integrasi API dengan pendekatan modern, scalable, dan security-aware.',
                                'background_media_id' => $mediaIds['hero_city'],
                                'background_alt' => 'Nusavera digital engineering city skyline backdrop',
                                'primary_cta' => [
                                    'label' => 'Start a Project',
                                    'url' => '/contact',
                                ],
                                'secondary_cta' => [
                                    'label' => 'Explore Services',
                                    'url' => '#services',
                                ],
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110102',
                                'is_active' => true,
                                'eyebrow' => 'Web Apps and Dashboards',
                                'title' => 'Build operational tools with',
                                'title_highlight' => 'clarity and control',
                                'subtitle' => 'Dashboard admin, marketplace platform, dan custom web system dirancang agar proses bisnis lebih mudah dipantau, aman, dan siap berkembang.',
                                'background_media_id' => $mediaIds['hero_city'],
                                'background_alt' => 'Nusavera web applications and operational dashboards backdrop',
                                'primary_cta' => [
                                    'label' => 'Start a Project',
                                    'url' => '/contact',
                                ],
                                'secondary_cta' => [
                                    'label' => 'View Portfolio',
                                    'url' => '#case-studies',
                                ],
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110103',
                                'is_active' => true,
                                'eyebrow' => 'Mobile and API Integration',
                                'title' => 'Connected digital products for',
                                'title_highlight' => 'modern teams',
                                'subtitle' => 'Nusavera menghubungkan website, mobile app, payment, notification, dan REST API agar produk digital bekerja sebagai satu ekosistem.',
                                'background_media_id' => $mediaIds['hero_city'],
                                'background_alt' => 'Nusavera mobile and API integration backdrop',
                                'primary_cta' => [
                                    'label' => 'Explore Stack',
                                    'url' => '#tech-stack',
                                ],
                                'secondary_cta' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110104',
                                'is_active' => true,
                                'eyebrow' => 'Security-Aware Development',
                                'title' => 'Clean code, safer flows, and',
                                'title_highlight' => 'premium UI',
                                'subtitle' => 'Dari validasi input, akses role, performa, sampai deployment, kami membangun produk dengan perhatian pada risiko teknis dan pengalaman pengguna.',
                                'background_media_id' => $mediaIds['hero_city'],
                                'background_alt' => 'Nusavera security-aware software development backdrop',
                                'primary_cta' => [
                                    'label' => 'About Nusavera',
                                    'url' => '/about',
                                ],
                                'secondary_cta' => null,
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110002',
                    'type' => 'services',
                    'layout' => 'grid_3',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Services',
                        'title_highlight' => 'Nusavera',
                        'description' => 'Accelerating business growth through technology, strategy, integration, and continuous innovation.',
                        'items' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110201',
                                'is_active' => true,
                                'icon' => 'lightbulb',
                                'title' => 'Digital Strategy & Consulting',
                                'description' => 'Strategi transformasi digital, perencanaan sistem, analisis kebutuhan bisnis, dan konsultasi teknologi untuk membantu perusahaan membangun solusi yang tepat.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110202',
                                'is_active' => true,
                                'icon' => 'code',
                                'title' => 'Web Application Development',
                                'description' => 'Pengembangan aplikasi web custom, company system, portal bisnis, dan platform digital yang responsive, scalable, dan mudah dikembangkan.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110203',
                                'is_active' => true,
                                'icon' => 'smartphone',
                                'title' => 'Mobile App Development',
                                'description' => 'Pembuatan aplikasi mobile Android dan iOS untuk customer, internal team, layanan publik, operasional, dan kebutuhan bisnis modern.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110204',
                                'is_active' => true,
                                'icon' => 'puzzle',
                                'title' => 'System Integration',
                                'description' => 'Integrasi antar sistem, REST API, payment gateway, cloud service, database, third-party tools, dan workflow digital agar proses bisnis saling terhubung.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110205',
                                'is_active' => true,
                                'icon' => 'chart_line',
                                'title' => 'Dashboard & Business Intelligence',
                                'description' => 'Dashboard monitoring, visualisasi data, laporan manajemen, analitik bisnis, dan business intelligence untuk mendukung pengambilan keputusan.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110206',
                                'is_active' => true,
                                'icon' => 'headset',
                                'title' => 'Maintenance & Technology Support',
                                'description' => 'Layanan maintenance, bug fixing, optimasi performa, monitoring sistem, update teknologi, dan support agar aplikasi tetap stabil dan aman.',
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110003',
                    'type' => 'work_process',
                    'layout' => 'grid_3',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Work',
                        'title_highlight' => 'Process',
                        'description' => 'Setiap project dimulai dari pemahaman bisnis, lalu bergerak ke desain, development, testing, launch, dan maintenance.',
                        'items' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110301',
                                'is_active' => true,
                                'icon' => 'search',
                                'title' => 'Discovery',
                                'description' => 'Menggali goal, user flow, kebutuhan fitur, risiko, dan prioritas bisnis.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110302',
                                'is_active' => true,
                                'icon' => 'pencil_ruler',
                                'title' => 'UI/UX Design',
                                'description' => 'Membuat struktur halaman, pengalaman pengguna, dan visual interface yang premium.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110303',
                                'is_active' => true,
                                'icon' => 'laptop_code',
                                'title' => 'Development',
                                'description' => 'Membangun frontend, backend, database, API, dan integrasi sesuai kebutuhan produk.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110304',
                                'is_active' => true,
                                'icon' => 'shield_check',
                                'title' => 'Testing & Security',
                                'description' => 'Memeriksa bug, responsive layout, input flow, access control, dan basic security hygiene.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110305',
                                'is_active' => true,
                                'icon' => 'rocket',
                                'title' => 'Launch & Maintenance',
                                'description' => 'Deploy ke hosting/cloud, monitoring awal, dan perawatan agar produk tetap stabil.',
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110004',
                    'type' => 'clients',
                    'layout' => 'logo_grid_4',
                    'is_visible' => false,
                    'data' => [
                        'title' => 'Our',
                        'title_highlight' => 'Clients',
                        'description' => 'Partner dan brand yang mempercayakan kebutuhan digitalnya kepada Nusavera.',
                        'items' => [],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110005',
                    'type' => 'tech_stack',
                    'layout' => 'chip_wrap',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Tech',
                        'title_highlight' => 'Stack',
                        'description' => 'Stack dipilih sesuai kebutuhan project, dengan prioritas pada maintainability, performa, dan keamanan dasar.',
                        'items' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110501',
                                'is_active' => true,
                                'name' => 'HTML5',
                                'icon_media_id' => $mediaIds['tech_html'],
                                'icon_alt' => 'HTML5',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110502',
                                'is_active' => true,
                                'name' => 'CSS3',
                                'icon_media_id' => $mediaIds['tech_css'],
                                'icon_alt' => 'CSS3',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110503',
                                'is_active' => true,
                                'name' => 'JavaScript',
                                'icon_media_id' => $mediaIds['tech_javascript'],
                                'icon_alt' => 'JavaScript',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110504',
                                'is_active' => true,
                                'name' => 'Laravel',
                                'icon_media_id' => $mediaIds['tech_laravel'],
                                'icon_alt' => 'Laravel',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110505',
                                'is_active' => true,
                                'name' => 'Flutter',
                                'icon_media_id' => $mediaIds['tech_flutter'],
                                'icon_alt' => 'Flutter',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110506',
                                'is_active' => true,
                                'name' => 'React',
                                'icon_media_id' => $mediaIds['tech_react'],
                                'icon_alt' => 'React',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110507',
                                'is_active' => true,
                                'name' => 'Tailwind CSS',
                                'icon_media_id' => $mediaIds['tech_tailwind'],
                                'icon_alt' => 'Tailwind CSS',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110508',
                                'is_active' => true,
                                'name' => 'MySQL',
                                'icon_media_id' => $mediaIds['tech_mysql'],
                                'icon_alt' => 'MySQL',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110509',
                                'is_active' => true,
                                'name' => 'PostgreSQL',
                                'icon_media_id' => $mediaIds['tech_postgres'],
                                'icon_alt' => 'PostgreSQL',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110510',
                                'is_active' => true,
                                'name' => 'Goravel',
                                'icon_media_id' => $mediaIds['tech_goravel'],
                                'icon_alt' => 'Goravel',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110511',
                                'is_active' => true,
                                'name' => 'SQL Server',
                                'icon_media_id' => $mediaIds['tech_sql_server'],
                                'icon_alt' => 'SQL Server',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110512',
                                'is_active' => true,
                                'name' => 'Tailscale',
                                'icon_media_id' => $mediaIds['tech_tailscale'],
                                'icon_alt' => 'Tailscale',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110513',
                                'is_active' => true,
                                'name' => 'Cloudflare',
                                'icon_media_id' => $mediaIds['tech_cloudflare'],
                                'icon_alt' => 'Cloudflare',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110514',
                                'is_active' => true,
                                'name' => 'Mikrotik',
                                'icon_media_id' => $mediaIds['tech_mikrotik'],
                                'icon_alt' => 'Mikrotik',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110515',
                                'is_active' => true,
                                'name' => 'Oracle',
                                'icon_media_id' => $mediaIds['tech_oracle'],
                                'icon_alt' => 'Oracle',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110516',
                                'is_active' => true,
                                'name' => 'Dell',
                                'icon_media_id' => $mediaIds['tech_dell'],
                                'icon_alt' => 'Dell',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110517',
                                'is_active' => true,
                                'name' => 'Tableau',
                                'icon_media_id' => $mediaIds['tech_tableau'],
                                'icon_alt' => 'Tableau',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110518',
                                'is_active' => true,
                                'name' => 'Developer',
                                'icon_media_id' => $mediaIds['tech_developer'],
                                'icon_alt' => 'Developer',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110519',
                                'is_active' => true,
                                'name' => 'Inertia.js',
                                'icon_media_id' => $mediaIds['tech_inertia'],
                                'icon_alt' => 'Inertia.js',
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110006',
                    'type' => 'portfolio_products',
                    'layout' => 'two_col_cards',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Portfolio',
                        'title_highlight' => null,
                        'description' => 'Real Digital Solutions for Real Business Operations',
                        'subheading' => 'FLAGSHIP PRODUCTS',
                        'items' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110601',
                                'is_active' => true,
                                'category' => 'Residential & Apartment Management Platform',
                                'title' => 'ApartHub',
                                'description' => 'Resident app, billing, visitor, service request, facility booking, and executive dashboard',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110602',
                                'is_active' => true,
                                'category' => 'Tenant & Mall Management Platform',
                                'title' => 'TenantHub',
                                'description' => 'Tenant portal, billing, permit, loading dock, service request, and compliance workflow',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110603',
                                'is_active' => true,
                                'category' => 'Advanced Intelligence Research & Analytics',
                                'title' => 'AIRA',
                                'description' => 'Research, monitoring, sentiment analysis, investigation workspace, and intelligence reporting',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110604',
                                'is_active' => true,
                                'category' => 'Healthcare On-Demand Platform',
                                'title' => 'GoAmbulan',
                                'description' => 'Ambulance booking, dispatch, tracking, patient trip management, and operator monitoring',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110605',
                                'is_active' => true,
                                'category' => 'Spa & Wellness Management System',
                                'title' => 'Wellora',
                                'description' => 'Booking, POS, therapist, membership, inventory, and revenue reporting',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110606',
                                'is_active' => true,
                                'category' => 'Marketplace / Platform',
                                'title' => 'Marketplace System',
                                'description' => 'Platform transaksi multi-seller dengan katalog, order management, payment, dan admin dashboard.',
                                'thumbnail_media_id' => null,
                                'thumbnail_alt' => null,
                                'url' => null,
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110007',
                    'type' => 'advantages',
                    'layout' => 'grid_3',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Why',
                        'title_highlight' => 'Nusavera',
                        'description' => 'Kami membangun solusi digital yang bukan hanya terlihat baik, tetapi juga mudah dirawat dan selaras dengan kebutuhan bisnis.',
                        'items' => [
                            [
                                'id' => '11111111-1111-4111-8111-111111110701',
                                'is_active' => true,
                                'title' => 'Premium UI/UX',
                                'description' => 'Interface bersih, modern, mudah digunakan, dan terasa profesional di semua device.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110702',
                                'is_active' => true,
                                'title' => 'Security-first Development',
                                'description' => 'Validasi, akses role, dan alur data dipikirkan sejak awal, bukan ditempel belakangan.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110703',
                                'is_active' => true,
                                'title' => 'Scalable Architecture',
                                'description' => 'Struktur project disiapkan agar fitur dapat berkembang tanpa membuat sistem rapuh.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110704',
                                'is_active' => true,
                                'title' => 'Clean Code',
                                'description' => 'Kode rapi, terstruktur, dan mudah dipahami untuk pengembangan jangka panjang.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110705',
                                'is_active' => true,
                                'title' => 'Performance Optimized',
                                'description' => 'Layout, asset, dan query dirancang agar pengalaman pengguna tetap cepat.',
                            ],
                            [
                                'id' => '11111111-1111-4111-8111-111111110706',
                                'is_active' => true,
                                'title' => 'Business-oriented Solution',
                                'description' => 'Fitur dibangun untuk mendukung proses bisnis, bukan sekadar mengikuti tren teknis.',
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '11111111-1111-4111-8111-111111110008',
                    'type' => 'cta',
                    'layout' => 'banner_left',
                    'is_visible' => true,
                    'data' => [
                        'heading' => 'Let’s Build Your Next Digital Product',
                        'description' => 'Ceritakan ide, sistem, atau platform yang ingin Anda bangun. Nusavera siap membantu dari discovery sampai launch.',
                        'button_label' => 'Contact Nusavera',
                        'button_url' => '/contact',
                    ],
                ],
            ],
        ];
    }

    /**
     * @param  array<string, int>  $mediaIds
     * @return array<string, mixed>
     */
    private function buildAboutPayload(array $mediaIds): array
    {
        return [
            'schema_version' => 1,
            'seo' => [
                'title' => 'About Nusavera - Secure Digital Product Studio',
                'description' => 'Learn about Nusavera, a software development studio focused on premium UI, scalable systems, and security-aware digital products.',
            ],
            'page_subtitle' => 'About Nusavera',
            'sections' => [
                [
                    'id' => '22222222-2222-4222-8222-222222220001',
                    'type' => 'about_hero',
                    'layout' => 'fixed_right_split',
                    'is_visible' => true,
                    'data' => [
                        'title' => "About\nNusavera",
                        'subtitle' => 'Software development studio for secure, scalable, and business-ready digital products.',
                        'background_media_id' => $mediaIds['about_hero'],
                        'background_alt' => 'Nusavera technology systems and engineering showcase',
                    ],
                ],
                [
                    'id' => '22222222-2222-4222-8222-222222220002',
                    'type' => 'studio_intro',
                    'layout' => 'image_left_text_right',
                    'is_visible' => true,
                    'data' => [
                        'section_title' => 'Software Studio For Secure Products',
                        'section_title_highlight' => null,
                        'section_description' => 'Nusavera membantu bisnis merancang, membangun, dan meluncurkan produk digital yang modern, scalable, dan siap dipakai.',
                        'intro_heading' => 'INTRODUCTION',
                        'intro_highlight' => 'Nusavera',
                        'body_html' => '<p>PT Nusavera Teknologi Indonesia merupakan perusahaan teknologi informasi yang berbasis di Indonesia. Kami berfokus pada pengembangan software, sistem digital, serta solusi teknologi informasi yang dirancang untuk membantu organisasi dan bisnis meningkatkan efektivitas, efisiensi, dan integrasi dalam menjalankan proses operasional.</p><p>Dengan dukungan kapabilitas di bidang teknologi informasi dan pengembangan solusi digital, PT Nusavera Teknologi Indonesia berkomitmen untuk menghadirkan produk, platform, dan layanan teknologi yang dapat disesuaikan dengan kebutuhan serta karakteristik masing-masing pelanggan. Kami terus mengembangkan inovasi dan mengeksplorasi berbagai peluang di sektor teknologi untuk menciptakan solusi yang relevan, adaptif, dan memberikan nilai tambah bagi pelanggan maupun stakeholder.</p><p>Melalui pendekatan yang mengutamakan kualitas, inovasi, dan kebutuhan pengguna, PT Nusavera Teknologi Indonesia berupaya menjadi mitra teknologi yang mampu mendukung transformasi digital dan pertumbuhan bisnis secara berkelanjutan.</p>',
                        'image_media_id' => $mediaIds['legalitas'],
                        'image_alt' => 'Legalitas PT Nusavera Teknologi',
                    ],
                ],
                [
                    'id' => '22222222-2222-4222-8222-222222220003',
                    'type' => 'vision_mission',
                    'layout' => 'two_col_equal',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'Vision & Mission',
                        'title_highlight' => null,
                        'description' => 'Komitmen Nusavera dalam membangun solusi, kepercayaan, inovasi, dan nilai tambah bagi customer serta stakeholder.',
                        'vision_title' => 'Vision',
                        'vision_icon' => 'eye',
                        'vision_text' => 'Diawali dengan keyakinan akan keajaiban, kami percaya bahwa hasil dan reputasi adalah kombinasi wajib untuk sukses. Perusahaan kami telah membangun kepercayaan dengan memberikan solusi dan menciptakan terobosan baru dalam kontribusinya untuk memberikan nilai tambah bagi customer dan stakeholder.',
                        'mission_title' => 'Mission',
                        'mission_icon' => 'bullseye',
                        'mission_items' => [
                            [
                                'id' => '22222222-2222-4222-8222-222222220301',
                                'is_active' => true,
                                'text_html' => 'Memberikan pelayanan terbaik dalam rangka pencapaian ekspektasi customer dan stakeholder dengan mengedepankan jaminan kualitas hasil pekerjaan.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220302',
                                'is_active' => true,
                                'text_html' => 'Mengoptimalkan penggunaan teknologi terkini dalam pengembangan aplikasi yang reliable, secure dan memberikan added value bagi customer.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220303',
                                'is_active' => true,
                                'text_html' => 'Meningkatkan kemampuan sumber daya manusia yang memiliki kompetensi unggul dalam kualitas, kreativitas, inovatif dan berkarakter.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220304',
                                'is_active' => true,
                                'text_html' => 'Membangun kemitraan strategis dan bersinergi dengan customer dan stakeholder dalam mencapai tujuan dengan prinsip saling menguntungkan.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220305',
                                'is_active' => true,
                                'text_html' => 'Menjadikan setiap produk dan pengembangan sistem aplikasi serta teknologi informasi sebagai <strong>"Legacy"</strong> terbaik dari kami.',
                            ],
                        ],
                    ],
                ],
                [
                    'id' => '22222222-2222-4222-8222-222222220004',
                    'type' => 'company_values',
                    'layout' => 'list_left_photos_right',
                    'is_visible' => true,
                    'data' => [
                        'title' => 'NUSAVERA',
                        'title_highlight' => '"SUPORTIF"',
                        'description' => 'Nilai kerja Nusavera dalam menjaga kualitas layanan, inovasi, kepercayaan, dan kemitraan strategis.',
                        'items' => [
                            [
                                'id' => '22222222-2222-4222-8222-222222220401',
                                'is_active' => true,
                                'label' => 'Sustainability,',
                                'description' => 'mempertahankan layanan terbaik kami.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220402',
                                'is_active' => true,
                                'label' => 'Professional,',
                                'description' => 'mengutamakan kompetensi efektifitas dan efesiensi serta bertanggung jawab.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220403',
                                'is_active' => true,
                                'label' => 'Observe,',
                                'description' => 'mengamati perkembangan teknologi terkini agar dapat diaplikasikan.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220404',
                                'is_active' => true,
                                'label' => 'Relationship,',
                                'description' => 'kemitraan yang baik untuk mencapai harapan perusahaan.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220405',
                                'is_active' => true,
                                'label' => 'Trust,',
                                'description' => 'menjaga kepercayaan customer dan stakeholder.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220406',
                                'is_active' => true,
                                'label' => 'Innovation,',
                                'description' => 'menciptakan inovasi dalam rangka memberikan solusi terbaik.',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220407',
                                'is_active' => true,
                                'label' => 'Flexible,',
                                'description' => 'mampu beradaptasi dan menyesuaikan diri dengan perkembangan teknologi terkini.',
                            ],
                        ],
                        'photos' => [
                            [
                                'id' => '22222222-2222-4222-8222-222222220411',
                                'is_active' => true,
                                'media_id' => $mediaIds['team_1'],
                                'alt' => 'Nusavera meeting activity',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220412',
                                'is_active' => true,
                                'media_id' => $mediaIds['team_2'],
                                'alt' => 'Nusavera collaboration activity',
                            ],
                            [
                                'id' => '22222222-2222-4222-8222-222222220413',
                                'is_active' => true,
                                'media_id' => $mediaIds['team_3'],
                                'alt' => 'Nusavera discussion activity',
                            ],
                        ],
                    ],
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function buildContactPayload(): array
    {
        return [
            'schema_version' => 1,
            'seo' => [
                'title' => 'Contact Nusavera - Start a Project',
                'description' => 'Contact Nusavera to discuss a website, mobile app, dashboard, custom system, marketplace, or API integration project.',
            ],
            'page_subtitle' => 'Contact',
            'sections' => [
                [
                    'id' => '33333333-3333-4333-8333-333333330001',
                    'type' => 'contact',
                    'layout' => 'flip_card_with_map',
                    'is_visible' => true,
                    'data' => [
                        'front_title' => 'Contact Nusavera',
                        'focus_label' => 'Focus',
                        'focus_text' => 'Web, mobile, dashboard, API, and secure systems',
                        'open_form_label' => 'Start a Project',
                        'form_title' => 'Project Inquiry',
                        'submit_label' => 'Send Message',
                        'form_note' => 'Frontend preview only: inquiry backend submission will be connected in the CMS inquiry phase. Use direct email while backend integration is pending.',
                        'show_map' => true,
                    ],
                ],
            ],
        ];
    }
}
