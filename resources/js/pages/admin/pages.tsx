import { Head } from '@inertiajs/react';
import { ExternalLink, FileText, Layers, Lock } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { dashboard } from '@/routes';
import { index as pagesIndex } from '@/routes/admin/pages';
import type { FixedPageSummary } from '@/types';

interface AdminPagesProps {
    fixedPages: FixedPageSummary[];
}

const columns: AdminTableColumn[] = [
    { key: 'page', label: 'Page' },
    { key: 'route', label: 'Public Route' },
    { key: 'essential', label: 'Protected Section' },
    { key: 'cms_status', label: 'CMS Status' },
    { key: 'actions', label: 'Actions', align: 'right' },
];

const accentBars = [
    'bg-gradient-to-r from-[#083d8e] to-[#0eb4ad]',
    'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
    'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
];

export default function AdminPages({ fixedPages }: AdminPagesProps) {
    return (
        <>
            <Head title="Pages" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Pages"
                    description="Nusavera CMS manages three fixed public company profile pages using the Structured Section Builder. Dynamic page creation is intentionally out of scope."
                    statusLabel="Section Builder · Pending NSV-04"
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Layers className="size-3.5" />
                            Section Builder (NSV-04)
                        </Button>
                    }
                />

                {/* Top accent-cap cards inspired by reference list header */}
                <section className="grid gap-4 md:grid-cols-3">
                    {fixedPages.map((page, idx) => (
                        <div
                            key={page.key}
                            className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                        >
                            <div
                                className={`flex items-center justify-between px-5 py-3 text-white ${accentBars[idx % accentBars.length]}`}
                            >
                                <span className="text-sm font-semibold">
                                    {page.title} Page
                                </span>
                                <code className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white">
                                    {page.path}
                                </code>
                            </div>
                            <div className="space-y-3 p-5">
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    {page.summary}
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                                        <Lock className="size-3.5 text-brand-primary" />
                                        {page.essential_section}
                                    </span>
                                    <a
                                        href={page.path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary transition-colors hover:text-brand-primary dark:text-brand-primary"
                                    >
                                        View Live
                                        <ExternalLink className="size-3" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    ))}
                </section>

                {/* Reference-styled table for fixed pages */}
                <AdminTableShell
                    searchPlaceholder="Search fixed pages..."
                    countLabel={`${fixedPages.length} fixed pages`}
                    filterChips={['Fixed Scope: v1', 'Snapshot DB: Pending']}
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
                                    aria-label={`Select ${page.title}`}
                                />
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <div className="flex items-center gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                        <FileText className="size-4" />
                                    </span>
                                    <div>
                                        <p className="font-semibold text-foreground">
                                            {page.title}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Document key:{' '}
                                            <code>{page.key}</code>
                                        </p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <code className="rounded-lg bg-muted px-2 py-1 text-xs font-medium text-foreground">
                                    {page.path}
                                </code>
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <AdminStatusBadge tone="brand">
                                    {page.essential_section}
                                </AdminStatusBadge>
                            </td>
                            <td className="px-4 py-4 sm:px-5">
                                <AdminStatusBadge tone="pending">
                                    Not connected · NSV-04
                                </AdminStatusBadge>
                            </td>
                            <td className="px-4 py-4 text-right sm:px-5">
                                <div className="inline-flex items-center justify-end gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled
                                        className="h-8 rounded-full px-3 text-xs"
                                    >
                                        Edit Sections
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        asChild
                                        className="h-8 rounded-full px-3 text-xs text-brand-secondary hover:text-brand-primary dark:text-brand-primary"
                                    >
                                        <a
                                            href={page.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            Live
                                            <ExternalLink className="size-3.5" />
                                        </a>
                                    </Button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </AdminTableShell>
            </div>
        </>
    );
}

AdminPages.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Pages', href: pagesIndex() },
    ],
};
