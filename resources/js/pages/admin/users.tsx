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
import { useAdminI18n } from '@/lib/admin-i18n';
import { dashboard } from '@/routes';
import { index as usersIndex } from '@/routes/admin/users';
import { edit as profileEdit } from '@/routes/profile';
import type { AdminUserSummary } from '@/types';

interface AdminUsersProps {
    admins: AdminUserSummary[];
}

function formatDate(iso: string | null, dateLocale: string): string {
    if (!iso) {
        return '—';
    }

    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return '—';
    }

    return new Intl.DateTimeFormat(dateLocale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(parsed);
}

export default function AdminUsers({ admins }: AdminUsersProps) {
    const { auth } = usePage().props;
    const { dateLocale, t } = useAdminI18n();
    const getInitials = useInitials();
    const currentUserId = auth?.user?.id;

    const columns: AdminTableColumn[] = [
        { key: 'admin', label: t('admin.users.col.admin') },
        { key: 'role', label: t('admin.users.col.role') },
        { key: 'verified', label: t('admin.users.col.verified') },
        { key: 'created', label: t('admin.users.col.created') },
        { key: 'actions', label: t('admin.users.col.actions'), align: 'right' },
    ];

    return (
        <>
            <Head title={t('admin.users.title')} />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title={t('admin.users.title')}
                    description={t('admin.users.description')}
                    statusLabel={t('admin.users.badge')}
                    statusTone="brand"
                    actions={
                        <Button
                            asChild
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <Link href={profileEdit()} prefetch>
                                <UserRoundCog className="size-3.5" />
                                {t('admin.users.manageMyAccount')}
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
                            {t('admin.users.policyTitle')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {t('admin.users.policyDesc')}
                        </p>
                    </div>
                </div>

                <AdminTableShell
                    searchPlaceholder={t('admin.users.searchPlaceholder')}
                    countLabel={
                        admins.length === 1
                            ? t('admin.users.countSingle', {
                                  count: admins.length,
                              })
                            : t('admin.users.countPlural', {
                                  count: admins.length,
                              })
                    }
                    filterChips={[
                        t('admin.users.filter.role'),
                        t('admin.users.filter.regOff'),
                    ]}
                    columns={columns}
                    selectable={false}
                    hasRows={admins.length > 0}
                    emptyIcon={Users}
                    emptyTitle={t('admin.users.emptyTitle')}
                    emptyDescription={t('admin.users.emptyDesc')}
                    paginationLabel={
                        admins.length > 0
                            ? t('table.paginationRange', {
                                  count: admins.length,
                              })
                            : t('table.paginationEmpty')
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
                                                        {t('common.you')}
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
                                        {t('admin.users.roleAdmin')}
                                    </AdminStatusBadge>
                                </td>
                                <td className="px-4 py-4 sm:px-5">
                                    {admin.email_verified_at ? (
                                        <AdminStatusBadge tone="ready">
                                            {t('common.verified')}
                                        </AdminStatusBadge>
                                    ) : (
                                        <AdminStatusBadge tone="pending">
                                            {t('common.unverified')}
                                        </AdminStatusBadge>
                                    )}
                                </td>
                                <td className="px-4 py-4 text-xs text-muted-foreground sm:px-5">
                                    {formatDate(admin.created_at, dateLocale)}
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
                                                {t('nav.accountSettings')}
                                            </Link>
                                        </Button>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">
                                            {t('common.readOnly')}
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
        {
            title: 'Dashboard',
            titleKey: 'nav.dashboard' as const,
            href: dashboard(),
        },
        {
            title: 'Users',
            titleKey: 'nav.users' as const,
            href: usersIndex(),
        },
    ],
};
