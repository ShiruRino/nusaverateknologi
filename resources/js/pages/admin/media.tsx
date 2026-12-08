import { Head } from '@inertiajs/react';
import { Image, ShieldCheck, Upload } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index as mediaIndex } from '@/routes/admin/media';

const columns: AdminTableColumn[] = [
    { key: 'preview', label: 'Asset' },
    { key: 'mime', label: 'Type' },
    { key: 'size', label: 'Size' },
    { key: 'usage', label: 'Snapshot References' },
    { key: 'uploaded', label: 'Uploaded' },
    { key: 'actions', label: 'Actions', align: 'right' },
];

export default function AdminMedia() {
    return (
        <>
            <Head title="Media Library" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Media Library"
                    description="Centralized private media storage for Section Builder images and branding assets, with automatic reference protection against accidental deletion."
                    statusLabel="Backend Pending · NSV-04"
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Upload className="size-3.5" />
                            Upload Media (NSV-04)
                        </Button>
                    }
                />

                <div className="flex flex-col gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-accent/40">
                    <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                            <ShieldCheck className="size-4" />
                        </span>
                        <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-foreground">
                                Private Media Protection Policy
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Uploaded files will be stored on the private
                                disk, delivered via access-checked{' '}
                                <code>GET /media/&#123;media&#125;</code>, and
                                blocked from deletion while referenced by any
                                draft or published snapshot.
                            </p>
                        </div>
                    </div>
                </div>

                <AdminTableShell
                    searchPlaceholder="Search media by filename or alt text..."
                    countLabel="0 media assets"
                    filterChips={['All Types', 'Referenced', 'Unreferenced']}
                    columns={columns}
                    hasRows={false}
                    emptyIcon={Image}
                    emptyBadge="Awaiting NSV-04 Migration"
                    emptyTitle="Media Library is not connected yet"
                    emptyDescription="The centralized media table, secure upload validation, preview gallery, and snapshot reference locking will be implemented in NSV-04."
                />
            </div>
        </>
    );
}

AdminMedia.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Media Library', href: mediaIndex() },
    ],
};
