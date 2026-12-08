import { Head, Link, usePage } from '@inertiajs/react';
import { ShieldCheck, UserRoundCog, Users } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import {
    AdminTableShell,
    type AdminTableColumn,
} from '@/components/admin/admin-table-shell';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useInitials } from '@/hooks/use-initials';
import { dashboard } from '@/routes';
import { index as usersIndex } from '@/routes/admin/users';
import { edit as profileEdit } from '@/routes/profile';
import type { AdminUserSummary } from '@/types';

interface AdminUsersProps {
    admins: AdminUserSummary[];
}

const columns: AdminTableColumn[] = [
    { key: 'admin', label: 'Administrator' },
    { key: 'role', label: 'Access Model' },
    { key: 'verified', label: 'Verification' },
    { key: 'created', label: 'Provisioned' },
    { key: 'actions', label: 'Account', align: 'right' },
];

function formatDate(iso: string | null): string {
    if (!iso) {
        return '—';
    }

    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return '—';
    }

    return new Intl.DateTimeFormat('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(parsed);
}

export default function AdminUsers({ admins }: AdminUsersProps) {
    const { auth } = usePage().props;
    const getInitials = useInitials();
    const currentUserId = auth?.user?.id;

    return (
        <>
            <Head title="Users" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Users"
                    description="Read-only overview of developer-provisioned administrator accounts. Nusavera CMS uses a single admin role with no public registration, multi-role RBAC, or user CRUD."
                    statusLabel="Single Admin Role · No User CRUD"
                    statusTone="brand"
                    actions={
                        <Button
                            asChild
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Link href={profileEdit()} prefetch>
                                <UserRoundCog className="size-3.5" />
                                Manage My Account
                            </Link>
                        </Button>
                    }
                />

                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <ShieldCheck className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            Developer-Provisioned Access Only
                        </p>
                        <p className="text-xs text-muted-foreground">
                            New administrator accounts are provisioned via
                            Artisan seeder locally or controlled deployment
                            procedures. You can update your own profile,
                            password, and two-factor authentication through
                            Account Settings.
                        </p>
                    </div>
                </div>

                <AdminTableShell
                    searchPlaceholder="Search administrator accounts..."
                    countLabel={`${admins.length} ${admins.length === 1 ? 'administrator' : 'administrators'}`}
                    filterChips={['Role: Admin', 'Public Registration: Off']}
                    columns={columns}
                    selectable={false}
                    hasRows={admins.length > 0}
                    emptyIcon={Users}
                    emptyTitle="No administrator accounts found"
                    emptyDescription="Provision an administrator account via the interactive AdminSeeder."
                    paginationLabel={
                        admins.length > 0
                            ? `1–${admins.length} of ${admins.length}`
                            : '0 of 0'
                    }
                >
                    {admins.map((admin) => {
                        const isSelf = admin.id === currentUserId;

                        return (
                            <tr
                                key={admin.id}
                                className="transition-colors hover:bg-muted/30"
                            >
                                <td className="px-4 py-4 sm:px-5">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="size-9 rounded-full ring-2 ring-brand-primary/20">
                                            <AvatarFallback className="bg-brand-secondary text-xs font-semibold text-white dark:bg-brand-primary dark:text-[#04131a]">
                                                {getInitials(admin.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold text-foreground">
                                                    {admin.name}
                                                </span>
                                                {isSelf ? (
                                                    <AdminStatusBadge tone="brand">
                                                        You
                                                    </AdminStatusBadge>
                                                ) : null}
                                            </div>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {admin.email}
                                            </p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    <AdminStatusBadge tone="neutral">
                                        Administrator
                                    </AdminStatusBadge>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    {admin.email_verified_at ? (
                                        <AdminStatusBadge tone="ready">
                                            Verified
                                        </AdminStatusBadge>
                                    ) : (
                                        <AdminStatusBadge tone="pending">
                                            Unverified
                                        </AdminStatusBadge>
                                    )}
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                    {formatDate(admin.created_at)}
                                </td>
                                <td className="px-4 py-4 text-right sm:px-5">
                                    {isSelf ? (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            asChild
                                            className="h-8 rounded-full px-3 text-xs"
                                        >
                                            <Link href={profileEdit()} prefetch>
                                                Account Settings
                                            </Link>
                                        </Button>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">
                                            Read-only
                                        </span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </AdminTableShell>
            </div>
        </>
    );
}

AdminUsers.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Users', href: usersIndex() },
    ],
};
