import type { PageDocumentData, SiteSettingsData } from '@/types/cms';

/**
 * Static development fixtures matching docs/content-schema.md v1.
 *
 * NOTE (Unverified Legacy Development Placeholders):
 * - Contact email, Bambu Apus studio address, and map coordinates are legacy placeholders
 *   retained for local development and must be verified via Admin CMS before production launch.
 * - Legalitas image (/images/public/legalitas-nusavera.png) and team activity photos
 *   (/images/public/team/1..3.png) are development placeholders pending final assets.
 * - Social links are seeded with is_active: false until official accounts are confirmed.
 * - Home `clients` section defaults to is_visible: false until verified client logos exist.
 */
export const SITE_SETTINGS_FIXTURE: SiteSettingsData = {
    schema_version: 1,
    branding: {
        site_name: 'Nusavera Teknologi',
        header_write_label: '01. Write',
        header_cta_label: 'Contact',
        copyright_text: '© Nusavera 2026 / All rights reserved.',
        logo_media_id: null,
        logo_url: '/images/public/nusavera-header-v9.png',
        logo_alt: 'Nusavera Teknologi',
    },
    contact: {
        email: 'info@nusaverateknologi.com',
        phone_or_whatsapp: null,
        studio_address:
            'Jalan Raya Mabes Hankam Nomor 26, RT 002, RW 003, BAMBU APUS, CIPAYUNG, KOTA ADM. JAKARTA TIMUR, DKI JAKARTA 13890',
        google_maps_url: 'https://maps.app.goo.gl/c6nTBqaqK3DY4ss28',
    },
    map: {
        latitude: -6.3097693680230815,
        longitude: 106.89909379934392,
        zoom: 15,
        popup_text: 'Nusavera - Indonesia remote studio.',
        marker_media_id: null,
        marker_url: '/images/public/marker.png',
        marker_alt: 'Nusavera Studio Marker',
    },
    social_links: [
        {
            id: '660e8400-e29b-41d4-a716-446655440001',
            platform: 'linkedin',
            label: 'LinkedIn',
            url: 'https://linkedin.com',
            is_active: false,
        },
        {
            id: '660e8400-e29b-41d4-a716-446655440002',
            platform: 'instagram',
            label: 'Instagram',
            url: 'https://instagram.com',
            is_active: false,
        },
        {
            id: '660e8400-e29b-41d4-a716-446655440003',
            platform: 'github',
            label: 'GitHub',
            url: 'https://github.com',
            is_active: false,
        },
        {
            id: '660e8400-e29b-41d4-a716-446655440004',
            platform: 'whatsapp',
            label: 'WhatsApp',
            url: 'https://whatsapp.com',
            is_active: false,
        },
    ],
};

export const HOME_PAGE_FIXTURE: PageDocumentData = {
    schema_version: 1,
    seo: {
        title: 'Nusavera - Secure Digital Product Studio',
        description:
            'Nusavera helps businesses build secure, scalable websites, applications, dashboards, custom systems, marketplace platforms, and API integrations.',
    },
    page_subtitle: 'Nusavera',
    sections: [
        {
            id: '11111111-1111-4111-8111-111111110001',
            type: 'hero_carousel',
            layout: 'legacy_split',
            is_visible: true,
            data: {
                autoplay_ms: 4500,
                show_code_panel: true,
                location_badge_label: 'Based In Indonesia',
                location_badge_url: 'https://www.google.com/maps/',
                coordinate_lat: '-6.200000',
                coordinate_lng: '106.816666',
                explore_label: 'Explore services',
                explore_url: '#services',
                slides: [
                    {
                        id: '11111111-1111-4111-8111-111111110101',
                        is_active: true,
                        eyebrow: 'Nusavera Software Studio',
                        title: 'Transforming Ideas into',
                        title_highlight: 'Secure Digital Products',
                        subtitle:
                            'Nusavera membantu bisnis membangun website, aplikasi mobile, dashboard, custom system, dan integrasi API dengan pendekatan modern, scalable, dan security-aware.',
                        background_media_id: null,
                        background_url: '/images/public/hero_city.png',
                        background_alt:
                            'Nusavera digital engineering city skyline backdrop',
                        primary_cta: {
                            label: 'Start a Project',
                            url: '/contact',
                        },
                        secondary_cta: {
                            label: 'Explore Services',
                            url: '#services',
                        },
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110102',
                        is_active: true,
                        eyebrow: 'Web Apps and Dashboards',
                        title: 'Build operational tools with',
                        title_highlight: 'clarity and control',
                        subtitle:
                            'Dashboard admin, marketplace platform, dan custom web system dirancang agar proses bisnis lebih mudah dipantau, aman, dan siap berkembang.',
                        background_media_id: null,
                        background_url: '/images/public/hero_city.png',
                        background_alt:
                            'Nusavera web applications and operational dashboards backdrop',
                        primary_cta: {
                            label: 'Start a Project',
                            url: '/contact',
                        },
                        secondary_cta: {
                            label: 'View Portfolio',
                            url: '#case-studies',
                        },
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110103',
                        is_active: true,
                        eyebrow: 'Mobile and API Integration',
                        title: 'Connected digital products for',
                        title_highlight: 'modern teams',
                        subtitle:
                            'Nusavera menghubungkan website, mobile app, payment, notification, dan REST API agar produk digital bekerja sebagai satu ekosistem.',
                        background_media_id: null,
                        background_url: '/images/public/hero_city.png',
                        background_alt:
                            'Nusavera mobile and API integration backdrop',
                        primary_cta: {
                            label: 'Explore Stack',
                            url: '#tech-stack',
                        },
                        secondary_cta: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110104',
                        is_active: true,
                        eyebrow: 'Security-Aware Development',
                        title: 'Clean code, safer flows, and',
                        title_highlight: 'premium UI',
                        subtitle:
                            'Dari validasi input, akses role, performa, sampai deployment, kami membangun produk dengan perhatian pada risiko teknis dan pengalaman pengguna.',
                        background_media_id: null,
                        background_url: '/images/public/hero_city.png',
                        background_alt:
                            'Nusavera security-aware software development backdrop',
                        primary_cta: {
                            label: 'About Nusavera',
                            url: '/about',
                        },
                        secondary_cta: null,
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110002',
            type: 'services',
            layout: 'grid_3',
            is_visible: true,
            data: {
                title: 'Services',
                title_highlight: 'Nusavera',
                description:
                    'Accelerating business growth through technology, strategy, integration, and continuous innovation.',
                items: [
                    {
                        id: '11111111-1111-4111-8111-111111110201',
                        is_active: true,
                        icon: 'lightbulb',
                        title: 'Digital Strategy & Consulting',
                        description:
                            'Strategi transformasi digital, perencanaan sistem, analisis kebutuhan bisnis, dan konsultasi teknologi untuk membantu perusahaan membangun solusi yang tepat.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110202',
                        is_active: true,
                        icon: 'code',
                        title: 'Web Application Development',
                        description:
                            'Pengembangan aplikasi web custom, company system, portal bisnis, dan platform digital yang responsive, scalable, dan mudah dikembangkan.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110203',
                        is_active: true,
                        icon: 'smartphone',
                        title: 'Mobile App Development',
                        description:
                            'Pembuatan aplikasi mobile Android dan iOS untuk customer, internal team, layanan publik, operasional, dan kebutuhan bisnis modern.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110204',
                        is_active: true,
                        icon: 'puzzle',
                        title: 'System Integration',
                        description:
                            'Integrasi antar sistem, REST API, payment gateway, cloud service, database, third-party tools, dan workflow digital agar proses bisnis saling terhubung.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110205',
                        is_active: true,
                        icon: 'chart_line',
                        title: 'Dashboard & Business Intelligence',
                        description:
                            'Dashboard monitoring, visualisasi data, laporan manajemen, analitik bisnis, dan business intelligence untuk mendukung pengambilan keputusan.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110206',
                        is_active: true,
                        icon: 'headset',
                        title: 'Maintenance & Technology Support',
                        description:
                            'Layanan maintenance, bug fixing, optimasi performa, monitoring sistem, update teknologi, dan support agar aplikasi tetap stabil dan aman.',
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110003',
            type: 'work_process',
            layout: 'grid_3',
            is_visible: true,
            data: {
                title: 'Work',
                title_highlight: 'Process',
                description:
                    'Setiap project dimulai dari pemahaman bisnis, lalu bergerak ke desain, development, testing, launch, dan maintenance.',
                items: [
                    {
                        id: '11111111-1111-4111-8111-111111110301',
                        is_active: true,
                        icon: 'search',
                        title: 'Discovery',
                        description:
                            'Menggali goal, user flow, kebutuhan fitur, risiko, dan prioritas bisnis.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110302',
                        is_active: true,
                        icon: 'pencil_ruler',
                        title: 'UI/UX Design',
                        description:
                            'Membuat struktur halaman, pengalaman pengguna, dan visual interface yang premium.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110303',
                        is_active: true,
                        icon: 'laptop_code',
                        title: 'Development',
                        description:
                            'Membangun frontend, backend, database, API, dan integrasi sesuai kebutuhan produk.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110304',
                        is_active: true,
                        icon: 'shield_check',
                        title: 'Testing & Security',
                        description:
                            'Memeriksa bug, responsive layout, input flow, access control, dan basic security hygiene.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110305',
                        is_active: true,
                        icon: 'rocket',
                        title: 'Launch & Maintenance',
                        description:
                            'Deploy ke hosting/cloud, monitoring awal, dan perawatan agar produk tetap stabil.',
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110004',
            type: 'clients',
            layout: 'logo_grid_4',
            is_visible: false,
            data: {
                title: 'Our',
                title_highlight: 'Clients',
                description:
                    'Partner dan brand yang mempercayakan kebutuhan digitalnya kepada Nusavera.',
                items: [],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110005',
            type: 'tech_stack',
            layout: 'chip_wrap',
            is_visible: true,
            data: {
                title: 'Tech',
                title_highlight: 'Stack',
                description:
                    'Stack dipilih sesuai kebutuhan project, dengan prioritas pada maintainability, performa, dan keamanan dasar.',
                items: [
                    {
                        id: '11111111-1111-4111-8111-111111110501',
                        is_active: true,
                        name: 'HTML5',
                        icon_url: '/images/public/tech/html.svg',
                        icon_alt: 'HTML5',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110502',
                        is_active: true,
                        name: 'CSS3',
                        icon_url: '/images/public/tech/css.svg',
                        icon_alt: 'CSS3',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110503',
                        is_active: true,
                        name: 'JavaScript',
                        icon_url: '/images/public/tech/javascript.svg',
                        icon_alt: 'JavaScript',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110504',
                        is_active: true,
                        name: 'Laravel',
                        icon_url: '/images/public/tech/laravel.svg',
                        icon_alt: 'Laravel',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110505',
                        is_active: true,
                        name: 'Flutter',
                        icon_url: '/images/public/tech/flutter.svg',
                        icon_alt: 'Flutter',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110506',
                        is_active: true,
                        name: 'React',
                        icon_url: '/images/public/tech/react.svg',
                        icon_alt: 'React',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110507',
                        is_active: true,
                        name: 'Tailwind CSS',
                        icon_url: '/images/public/tech/tailwind.svg',
                        icon_alt: 'Tailwind CSS',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110508',
                        is_active: true,
                        name: 'MySQL',
                        icon_url: '/images/public/tech/mysql.svg',
                        icon_alt: 'MySQL',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110509',
                        is_active: true,
                        name: 'PostgreSQL',
                        icon_url: '/images/public/tech/postgres.svg',
                        icon_alt: 'PostgreSQL',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110510',
                        is_active: true,
                        name: 'Goravel',
                        icon_url: '/images/public/tech/goravel.svg',
                        icon_alt: 'Goravel',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110511',
                        is_active: true,
                        name: 'SQL Server',
                        icon_url: '/images/public/tech/sql-server.svg',
                        icon_alt: 'SQL Server',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110512',
                        is_active: true,
                        name: 'Tailscale',
                        icon_url: '/images/public/tech/tailscale.svg',
                        icon_alt: 'Tailscale',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110513',
                        is_active: true,
                        name: 'Cloudflare',
                        icon_url: '/images/public/tech/cloudflare.svg',
                        icon_alt: 'Cloudflare',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110514',
                        is_active: true,
                        name: 'Mikrotik',
                        icon_url: '/images/public/tech/mikrotik.svg',
                        icon_alt: 'Mikrotik',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110515',
                        is_active: true,
                        name: 'Oracle',
                        icon_url: '/images/public/tech/oracle.svg',
                        icon_alt: 'Oracle',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110516',
                        is_active: true,
                        name: 'Dell',
                        icon_url: '/images/public/tech/dell.svg',
                        icon_alt: 'Dell',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110517',
                        is_active: true,
                        name: 'Tableau',
                        icon_url: '/images/public/tech/tableau.svg',
                        icon_alt: 'Tableau',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110518',
                        is_active: true,
                        name: 'Developer',
                        icon_url: '/images/public/tech/developer.svg',
                        icon_alt: 'Developer',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110519',
                        is_active: true,
                        name: 'Inertia.js',
                        icon_url: '/images/public/tech/inertia.svg',
                        icon_alt: 'Inertia.js',
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110006',
            type: 'portfolio_products',
            layout: 'two_col_cards',
            is_visible: true,
            data: {
                title: 'Portfolio',
                title_highlight: null,
                description:
                    'Real Digital Solutions for Real Business Operations',
                subheading: 'FLAGSHIP PRODUCTS',
                items: [
                    {
                        id: '11111111-1111-4111-8111-111111110601',
                        is_active: true,
                        category: 'Residential & Apartment Management Platform',
                        title: 'ApartHub',
                        description:
                            'Resident app, billing, visitor, service request, facility booking, and executive dashboard',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110602',
                        is_active: true,
                        category: 'Tenant & Mall Management Platform',
                        title: 'TenantHub',
                        description:
                            'Tenant portal, billing, permit, loading dock, service request, and compliance workflow',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110603',
                        is_active: true,
                        category: 'Advanced Intelligence Research & Analytics',
                        title: 'AIRA',
                        description:
                            'Research, monitoring, sentiment analysis, investigation workspace, and intelligence reporting',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110604',
                        is_active: true,
                        category: 'Healthcare On-Demand Platform',
                        title: 'GoAmbulan',
                        description:
                            'Ambulance booking, dispatch, tracking, patient trip management, and operator monitoring',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110605',
                        is_active: true,
                        category: 'Spa & Wellness Management System',
                        title: 'Wellora',
                        description:
                            'Booking, POS, therapist, membership, inventory, and revenue reporting',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110606',
                        is_active: true,
                        category: 'Marketplace / Platform',
                        title: 'Marketplace System',
                        description:
                            'Platform transaksi multi-seller dengan katalog, order management, payment, dan admin dashboard.',
                        thumbnail_media_id: null,
                        thumbnail_url: null,
                        thumbnail_alt: null,
                        url: null,
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110007',
            type: 'advantages',
            layout: 'grid_3',
            is_visible: true,
            data: {
                title: 'Why',
                title_highlight: 'Nusavera',
                description:
                    'Kami membangun solusi digital yang bukan hanya terlihat baik, tetapi juga mudah dirawat dan selaras dengan kebutuhan bisnis.',
                items: [
                    {
                        id: '11111111-1111-4111-8111-111111110701',
                        is_active: true,
                        title: 'Premium UI/UX',
                        description:
                            'Interface bersih, modern, mudah digunakan, dan terasa profesional di semua device.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110702',
                        is_active: true,
                        title: 'Security-first Development',
                        description:
                            'Validasi, akses role, dan alur data dipikirkan sejak awal, bukan ditempel belakangan.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110703',
                        is_active: true,
                        title: 'Scalable Architecture',
                        description:
                            'Struktur project disiapkan agar fitur dapat berkembang tanpa membuat sistem rapuh.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110704',
                        is_active: true,
                        title: 'Clean Code',
                        description:
                            'Kode rapi, terstruktur, dan mudah dipahami untuk pengembangan jangka panjang.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110705',
                        is_active: true,
                        title: 'Performance Optimized',
                        description:
                            'Layout, asset, dan query dirancang agar pengalaman pengguna tetap cepat.',
                    },
                    {
                        id: '11111111-1111-4111-8111-111111110706',
                        is_active: true,
                        title: 'Business-oriented Solution',
                        description:
                            'Fitur dibangun untuk mendukung proses bisnis, bukan sekadar mengikuti tren teknis.',
                    },
                ],
            },
        },
        {
            id: '11111111-1111-4111-8111-111111110008',
            type: 'cta',
            layout: 'banner_left',
            is_visible: true,
            data: {
                heading: 'Let’s Build Your Next Digital Product',
                description:
                    'Ceritakan ide, sistem, atau platform yang ingin Anda bangun. Nusavera siap membantu dari discovery sampai launch.',
                button_label: 'Contact Nusavera',
                button_url: '/contact',
            },
        },
    ],
};

export const ABOUT_PAGE_FIXTURE: PageDocumentData = {
    schema_version: 1,
    seo: {
        title: 'About Nusavera - Secure Digital Product Studio',
        description:
            'Learn about Nusavera, a software development studio focused on premium UI, scalable systems, and security-aware digital products.',
    },
    page_subtitle: 'About Nusavera',
    sections: [
        {
            id: '22222222-2222-4222-8222-222222220001',
            type: 'about_hero',
            layout: 'fixed_right_split',
            is_visible: true,
            data: {
                title: 'About\nNusavera',
                subtitle:
                    'Software development studio for secure, scalable, and business-ready digital products.',
                background_media_id: null,
                background_url: '/images/public/about-technology-v8.jpg',
                background_alt:
                    'Nusavera technology systems and engineering showcase',
            },
        },
        {
            id: '22222222-2222-4222-8222-222222220002',
            type: 'studio_intro',
            layout: 'image_left_text_right',
            is_visible: true,
            data: {
                section_title: 'Software Studio For Secure Products',
                section_title_highlight: null,
                section_description:
                    'Nusavera membantu bisnis merancang, membangun, dan meluncurkan produk digital yang modern, scalable, dan siap dipakai.',
                intro_heading: 'INTRODUCTION',
                intro_highlight: 'Nusavera',
                body_html:
                    '<p>PT Nusavera Teknologi Indonesia merupakan perusahaan teknologi informasi yang berbasis di Indonesia. Kami berfokus pada pengembangan software, sistem digital, serta solusi teknologi informasi yang dirancang untuk membantu organisasi dan bisnis meningkatkan efektivitas, efisiensi, dan integrasi dalam menjalankan proses operasional.</p><p>Dengan dukungan kapabilitas di bidang teknologi informasi dan pengembangan solusi digital, PT Nusavera Teknologi Indonesia berkomitmen untuk menghadirkan produk, platform, dan layanan teknologi yang dapat disesuaikan dengan kebutuhan serta karakteristik masing-masing pelanggan. Kami terus mengembangkan inovasi dan mengeksplorasi berbagai peluang di sektor teknologi untuk menciptakan solusi yang relevan, adaptif, dan memberikan nilai tambah bagi pelanggan maupun stakeholder.</p><p>Melalui pendekatan yang mengutamakan kualitas, inovasi, dan kebutuhan pengguna, PT Nusavera Teknologi Indonesia berupaya menjadi mitra teknologi yang mampu mendukung transformasi digital dan pertumbuhan bisnis secara berkelanjutan.</p>',
                image_media_id: null,
                image_url: '/images/public/legalitas-nusavera.png',
                image_alt: 'Legalitas PT Nusavera Teknologi',
            },
        },
        {
            id: '22222222-2222-4222-8222-222222220003',
            type: 'vision_mission',
            layout: 'two_col_equal',
            is_visible: true,
            data: {
                title: 'Vision & Mission',
                title_highlight: null,
                description:
                    'Komitmen Nusavera dalam membangun solusi, kepercayaan, inovasi, dan nilai tambah bagi customer serta stakeholder.',
                vision_title: 'Vision',
                vision_icon: 'eye',
                vision_text:
                    'Diawali dengan keyakinan akan keajaiban, kami percaya bahwa hasil dan reputasi adalah kombinasi wajib untuk sukses. Perusahaan kami telah membangun kepercayaan dengan memberikan solusi dan menciptakan terobosan baru dalam kontribusinya untuk memberikan nilai tambah bagi customer dan stakeholder.',
                mission_title: 'Mission',
                mission_icon: 'bullseye',
                mission_items: [
                    {
                        id: '22222222-2222-4222-8222-222222220301',
                        is_active: true,
                        text_html:
                            'Memberikan pelayanan terbaik dalam rangka pencapaian ekspektasi customer dan stakeholder dengan mengedepankan jaminan kualitas hasil pekerjaan.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220302',
                        is_active: true,
                        text_html:
                            'Mengoptimalkan penggunaan teknologi terkini dalam pengembangan aplikasi yang reliable, secure dan memberikan added value bagi customer.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220303',
                        is_active: true,
                        text_html:
                            'Meningkatkan kemampuan sumber daya manusia yang memiliki kompetensi unggul dalam kualitas, kreativitas, inovatif dan berkarakter.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220304',
                        is_active: true,
                        text_html:
                            'Membangun kemitraan strategis dan bersinergi dengan customer dan stakeholder dalam mencapai tujuan dengan prinsip saling menguntungkan.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220305',
                        is_active: true,
                        text_html:
                            'Menjadikan setiap produk dan pengembangan sistem aplikasi serta teknologi informasi sebagai <strong>"Legacy"</strong> terbaik dari kami.',
                    },
                ],
            },
        },
        {
            id: '22222222-2222-4222-8222-222222220004',
            type: 'company_values',
            layout: 'list_left_photos_right',
            is_visible: true,
            data: {
                title: 'NUSAVERA',
                title_highlight: '"SUPORTIF"',
                description:
                    'Nilai kerja Nusavera dalam menjaga kualitas layanan, inovasi, kepercayaan, dan kemitraan strategis.',
                items: [
                    {
                        id: '22222222-2222-4222-8222-222222220401',
                        is_active: true,
                        label: 'Sustainability,',
                        description: 'mempertahankan layanan terbaik kami.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220402',
                        is_active: true,
                        label: 'Professional,',
                        description:
                            'mengutamakan kompetensi efektifitas dan efesiensi serta bertanggung jawab.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220403',
                        is_active: true,
                        label: 'Observe,',
                        description:
                            'mengamati perkembangan teknologi terkini agar dapat diaplikasikan.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220404',
                        is_active: true,
                        label: 'Relationship,',
                        description:
                            'kemitraan yang baik untuk mencapai harapan perusahaan.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220405',
                        is_active: true,
                        label: 'Trust,',
                        description:
                            'menjaga kepercayaan customer dan stakeholder.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220406',
                        is_active: true,
                        label: 'Innovation,',
                        description:
                            'menciptakan inovasi dalam rangka memberikan solusi terbaik.',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220407',
                        is_active: true,
                        label: 'Flexible,',
                        description:
                            'mampu beradaptasi dan menyesuaikan diri dengan perkembangan teknologi terkini.',
                    },
                ],
                photos: [
                    {
                        id: '22222222-2222-4222-8222-222222220411',
                        is_active: true,
                        media_id: null,
                        url: '/images/public/team/1.png',
                        alt: 'Nusavera meeting activity',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220412',
                        is_active: true,
                        media_id: null,
                        url: '/images/public/team/2.png',
                        alt: 'Nusavera collaboration activity',
                    },
                    {
                        id: '22222222-2222-4222-8222-222222220413',
                        is_active: true,
                        media_id: null,
                        url: '/images/public/team/3.png',
                        alt: 'Nusavera discussion activity',
                    },
                ],
            },
        },
    ],
};

export const CONTACT_PAGE_FIXTURE: PageDocumentData = {
    schema_version: 1,
    seo: {
        title: 'Contact Nusavera - Start a Project',
        description:
            'Contact Nusavera to discuss a website, mobile app, dashboard, custom system, marketplace, or API integration project.',
    },
    page_subtitle: 'Contact',
    sections: [
        {
            id: '33333333-3333-4333-8333-333333330001',
            type: 'contact',
            layout: 'flip_card_with_map',
            is_visible: true,
            data: {
                front_title: 'Contact Nusavera',
                focus_label: 'Focus',
                focus_text: 'Web, mobile, dashboard, API, and secure systems',
                open_form_label: 'Start a Project',
                form_title: 'Project Inquiry',
                submit_label: 'Send Message',
                form_note:
                    'Frontend preview only: inquiry backend submission will be connected in the CMS inquiry phase. Use direct email while backend integration is pending.',
                show_map: true,
            },
        },
    ],
};
