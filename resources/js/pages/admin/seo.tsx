import { Head } from '@inertiajs/react';
import { Globe, SearchCheck } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { dashboard } from '@/routes';
import { index as seoIndex } from '@/routes/admin/seo';
import type { FixedPageSummary } from '@/types';

interface AdminSeoProps {
    fixedPages: FixedPageSummary[];
}

const columns: AdminTableColumn[] = [
    { key: 'page', label: 'Page' },
    { key: 'meta_title', label: 'Meta Title' },
    { key: 'meta_description', label: 'Meta Description' },
    { key: 'og_image', label: 'OG Image' },
    { key: 'status', label: 'Status' },
    { key: 'actions', label: 'Actions', align: 'right' },
];

export default function AdminSeo({ fixedPages }: AdminSeoProps) {
    return (
        <>
            <Head title="SEO" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="SEO"
                    description="Manage basic per-page search metadata (meta title, meta description, and Open Graph image) for the three fixed public pages. Advanced sitemap and schema automation are deferred."
                    statusLabel="Backend Pending · NSV-04"
                    statusTone="pending"
                />

                <AdminTableShell
                    searchPlaceholder="Search page SEO entries..."
                    countLabel={`${fixedPages.length} fixed page metadata records`}
                    filterChips={['Basic Metadata v1', 'Sitemap: Deferred']}
                    columns={columns}
                    hasRows={fixedPages.length > 0}
                    paginationLabel={`1–${fixedPages.length} of ${fixedPages.length}`}
                >
                    {fixedPages.map((page) => (
                        <tr
                            key={page.key}
                            className="transition-colors hover:bg-muted/30"
                        >
                            <td className="px-4 py-4 sm:px-5">
                                <Checkbox
                                    disabled
                                    aria-label={`Select ${page.title} SEO`}
                                />
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                        <SearchCheck className="size-4" />
                                    </span>
                                    <div>
                                        <p className="font-semibold text-foreground">
                                            {page.title}
                                        </p>
                                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <Globe className="size-3" />
                                            <code>{page.path}</code>
                                        </p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                Not connected yet
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                Not connected yet
                            </td>
                            <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                Media Library slot
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <AdminStatusBadge tone="pending">
                                    Pending NSV-04
                                </AdminStatusBadge>
                            </td>
                            <td className="px-4 py-4 text-right sm:px-5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled
                                    className="h-8 rounded-full px-3 text-xs"
                                >
                                    Edit Metadata
                                </Button>
                            </td>
                        </tr>
                    ))}
                </AdminTableShell>
            </div>
        </>
    );
}

AdminSeo.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'SEO', href: seoIndex() },
    ],
};
