import type { ReactNode } from 'react';
import {
    AdminStatusBadge,
    type AdminBadgeTone,
} from '@/components/admin/admin-status-badge';

interface AdminPageHeaderProps {
    title: string;
    description: string;
    statusLabel?: string;
    statusTone?: AdminBadgeTone;
    actions?: ReactNode;
}

export function AdminPageHeader({
    title,
    description,
    statusLabel,
    statusTone = 'pending',
    actions,
}: AdminPageHeaderProps) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
                        {title}
                    </h1>
                    {statusLabel ? (
                        <AdminStatusBadge tone={statusTone}>
                            {statusLabel}
                        </AdminStatusBadge>
                    ) : null}
                </div>
                <p className="max-w-2xl text-sm text-muted-foreground">
                    {description}
                </p>
            </div>
            {actions ? (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            ) : null}
        </div>
    );
}
