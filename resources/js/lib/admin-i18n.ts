import { router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import { update as updateLocale } from '@/routes/locale';

export type AdminLocale = 'id' | 'en';

export const ADMIN_LOCALES: ReadonlyArray<{
    code: AdminLocale;
    shortLabel: string;
    label: string;
}> = [
    { code: 'id', shortLabel: 'ID', label: 'Bahasa Indonesia' },
    { code: 'en', shortLabel: 'EN', label: 'English' },
] as const;

const id = {
    // Common & Chrome
    'common.brand': 'Nusavera CMS',
    'common.cmsBadge': 'CMS',
    'common.dashboardTooltip': 'Dasbor Nusavera CMS',
    'common.toggleSidebar': 'Buka atau tutup sidebar navigasi',
    'common.switchToLight': 'Ganti ke mode terang',
    'common.switchToDark': 'Ganti ke mode gelap',
    'common.language': 'Bahasa',
    'common.selectLanguage': 'Pilih bahasa antarmuka admin',
    'common.backToWebsite': 'Lihat Website Publik',
    'common.notConnected': 'Belum terhubung',
    'common.backendPending': 'Menunggu backend',
    'common.fixedV1': 'Tetap v1',
    'common.verified': 'Terverifikasi',
    'common.unverified': 'Belum terverifikasi',
    'common.active': 'Aktif',
    'common.inactive': 'Nonaktif',
    'common.enabled': 'Aktif',
    'common.disabled': 'Nonaktif',
    'common.saved': 'Tersimpan',
    'common.cancel': 'Batal',
    'common.close': 'Tutup',
    'common.continue': 'Lanjutkan',
    'common.confirm': 'Konfirmasi',
    'common.back': 'Kembali',
    'common.save': 'Simpan',
    'common.manage': 'Kelola',
    'common.open': 'Buka',
    'common.or': 'atau',
    'common.you': 'Anda',
    'common.readOnly': 'Hanya baca',
    'common.yes': 'Ya',
    'common.no': 'Tidak',
    'common.loadingContent': 'Memuat konten halaman admin...',
    'common.somethingWentWrong': 'Terjadi kesalahan.',

    // Navigation
    'nav.group.workspace': 'Ruang Kerja',
    'nav.group.management': 'Manajemen',
    'nav.group.system': 'Sistem',
    'nav.dashboard': 'Dasbor',
    'nav.pages': 'Halaman',
    'nav.media': 'Pustaka Media',
    'nav.inquiries': 'Pesan Kontak',
    'nav.preview': 'Pratinjau Website',
    'nav.activity': 'Aktivitas',
    'nav.users': 'Pengguna',
    'nav.seo': 'SEO',
    'nav.settings': 'Pengaturan Global',
    'nav.viewPublicWebsite': 'Lihat Website Publik',
    'nav.accountSettings': 'Pengaturan Akun',
    'nav.profile': 'Profil',
    'nav.security': 'Keamanan',
    'nav.appearance': 'Tampilan',
    'nav.logout': 'Keluar',

    // Fixed Pages Metadata
    'fixedPages.home.title': 'Beranda',
    'fixedPages.home.summary':
        'Carousel hero, layanan, alur kerja, tech stack, portofolio & produk unggulan, keunggulan, dan ajakan bertindak.',
    'fixedPages.about.title': 'Tentang Kami',
    'fixedPages.about.summary':
        'Hero tentang kami, pengenalan studio, visi & misi, dan nilai perusahaan.',
    'fixedPages.contact.title': 'Kontak',
    'fixedPages.contact.summary':
        'Detail kontak inti, peta interaktif Leaflet, dan formulir pesan kontak.',

    // Table Shell Defaults
    'table.searchDefault': 'Cari data...',
    'table.sortDefault': 'Urutkan: bawaan',
    'table.sortNewest': 'Urutkan: terbaru',
    'table.filtersReady': 'Filter siap dihubungkan ke backend',
    'table.paginationEmpty': '0 dari 0',
    'table.paginationRange': '1–:count dari :count',
    'table.previousPage': 'Halaman sebelumnya',
    'table.nextPage': 'Halaman berikutnya',
    'table.selectAllRows': 'Pilih semua baris',
    'table.emptyTitleDefault': 'Data belum terhubung',
    'table.emptyDescDefault':
        'Data akan muncul di sini setelah integrasi backend selesai.',

    // Dashboard
    'dashboard.welcome': 'Selamat datang kembali, :name!',
    'dashboard.subtitle':
        'Kelola halaman company profile Nusavera Teknologi, aset media, pengaturan global, dan pesan kontak masuk dalam satu ruang kerja.',
    'dashboard.adminCountSingle': ':count Akun Admin',
    'dashboard.adminCountPlural': ':count Akun Admin',
    'dashboard.stat.pages.label': 'Halaman Website',
    'dashboard.stat.pages.caption':
        'Rute publik Beranda, Tentang Kami, dan Kontak aktif serta terstruktur.',
    'dashboard.stat.pages.hrefLabel': 'Kelola halaman website',
    'dashboard.stat.draft.label': 'Draf Belum Terbit',
    'dashboard.stat.draft.caption':
        ':published dari 3 halaman tetap sudah memiliki snapshot terbit.',
    'dashboard.stat.draft.badgeDirty': 'Perlu Publikasi',
    'dashboard.stat.draft.badgeSynced': 'Semua Selaras',
    'dashboard.stat.draft.hrefLabel': 'Buka ruang kerja pratinjau',
    'dashboard.stat.inquiries.label': 'Pesan Baru',
    'dashboard.stat.inquiries.caption':
        'Dari total :total pesan kontak yang tersimpan di database.',
    'dashboard.stat.inquiries.badgeUnread': 'Perlu Ditinjau',
    'dashboard.stat.inquiries.badgeClear': 'Semua Terbaca',
    'dashboard.stat.inquiries.hrefLabel': 'Buka pesan kontak',
    'dashboard.stat.media.label': 'Aset Media',
    'dashboard.stat.media.caption':
        'Pustaka media privat terpusat akan dihubungkan pada NSV-04.',
    'dashboard.stat.media.hrefLabel': 'Buka pustaka media',
    'dashboard.overview.title': 'Ringkasan Website',
    'dashboard.overview.badge': '3 Halaman Tetap',
    'dashboard.overview.description':
        'Ketiga rute publik kini disajikan langsung dari snapshot terbit pada database CMS.',
    'dashboard.overview.goToPages': 'Buka modul Halaman',
    'dashboard.overview.essentialSection': 'Section utama:',
    'dashboard.overview.viewPublicPage': 'Lihat halaman publik :page',
    'dashboard.inquiries.title': 'Pesan Kontak Terbaru',
    'dashboard.inquiries.badge': ':count Baru',
    'dashboard.inquiries.badgeSynced': 'Terhubung · Kotak Masuk',
    'dashboard.inquiries.description':
        'Pesan masuk yang dikirim melalui halaman Kontak publik tampil di sini.',
    'dashboard.inquiries.viewModule': 'Lihat modul Pesan Kontak',
    'dashboard.inquiries.emptyTitle': 'Belum ada pesan kontak masuk',
    'dashboard.inquiries.emptyDescPrefix':
        'Pesan pengunjung dari halaman Kontak publik akan tersimpan otomatis pada ',
    'dashboard.inquiries.emptyDescSuffix':
        ' untuk ditinjau serta ditandai sebagai Dibaca, Dihubungi, atau Diarsipkan.',
    'dashboard.inquiries.inspectShell': 'Buka Kotak Masuk Pesan',
    'dashboard.quickActions.title': 'Aksi Cepat',
    'dashboard.quickActions.description':
        'Pintasan langsung ke area inti ruang kerja CMS dan website publik.',
    'dashboard.quickActions.managePages.title': 'Kelola Halaman',
    'dashboard.quickActions.managePages.desc':
        'Tinjau struktur halaman tetap Beranda, Tentang Kami, dan Kontak',
    'dashboard.quickActions.media.title': 'Pustaka Media',
    'dashboard.quickActions.media.desc': 'Ruang kerja media privat terpusat',
    'dashboard.quickActions.publicSite.title': 'Lihat Website Publik',
    'dashboard.quickActions.publicSite.desc':
        'Buka company profile publik di tab baru',
    'dashboard.quickActions.settings.title': 'Pengaturan Global',
    'dashboard.quickActions.settings.desc':
        'Konfigurasi branding, kontak, peta, dan tautan sosial',

    // Admin Pages: Pages Management
    'admin.pages.title': 'Halaman',
    'admin.pages.description':
        'Kelola tiga halaman company profile publik tetap (Beranda, Tentang Kami, dan Kontak) dari snapshot database CMS.',
    'admin.pages.badge': '3 Halaman Tetap · Terhubung DB',
    'admin.pages.scopeTitle': 'Cakupan Halaman Tetap CMS v1',
    'admin.pages.scopeDesc':
        'Nusavera CMS v1 hanya mengelola tiga halaman tetap (home, about, contact). Pembuatan atau penghapusan halaman baru dinonaktifkan, sedangkan Pengaturan Global (site_settings) dikelola secara terpisah.',
    'admin.pages.pageCardTitle': 'Halaman :page',
    'admin.pages.viewLive': 'Lihat Publik',
    'admin.pages.documentKey': 'Kunci dokumen:',
    'admin.pages.status.published': 'Sudah Terbit',
    'admin.pages.status.unpublished': 'Belum Terbit',
    'admin.pages.status.missingDoc': 'Dokumen Tidak Ada',
    'admin.pages.sync.dirty': 'Perubahan Draf Belum Terbit',
    'admin.pages.sync.synced': 'Selaras dengan Terbit',
    'admin.pages.sync.noDraft': 'Draf Belum Tersedia',
    'admin.pages.meta.essential': 'Section Wajib',
    'admin.pages.meta.sections': 'Susunan Section',
    'admin.pages.meta.sectionsCount': ':total section (:visible tampil)',
    'admin.pages.meta.draftUpdated': 'Draf Terakhir Diperbarui',
    'admin.pages.meta.publishedAt': 'Terakhir Dipublikasikan',
    'admin.pages.meta.updatedBy': 'oleh :name',
    'admin.pages.meta.notPublishedYet': 'Belum pernah dipublikasikan',
    'admin.pages.meta.notAvailable': 'Belum tersedia',
    'admin.pages.action.edit': 'Edit Halaman',
    'admin.pages.action.inspect': 'Periksa Halaman',
    'admin.pages.action.preview': 'Pratinjau Draf',

    // Admin Pages: Page Editor Foundation (NSV-04C1)
    'admin.pageEditor.headTitle': 'Editor :page',
    'admin.pageEditor.backToPages': 'Kembali ke Halaman',
    'admin.pageEditor.viewLive': 'Lihat Halaman Publik',
    'admin.pageEditor.foundationTitle':
        'Fondasi Page Editor (Mode Inspeksi Hanya-Baca · NSV-04C1)',
    'admin.pageEditor.foundationDesc':
        'Halaman ini membaca snapshot draf dan metadata publikasi aktual dari database tanpa mengubah data. Form edit tiap section, pengaturan urutan/visibilitas, penyimpanan draf, pratinjau, dan publikasi akan diaktifkan pada tahap NSV-04C2–NSV-04D.',
    'admin.pageEditor.snapshotDraftTitle': 'Snapshot Draf',
    'admin.pageEditor.snapshotPublishedTitle': 'Snapshot Terbit',
    'admin.pageEditor.snapshotStateDraft': 'Draf Aktif',
    'admin.pageEditor.snapshotStateMissing': 'Tidak Tersedia',
    'admin.pageEditor.updatedAt': 'Diperbarui:',
    'admin.pageEditor.updatedBy': 'Oleh:',
    'admin.pageEditor.systemAuthor': 'Seeder / Sistem',
    'admin.pageEditor.publishedAt': 'Dipublikasikan:',
    'admin.pageEditor.sectionsSummary': ':total section · :visible tampil',
    'admin.pageEditor.pageMetaTitle': 'Metadata Halaman & SEO',
    'admin.pageEditor.seoTitle': 'SEO Meta Title',
    'admin.pageEditor.seoDescription': 'SEO Meta Description',
    'admin.pageEditor.pageSubtitle': 'Label Rel Kanan (page_subtitle)',
    'admin.pageEditor.sectionsPanelTitle': 'Susunan Section Draf',
    'admin.pageEditor.sectionsPanelDesc':
        'Kelola urutan, visibilitas, penambahan, duplikasi, dan pilih section untuk diedit.',
    'admin.pageEditor.sectionsCount': ':count section',
    'admin.pageEditor.sectionOrder': 'Section :index',
    'admin.pageEditor.essentialBadge': 'Wajib',
    'admin.pageEditor.visibleBadge': 'Tampil',
    'admin.pageEditor.hiddenBadge': 'Tersembunyi',
    'admin.pageEditor.inspectorTitle': 'Detail Section Terpilih',
    'admin.pageEditor.inspectorReadOnlyBadge': 'Inspeksi Hanya-Baca',
    'admin.pageEditor.inspectorFooterNote':
        'Area ini disiapkan sebagai wadah form terstruktur per tipe section pada NSV-04C2.',
    'admin.pageEditor.essentialProtectionNote':
        'Section ini adalah section wajib untuk halaman :page. Section wajib tidak dapat dihapus, diduplikasi, dipindahkan, atau disembunyikan.',
    'admin.pageEditor.field.sectionId': 'ID Section (UUID)',
    'admin.pageEditor.field.sectionType': 'Tipe Section',
    'admin.pageEditor.field.layoutVariant': 'Varian Layout',
    'admin.pageEditor.field.visibility': 'Visibilitas',
    'admin.pageEditor.field.configuration': 'Konfigurasi & Konten Utama',
    'admin.pageEditor.field.repeatableItems': 'Daftar Item (:count)',
    'admin.pageEditor.field.photos': 'Foto Pendukung (:count)',
    'admin.pageEditor.field.slides': 'Daftar Slide Hero (:count)',
    'admin.pageEditor.field.missionItems': 'Poin Misi (:count)',
    'admin.pageEditor.field.mediaRef': 'Referensi Media',
    'admin.pageEditor.field.mediaMissing': 'Media #:id (belum terhubung)',
    'admin.pageEditor.field.emptyItems':
        'Belum ada item di dalam section ini pada snapshot draf.',
    'admin.pageEditor.field.richTextPreview': 'Pratinjau Teks Terformat',
    'admin.pageEditor.field.primaryCta': 'CTA Utama',
    'admin.pageEditor.field.secondaryCta': 'CTA Sekunder',
    'admin.pageEditor.field.cta': 'Tombol CTA',
    'admin.pageEditor.field.rawDataFallback': 'Struktur Data Section',
    'admin.pageEditor.prop.title': 'Judul',
    'admin.pageEditor.prop.titleHighlight': 'Sorotan Judul',
    'admin.pageEditor.prop.subtitle': 'Subjudul',
    'admin.pageEditor.prop.description': 'Deskripsi',
    'admin.pageEditor.prop.subheading': 'Subjudul Seksi',
    'admin.pageEditor.prop.heading': 'Tajuk Utama',
    'admin.pageEditor.prop.eyebrow': 'Eyebrow',
    'admin.pageEditor.prop.autoplayMs': 'Interval Autoplay',
    'admin.pageEditor.prop.showCodePanel': 'Tampilkan Panel Kode',
    'admin.pageEditor.prop.locationBadge': 'Lencana Lokasi',
    'admin.pageEditor.prop.coordinates': 'Koordinat',
    'admin.pageEditor.prop.exploreLink': 'Tautan Eksplorasi',
    'admin.pageEditor.prop.sectionTitle': 'Judul Seksi',
    'admin.pageEditor.prop.sectionDescription': 'Deskripsi Seksi',
    'admin.pageEditor.prop.introHeading': 'Judul Pengenalan',
    'admin.pageEditor.prop.introHighlight': 'Sorotan Pengenalan',
    'admin.pageEditor.prop.visionTitle': 'Judul Visi',
    'admin.pageEditor.prop.visionIcon': 'Ikon Visi',
    'admin.pageEditor.prop.visionText': 'Isi Visi',
    'admin.pageEditor.prop.missionTitle': 'Judul Misi',
    'admin.pageEditor.prop.missionIcon': 'Ikon Misi',
    'admin.pageEditor.prop.frontTitle': 'Judul Sisi Depan',
    'admin.pageEditor.prop.focusLabel': 'Label Fokus',
    'admin.pageEditor.prop.focusText': 'Teks Fokus',
    'admin.pageEditor.prop.openFormLabel': 'Label Buka Formulir',
    'admin.pageEditor.prop.formTitle': 'Judul Formulir',
    'admin.pageEditor.prop.submitLabel': 'Label Tombol Kirim',
    'admin.pageEditor.prop.formNote': 'Catatan Formulir',
    'admin.pageEditor.prop.showMap': 'Tampilkan Peta Leaflet',
    'admin.pageEditor.prop.icon': 'Ikon',
    'admin.pageEditor.prop.category': 'Kategori',
    'admin.pageEditor.prop.url': 'Tautan URL',
    'admin.pageEditor.prop.altText': 'Teks Alt',
    'admin.pageEditor.emptyDocTitle': 'Dokumen Halaman Tidak Ditemukan',
    'admin.pageEditor.emptyDocDesc':
        'Record content_documents untuk kunci ":key" belum tersedia di database. Jalankan seeder CMS atau periksa integritas data sebelum membuka editor.',
    'admin.pageEditor.emptyDraftTitle': 'Snapshot Draf Belum Tersedia',
    'admin.pageEditor.emptyDraftDesc':
        'Dokumen ":key" ditemukan, tetapi belum memiliki snapshot dengan status draft. Editor tidak membuat snapshot baru secara otomatis saat dibuka.',
    'admin.pageEditor.emptySectionsTitle': 'Belum Ada Section pada Draf',
    'admin.pageEditor.emptySectionsDesc':
        'Array sections pada snapshot draf masih kosong. Tambahkan section baru dari panel kiri untuk mulai menyusun konten halaman.',
    'admin.pageEditor.noSelectionTitle': 'Pilih Section di Panel Kiri',
    'admin.pageEditor.noSelectionDesc':
        'Klik salah satu section dari daftar susunan untuk melihat rincian struktur dan kontennya.',
    'admin.pageEditor.sectionType.hero_carousel': 'Hero Carousel',
    'admin.pageEditor.sectionType.services': 'Layanan',
    'admin.pageEditor.sectionType.work_process': 'Alur Kerja',
    'admin.pageEditor.sectionType.clients': 'Klien',
    'admin.pageEditor.sectionType.tech_stack': 'Tech Stack',
    'admin.pageEditor.sectionType.portfolio_products': 'Portofolio & Produk',
    'admin.pageEditor.sectionType.advantages': 'Keunggulan',
    'admin.pageEditor.sectionType.cta': 'Ajakan Bertindak (CTA)',
    'admin.pageEditor.sectionType.about_hero': 'Hero Tentang Kami',
    'admin.pageEditor.sectionType.studio_intro': 'Pengenalan Studio',
    'admin.pageEditor.sectionType.vision_mission': 'Visi & Misi',
    'admin.pageEditor.sectionType.company_values': 'Nilai Perusahaan',
    'admin.pageEditor.sectionType.contact': 'Kontak & Peta',
    'admin.pageEditor.sectionType.text_image': 'Blok Teks & Gambar',
    'admin.pageEditor.layout.legacy_split': 'Split Klasik dengan Panel Kode',
    'admin.pageEditor.layout.centered_banner': 'Banner Terpusat',
    'admin.pageEditor.layout.grid_3': 'Grid 3 Kolom',
    'admin.pageEditor.layout.grid_2': 'Grid 2 Kolom',
    'admin.pageEditor.layout.horizontal_steps': 'Langkah Horizontal',
    'admin.pageEditor.layout.chip_wrap': 'Chip Flex Terpusat',
    'admin.pageEditor.layout.grid_compact': 'Grid Kompak',
    'admin.pageEditor.layout.two_col_cards': 'Kartu 2 Kolom',
    'admin.pageEditor.layout.three_col_cards': 'Kartu 3 Kolom',
    'admin.pageEditor.layout.logo_grid_4': 'Grid Logo 4 Kolom',
    'admin.pageEditor.layout.logo_grid_3': 'Grid Logo 3 Kolom',
    'admin.pageEditor.layout.banner_left': 'Banner Rata Kiri',
    'admin.pageEditor.layout.banner_centered': 'Banner Terpusat',
    'admin.pageEditor.layout.fixed_right_split': 'Split Kanan Tetap',
    'admin.pageEditor.layout.top_banner': 'Banner Atas Penuh',
    'admin.pageEditor.layout.image_left_text_right': 'Gambar Kiri · Teks Kanan',
    'admin.pageEditor.layout.text_left_image_right': 'Teks Kiri · Gambar Kanan',
    'admin.pageEditor.layout.two_col_equal': '2 Kolom Sejajar',
    'admin.pageEditor.layout.stacked': 'Kartu Bertumpuk',
    'admin.pageEditor.layout.list_left_photos_right':
        'Daftar Kiri · Foto Kanan',
    'admin.pageEditor.layout.list_only': 'Daftar Penuh Tanpa Foto',
    'admin.pageEditor.layout.flip_card_with_map': 'Kartu Flip 3D + Peta',
    'admin.pageEditor.layout.split_card_and_map': 'Kartu & Peta Sejajar',
    'admin.pageEditor.layout.image_left': 'Gambar Kiri',
    'admin.pageEditor.layout.image_right': 'Gambar Kanan',
    'admin.pageEditor.layout.text_only': 'Hanya Teks',
    'admin.pageEditor.localStatus.dirty': 'Perubahan Lokal Belum Disimpan',
    'admin.pageEditor.localStatus.clean': 'Tersinkron dengan Draf',
    'admin.pageEditor.saveDraft': 'Simpan Draf',
    'admin.pageEditor.savingDraft': 'Menyimpan...',
    'admin.pageEditor.previewDraft': 'Pratinjau',
    'admin.pageEditor.previewUnsavedNotice':
        'Perubahan lokal belum disimpan: Pratinjau hanya menampilkan draf terakhir yang tersimpan di database, dan Publikasikan memerlukan Simpan Draf terlebih dahulu.',
    'admin.pageEditor.publish': 'Publikasikan',
    'admin.pageEditor.publishing': 'Menerbitkan...',
    'admin.pageEditor.discardDraft': 'Buang Draf',
    'admin.pageEditor.discardingDraft': 'Membuang...',
    'admin.pageEditor.publishDialog.title': 'Publikasikan Draf :page?',
    'admin.pageEditor.publishDialog.desc':
        'Snapshot draf terakhir yang tersimpan pada halaman :page akan divalidasi dan disalin menjadi snapshot terbit terbaru (memperbarui waktu publikasi, penulis, dan relasi media terbit).',
    'admin.pageEditor.publishDialog.unsavedWarning':
        'Anda masih memiliki perubahan lokal yang belum disimpan. Simpan Draf terlebih dahulu sebelum memublikasikan agar perubahan lokal ikut diterbitkan.',
    'admin.pageEditor.publishDialog.publicIsolationNote':
        'Catatan publikasi: Operasi ini memperbarui snapshot terbit di database dan membuka akses publik aset media terkait sehingga langsung tayang pada rute website publik.',
    'admin.pageEditor.publishDialog.alreadySyncedNote':
        'Draf tersimpan saat ini sudah sama dengan snapshot terbit terakhir. Menjalankan publikasi ulang tidak akan memalsukan perubahan konten atau memperbarui timestamp jika tidak ada perubahan.',
    'admin.pageEditor.publishDialog.confirm': 'Ya, Publikasikan Draf',
    'admin.pageEditor.discardDialog.title': 'Buang Perubahan Draf :page?',
    'admin.pageEditor.discardDialog.desc':
        'Snapshot draf tersimpan pada halaman :page akan dikembalikan ke konten snapshot terbit terakhir dan relasi media draf akan disinkronkan ulang. Snapshot terbit dan berkas media fisik tidak dihapus.',
    'admin.pageEditor.discardDialog.unsavedWarning':
        'Perhatian: Anda juga memiliki perubahan lokal yang belum disimpan di editor ini. Perubahan lokal tersebut akan ikut hilang apabila Anda melanjutkan Buang Draf.',
    'admin.pageEditor.discardDialog.confirm': 'Ya, Kembalikan ke Terbit',
    'admin.pageEditor.serverErrorTitle': 'Validasi Server Memerlukan Perhatian',
    'admin.pageEditor.serverErrorDesc':
        'Periksa kolom yang ditandai sebelum menyimpan ulang draf halaman.',
    'admin.pageEditor.conflict.title': 'Draf Diperbarui di Sesi Lain',
    'admin.pageEditor.conflict.desc':
        'Snapshot draf di server lebih baru daripada versi yang sedang Anda buka. Muat ulang draf terbaru agar perubahan sesi lain tidak tertimpa.',
    'admin.pageEditor.conflict.reloadButton': 'Muat Ulang Draf Terbaru',
    'admin.pageEditor.conflict.dismiss': 'Tutup Peringatan',
    'admin.pageEditor.reloadDialog.title': 'Muat Ulang Draf Terbaru?',
    'admin.pageEditor.reloadDialog.desc':
        'Anda masih memiliki perubahan lokal yang belum disimpan pada halaman :page. Memuat ulang draf terbaru dari database akan menggantikan perubahan lokal tersebut.',
    'admin.pageEditor.reloadDialog.confirm': 'Ya, Muat Ulang Draf Terbaru',
    'admin.pageEditor.resetLocal': 'Reset Perubahan Lokal',
    'admin.pageEditor.resetDialog.title': 'Reset Perubahan Lokal?',
    'admin.pageEditor.resetDialog.desc':
        'Semua perubahan lokal pada halaman :page akan dibuang dan dikembalikan ke snapshot draf awal yang dimuat dari database.',
    'admin.pageEditor.resetDialog.confirm': 'Ya, Reset ke Draf Awal',
    'admin.pageEditor.leaveDialog.title': 'Perubahan Lokal Belum Disimpan',
    'admin.pageEditor.leaveDialog.desc':
        'Anda memiliki perubahan lokal di editor halaman :page yang belum disimpan ke database. Jika keluar sekarang, perubahan tersebut akan hilang.',
    'admin.pageEditor.leaveDialog.stay': 'Tetap di Editor',
    'admin.pageEditor.leaveDialog.leave': 'Buang Perubahan & Keluar',
    'admin.pageEditor.addSection': 'Tambah Section',
    'admin.pageEditor.addSectionDialog.title': 'Tambah Section Baru',
    'admin.pageEditor.addSectionDialog.desc':
        'Pilih tipe section yang diizinkan untuk halaman :page sesuai schema CMS v1.',
    'admin.pageEditor.addSectionDialog.defaultLayout': 'Layout awal: :layout',
    'admin.pageEditor.deleteSectionDialog.title': 'Hapus Section?',
    'admin.pageEditor.deleteSectionDialog.desc':
        'Section ":name" beserta seluruh data dan item di dalamnya akan dihapus dari susunan lokal halaman ini.',
    'admin.pageEditor.deleteSectionDialog.confirm': 'Ya, Hapus Section',
    'admin.pageEditor.action.moveUp': 'Naikkan urutan',
    'admin.pageEditor.action.moveDown': 'Turunkan urutan',
    'admin.pageEditor.action.duplicate': 'Duplikat',
    'admin.pageEditor.action.delete': 'Hapus',
    'admin.pageEditor.action.toggleVisible': 'Ubah visibilitas',
    'admin.pageEditor.action.addItem': 'Tambah Item',
    'admin.pageEditor.action.addSlide': 'Tambah Slide',
    'admin.pageEditor.action.addMission': 'Tambah Poin Misi',
    'admin.pageEditor.action.addPhoto': 'Tambah Foto',
    'admin.pageEditor.action.chooseMedia': 'Pilih Media',
    'admin.pageEditor.action.replaceMedia': 'Ganti Media',
    'admin.pageEditor.action.clearMedia': 'Kosongkan Media',
    'admin.pageEditor.form.modeBadge': 'Edit Draf',
    'admin.pageEditor.form.optionalBadge': 'Opsional',
    'admin.pageEditor.form.noMediaSelected': 'Belum ada media dipilih',
    'admin.pageEditor.form.mediaPickerHint':
        'Pilih aset gambar tervalidasi dari Pustaka Media.',
    'admin.pageEditor.form.enableCta': 'Aktifkan tombol CTA',
    'admin.pageEditor.form.ctaLabel': 'Label Tombol',
    'admin.pageEditor.form.ctaUrl': 'URL Tautan',
    'admin.pageEditor.form.safeUrlHint':
        'Gunakan path /..., anchor #..., https://, http://, mailto:, atau tel:.',
    'admin.pageEditor.form.richTextBlockHint':
        'Tag diizinkan: <p>, <br>, <strong>, <em>, <ul>, <ol>, <li>, <a href="...">. Markup berbahaya disaring otomatis.',
    'admin.pageEditor.form.richTextInlineHint':
        'Hanya format inline <strong> dan <em> yang diizinkan.',
    'admin.pageEditor.form.richTextClean': 'Sanitasi Markup',
    'admin.pageEditor.form.richTextSource': 'Editor HTML Terbatas',
    'admin.pageEditor.form.richTextRendered': 'Pratinjau Aman',
    'admin.pageEditor.form.heroExtrasTitle':
        'Opsi Rel & Koordinat Hero (Opsional)',
    'admin.pageEditor.form.aboutHeroTitleHint':
        'Gunakan baris baru (Enter) untuk memecah judul hero menjadi beberapa baris.',
    'admin.pageEditor.form.contactGlobalNote':
        'Email, alamat studio, koordinat peta, dan ikon marker dikelola terpusat di Pengaturan Global (site_settings).',
    'admin.pageEditor.form.textOnlyMediaNote':
        'Varian layout "Hanya Teks" menyembunyikan gambar di halaman publik.',
    'admin.pageEditor.form.clientsEmptyVisibleHint':
        'Section Klien aktif tampil tetapi belum memiliki item logo. Tambahkan minimal 1 klien atau sembunyikan section ini.',
    'admin.pageEditor.form.itemActive': 'Aktif di Publik',
    'admin.pageEditor.form.itemIndex': 'Item #:index',
    'admin.pageEditor.form.slideIndex': 'Slide #:index',
    'admin.pageEditor.form.photoIndex': 'Foto #:index',
    'admin.pageEditor.form.missionIndex': 'Misi #:index',
    'admin.pageEditor.form.limitLabel': 'Maks :max item',
    'admin.pageEditor.form.validationSummary': ':count catatan perlu diperiksa',
    'admin.pageEditor.form.validationClean': 'Sesuai aturan schema',
    'admin.pageEditor.validation.required':
        'Wajib diisi dan tidak boleh kosong.',
    'admin.pageEditor.validation.maxLength':
        'Melebihi batas maksimal :max karakter.',
    'admin.pageEditor.validation.range': 'Nilai harus di antara :min dan :max.',
    'admin.pageEditor.validation.invalidUrl':
        'URL harus berupa path /, #anchor, https://, http://, mailto:, atau tel:.',
    'admin.pageEditor.validation.mediaRequired':
        'Pilih aset media dari Pustaka Media.',
    'admin.pageEditor.validation.minItems': 'Minimal harus terdapat :min item.',
    'admin.pageEditor.validation.activeSlideRequired':
        'Minimal 1 slide hero harus berstatus aktif.',
    'admin.pageEditor.validation.clientsVisibleEmpty':
        'Tambahkan minimal 1 klien saat section Klien tampil.',
    'admin.pageEditor.prop.label': 'Label',
    'admin.pageEditor.prop.name': 'Nama',
    'admin.pageEditor.prop.bodyHtml': 'Isi Konten Terformat (body_html)',
    'admin.pageEditor.prop.textHtml': 'Teks Poin Misi (text_html)',
    'admin.pageEditor.prop.buttonLabel': 'Label Tombol',
    'admin.pageEditor.prop.buttonUrl': 'URL Tombol',
    'admin.pageEditor.prop.locationBadgeLabel': 'Label Lencana Lokasi',
    'admin.pageEditor.prop.locationBadgeUrl': 'URL Lencana Lokasi',
    'admin.pageEditor.prop.coordinateLat': 'Koordinat Latitude',
    'admin.pageEditor.prop.coordinateLng': 'Koordinat Longitude',
    'admin.pageEditor.prop.exploreLabel': 'Label Tautan Eksplorasi',
    'admin.pageEditor.prop.exploreUrl': 'URL Tautan Eksplorasi',

    // Admin Pages: Media
    'admin.media.title': 'Pustaka Media',
    'admin.media.description':
        'Kelola gambar dan aset merek terpusat pada penyimpanan privat dengan proteksi referensi snapshot otomatis.',
    'admin.media.badge': 'Aktif · Penyimpanan Privat',
    'admin.media.uploadAction': 'Unggah Media',
    'admin.media.pickerAction': 'Pemilih Media',
    'admin.media.policyTitle': 'Kebijakan Proteksi Media Privat & Immutability',
    'admin.media.policyPrefix':
        'Semua aset disimpan di disk privat dan disajikan melalui ',
    'admin.media.policySuffix':
        '. Pengunjung publik hanya dapat mengakses media yang direferensikan oleh snapshot terbit. Penggantian gambar dilakukan dengan mengunggah media baru.',
    'admin.media.stats.total': 'Total Aset Media',
    'admin.media.stats.totalCaption': 'Seluruh aset gambar di pustaka privat',
    'admin.media.stats.used': 'Sedang Digunakan',
    'admin.media.stats.usedCaption':
        'Dilindungi dari penghapusan oleh referensi snapshot',
    'admin.media.stats.unused': 'Belum Digunakan',
    'admin.media.stats.unusedCaption':
        'Aman dihapus jika tidak lagi diperlukan',
    'admin.media.stats.published': 'Tayang Publik',
    'admin.media.stats.publishedCaption':
        'Direferensikan oleh snapshot terbit aktif',
    'admin.media.searchPlaceholder':
        'Cari media berdasarkan nama file atau teks alt...',
    'admin.media.searchSubmit': 'Cari',
    'admin.media.searchClear': 'Bersihkan pencarian',
    'admin.media.searchFormLabel': 'Pencarian media',
    'admin.media.filter.allTypes': 'Semua Format',
    'admin.media.filter.typeLabel': 'Format berkas',
    'admin.media.filter.usageLabel': 'Status penggunaan',
    'admin.media.filter.allUsage': 'Semua Status',
    'admin.media.filter.used': 'Digunakan',
    'admin.media.filter.unused': 'Tidak Digunakan',
    'admin.media.filter.published': 'Tayang Publik',
    'admin.media.filter.draftOnly': 'Khusus Draf',
    'admin.media.filter.reset': 'Atur Ulang Filter',
    'admin.media.countSummary': 'Menampilkan :from–:to dari :total aset media',
    'admin.media.countZero': '0 aset media',
    'admin.media.status.published': 'Publik',
    'admin.media.status.draftOnly': 'Khusus Draf',
    'admin.media.status.unused': 'Tidak Digunakan',
    'admin.media.usageCount': ':count referensi',
    'admin.media.noUsage': 'Belum direferensikan',
    'admin.media.card.preview': 'Pratinjau & Edit',
    'admin.media.card.delete': 'Hapus',
    'admin.media.card.deleteBlockedHint':
        'Tidak dapat dihapus karena masih direferensikan oleh snapshot',
    'admin.media.emptyTitle': 'Belum ada aset media',
    'admin.media.emptyDesc':
        'Unggah gambar PNG, JPEG, WebP, atau SVG yang aman untuk mulai membangun pustaka media CMS.',
    'admin.media.emptyFilteredTitle': 'Tidak ada media yang cocok',
    'admin.media.emptyFilteredDesc':
        'Ubah kata kunci pencarian atau filter format dan status penggunaan untuk melihat aset lainnya.',
    'admin.media.pagination.prev': 'Sebelumnya',
    'admin.media.pagination.next': 'Berikutnya',
    'admin.media.pagination.pageOf': 'Halaman :current dari :last',
    'admin.media.upload.title': 'Unggah Media Baru',
    'admin.media.upload.description':
        'Unggah berkas gambar ke penyimpanan privat. Format didukung: PNG, JPEG, WebP, dan SVG tervalidasi (maksimal :maxMb MB).',
    'admin.media.upload.dropzoneTitle':
        'Pilih berkas gambar atau seret ke area ini',
    'admin.media.upload.dropzoneHint':
        'PNG, JPEG, WebP, SVG · Maksimal :maxMb MB',
    'admin.media.upload.changeFile': 'Ganti Berkas',
    'admin.media.upload.altLabel': 'Teks Alt (Wajib)',
    'admin.media.upload.altPlaceholder':
        'Contoh: Logo Nusavera Teknologi atau foto tim studio',
    'admin.media.upload.altHint':
        'Digunakan untuk aksesibilitas dan teks alt bawaan pada pustaka media.',
    'admin.media.upload.uploading': 'Mengunggah...',
    'admin.media.upload.submit': 'Unggah Media',
    'admin.media.upload.cancel': 'Batal',
    'admin.media.preview.title': 'Detail & Pratinjau Media',
    'admin.media.preview.description':
        'Tinjau pratinjau aset, status referensi snapshot, dan perbarui teks alt bawaan tanpa mengganti file fisik.',
    'admin.media.preview.mediaId': 'ID Media',
    'admin.media.preview.fileName': 'Nama File',
    'admin.media.preview.fileType': 'Tipe MIME',
    'admin.media.preview.fileSize': 'Ukuran',
    'admin.media.preview.uploadedAt': 'Diunggah',
    'admin.media.preview.usageTitle': 'Referensi Snapshot',
    'admin.media.preview.immutableNote':
        'Media bersifat immutable. Untuk mengganti gambar pada halaman, unggah media baru lalu pilih media tersebut pada editor.',
    'admin.media.preview.altLabel': 'Teks Alt Default',
    'admin.media.preview.saveAlt': 'Simpan Teks Alt',
    'admin.media.preview.savingAlt': 'Menyimpan...',
    'admin.media.preview.deleteInUseNote':
        'Media ini tidak dapat dihapus selama masih direferensikan oleh snapshot draf atau terbit.',
    'admin.media.preview.close': 'Tutup',
    'admin.media.delete.title': 'Hapus Aset Media?',
    'admin.media.delete.description':
        'Tindakan ini akan menghapus metadata media dari database serta berkas fisiknya dari penyimpanan privat secara permanen.',
    'admin.media.delete.inUseBlocked':
        'Media ini masih direferensikan oleh konten aktif dan tidak boleh dihapus.',
    'admin.media.delete.cancel': 'Batal',
    'admin.media.delete.confirm': 'Ya, Hapus Media',
    'admin.media.delete.deleting': 'Menghapus...',
    'admin.media.state.draft': 'Draf',
    'admin.media.state.published': 'Terbit',
    'admin.media.picker.title': 'Pilih Media',
    'admin.media.picker.description':
        'Cari dan pilih aset gambar dari Pustaka Media untuk digunakan pada halaman atau pengaturan global.',
    'admin.media.picker.searchPlaceholder': 'Cari nama file atau teks alt...',
    'admin.media.picker.selectedLabel': 'Terpilih: :name (ID #:id)',
    'admin.media.picker.noneSelected': 'Pilih satu aset media di atas',
    'admin.media.picker.cancel': 'Batal',
    'admin.media.picker.confirm': 'Gunakan Media',
    'admin.media.picker.errorTitle': 'Gagal memuat daftar media',
    'admin.media.picker.retry': 'Coba Lagi',
    'admin.media.picker.selectedToast':
        'Media #:id (:name) dipilih dari Pemilih Media.',

    // Admin Pages: Inquiries
    'admin.inquiries.title': 'Pesan Kontak',
    'admin.inquiries.description':
        'Tinjau dan kelola pesan pengunjung yang dikirim melalui halaman Kontak publik. Pesan disimpan di database tanpa penerusan SMTP pada CMS v1.',
    'admin.inquiries.badge': 'Kotak Masuk Aktif · :count Baru',
    'admin.inquiries.badgeAllRead': 'Kotak Masuk Aktif · :total Pesan',
    'admin.inquiries.strip.new': 'Baru',
    'admin.inquiries.strip.newCaption': 'Pesan belum dibaca',
    'admin.inquiries.strip.read': 'Dibaca',
    'admin.inquiries.strip.readCaption': 'Sudah ditinjau admin',
    'admin.inquiries.strip.contacted': 'Dihubungi',
    'admin.inquiries.strip.contactedCaption': 'Sudah ditindaklanjuti',
    'admin.inquiries.strip.archived': 'Diarsipkan',
    'admin.inquiries.strip.archivedCaption': 'Percakapan selesai',
    'admin.inquiries.status.new': 'Baru',
    'admin.inquiries.status.read': 'Dibaca',
    'admin.inquiries.status.contacted': 'Dihubungi',
    'admin.inquiries.status.archived': 'Diarsipkan',
    'admin.inquiries.filter.all': 'Semua Status',
    'admin.inquiries.filter.label': 'Filter status pesan kontak',
    'admin.inquiries.filter.reset': 'Reset Filter',
    'admin.inquiries.searchPlaceholder':
        'Cari nama pengirim, email, atau isi pesan...',
    'admin.inquiries.searchSubmit': 'Cari',
    'admin.inquiries.searchClear': 'Bersihkan pencarian',
    'admin.inquiries.searchFormLabel': 'Pencarian pesan kontak',
    'admin.inquiries.countSummary': 'Menampilkan :from–:to dari :total pesan',
    'admin.inquiries.countZero': '0 pesan',
    'admin.inquiries.col.sender': 'Pengirim',
    'admin.inquiries.col.email': 'Email',
    'admin.inquiries.col.message': 'Ringkasan Pesan',
    'admin.inquiries.col.status': 'Status',
    'admin.inquiries.col.received': 'Diterima',
    'admin.inquiries.col.actions': 'Aksi',
    'admin.inquiries.action.viewDetail': 'Lihat Detail',
    'admin.inquiries.action.copyEmail': 'Salin Email',
    'admin.inquiries.action.markRead': 'Tandai Dibaca',
    'admin.inquiries.action.markContacted': 'Tandai Dihubungi',
    'admin.inquiries.action.markNew': 'Kembalikan ke Baru',
    'admin.inquiries.action.archive': 'Arsipkan',
    'admin.inquiries.action.restoreRead': 'Pulihkan ke Dibaca',
    'admin.inquiries.emptyBadge': 'Kotak Masuk Kosong',
    'admin.inquiries.emptyTitle': 'Belum ada pesan kontak yang masuk',
    'admin.inquiries.emptyDesc':
        'Pesan baru yang dikirim pengunjung melalui formulir Kontak publik akan langsung muncul di sini.',
    'admin.inquiries.emptyFilteredTitle': 'Tidak ada pesan yang cocok',
    'admin.inquiries.emptyFilteredDesc':
        'Coba ubah kata kunci pencarian atau filter status untuk melihat pesan lainnya.',
    'admin.inquiries.pagination.prev': 'Sebelumnya',
    'admin.inquiries.pagination.next': 'Berikutnya',
    'admin.inquiries.pagination.pageOf': 'Halaman :current dari :last',
    'admin.inquiries.detail.title': 'Detail Pesan Kontak',
    'admin.inquiries.detail.description':
        'Isi pesan pengunjung ditampilkan sebagai teks biasa tanpa rendering HTML.',
    'admin.inquiries.detail.senderLabel': 'Nama Pengirim',
    'admin.inquiries.detail.emailLabel': 'Alamat Email',
    'admin.inquiries.detail.receivedLabel': 'Waktu Diterima',
    'admin.inquiries.detail.updatedLabel': 'Terakhir Diperbarui',
    'admin.inquiries.detail.messageLabel': 'Isi Pesan Lengkap',
    'admin.inquiries.detail.statusSection': 'Status Tindak Lanjut',
    'admin.inquiries.detail.updating': 'Memperbarui...',
    'admin.inquiries.detail.close': 'Tutup',
    'admin.inquiries.archiveDialog.title': 'Arsipkan Pesan Ini?',
    'admin.inquiries.archiveDialog.desc':
        'Pesan dari :name (:email) akan dipindahkan ke status Diarsipkan. Data pesan tidak dihapus permanen dan dapat dikembalikan kapan saja.',
    'admin.inquiries.archiveDialog.cancel': 'Batal',
    'admin.inquiries.archiveDialog.confirm': 'Ya, Arsipkan Pesan',
    'admin.inquiries.toast.copiedEmail': 'Alamat email berhasil disalin.',
    'admin.inquiries.toast.copyFailed': 'Gagal menyalin alamat email.',
    'admin.inquiries.toast.statusUpdated':
        'Status pesan kontak berhasil diperbarui.',
    'admin.inquiries.toast.statusFailed':
        'Gagal memperbarui status pesan kontak.',
    'admin.inquiries.toast.autoReadFailed':
        'Gagal menandai pesan baru sebagai sudah dibaca.',

    // Admin Pages: Preview
    'admin.preview.title': 'Pratinjau Website',
    'admin.preview.description':
        'Pratinjau privat terautentikasi untuk memeriksa konten draf tersimpan sebelum dipublikasikan ke website publik.',
    'admin.preview.badge': 'Pratinjau Privat Aktif',
    'admin.preview.noticeTitle': 'Pratinjau Privat Draf Halaman Aktif',
    'admin.preview.noticePrefix':
        'Pratinjau privat merender snapshot draf tersimpan dari ',
    'admin.preview.noticeSuffix':
        ' dipadukan dengan Pengaturan Global terbit di balik autentikasi admin (Cache-Control: no-store & noindex). Website publik hanya merender snapshot terbit.',
    'admin.preview.cardTitle': 'Pratinjau Draf :page',
    'admin.preview.pendingNsv04': 'Menunggu NSV-04',
    'admin.preview.pendingNsv05': 'Menunggu NSV-05',
    'admin.preview.readyBadge': 'Siap Dipratinjau',
    'admin.preview.editPage': 'Edit Halaman',
    'admin.preview.cardDescPrefix': 'Menggabungkan snapshot draf ',
    'admin.preview.cardDescMiddle': ' dengan ',
    'admin.preview.cardDescSuffix': ' terbit di balik autentikasi admin.',
    'admin.preview.openDraftPreview': 'Buka Pratinjau Draf',
    'admin.preview.openLivePath': 'Buka Publik (:path)',
    'admin.preview.settingsTitle': 'Pratinjau Pengaturan Global',
    'admin.preview.settingsDescPrefix':
        'Pratinjau privat khusus yang memadukan draf ',
    'admin.preview.settingsDescSuffix':
        ' (branding, kontak, peta, tautan sosial) dengan konten halaman publik terbit.',
    'admin.preview.openSettingsPreview': 'Buka Pratinjau Pengaturan',
    'admin.preview.documentLabel': 'Dokumen:',

    // Admin Pages: Activity
    'admin.activity.title': 'Aktivitas',
    'admin.activity.description':
        'Ruang kerja yang dicadangkan untuk pelacakan aktivitas operasional mendatang. Pencatatan audit sengaja ditunda di luar rilis inti CMS v1.',
    'admin.activity.badge': 'Ditunda · Fase Mendatang',
    'admin.activity.searchPlaceholder': 'Cari peristiwa aktivitas...',
    'admin.activity.countLabel': '0 peristiwa tercatat',
    'admin.activity.filter.publishing': 'Publikasi',
    'admin.activity.filter.drafts': 'Simpan Draf',
    'admin.activity.filter.settings': 'Pengaturan',
    'admin.activity.col.timestamp': 'Waktu',
    'admin.activity.col.actor': 'Admin',
    'admin.activity.col.action': 'Peristiwa',
    'admin.activity.col.resource': 'Target',
    'admin.activity.col.status': 'Hasil',
    'admin.activity.emptyBadge': 'Belum Diimplementasikan di CMS v1',
    'admin.activity.emptyTitle':
        'Pencatatan aktivitas dijadwalkan untuk pengembangan mendatang',
    'admin.activity.emptyDesc':
        'Kerangka modul ini disiapkan dalam arsitektur navigasi agar jejak audit dapat diintegrasikan tanpa mengubah tata letak admin.',

    // Admin Pages: Users
    'admin.users.title': 'Pengguna',
    'admin.users.description':
        'Tinjauan hanya-baca atas akun administrator yang dibuat pengembang. Nusavera CMS menggunakan satu role admin tanpa registrasi publik, RBAC multi-role, atau CRUD pengguna.',
    'admin.users.badge': 'Satu Role Admin · Tanpa CRUD Pengguna',
    'admin.users.manageMyAccount': 'Kelola Akun Saya',
    'admin.users.policyTitle': 'Akses Khusus Provisioning Pengembang',
    'admin.users.policyDesc':
        'Akun administrator baru dibuat melalui Artisan seeder lokal atau prosedur deployment terkontrol. Penghapusan akun mandiri dinonaktifkan; Anda dapat memperbarui profil, kata sandi, 2FA, dan passkey melalui Pengaturan Akun.',
    'admin.users.searchPlaceholder': 'Cari akun administrator...',
    'admin.users.countSingle': ':count administrator',
    'admin.users.countPlural': ':count administrator',
    'admin.users.filter.role': 'Role: Admin',
    'admin.users.filter.regOff': 'Registrasi Publik: Nonaktif',
    'admin.users.col.admin': 'Administrator',
    'admin.users.col.role': 'Model Akses',
    'admin.users.col.verified': 'Verifikasi',
    'admin.users.col.created': 'Terdaftar',
    'admin.users.col.actions': 'Akun',
    'admin.users.roleAdmin': 'Administrator',
    'admin.users.emptyTitle': 'Tidak ada akun administrator ditemukan',
    'admin.users.emptyDesc':
        'Buat akun administrator melalui AdminSeeder interaktif.',

    // Admin Pages: SEO
    'admin.seo.title': 'SEO',
    'admin.seo.description':
        'Kelola metadata pencarian dasar per halaman (meta title, meta description, dan gambar Open Graph) untuk ketiga halaman publik tetap. Sitemap dan otomasi skema ditunda.',
    'admin.seo.badge': 'Menunggu Backend · NSV-04',
    'admin.seo.searchPlaceholder': 'Cari entri SEO halaman...',
    'admin.seo.countLabel': ':count catatan metadata halaman tetap',
    'admin.seo.filter.basic': 'Metadata Dasar v1',
    'admin.seo.filter.sitemap': 'Sitemap: Ditunda',
    'admin.seo.col.page': 'Halaman',
    'admin.seo.col.metaTitle': 'Meta Title',
    'admin.seo.col.metaDesc': 'Meta Description',
    'admin.seo.col.ogImage': 'Gambar OG',
    'admin.seo.col.status': 'Status',
    'admin.seo.col.actions': 'Aksi',
    'admin.seo.notConnectedYet': 'Belum terhubung',
    'admin.seo.mediaSlot': 'Slot Pustaka Media',
    'admin.seo.pendingNsv04': 'Menunggu NSV-04',
    'admin.seo.editMetadata': 'Edit Metadata',
    'admin.seo.selectRow': 'Pilih SEO :page',

    // Admin Pages: Global Settings
    'admin.settings.title': 'Pengaturan Global',
    'admin.settings.description':
        'Konfigurasi terstruktur untuk dokumen CMS site_settings dengan dukungan draf, pratinjau terisolasi, dan publikasi atomik. Rute navigasi publik tetap terkunci.',
    'admin.settings.badge': 'Menunggu Backend · NSV-05',
    'admin.settings.saveDraftPending': 'Simpan Draf (NSV-05)',
    'admin.settings.navPolicyTitle': 'Kebijakan Navigasi Publik Tetap',
    'admin.settings.navPolicyPrefix': 'Rute navigasi publik (',
    'admin.settings.navPolicySuffix':
        ') sengaja ditetapkan pada CMS v1 dan tidak dapat dibuat atau dihapus secara dinamis.',
    'admin.settings.schemaKey': 'Kunci skema:',
    'admin.settings.pendingNsv05': 'Menunggu NSV-05',
    'admin.settings.plannedFields': 'Field Terencana',
    'admin.settings.group.branding.title': 'Identitas & Merek',
    'admin.settings.group.branding.desc':
        'Nama situs, tagline, referensi logo header dari Pustaka Media, dan teks hak cipta footer.',
    'admin.settings.group.contact.title': 'Informasi Kontak Publik',
    'admin.settings.group.contact.desc':
        'Email utama, label nomor telepon, tautan tel, dan alamat perusahaan yang tampil di header, kartu kontak, dan footer.',
    'admin.settings.group.map.title': 'Koordinat Peta Interaktif',
    'admin.settings.group.map.desc':
        'Latitude, longitude, level zoom, dan label popup marker yang ditampilkan pada peta Leaflet halaman Kontak.',
    'admin.settings.group.social.title': 'Tautan Media Sosial',
    'admin.settings.group.social.desc':
        'Daftar profil media sosial yang diizinkan secara berurutan beserta pengaturan tampil pada bilah samping publik.',

    // Auth Layout & Shared
    'auth.footerNote': 'Akses khusus administrator Nusavera Teknologi.',
    'auth.privateAccessBadge': 'Portal Admin Privat',

    // Auth: Login
    'auth.login.headTitle': 'Masuk',
    'auth.login.title': 'Masuk ke Nusavera CMS',
    'auth.login.description':
        'Masukkan kredensial administrator Anda untuk mengelola company profile Nusavera.',
    'auth.login.emailLabel': 'Alamat email',
    'auth.login.emailPlaceholder': 'admin@nusaverateknologi.com',
    'auth.login.passwordLabel': 'Kata sandi',
    'auth.login.passwordPlaceholder': 'Masukkan kata sandi',
    'auth.login.forgotPassword': 'Lupa kata sandi?',
    'auth.login.rememberMe': 'Ingat saya di perangkat ini',
    'auth.login.submit': 'Masuk',
    'auth.login.noPublicRegistration':
        'Registrasi publik dinonaktifkan. Hubungi pengelola sistem jika Anda membutuhkan akses.',

    // Auth: Forgot Password
    'auth.forgotPassword.headTitle': 'Lupa kata sandi',
    'auth.forgotPassword.title': 'Atur ulang kata sandi',
    'auth.forgotPassword.description':
        'Masukkan email administrator Anda untuk menerima tautan pengaturan ulang kata sandi.',
    'auth.forgotPassword.emailLabel': 'Alamat email',
    'auth.forgotPassword.emailPlaceholder': 'admin@nusaverateknologi.com',
    'auth.forgotPassword.submit': 'Kirim tautan atur ulang',
    'auth.forgotPassword.backPrompt': 'Ingat kata sandi Anda?',
    'auth.forgotPassword.backToLogin': 'Kembali ke halaman masuk',

    // Auth: Reset Password
    'auth.resetPassword.headTitle': 'Atur ulang kata sandi',
    'auth.resetPassword.title': 'Buat kata sandi baru',
    'auth.resetPassword.description':
        'Masukkan kata sandi baru yang kuat untuk akun administrator Anda.',
    'auth.resetPassword.emailLabel': 'Alamat email',
    'auth.resetPassword.passwordLabel': 'Kata sandi baru',
    'auth.resetPassword.passwordPlaceholder': 'Masukkan kata sandi baru',
    'auth.resetPassword.confirmPasswordLabel': 'Konfirmasi kata sandi',
    'auth.resetPassword.confirmPasswordPlaceholder': 'Ulangi kata sandi baru',
    'auth.resetPassword.submit': 'Simpan kata sandi baru',

    // Auth: Verify Email
    'auth.verifyEmail.headTitle': 'Verifikasi email',
    'auth.verifyEmail.title': 'Verifikasi alamat email',
    'auth.verifyEmail.description':
        'Silakan verifikasi alamat email Anda dengan mengklik tautan yang telah kami kirimkan.',
    'auth.verifyEmail.sentNotice':
        'Tautan verifikasi baru telah dikirim ke alamat email akun Anda.',
    'auth.verifyEmail.resendButton': 'Kirim ulang email verifikasi',
    'auth.verifyEmail.logout': 'Keluar',

    // Auth: Confirm Password
    'auth.confirmPassword.headTitle': 'Konfirmasi kata sandi',
    'auth.confirmPassword.title': 'Konfirmasi kata sandi Anda',
    'auth.confirmPassword.description':
        'Ini adalah area terlindungi. Konfirmasi kata sandi Anda sebelum melanjutkan.',
    'auth.confirmPassword.passwordLabel': 'Kata sandi',
    'auth.confirmPassword.passwordPlaceholder': 'Masukkan kata sandi Anda',
    'auth.confirmPassword.submit': 'Konfirmasi kata sandi',

    // Auth: Two-Factor Challenge
    'auth.twoFactor.headTitle': 'Autentikasi Dua Faktor',
    'auth.twoFactor.codeTitle': 'Kode Autentikasi',
    'auth.twoFactor.codeDescription':
        'Masukkan kode 6 digit dari aplikasi autentikator Anda.',
    'auth.twoFactor.codeToggle': 'gunakan kode pemulihan',
    'auth.twoFactor.recoveryTitle': 'Kode Pemulihan',
    'auth.twoFactor.recoveryDescription':
        'Konfirmasi akses akun Anda dengan memasukkan salah satu kode pemulihan darurat.',
    'auth.twoFactor.recoveryToggle': 'gunakan kode autentikator',
    'auth.twoFactor.recoveryPlaceholder': 'Masukkan kode pemulihan',
    'auth.twoFactor.submit': 'Verifikasi & Lanjutkan',
    'auth.twoFactor.orPrefix': 'atau Anda dapat',

    // Auth: Passkey Verify
    'auth.passkey.signInWithPasskey': 'Masuk dengan Passkey',
    'auth.passkey.authenticating': 'Memverifikasi...',
    'auth.passkey.orEmail': 'Atau lanjutkan dengan email',
    'auth.passkey.confirmLabel': 'Konfirmasi dengan passkey',
    'auth.passkey.confirming': 'Mengonfirmasi...',
    'auth.passkey.orPassword': 'Atau konfirmasi dengan kata sandi',

    // Settings Layout
    'settings.layout.title': 'Pengaturan Akun',
    'settings.layout.description':
        'Kelola profil administrator, keamanan autentikasi, dan tampilan antarmuka Anda.',
    'settings.layout.navAria': 'Navigasi pengaturan akun',

    // Settings: Profile
    'settings.profile.headTitle': 'Pengaturan profil',
    'settings.profile.heading': 'Informasi profil',
    'settings.profile.description':
        'Perbarui nama tampilan dan alamat email akun administrator Anda.',
    'settings.profile.nameLabel': 'Nama lengkap',
    'settings.profile.namePlaceholder': 'Nama administrator',
    'settings.profile.emailLabel': 'Alamat email',
    'settings.profile.emailPlaceholder': 'admin@nusaverateknologi.com',
    'settings.profile.unverifiedNotice':
        'Alamat email Anda belum terverifikasi.',
    'settings.profile.resendVerification':
        'Klik di sini untuk mengirim ulang email verifikasi.',
    'settings.profile.verificationSent':
        'Tautan verifikasi baru telah dikirim ke alamat email Anda.',
    'settings.profile.save': 'Simpan perubahan',
    'settings.profile.saved': 'Perubahan tersimpan',
    'settings.profile.deletionDisabledTitle': 'Penghapusan akun dinonaktifkan',
    'settings.profile.deletionDisabledDesc':
        'Untuk melindungi akses Nusavera CMS, penghapusan akun administrator secara mandiri dinonaktifkan. Hubungi pengelola sistem untuk pengelolaan akun.',

    // Settings: Security
    'settings.security.headTitle': 'Pengaturan keamanan',
    'settings.security.passwordHeading': 'Perbarui kata sandi',
    'settings.security.passwordDescription':
        'Gunakan kata sandi yang panjang dan unik agar akun administrator tetap aman.',
    'settings.security.currentPassword': 'Kata sandi saat ini',
    'settings.security.currentPasswordPlaceholder': 'Kata sandi saat ini',
    'settings.security.newPassword': 'Kata sandi baru',
    'settings.security.newPasswordPlaceholder': 'Kata sandi baru',
    'settings.security.confirmPassword': 'Konfirmasi kata sandi',
    'settings.security.confirmPasswordPlaceholder':
        'Konfirmasi kata sandi baru',
    'settings.security.savePassword': 'Simpan kata sandi',

    // Settings: Two-Factor Authentication
    'settings.twoFactor.heading': 'Autentikasi Dua Faktor',
    'settings.twoFactor.description':
        'Tambahkan lapisan keamanan ekstra menggunakan aplikasi autentikator TOTP.',
    'settings.twoFactor.enabledNotice':
        'Saat autentikasi dua faktor aktif, Anda akan diminta memasukkan PIN acak dari aplikasi autentikator saat masuk.',
    'settings.twoFactor.disabledNotice':
        'Aktifkan autentikasi dua faktor untuk melindungi akun dengan kode sementara dari aplikasi autentikator.',
    'settings.twoFactor.enable': 'Aktifkan 2FA',
    'settings.twoFactor.continueSetup': 'Lanjutkan Pengaturan',
    'settings.twoFactor.disable': 'Nonaktifkan 2FA',
    'settings.twoFactor.modal.verifyTitle': 'Verifikasi Kode Autentikasi',
    'settings.twoFactor.modal.verifyDesc':
        'Masukkan kode 6 digit dari aplikasi autentikator Anda.',
    'settings.twoFactor.modal.enabledTitle': 'Autentikasi Dua Faktor Aktif',
    'settings.twoFactor.modal.enabledDesc':
        'Autentikasi dua faktor kini aktif. Pindai kode QR atau masukkan kunci manual di aplikasi autentikator Anda.',
    'settings.twoFactor.modal.enableTitle': 'Aktifkan Autentikasi Dua Faktor',
    'settings.twoFactor.modal.enableDesc':
        'Untuk menyelesaikan pengaturan, pindai kode QR atau masukkan kunci manual di aplikasi autentikator Anda.',
    'settings.twoFactor.modal.manualDivider':
        'atau masukkan kode secara manual',
    'settings.twoFactor.modal.copyAria': 'Salin kunci manual',
    'settings.twoFactor.recovery.title': 'Kode Pemulihan 2FA',
    'settings.twoFactor.recovery.description':
        'Kode pemulihan memungkinkan Anda memulihkan akses jika perangkat 2FA hilang. Simpan di pengelola kata sandi yang aman.',
    'settings.twoFactor.recovery.view': 'Lihat Kode Pemulihan',
    'settings.twoFactor.recovery.hide': 'Sembunyikan Kode Pemulihan',
    'settings.twoFactor.recovery.regenerate': 'Buat Ulang Kode',
    'settings.twoFactor.recovery.hint':
        'Setiap kode pemulihan hanya dapat digunakan satu kali. Klik Buat Ulang Kode jika Anda membutuhkan daftar baru.',
    'settings.twoFactor.recovery.listAria': 'Daftar kode pemulihan',
    'settings.twoFactor.recovery.loadingAria': 'Memuat kode pemulihan',

    // Settings: Passkeys
    'settings.passkeys.heading': 'Passkey',
    'settings.passkeys.description':
        'Masuk lebih cepat tanpa kata sandi menggunakan biometrik atau kunci keamanan perangkat.',
    'settings.passkeys.emptyTitle': 'Belum ada passkey terdaftar',
    'settings.passkeys.emptyDesc':
        'Tambahkan passkey untuk masuk dengan autentikasi perangkat yang aman.',
    'settings.passkeys.unsupported': 'Passkey tidak didukung di browser ini.',
    'settings.passkeys.addButton': 'Tambah passkey',
    'settings.passkeys.nameLabel': 'Nama passkey',
    'settings.passkeys.namePlaceholder': 'contoh: Laptop Kantor, iPhone',
    'settings.passkeys.nameHelp':
        'Nama ini membantu Anda mengenali passkey di kemudian hari.',
    'settings.passkeys.registerButton': 'Daftarkan passkey',
    'settings.passkeys.registering': 'Mendaftarkan...',
    'settings.passkeys.added': 'Ditambahkan :date',
    'settings.passkeys.lastUsed': 'Terakhir digunakan :date',
    'settings.passkeys.removeSrOnly': 'Hapus passkey',
    'settings.passkeys.removeTitle': 'Hapus passkey',
    'settings.passkeys.removeDesc':
        'Apakah Anda yakin ingin menghapus passkey ":name"? Anda tidak lagi dapat menggunakannya untuk masuk.',
    'settings.passkeys.removeConfirm': 'Hapus passkey',
    'settings.passkeys.removing': 'Menghapus...',

    // Settings: Appearance
    'settings.appearance.headTitle': 'Pengaturan tampilan',
    'settings.appearance.heading': 'Pengaturan tampilan',
    'settings.appearance.description':
        'Sesuaikan mode tema terang, gelap, atau mengikuti sistem untuk Admin Panel Nusavera.',
    'settings.appearance.light': 'Terang',
    'settings.appearance.dark': 'Gelap',
    'settings.appearance.system': 'Sistem',
    'settings.appearance.note':
        'Preferensi tema hanya berlaku pada Admin Panel dan halaman autentikasi. Tampilan Website Publik tetap menggunakan tema gelap resminya.',
} as const;

export type AdminTranslationKey = keyof typeof id;

const en: Record<AdminTranslationKey, string> = {
    // Common & Chrome
    'common.brand': 'Nusavera CMS',
    'common.cmsBadge': 'CMS',
    'common.dashboardTooltip': 'Nusavera CMS Dashboard',
    'common.toggleSidebar': 'Toggle navigation sidebar',
    'common.switchToLight': 'Switch to light mode',
    'common.switchToDark': 'Switch to dark mode',
    'common.language': 'Language',
    'common.selectLanguage': 'Select admin interface language',
    'common.backToWebsite': 'View Public Website',
    'common.notConnected': 'Not connected',
    'common.backendPending': 'Backend pending',
    'common.fixedV1': 'Fixed v1',
    'common.verified': 'Verified',
    'common.unverified': 'Unverified',
    'common.active': 'Active',
    'common.inactive': 'Inactive',
    'common.enabled': 'Enabled',
    'common.disabled': 'Disabled',
    'common.saved': 'Saved',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.continue': 'Continue',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.save': 'Save',
    'common.manage': 'Manage',
    'common.open': 'Open',
    'common.or': 'or',
    'common.you': 'You',
    'common.readOnly': 'Read-only',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.loadingContent': 'Loading admin page content...',
    'common.somethingWentWrong': 'Something went wrong.',

    // Navigation
    'nav.group.workspace': 'Workspace',
    'nav.group.management': 'Management',
    'nav.group.system': 'System',
    'nav.dashboard': 'Dashboard',
    'nav.pages': 'Pages',
    'nav.media': 'Media Library',
    'nav.inquiries': 'Contact Inquiries',
    'nav.preview': 'Preview Website',
    'nav.activity': 'Activity',
    'nav.users': 'Users',
    'nav.seo': 'SEO',
    'nav.settings': 'Global Settings',
    'nav.viewPublicWebsite': 'View Public Website',
    'nav.accountSettings': 'Account Settings',
    'nav.profile': 'Profile',
    'nav.security': 'Security',
    'nav.appearance': 'Appearance',
    'nav.logout': 'Log out',

    // Fixed Pages Metadata
    'fixedPages.home.title': 'Home',
    'fixedPages.home.summary':
        'Hero carousel, services, work process, tech stack, portfolio & flagship products, advantages, and call to action.',
    'fixedPages.about.title': 'About',
    'fixedPages.about.summary':
        'About hero, studio introduction, vision & mission, and company values.',
    'fixedPages.contact.title': 'Contact',
    'fixedPages.contact.summary':
        'Core contact details, interactive Leaflet map, and inquiry submission card.',

    // Table Shell Defaults
    'table.searchDefault': 'Search records...',
    'table.sortDefault': 'Sort: default',
    'table.sortNewest': 'Sort: newest',
    'table.filtersReady': 'Filters ready for backend integration',
    'table.paginationEmpty': '0 of 0',
    'table.paginationRange': '1–:count of :count',
    'table.previousPage': 'Previous page',
    'table.nextPage': 'Next page',
    'table.selectAllRows': 'Select all rows',
    'table.emptyTitleDefault': 'No data connected yet',
    'table.emptyDescDefault':
        'Records will appear here once backend integration is completed.',

    // Dashboard
    'dashboard.welcome': 'Welcome back, :name!',
    'dashboard.subtitle':
        "Manage Nusavera Teknologi's company profile pages, media assets, global settings, and incoming inquiries from one workspace.",
    'dashboard.adminCountSingle': ':count Admin Account',
    'dashboard.adminCountPlural': ':count Admin Accounts',
    'dashboard.stat.pages.label': 'Website Pages',
    'dashboard.stat.pages.caption':
        'Home, About, and Contact public routes are active and structured.',
    'dashboard.stat.pages.hrefLabel': 'Manage website pages',
    'dashboard.stat.draft.label': 'Unpublished Drafts',
    'dashboard.stat.draft.caption':
        ':published of 3 fixed pages currently have a published snapshot.',
    'dashboard.stat.draft.badgeDirty': 'Pending Publish',
    'dashboard.stat.draft.badgeSynced': 'All Synced',
    'dashboard.stat.draft.hrefLabel': 'Open preview workspace',
    'dashboard.stat.inquiries.label': 'New Inquiries',
    'dashboard.stat.inquiries.caption':
        'Out of :total total contact inquiries stored in the database.',
    'dashboard.stat.inquiries.badgeUnread': 'Needs Review',
    'dashboard.stat.inquiries.badgeClear': 'All Caught Up',
    'dashboard.stat.inquiries.hrefLabel': 'Open contact inquiries',
    'dashboard.stat.media.label': 'Media Assets',
    'dashboard.stat.media.caption':
        'Centralized private media library will connect in NSV-04.',
    'dashboard.stat.media.hrefLabel': 'Open media library',
    'dashboard.overview.title': 'Website Overview',
    'dashboard.overview.badge': '3 Fixed Pages',
    'dashboard.overview.description':
        'All three public routes are served directly from published CMS database snapshots.',
    'dashboard.overview.goToPages': 'Go to Pages module',
    'dashboard.overview.essentialSection': 'Essential section:',
    'dashboard.overview.viewPublicPage': 'View public :page page',
    'dashboard.inquiries.title': 'Recent Inquiries',
    'dashboard.inquiries.badge': ':count New',
    'dashboard.inquiries.badgeSynced': 'Connected · Inbox',
    'dashboard.inquiries.description':
        'Incoming messages submitted through the public Contact page appear here.',
    'dashboard.inquiries.viewModule': 'View Contact Inquiries module',
    'dashboard.inquiries.emptyTitle': 'No contact inquiries yet',
    'dashboard.inquiries.emptyDescPrefix':
        'Visitor messages from the public Contact page will appear in ',
    'dashboard.inquiries.emptyDescSuffix':
        ' so you can review and mark them Read, Contacted, or Archived.',
    'dashboard.inquiries.inspectShell': 'Open Inquiries Inbox',
    'dashboard.quickActions.title': 'Quick Actions',
    'dashboard.quickActions.description':
        'Direct shortcuts to core CMS workspace areas and the live site.',
    'dashboard.quickActions.managePages.title': 'Manage Pages',
    'dashboard.quickActions.managePages.desc':
        'Review fixed Home, About, and Contact shells',
    'dashboard.quickActions.media.title': 'Media Library',
    'dashboard.quickActions.media.desc': 'Centralized private media workspace',
    'dashboard.quickActions.publicSite.title': 'View Public Website',
    'dashboard.quickActions.publicSite.desc':
        'Open live public company profile in a new tab',
    'dashboard.quickActions.settings.title': 'Global Settings',
    'dashboard.quickActions.settings.desc':
        'Branding, contact, map, and social configuration',

    // Admin Pages: Pages Management
    'admin.pages.title': 'Pages',
    'admin.pages.description':
        'Manage the three fixed public company profile pages (Home, About, and Contact) backed by CMS database snapshots.',
    'admin.pages.badge': '3 Fixed Pages · DB Connected',
    'admin.pages.scopeTitle': 'Fixed CMS v1 Page Scope',
    'admin.pages.scopeDesc':
        'Nusavera CMS v1 manages only three fixed pages (home, about, contact). Creating or deleting page documents is disabled, while Global Settings (site_settings) is managed separately.',
    'admin.pages.pageCardTitle': ':page Page',
    'admin.pages.viewLive': 'View Live',
    'admin.pages.documentKey': 'Document key:',
    'admin.pages.status.published': 'Published',
    'admin.pages.status.unpublished': 'Not Published',
    'admin.pages.status.missingDoc': 'Missing Document',
    'admin.pages.sync.dirty': 'Unpublished Draft Changes',
    'admin.pages.sync.synced': 'Synced with Published',
    'admin.pages.sync.noDraft': 'Draft Unavailable',
    'admin.pages.meta.essential': 'Essential Section',
    'admin.pages.meta.sections': 'Sections',
    'admin.pages.meta.sectionsCount': ':total sections (:visible visible)',
    'admin.pages.meta.draftUpdated': 'Last Draft Update',
    'admin.pages.meta.publishedAt': 'Last Published',
    'admin.pages.meta.updatedBy': 'by :name',
    'admin.pages.meta.notPublishedYet': 'Not published yet',
    'admin.pages.meta.notAvailable': 'Not available',
    'admin.pages.action.edit': 'Edit Page',
    'admin.pages.action.inspect': 'Inspect Page',
    'admin.pages.action.preview': 'Preview Draft',

    // Admin Pages: Page Editor Foundation (NSV-04C1)
    'admin.pageEditor.headTitle': ':page Editor',
    'admin.pageEditor.backToPages': 'Back to Pages',
    'admin.pageEditor.viewLive': 'View Live Page',
    'admin.pageEditor.foundationTitle':
        'Page Editor Foundation (Read-Only Inspection · NSV-04C1)',
    'admin.pageEditor.foundationDesc':
        'This editor reads the actual draft snapshot and publication metadata from the database without writing changes. Section editing forms, section reordering/visibility toggles, draft saves, preview, and publish actions arrive in NSV-04C2–NSV-04D.',
    'admin.pageEditor.snapshotDraftTitle': 'Draft Snapshot',
    'admin.pageEditor.snapshotPublishedTitle': 'Published Snapshot',
    'admin.pageEditor.snapshotStateDraft': 'Active Draft',
    'admin.pageEditor.snapshotStateMissing': 'Unavailable',
    'admin.pageEditor.updatedAt': 'Updated:',
    'admin.pageEditor.updatedBy': 'By:',
    'admin.pageEditor.systemAuthor': 'Seeder / System',
    'admin.pageEditor.publishedAt': 'Published:',
    'admin.pageEditor.sectionsSummary': ':total sections · :visible visible',
    'admin.pageEditor.pageMetaTitle': 'Page Metadata & SEO',
    'admin.pageEditor.seoTitle': 'SEO Meta Title',
    'admin.pageEditor.seoDescription': 'SEO Meta Description',
    'admin.pageEditor.pageSubtitle': 'Right Rail Label (page_subtitle)',
    'admin.pageEditor.sectionsPanelTitle': 'Draft Section Order',
    'admin.pageEditor.sectionsPanelDesc':
        'Reorder, toggle visibility, add, duplicate, or select a section to edit.',
    'admin.pageEditor.sectionsCount': ':count sections',
    'admin.pageEditor.sectionOrder': 'Section :index',
    'admin.pageEditor.essentialBadge': 'Essential',
    'admin.pageEditor.visibleBadge': 'Visible',
    'admin.pageEditor.hiddenBadge': 'Hidden',
    'admin.pageEditor.inspectorTitle': 'Selected Section Details',
    'admin.pageEditor.inspectorReadOnlyBadge': 'Read-Only Inspection',
    'admin.pageEditor.inspectorFooterNote':
        'This panel is structured to host interactive section editing forms in NSV-04C2.',
    'admin.pageEditor.essentialProtectionNote':
        'This is the protected essential section for :page. Essential sections cannot be deleted, duplicated, moved, or hidden.',
    'admin.pageEditor.field.sectionId': 'Section ID (UUID)',
    'admin.pageEditor.field.sectionType': 'Section Type',
    'admin.pageEditor.field.layoutVariant': 'Layout Variant',
    'admin.pageEditor.field.visibility': 'Visibility',
    'admin.pageEditor.field.configuration': 'Configuration & Core Copy',
    'admin.pageEditor.field.repeatableItems': 'Repeatable Items (:count)',
    'admin.pageEditor.field.photos': 'Supporting Photos (:count)',
    'admin.pageEditor.field.slides': 'Hero Slides (:count)',
    'admin.pageEditor.field.missionItems': 'Mission Items (:count)',
    'admin.pageEditor.field.mediaRef': 'Media Reference',
    'admin.pageEditor.field.mediaMissing': 'Media #:id (not found)',
    'admin.pageEditor.field.emptyItems':
        'No repeatable items are stored in this section yet.',
    'admin.pageEditor.field.richTextPreview': 'Formatted Text Preview',
    'admin.pageEditor.field.primaryCta': 'Primary CTA',
    'admin.pageEditor.field.secondaryCta': 'Secondary CTA',
    'admin.pageEditor.field.cta': 'CTA Button',
    'admin.pageEditor.field.rawDataFallback': 'Section Data Structure',
    'admin.pageEditor.prop.title': 'Title',
    'admin.pageEditor.prop.titleHighlight': 'Title Highlight',
    'admin.pageEditor.prop.subtitle': 'Subtitle',
    'admin.pageEditor.prop.description': 'Description',
    'admin.pageEditor.prop.subheading': 'Subheading',
    'admin.pageEditor.prop.heading': 'Heading',
    'admin.pageEditor.prop.eyebrow': 'Eyebrow',
    'admin.pageEditor.prop.autoplayMs': 'Autoplay Interval',
    'admin.pageEditor.prop.showCodePanel': 'Show Code Panel',
    'admin.pageEditor.prop.locationBadge': 'Location Badge',
    'admin.pageEditor.prop.coordinates': 'Coordinates',
    'admin.pageEditor.prop.exploreLink': 'Explore Link',
    'admin.pageEditor.prop.sectionTitle': 'Section Title',
    'admin.pageEditor.prop.sectionDescription': 'Section Description',
    'admin.pageEditor.prop.introHeading': 'Intro Heading',
    'admin.pageEditor.prop.introHighlight': 'Intro Highlight',
    'admin.pageEditor.prop.visionTitle': 'Vision Title',
    'admin.pageEditor.prop.visionIcon': 'Vision Icon',
    'admin.pageEditor.prop.visionText': 'Vision Text',
    'admin.pageEditor.prop.missionTitle': 'Mission Title',
    'admin.pageEditor.prop.missionIcon': 'Mission Icon',
    'admin.pageEditor.prop.frontTitle': 'Front Card Title',
    'admin.pageEditor.prop.focusLabel': 'Focus Label',
    'admin.pageEditor.prop.focusText': 'Focus Text',
    'admin.pageEditor.prop.openFormLabel': 'Open Form Label',
    'admin.pageEditor.prop.formTitle': 'Form Title',
    'admin.pageEditor.prop.submitLabel': 'Submit Button Label',
    'admin.pageEditor.prop.formNote': 'Form Note',
    'admin.pageEditor.prop.showMap': 'Show Leaflet Map',
    'admin.pageEditor.prop.icon': 'Icon',
    'admin.pageEditor.prop.category': 'Category',
    'admin.pageEditor.prop.url': 'URL',
    'admin.pageEditor.prop.altText': 'Alt Text',
    'admin.pageEditor.emptyDocTitle': 'Page Document Not Found',
    'admin.pageEditor.emptyDocDesc':
        'No content_documents row exists for ":key" yet. Seed the CMS content or verify database integrity before opening the editor.',
    'admin.pageEditor.emptyDraftTitle': 'Draft Snapshot Unavailable',
    'admin.pageEditor.emptyDraftDesc':
        'The ":key" document exists, but no draft snapshot is currently stored. Opening the editor performs no automatic writes.',
    'admin.pageEditor.emptySectionsTitle': 'No Sections in Draft',
    'admin.pageEditor.emptySectionsDesc':
        'The draft sections array is currently empty. Add a new section from the left panel to begin structuring page content.',
    'admin.pageEditor.noSelectionTitle': 'Select a Section on the Left',
    'admin.pageEditor.noSelectionDesc':
        'Choose any section from the ordered list to inspect its structure and draft content.',
    'admin.pageEditor.sectionType.hero_carousel': 'Hero Carousel',
    'admin.pageEditor.sectionType.services': 'Services',
    'admin.pageEditor.sectionType.work_process': 'Work Process',
    'admin.pageEditor.sectionType.clients': 'Clients',
    'admin.pageEditor.sectionType.tech_stack': 'Tech Stack',
    'admin.pageEditor.sectionType.portfolio_products': 'Portfolio & Products',
    'admin.pageEditor.sectionType.advantages': 'Advantages',
    'admin.pageEditor.sectionType.cta': 'Call to Action',
    'admin.pageEditor.sectionType.about_hero': 'About Hero',
    'admin.pageEditor.sectionType.studio_intro': 'Studio Introduction',
    'admin.pageEditor.sectionType.vision_mission': 'Vision & Mission',
    'admin.pageEditor.sectionType.company_values': 'Company Values',
    'admin.pageEditor.sectionType.contact': 'Contact & Map',
    'admin.pageEditor.sectionType.text_image': 'Text & Image Block',
    'admin.pageEditor.layout.legacy_split': 'Legacy Split with Code Panel',
    'admin.pageEditor.layout.centered_banner': 'Centered Banner',
    'admin.pageEditor.layout.grid_3': '3-Column Grid',
    'admin.pageEditor.layout.grid_2': '2-Column Grid',
    'admin.pageEditor.layout.horizontal_steps': 'Horizontal Steps',
    'admin.pageEditor.layout.chip_wrap': 'Centered Chip Wrap',
    'admin.pageEditor.layout.grid_compact': 'Compact Grid',
    'admin.pageEditor.layout.two_col_cards': '2-Column Cards',
    'admin.pageEditor.layout.three_col_cards': '3-Column Cards',
    'admin.pageEditor.layout.logo_grid_4': '4-Column Logo Grid',
    'admin.pageEditor.layout.logo_grid_3': '3-Column Logo Grid',
    'admin.pageEditor.layout.banner_left': 'Left-Aligned Banner',
    'admin.pageEditor.layout.banner_centered': 'Centered Banner',
    'admin.pageEditor.layout.fixed_right_split': 'Fixed Right Split',
    'admin.pageEditor.layout.top_banner': 'Top Full Banner',
    'admin.pageEditor.layout.image_left_text_right': 'Image Left · Text Right',
    'admin.pageEditor.layout.text_left_image_right': 'Text Left · Image Right',
    'admin.pageEditor.layout.two_col_equal': '2 Equal Columns',
    'admin.pageEditor.layout.stacked': 'Stacked Cards',
    'admin.pageEditor.layout.list_left_photos_right':
        'List Left · Photos Right',
    'admin.pageEditor.layout.list_only': 'List Only',
    'admin.pageEditor.layout.flip_card_with_map': '3D Flip Card + Map',
    'admin.pageEditor.layout.split_card_and_map': 'Split Card & Map',
    'admin.pageEditor.layout.image_left': 'Image Left',
    'admin.pageEditor.layout.image_right': 'Image Right',
    'admin.pageEditor.layout.text_only': 'Text Only',
    'admin.pageEditor.localStatus.dirty': 'Unsaved Local Changes',
    'admin.pageEditor.localStatus.clean': 'Synced with Draft',
    'admin.pageEditor.saveDraft': 'Save Draft',
    'admin.pageEditor.savingDraft': 'Saving...',
    'admin.pageEditor.previewDraft': 'Preview',
    'admin.pageEditor.previewUnsavedNotice':
        'Unsaved local changes: Preview only displays the last saved draft in the database, and Publish requires saving your draft first.',
    'admin.pageEditor.publish': 'Publish',
    'admin.pageEditor.publishing': 'Publishing...',
    'admin.pageEditor.discardDraft': 'Discard Draft',
    'admin.pageEditor.discardingDraft': 'Discarding...',
    'admin.pageEditor.publishDialog.title': 'Publish :page Draft?',
    'admin.pageEditor.publishDialog.desc':
        'The last saved draft snapshot for :page will be validated and copied into the published snapshot (updating published timestamp, author, and published media references).',
    'admin.pageEditor.publishDialog.unsavedWarning':
        'You still have unsaved local edits. Save Draft first before publishing so your latest changes are included.',
    'admin.pageEditor.publishDialog.publicIsolationNote':
        'Publish note: This updates the published snapshot in the database and unlocks public serving for referenced media so the changes go live immediately on the public website.',
    'admin.pageEditor.publishDialog.alreadySyncedNote':
        'The saved draft already matches the latest published snapshot. Re-publishing will remain a safe no-op without modifying timestamps unnecessarily.',
    'admin.pageEditor.publishDialog.confirm': 'Yes, Publish Draft',
    'admin.pageEditor.discardDialog.title': 'Discard :page Draft Changes?',
    'admin.pageEditor.discardDialog.desc':
        'The persisted draft snapshot for :page will be overwritten with the last published snapshot and draft media references will be re-synchronized. The published snapshot and physical media files will not be deleted.',
    'admin.pageEditor.discardDialog.unsavedWarning':
        'Warning: You also have unsaved local edits in this editor. Those unsaved local edits will be lost if you confirm Discard Draft.',
    'admin.pageEditor.discardDialog.confirm': 'Yes, Revert to Published',
    'admin.pageEditor.serverErrorTitle': 'Server Validation Requires Attention',
    'admin.pageEditor.serverErrorDesc':
        'Review the highlighted fields before saving the page draft again.',
    'admin.pageEditor.conflict.title': 'Draft Updated in Another Session',
    'admin.pageEditor.conflict.desc':
        'The server draft snapshot is newer than the version loaded in this editor. Reload the latest draft to avoid overwriting changes from another session.',
    'admin.pageEditor.conflict.reloadButton': 'Reload Latest Draft',
    'admin.pageEditor.conflict.dismiss': 'Dismiss',
    'admin.pageEditor.reloadDialog.title': 'Reload Latest Draft?',
    'admin.pageEditor.reloadDialog.desc':
        'You still have unsaved local edits on :page. Reloading the latest draft from the database will discard those local edits.',
    'admin.pageEditor.reloadDialog.confirm': 'Yes, Reload Latest Draft',
    'admin.pageEditor.resetLocal': 'Reset Local Changes',
    'admin.pageEditor.resetDialog.title': 'Reset Local Changes?',
    'admin.pageEditor.resetDialog.desc':
        'All unsaved local edits on :page will be discarded and reverted to the initial draft snapshot loaded from the database.',
    'admin.pageEditor.resetDialog.confirm': 'Yes, Reset to Loaded Draft',
    'admin.pageEditor.leaveDialog.title': 'Unsaved Local Changes',
    'admin.pageEditor.leaveDialog.desc':
        'You have local edits in the :page editor that have not been saved to the database. Leaving now will discard these local edits.',
    'admin.pageEditor.leaveDialog.stay': 'Stay on Editor',
    'admin.pageEditor.leaveDialog.leave': 'Discard Changes & Leave',
    'admin.pageEditor.addSection': 'Add Section',
    'admin.pageEditor.addSectionDialog.title': 'Add New Section',
    'admin.pageEditor.addSectionDialog.desc':
        'Choose a section type permitted for the :page page under CMS v1 schema rules.',
    'admin.pageEditor.addSectionDialog.defaultLayout':
        'Default layout: :layout',
    'admin.pageEditor.deleteSectionDialog.title': 'Delete Section?',
    'admin.pageEditor.deleteSectionDialog.desc':
        'The ":name" section and all of its nested items will be removed from this local page draft.',
    'admin.pageEditor.deleteSectionDialog.confirm': 'Yes, Delete Section',
    'admin.pageEditor.action.moveUp': 'Move up',
    'admin.pageEditor.action.moveDown': 'Move down',
    'admin.pageEditor.action.duplicate': 'Duplicate',
    'admin.pageEditor.action.delete': 'Delete',
    'admin.pageEditor.action.toggleVisible': 'Toggle visibility',
    'admin.pageEditor.action.addItem': 'Add Item',
    'admin.pageEditor.action.addSlide': 'Add Slide',
    'admin.pageEditor.action.addMission': 'Add Mission Item',
    'admin.pageEditor.action.addPhoto': 'Add Photo',
    'admin.pageEditor.action.chooseMedia': 'Choose Media',
    'admin.pageEditor.action.replaceMedia': 'Replace Media',
    'admin.pageEditor.action.clearMedia': 'Clear Media',
    'admin.pageEditor.form.modeBadge': 'Draft Edit',
    'admin.pageEditor.form.optionalBadge': 'Optional',
    'admin.pageEditor.form.noMediaSelected': 'No media selected',
    'admin.pageEditor.form.mediaPickerHint':
        'Choose a validated asset from the Media Library.',
    'admin.pageEditor.form.enableCta': 'Enable CTA button',
    'admin.pageEditor.form.ctaLabel': 'Button Label',
    'admin.pageEditor.form.ctaUrl': 'Target URL',
    'admin.pageEditor.form.safeUrlHint':
        'Use a /... path, #anchor, https://, http://, mailto:, or tel: URL.',
    'admin.pageEditor.form.richTextBlockHint':
        'Allowed tags: <p>, <br>, <strong>, <em>, <ul>, <ol>, <li>, <a href="...">. Unsafe markup is stripped automatically.',
    'admin.pageEditor.form.richTextInlineHint':
        'Only inline <strong> and <em> formatting is permitted.',
    'admin.pageEditor.form.richTextClean': 'Sanitize Markup',
    'admin.pageEditor.form.richTextSource': 'Restricted HTML',
    'admin.pageEditor.form.richTextRendered': 'Safe Preview',
    'admin.pageEditor.form.heroExtrasTitle': 'Optional Hero Rail & Coordinates',
    'admin.pageEditor.form.aboutHeroTitleHint':
        'Use a line break (Enter) to split the hero title across lines.',
    'admin.pageEditor.form.contactGlobalNote':
        'Studio email, address, map coordinates, and map marker are managed centrally in Global Settings (site_settings).',
    'admin.pageEditor.form.textOnlyMediaNote':
        '"Text Only" layout hides the image on the public page.',
    'admin.pageEditor.form.clientsEmptyVisibleHint':
        'Clients section is visible but has no client logo items. Add at least 1 client item or hide this section.',
    'admin.pageEditor.form.itemActive': 'Active on Public',
    'admin.pageEditor.form.itemIndex': 'Item #:index',
    'admin.pageEditor.form.slideIndex': 'Slide #:index',
    'admin.pageEditor.form.photoIndex': 'Photo #:index',
    'admin.pageEditor.form.missionIndex': 'Mission #:index',
    'admin.pageEditor.form.limitLabel': 'Max :max items',
    'admin.pageEditor.form.validationSummary':
        ':count validation issue(s) to review',
    'admin.pageEditor.form.validationClean': 'Matches schema rules',
    'admin.pageEditor.validation.required': 'This field is required.',
    'admin.pageEditor.validation.maxLength':
        'Exceeds maximum length of :max characters.',
    'admin.pageEditor.validation.range': 'Value must be between :min and :max.',
    'admin.pageEditor.validation.invalidUrl':
        'URL must use a /, #anchor, https://, http://, mailto:, or tel: target.',
    'admin.pageEditor.validation.mediaRequired':
        'Select a media asset from the Media Library.',
    'admin.pageEditor.validation.minItems': 'At least :min item is required.',
    'admin.pageEditor.validation.activeSlideRequired':
        'At least 1 hero slide must remain active.',
    'admin.pageEditor.validation.clientsVisibleEmpty':
        'Add at least 1 client item while Clients section is visible.',
    'admin.pageEditor.prop.label': 'Label',
    'admin.pageEditor.prop.name': 'Name',
    'admin.pageEditor.prop.bodyHtml': 'Formatted Body (body_html)',
    'admin.pageEditor.prop.textHtml': 'Mission Statement (text_html)',
    'admin.pageEditor.prop.buttonLabel': 'Button Label',
    'admin.pageEditor.prop.buttonUrl': 'Button URL',
    'admin.pageEditor.prop.locationBadgeLabel': 'Location Badge Label',
    'admin.pageEditor.prop.locationBadgeUrl': 'Location Badge URL',
    'admin.pageEditor.prop.coordinateLat': 'Latitude Coordinate',
    'admin.pageEditor.prop.coordinateLng': 'Longitude Coordinate',
    'admin.pageEditor.prop.exploreLabel': 'Explore Link Label',
    'admin.pageEditor.prop.exploreUrl': 'Explore Link URL',

    // Admin Pages: Media
    'admin.media.title': 'Media Library',
    'admin.media.description':
        'Manage centralized images and brand assets on private storage with automatic snapshot reference protection.',
    'admin.media.badge': 'Active · Private Storage',
    'admin.media.uploadAction': 'Upload Media',
    'admin.media.pickerAction': 'Media Picker',
    'admin.media.policyTitle': 'Private Media Protection & Immutability Policy',
    'admin.media.policyPrefix':
        'All assets are stored on the private disk and served through access-checked ',
    'admin.media.policySuffix':
        '. Public visitors can only access media referenced by published snapshots. Replace an image by uploading a new media asset.',
    'admin.media.stats.total': 'Total Media Assets',
    'admin.media.stats.totalCaption':
        'All image assets stored in the private library',
    'admin.media.stats.used': 'In Use',
    'admin.media.stats.usedCaption':
        'Protected from deletion by snapshot references',
    'admin.media.stats.unused': 'Unused',
    'admin.media.stats.unusedCaption': 'Safe to delete when no longer needed',
    'admin.media.stats.published': 'Published Publicly',
    'admin.media.stats.publishedCaption':
        'Referenced by active published snapshots',
    'admin.media.searchPlaceholder': 'Search media by filename or alt text...',
    'admin.media.searchSubmit': 'Search',
    'admin.media.searchClear': 'Clear search',
    'admin.media.searchFormLabel': 'Media search',
    'admin.media.filter.allTypes': 'All Formats',
    'admin.media.filter.typeLabel': 'File format',
    'admin.media.filter.usageLabel': 'Usage status',
    'admin.media.filter.allUsage': 'All Statuses',
    'admin.media.filter.used': 'In Use',
    'admin.media.filter.unused': 'Unused',
    'admin.media.filter.published': 'Published',
    'admin.media.filter.draftOnly': 'Draft Only',
    'admin.media.filter.reset': 'Reset Filters',
    'admin.media.countSummary': 'Showing :from–:to of :total media assets',
    'admin.media.countZero': '0 media assets',
    'admin.media.status.published': 'Published',
    'admin.media.status.draftOnly': 'Draft Only',
    'admin.media.status.unused': 'Unused',
    'admin.media.usageCount': ':count references',
    'admin.media.noUsage': 'Not referenced yet',
    'admin.media.card.preview': 'Preview & Edit',
    'admin.media.card.delete': 'Delete',
    'admin.media.card.deleteBlockedHint':
        'Cannot be deleted while referenced by a snapshot',
    'admin.media.emptyTitle': 'No media assets yet',
    'admin.media.emptyDesc':
        'Upload validated PNG, JPEG, WebP, or SVG images to start building your CMS media library.',
    'admin.media.emptyFilteredTitle': 'No matching media found',
    'admin.media.emptyFilteredDesc':
        'Adjust your search term, format filter, or usage filter to view other assets.',
    'admin.media.pagination.prev': 'Previous',
    'admin.media.pagination.next': 'Next',
    'admin.media.pagination.pageOf': 'Page :current of :last',
    'admin.media.upload.title': 'Upload New Media',
    'admin.media.upload.description':
        'Upload an image file to private storage. Supported formats: PNG, JPEG, WebP, and validated SVG (max :maxMb MB).',
    'admin.media.upload.dropzoneTitle':
        'Choose an image file or drag and drop here',
    'admin.media.upload.dropzoneHint': 'PNG, JPEG, WebP, SVG · Max :maxMb MB',
    'admin.media.upload.changeFile': 'Change File',
    'admin.media.upload.altLabel': 'Alt Text (Required)',
    'admin.media.upload.altPlaceholder':
        'Example: Nusavera Teknologi logo or studio team photo',
    'admin.media.upload.altHint':
        'Used for accessibility and as the default library alt text.',
    'admin.media.upload.uploading': 'Uploading...',
    'admin.media.upload.submit': 'Upload Media',
    'admin.media.upload.cancel': 'Cancel',
    'admin.media.preview.title': 'Media Preview & Metadata',
    'admin.media.preview.description':
        'Inspect the asset preview, snapshot references, and update default alt text without replacing the physical file.',
    'admin.media.preview.mediaId': 'Media ID',
    'admin.media.preview.fileName': 'File Name',
    'admin.media.preview.fileType': 'MIME Type',
    'admin.media.preview.fileSize': 'Size',
    'admin.media.preview.uploadedAt': 'Uploaded',
    'admin.media.preview.usageTitle': 'Snapshot References',
    'admin.media.preview.immutableNote':
        'Media files are immutable. To replace an image on a page, upload a new asset and select it in the editor.',
    'admin.media.preview.altLabel': 'Default Alt Text',
    'admin.media.preview.saveAlt': 'Save Alt Text',
    'admin.media.preview.savingAlt': 'Saving...',
    'admin.media.preview.deleteInUseNote':
        'This media cannot be deleted while referenced by any draft or published snapshot.',
    'admin.media.preview.close': 'Close',
    'admin.media.delete.title': 'Delete Media Asset?',
    'admin.media.delete.description':
        'This action permanently deletes the media record from the database and removes the physical file from private storage.',
    'admin.media.delete.inUseBlocked':
        'This media asset is still referenced by active content and cannot be deleted.',
    'admin.media.delete.cancel': 'Cancel',
    'admin.media.delete.confirm': 'Yes, Delete Media',
    'admin.media.delete.deleting': 'Deleting...',
    'admin.media.state.draft': 'Draft',
    'admin.media.state.published': 'Published',
    'admin.media.picker.title': 'Select Media',
    'admin.media.picker.description':
        'Search and pick an image asset from the Media Library for pages or global settings.',
    'admin.media.picker.searchPlaceholder': 'Search by filename or alt text...',
    'admin.media.picker.selectedLabel': 'Selected: :name (ID #:id)',
    'admin.media.picker.noneSelected': 'Select a media asset above',
    'admin.media.picker.cancel': 'Cancel',
    'admin.media.picker.confirm': 'Use Selected Media',
    'admin.media.picker.errorTitle': 'Failed to load media assets',
    'admin.media.picker.retry': 'Try Again',
    'admin.media.picker.selectedToast':
        'Selected media #:id (:name) from Media Picker.',

    // Admin Pages: Inquiries
    'admin.inquiries.title': 'Contact Inquiries',
    'admin.inquiries.description':
        'Review and triage visitor messages submitted through the public Contact page. Inquiries are persisted in the database without SMTP forwarding in CMS v1.',
    'admin.inquiries.badge': 'Active Inbox · :count New',
    'admin.inquiries.badgeAllRead': 'Active Inbox · :total Total',
    'admin.inquiries.strip.new': 'New',
    'admin.inquiries.strip.newCaption': 'Unread submissions',
    'admin.inquiries.strip.read': 'Read',
    'admin.inquiries.strip.readCaption': 'Reviewed by admin',
    'admin.inquiries.strip.contacted': 'Contacted',
    'admin.inquiries.strip.contactedCaption': 'Followed up directly',
    'admin.inquiries.strip.archived': 'Archived',
    'admin.inquiries.strip.archivedCaption': 'Closed threads',
    'admin.inquiries.status.new': 'New',
    'admin.inquiries.status.read': 'Read',
    'admin.inquiries.status.contacted': 'Contacted',
    'admin.inquiries.status.archived': 'Archived',
    'admin.inquiries.filter.all': 'All Statuses',
    'admin.inquiries.filter.label': 'Filter inquiry status',
    'admin.inquiries.filter.reset': 'Reset Filters',
    'admin.inquiries.searchPlaceholder':
        'Search sender name, email, or message...',
    'admin.inquiries.searchSubmit': 'Search',
    'admin.inquiries.searchClear': 'Clear search',
    'admin.inquiries.searchFormLabel': 'Contact inquiry search',
    'admin.inquiries.countSummary': 'Showing :from–:to of :total inquiries',
    'admin.inquiries.countZero': '0 inquiries',
    'admin.inquiries.col.sender': 'Sender',
    'admin.inquiries.col.email': 'Email',
    'admin.inquiries.col.message': 'Message Summary',
    'admin.inquiries.col.status': 'Status',
    'admin.inquiries.col.received': 'Received',
    'admin.inquiries.col.actions': 'Actions',
    'admin.inquiries.action.viewDetail': 'View Details',
    'admin.inquiries.action.copyEmail': 'Copy Email',
    'admin.inquiries.action.markRead': 'Mark as Read',
    'admin.inquiries.action.markContacted': 'Mark as Contacted',
    'admin.inquiries.action.markNew': 'Revert to New',
    'admin.inquiries.action.archive': 'Archive',
    'admin.inquiries.action.restoreRead': 'Restore to Read',
    'admin.inquiries.emptyBadge': 'Empty Inbox',
    'admin.inquiries.emptyTitle': 'No contact inquiries received yet',
    'admin.inquiries.emptyDesc':
        'Messages submitted by visitors on the public Contact page will appear here for review.',
    'admin.inquiries.emptyFilteredTitle': 'No matching inquiries found',
    'admin.inquiries.emptyFilteredDesc':
        'Adjust your search keyword or status filter to view other submissions.',
    'admin.inquiries.pagination.prev': 'Previous',
    'admin.inquiries.pagination.next': 'Next',
    'admin.inquiries.pagination.pageOf': 'Page :current of :last',
    'admin.inquiries.detail.title': 'Inquiry Details',
    'admin.inquiries.detail.description':
        'Visitor submission displayed strictly as plain text without HTML rendering.',
    'admin.inquiries.detail.senderLabel': 'Sender Name',
    'admin.inquiries.detail.emailLabel': 'Email Address',
    'admin.inquiries.detail.receivedLabel': 'Received At',
    'admin.inquiries.detail.updatedLabel': 'Last Updated',
    'admin.inquiries.detail.messageLabel': 'Full Message',
    'admin.inquiries.detail.statusSection': 'Triage Status',
    'admin.inquiries.detail.updating': 'Updating...',
    'admin.inquiries.detail.close': 'Close',
    'admin.inquiries.archiveDialog.title': 'Archive This Inquiry?',
    'admin.inquiries.archiveDialog.desc':
        'The message from :name (:email) will be marked as Archived. The record is preserved and can be restored anytime.',
    'admin.inquiries.archiveDialog.cancel': 'Cancel',
    'admin.inquiries.archiveDialog.confirm': 'Yes, Archive Inquiry',
    'admin.inquiries.toast.copiedEmail': 'Email address copied to clipboard.',
    'admin.inquiries.toast.copyFailed': 'Unable to copy email address.',
    'admin.inquiries.toast.statusUpdated': 'Inquiry status updated.',
    'admin.inquiries.toast.statusFailed': 'Failed to update inquiry status.',
    'admin.inquiries.toast.autoReadFailed':
        'Could not automatically mark new inquiry as read.',

    // Admin Pages: Preview
    'admin.preview.title': 'Preview Website',
    'admin.preview.description':
        'Authenticated private preview for inspecting saved draft content before publishing to the live public website.',
    'admin.preview.badge': 'Private Preview Active',
    'admin.preview.noticeTitle': 'Private Page Draft Preview Is Active',
    'admin.preview.noticePrefix':
        'Private preview renders each saved draft snapshot from ',
    'admin.preview.noticeSuffix':
        ' paired with published Global Settings behind admin authentication (Cache-Control: no-store & noindex). The public website only renders published snapshots.',
    'admin.preview.cardTitle': ':page Draft Preview',
    'admin.preview.pendingNsv04': 'Pending NSV-04',
    'admin.preview.pendingNsv05': 'Pending NSV-05',
    'admin.preview.readyBadge': 'Ready to Preview',
    'admin.preview.editPage': 'Edit Page',
    'admin.preview.cardDescPrefix': 'Combines draft ',
    'admin.preview.cardDescMiddle': ' snapshot with published ',
    'admin.preview.cardDescSuffix': ' behind admin authentication.',
    'admin.preview.openDraftPreview': 'Open Draft Preview',
    'admin.preview.openLivePath': 'Open Live (:path)',
    'admin.preview.settingsTitle': 'Global Settings Preview',
    'admin.preview.settingsDescPrefix':
        'Dedicated private preview pairing draft ',
    'admin.preview.settingsDescSuffix':
        ' (branding, contact, map, social links) with published public page content.',
    'admin.preview.openSettingsPreview': 'Open Settings Preview',
    'admin.preview.documentLabel': 'Document:',

    // Admin Pages: Activity
    'admin.activity.title': 'Activity',
    'admin.activity.description':
        'Reserved workspace for future operational activity tracking. Audit logging is intentionally deferred outside CMS v1 core delivery.',
    'admin.activity.badge': 'Deferred · Future Phase',
    'admin.activity.searchPlaceholder': 'Search activity events...',
    'admin.activity.countLabel': '0 recorded events',
    'admin.activity.filter.publishing': 'Publishing',
    'admin.activity.filter.drafts': 'Draft Saves',
    'admin.activity.filter.settings': 'Settings',
    'admin.activity.col.timestamp': 'Timestamp',
    'admin.activity.col.actor': 'Admin',
    'admin.activity.col.action': 'Event',
    'admin.activity.col.resource': 'Target',
    'admin.activity.col.status': 'Outcome',
    'admin.activity.emptyBadge': 'Not Implemented in CMS v1',
    'admin.activity.emptyTitle':
        'Activity logging is scheduled for future development',
    'admin.activity.emptyDesc':
        'This module shell is reserved in the navigation architecture so future audit trails can be integrated without changing the admin layout.',

    // Admin Pages: Users
    'admin.users.title': 'Users',
    'admin.users.description':
        'Read-only overview of developer-provisioned administrator accounts. Nusavera CMS uses a single admin role with no public registration, multi-role RBAC, or user CRUD.',
    'admin.users.badge': 'Single Admin Role · No User CRUD',
    'admin.users.manageMyAccount': 'Manage My Account',
    'admin.users.policyTitle': 'Developer-Provisioned Access Only',
    'admin.users.policyDesc':
        'New administrator accounts are provisioned via Artisan seeder locally or controlled deployment procedures. Self-service account deletion is disabled; you can update your profile, password, 2FA, and passkeys through Account Settings.',
    'admin.users.searchPlaceholder': 'Search administrator accounts...',
    'admin.users.countSingle': ':count administrator',
    'admin.users.countPlural': ':count administrators',
    'admin.users.filter.role': 'Role: Admin',
    'admin.users.filter.regOff': 'Public Registration: Off',
    'admin.users.col.admin': 'Administrator',
    'admin.users.col.role': 'Access Model',
    'admin.users.col.verified': 'Verification',
    'admin.users.col.created': 'Provisioned',
    'admin.users.col.actions': 'Account',
    'admin.users.roleAdmin': 'Administrator',
    'admin.users.emptyTitle': 'No administrator accounts found',
    'admin.users.emptyDesc':
        'Provision an administrator account via the interactive AdminSeeder.',

    // Admin Pages: SEO
    'admin.seo.title': 'SEO',
    'admin.seo.description':
        'Manage basic per-page search metadata (meta title, meta description, and Open Graph image) for the three fixed public pages. Advanced sitemap and schema automation are deferred.',
    'admin.seo.badge': 'Backend Pending · NSV-04',
    'admin.seo.searchPlaceholder': 'Search page SEO entries...',
    'admin.seo.countLabel': ':count fixed page metadata records',
    'admin.seo.filter.basic': 'Basic Metadata v1',
    'admin.seo.filter.sitemap': 'Sitemap: Deferred',
    'admin.seo.col.page': 'Page',
    'admin.seo.col.metaTitle': 'Meta Title',
    'admin.seo.col.metaDesc': 'Meta Description',
    'admin.seo.col.ogImage': 'OG Image',
    'admin.seo.col.status': 'Status',
    'admin.seo.col.actions': 'Actions',
    'admin.seo.notConnectedYet': 'Not connected yet',
    'admin.seo.mediaSlot': 'Media Library slot',
    'admin.seo.pendingNsv04': 'Pending NSV-04',
    'admin.seo.editMetadata': 'Edit Metadata',
    'admin.seo.selectRow': 'Select :page SEO',

    // Admin Pages: Global Settings
    'admin.settings.title': 'Global Settings',
    'admin.settings.description':
        'Structured configuration for the site_settings CMS document with draft, isolated preview, and atomic publish support. Public navigation routes remain fixed.',
    'admin.settings.badge': 'Backend Pending · NSV-05',
    'admin.settings.saveDraftPending': 'Save Draft (NSV-05)',
    'admin.settings.navPolicyTitle': 'Fixed Public Navigation Policy',
    'admin.settings.navPolicyPrefix': 'Public navigation routes (',
    'admin.settings.navPolicySuffix':
        ') are intentionally fixed in CMS v1 and cannot be created or deleted dynamically.',
    'admin.settings.schemaKey': 'Schema key:',
    'admin.settings.pendingNsv05': 'Pending NSV-05',
    'admin.settings.plannedFields': 'Planned Fields',
    'admin.settings.group.branding.title': 'Branding & Identity',
    'admin.settings.group.branding.desc':
        'Site name, tagline, header logo reference from Media Library, and copyright notice.',
    'admin.settings.group.contact.title': 'Public Contact Information',
    'admin.settings.group.contact.desc':
        'Primary email, phone display label, tel URI, and company address displayed across header, contact card, and footer.',
    'admin.settings.group.map.title': 'Interactive Map Coordinates',
    'admin.settings.group.map.desc':
        'Latitude, longitude, zoom level, and marker popup label rendered on the Contact page Leaflet map.',
    'admin.settings.group.social.title': 'Social Media Links',
    'admin.settings.group.social.desc':
        'Ordered repeatable list of allowlisted social profiles with visibility toggle for the public left rail.',

    // Auth Layout & Shared
    'auth.footerNote': 'Restricted to Nusavera Teknologi administrators.',
    'auth.privateAccessBadge': 'Private Admin Portal',

    // Auth: Login
    'auth.login.headTitle': 'Log in',
    'auth.login.title': 'Sign in to Nusavera CMS',
    'auth.login.description':
        'Enter your administrator credentials to manage the Nusavera company profile.',
    'auth.login.emailLabel': 'Email address',
    'auth.login.emailPlaceholder': 'admin@nusaverateknologi.com',
    'auth.login.passwordLabel': 'Password',
    'auth.login.passwordPlaceholder': 'Enter your password',
    'auth.login.forgotPassword': 'Forgot password?',
    'auth.login.rememberMe': 'Remember me on this device',
    'auth.login.submit': 'Log in',
    'auth.login.noPublicRegistration':
        'Public registration is disabled. Contact the system maintainer if you need access.',

    // Auth: Forgot Password
    'auth.forgotPassword.headTitle': 'Forgot password',
    'auth.forgotPassword.title': 'Reset your password',
    'auth.forgotPassword.description':
        'Enter your administrator email to receive a password reset link.',
    'auth.forgotPassword.emailLabel': 'Email address',
    'auth.forgotPassword.emailPlaceholder': 'admin@nusaverateknologi.com',
    'auth.forgotPassword.submit': 'Email password reset link',
    'auth.forgotPassword.backPrompt': 'Remember your password?',
    'auth.forgotPassword.backToLogin': 'Return to log in',

    // Auth: Reset Password
    'auth.resetPassword.headTitle': 'Reset password',
    'auth.resetPassword.title': 'Set a new password',
    'auth.resetPassword.description':
        'Please enter a strong new password for your administrator account.',
    'auth.resetPassword.emailLabel': 'Email address',
    'auth.resetPassword.passwordLabel': 'New password',
    'auth.resetPassword.passwordPlaceholder': 'Enter new password',
    'auth.resetPassword.confirmPasswordLabel': 'Confirm password',
    'auth.resetPassword.confirmPasswordPlaceholder': 'Repeat new password',
    'auth.resetPassword.submit': 'Reset password',

    // Auth: Verify Email
    'auth.verifyEmail.headTitle': 'Email verification',
    'auth.verifyEmail.title': 'Verify your email',
    'auth.verifyEmail.description':
        'Please verify your email address by clicking the link we just emailed to you.',
    'auth.verifyEmail.sentNotice':
        'A new verification link has been sent to your account email address.',
    'auth.verifyEmail.resendButton': 'Resend verification email',
    'auth.verifyEmail.logout': 'Log out',

    // Auth: Confirm Password
    'auth.confirmPassword.headTitle': 'Confirm password',
    'auth.confirmPassword.title': 'Confirm your password',
    'auth.confirmPassword.description':
        'This is a protected area. Please confirm your password before continuing.',
    'auth.confirmPassword.passwordLabel': 'Password',
    'auth.confirmPassword.passwordPlaceholder': 'Enter your password',
    'auth.confirmPassword.submit': 'Confirm password',

    // Auth: Two-Factor Challenge
    'auth.twoFactor.headTitle': 'Two-Factor Authentication',
    'auth.twoFactor.codeTitle': 'Authentication Code',
    'auth.twoFactor.codeDescription':
        'Enter the 6-digit authentication code provided by your authenticator application.',
    'auth.twoFactor.codeToggle': 'login using a recovery code',
    'auth.twoFactor.recoveryTitle': 'Recovery Code',
    'auth.twoFactor.recoveryDescription':
        'Confirm access to your account by entering one of your emergency recovery codes.',
    'auth.twoFactor.recoveryToggle': 'login using an authentication code',
    'auth.twoFactor.recoveryPlaceholder': 'Enter recovery code',
    'auth.twoFactor.submit': 'Verify & Continue',
    'auth.twoFactor.orPrefix': 'or you can',

    // Auth: Passkey Verify
    'auth.passkey.signInWithPasskey': 'Sign in with a passkey',
    'auth.passkey.authenticating': 'Authenticating...',
    'auth.passkey.orEmail': 'Or continue with email',
    'auth.passkey.confirmLabel': 'Confirm with passkey',
    'auth.passkey.confirming': 'Confirming...',
    'auth.passkey.orPassword': 'Or confirm with password',

    // Settings Layout
    'settings.layout.title': 'Account Settings',
    'settings.layout.description':
        'Manage your administrator profile, authentication security, and interface appearance.',
    'settings.layout.navAria': 'Account settings navigation',

    // Settings: Profile
    'settings.profile.headTitle': 'Profile settings',
    'settings.profile.heading': 'Profile information',
    'settings.profile.description':
        'Update your administrator display name and email address.',
    'settings.profile.nameLabel': 'Full name',
    'settings.profile.namePlaceholder': 'Administrator name',
    'settings.profile.emailLabel': 'Email address',
    'settings.profile.emailPlaceholder': 'admin@nusaverateknologi.com',
    'settings.profile.unverifiedNotice': 'Your email address is unverified.',
    'settings.profile.resendVerification':
        'Click here to resend the verification email.',
    'settings.profile.verificationSent':
        'A new verification link has been sent to your email address.',
    'settings.profile.save': 'Save changes',
    'settings.profile.saved': 'Changes saved',
    'settings.profile.deletionDisabledTitle': 'Account deletion is disabled',
    'settings.profile.deletionDisabledDesc':
        'To protect Nusavera CMS access, self-service administrator account deletion is disabled. Contact the system maintainer for account management.',

    // Settings: Security
    'settings.security.headTitle': 'Security settings',
    'settings.security.passwordHeading': 'Update password',
    'settings.security.passwordDescription':
        'Ensure your administrator account uses a long, random password to stay secure.',
    'settings.security.currentPassword': 'Current password',
    'settings.security.currentPasswordPlaceholder': 'Current password',
    'settings.security.newPassword': 'New password',
    'settings.security.newPasswordPlaceholder': 'New password',
    'settings.security.confirmPassword': 'Confirm password',
    'settings.security.confirmPasswordPlaceholder': 'Confirm new password',
    'settings.security.savePassword': 'Save password',

    // Settings: Two-Factor Authentication
    'settings.twoFactor.heading': 'Two-Factor Authentication',
    'settings.twoFactor.description':
        'Add an extra layer of protection using a TOTP authenticator application.',
    'settings.twoFactor.enabledNotice':
        'With two-factor authentication enabled, you will be prompted for a secure, random PIN from your authenticator app during login.',
    'settings.twoFactor.disabledNotice':
        'Enable two-factor authentication to protect your account with temporary codes from an authenticator app.',
    'settings.twoFactor.enable': 'Enable 2FA',
    'settings.twoFactor.continueSetup': 'Continue Setup',
    'settings.twoFactor.disable': 'Disable 2FA',
    'settings.twoFactor.modal.verifyTitle': 'Verify Authentication Code',
    'settings.twoFactor.modal.verifyDesc':
        'Enter the 6-digit code from your authenticator app.',
    'settings.twoFactor.modal.enabledTitle':
        'Two-Factor Authentication Enabled',
    'settings.twoFactor.modal.enabledDesc':
        'Two-factor authentication is now enabled. Scan the QR code or enter the setup key in your authenticator app.',
    'settings.twoFactor.modal.enableTitle': 'Enable Two-Factor Authentication',
    'settings.twoFactor.modal.enableDesc':
        'To finish enabling two-factor authentication, scan the QR code or enter the setup key in your authenticator app.',
    'settings.twoFactor.modal.manualDivider': 'or, enter the code manually',
    'settings.twoFactor.modal.copyAria': 'Copy setup key',
    'settings.twoFactor.recovery.title': '2FA Recovery Codes',
    'settings.twoFactor.recovery.description':
        'Recovery codes let you regain access if you lose your 2FA device. Store them in a secure password manager.',
    'settings.twoFactor.recovery.view': 'View Recovery Codes',
    'settings.twoFactor.recovery.hide': 'Hide Recovery Codes',
    'settings.twoFactor.recovery.regenerate': 'Regenerate Codes',
    'settings.twoFactor.recovery.hint':
        'Each recovery code can be used once to access your account. Click Regenerate Codes if you need a new set.',
    'settings.twoFactor.recovery.listAria': 'Recovery codes',
    'settings.twoFactor.recovery.loadingAria': 'Loading recovery codes',

    // Settings: Passkeys
    'settings.passkeys.heading': 'Passkeys',
    'settings.passkeys.description':
        'Sign in faster without typing a password using device biometrics or a security key.',
    'settings.passkeys.emptyTitle': 'No passkeys registered',
    'settings.passkeys.emptyDesc':
        'Add a passkey to sign in securely with your device.',
    'settings.passkeys.unsupported':
        'Passkeys are not supported in this browser.',
    'settings.passkeys.addButton': 'Add passkey',
    'settings.passkeys.nameLabel': 'Passkey name',
    'settings.passkeys.namePlaceholder': 'e.g., Work Laptop, iPhone',
    'settings.passkeys.nameHelp':
        'A name helps you identify this passkey later.',
    'settings.passkeys.registerButton': 'Register passkey',
    'settings.passkeys.registering': 'Registering...',
    'settings.passkeys.added': 'Added :date',
    'settings.passkeys.lastUsed': 'Last used :date',
    'settings.passkeys.removeSrOnly': 'Remove passkey',
    'settings.passkeys.removeTitle': 'Remove passkey',
    'settings.passkeys.removeDesc':
        'Are you sure you want to remove the ":name" passkey? You will no longer be able to use it to sign in.',
    'settings.passkeys.removeConfirm': 'Remove passkey',
    'settings.passkeys.removing': 'Removing...',

    // Settings: Appearance
    'settings.appearance.headTitle': 'Appearance settings',
    'settings.appearance.heading': 'Appearance settings',
    'settings.appearance.description':
        'Choose light, dark, or system theme mode for the Nusavera Admin Panel.',
    'settings.appearance.light': 'Light',
    'settings.appearance.dark': 'Dark',
    'settings.appearance.system': 'System',
    'settings.appearance.note':
        'Theme preferences apply only to the Admin Panel and authentication pages. The Public Website preserves its official dark aesthetic.',
};

const dictionaries: Record<AdminLocale, Record<AdminTranslationKey, string>> = {
    id,
    en,
};

export function normalizeAdminLocale(value: unknown): AdminLocale {
    return value === 'en' ? 'en' : 'id';
}

export function translateAdmin(
    locale: AdminLocale,
    key: AdminTranslationKey,
    params?: Record<string, string | number>,
): string {
    const template = dictionaries[locale][key] ?? dictionaries.id[key] ?? key;

    if (!params) {
        return template;
    }

    return template.replace(/:([A-Za-z0-9_]+)/g, (match, paramKey: string) =>
        Object.hasOwn(params, paramKey) ? String(params[paramKey]) : match,
    );
}

export function getFixedPageTranslationKeys(pageKey: string): {
    titleKey: AdminTranslationKey;
    summaryKey: AdminTranslationKey;
} | null {
    switch (pageKey) {
        case 'home':
            return {
                titleKey: 'fixedPages.home.title',
                summaryKey: 'fixedPages.home.summary',
            };
        case 'about':
            return {
                titleKey: 'fixedPages.about.title',
                summaryKey: 'fixedPages.about.summary',
            };
        case 'contact':
            return {
                titleKey: 'fixedPages.contact.title',
                summaryKey: 'fixedPages.contact.summary',
            };
        default:
            return null;
    }
}

export function useAdminI18n() {
    const page = usePage();
    const locale = normalizeAdminLocale(page.props.locale);
    const [isSwitching, setIsSwitching] = useState(false);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.lang = locale;
        }
    }, [locale]);

    const t = useCallback(
        (
            key: AdminTranslationKey,
            params?: Record<string, string | number>,
        ): string => translateAdmin(locale, key, params),
        [locale],
    );

    const setLocale = useCallback(
        (nextLocale: AdminLocale) => {
            if (nextLocale === locale || isSwitching) {
                return;
            }

            setIsSwitching(true);

            router.post(
                updateLocale.url(),
                { locale: nextLocale },
                {
                    only: ['locale'],
                    preserveScroll: true,
                    preserveState: true,
                    onFinish: () => {
                        setIsSwitching(false);
                    },
                },
            );
        },
        [isSwitching, locale],
    );

    return {
        locale,
        dateLocale: locale === 'en' ? 'en-US' : 'id-ID',
        t,
        setLocale,
        isSwitching,
    };
}
