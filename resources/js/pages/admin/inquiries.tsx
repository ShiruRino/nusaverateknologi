import { Head } from '@inertiajs/react';
import { Inbox } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { dashboard } from '@/routes';
import { index as inquiriesIndex } from '@/routes/admin/inquiries';

const columns: AdminTableColumn[] = [
    { key: 'sender', label: 'Sender' },
    { key: 'email', label: 'Email' },
    { key: 'message', label: 'Message' },
    { key: 'status', label: 'Status' },
    { key: 'received', label: 'Received' },
    { key: 'actions', label: 'Actions', align: 'right' },
];

const statusStrips = [
    {
        label: 'New',
        accent: 'bg-gradient-to-r from-[#083d8e] to-[#3b82f6]',
        caption: 'Unread submissions',
    },
    {
        label: 'Read',
        accent: 'bg-gradient-to-r from-amber-500 to-amber-400',
        caption: 'Reviewed by admin',
    },
    {
        label: 'Contacted',
        accent: 'bg-gradient-to-r from-[#0eb4ad] to-[#2dd4bf]',
        caption: 'Followed up directly',
    },
    {
        label: 'Archived',
        accent: 'bg-gradient-to-r from-slate-500 to-slate-400',
        caption: 'Closed threads',
    },
];

export default function AdminInquiries() {
    return (
        <>
            <Head title="Contact Inquiries" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Contact Inquiries"
                    description="Review and triage visitor messages submitted through the public Contact page. Inquiries are persisted in the database without SMTP forwarding in CMS v1."
                    statusLabel="Backend Pending · NSV-05"
                    statusTone="pending"
                />

                {/* Reference-inspired colored top-cap status overview */}
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {statusStrips.map((strip) => (
                        <div
                            key={strip.label}
                            className="overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                        >
                            <div
                                className={`px-4 py-2.5 text-xs font-semibold tracking-wide text-white ${strip.accent}`}
                            >
                                {strip.label}
                            </div>
                            <div className="flex items-baseline justify-between gap-2 p-4">
                                <span className="text-2xl font-bold text-foreground">
                                    —
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {strip.caption}
                                </span>
                            </div>
                        </div>
                    ))}
                </section>

                <AdminTableShell
                    searchPlaceholder="Search inquiries..."
                    countLabel="0 inquiries"
                    filterChips={['New', 'Read', 'Contacted', 'Archived']}
                    sortLabel="Sort: newest"
                    columns={columns}
                    hasRows={false}
                    emptyIcon={Inbox}
                    emptyBadge="Awaiting NSV-05 Backend"
                    emptyTitle="Contact Inquiries inbox is not connected yet"
                    emptyDescription="Database storage for contact_inquiries, rate-limited public form submissions, detail views, and status filtering will be activated in NSV-05."
                />
            </div>
        </>
    );
}

AdminInquiries.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Contact Inquiries', href: inquiriesIndex() },
    ],
};
