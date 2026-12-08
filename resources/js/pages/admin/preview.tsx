import { Head } from '@inertiajs/react';
import { ExternalLink, Eye, Lock, SlidersHorizontal } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index as previewIndex } from '@/routes/admin/preview';
import type { FixedPageSummary } from '@/types';

interface AdminPreviewProps {
    fixedPages: FixedPageSummary[];
}

export default function AdminPreview({ fixedPages }: AdminPreviewProps) {
    return (
        <>
            <Head title="Preview Website" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Preview Website"
                    description="Authenticated private preview for inspecting draft content before publishing to the live public website."
                    statusLabel="Draft Preview Unavailable · Pending NSV-04"
                    statusTone="pending"
                />

                <div className="rounded-[20px] border border-border/80 bg-card p-6 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                            <Eye className="size-5" />
                        </span>
                        <div className="space-y-1.5">
                            <h2 className="text-base font-semibold text-foreground">
                                Draft Snapshot Preview Is Not Connected Yet
                            </h2>
                            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                                Private preview routes will pair each draft page
                                snapshot with published Global Settings, while
                                Global Settings will have its own isolated
                                preview route. Until{' '}
                                <code>content_snapshots</code> is implemented in
                                NSV-04/NSV-05, you can still inspect the current
                                live public pages below.
                            </p>
                        </div>
                    </div>
                </div>

                <section className="grid gap-4 md:grid-cols-2">
                    {fixedPages.map((page) => (
                        <div
                            key={page.key}
                            className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                        >
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-base font-semibold text-foreground">
                                        {page.title} Draft Preview
                                    </h3>
                                    <AdminStatusBadge tone="pending">
                                        Pending NSV-04
                                    </AdminStatusBadge>
                                </div>
                                <p className="text-xs leading-relaxed text-muted-foreground">
                                    Combines draft <code>{page.key}</code>{' '}
                                    snapshot with published{' '}
                                    <code>site_settings</code> behind admin
                                    authentication.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled
                                    className="h-8 rounded-full px-3.5 text-xs"
                                >
                                    <Lock className="size-3.5" />
                                    Open Draft Preview
                                </Button>
                                <a
                                    href={page.path}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary transition-colors hover:text-brand-primary dark:text-brand-primary"
                                >
                                    Open Live ({page.path})
                                    <ExternalLink className="size-3.5" />
                                </a>
                            </div>
                        </div>
                    ))}

                    <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                    <SlidersHorizontal className="size-4 text-brand-primary" />
                                    Global Settings Preview
                                </h3>
                                <AdminStatusBadge tone="pending">
                                    Pending NSV-05
                                </AdminStatusBadge>
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                                Dedicated private preview pairing draft{' '}
                                <code>site_settings</code> (branding, contact,
                                map, social links) with published public page
                                content.
                            </p>
                        </div>

                        <div className="flex items-center justify-between border-t border-border/70 pt-3.5">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled
                                className="h-8 rounded-full px-3.5 text-xs"
                            >
                                <Lock className="size-3.5" />
                                Open Settings Preview
                            </Button>
                            <span className="text-xs text-muted-foreground">
                                Document: <code>site_settings</code>
                            </span>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

AdminPreview.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Preview Website', href: previewIndex() },
    ],
};
