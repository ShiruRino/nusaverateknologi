import { Head } from '@inertiajs/react';
import { Activity } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { dashboard } from '@/routes';
import { index as activityIndex } from '@/routes/admin/activity';

const columns: AdminTableColumn[] = [
    { key: 'timestamp', label: 'Timestamp' },
    { key: 'actor', label: 'Admin' },
    { key: 'action', label: 'Event' },
    { key: 'resource', label: 'Target' },
    { key: 'status', label: 'Outcome' },
];

export default function AdminActivity() {
    return (
        <>
            <Head title="Activity" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Activity"
                    description="Reserved workspace for future operational activity tracking. Audit logging is intentionally deferred outside CMS v1 core delivery."
                    statusLabel="Deferred · Future Phase"
                    statusTone="deferred"
                />

                <AdminTableShell
                    searchPlaceholder="Search activity events..."
                    countLabel="0 recorded events"
                    filterChips={['Publishing', 'Draft Saves', 'Settings']}
                    sortLabel="Sort: latest"
                    columns={columns}
                    selectable={false}
                    hasRows={false}
                    emptyIcon={Activity}
                    emptyBadge="Not Implemented in CMS v1"
                    emptyTitle="Activity logging is scheduled for future development"
                    emptyDescription="This module shell is reserved in the navigation architecture so future audit trails can be integrated without changing the admin layout."
                />
            </div>
        </>
    );
}

AdminActivity.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Activity', href: activityIndex() },
    ],
};
