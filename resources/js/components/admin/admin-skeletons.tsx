import { Skeleton } from '@/components/ui/skeleton';

export type AdminSkeletonVariant =
    | 'dashboard'
    | 'table'
    | 'media'
    | 'editor'
    | 'content';

export function AdminPageHeaderSkeleton() {
    return (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
                <Skeleton className="h-7 w-48 rounded-lg" />
                <Skeleton className="h-4 w-80 max-w-full rounded-md" />
            </div>
            <div className="flex items-center gap-2">
                <Skeleton className="h-9 w-36 rounded-full" />
                <Skeleton className="h-9 w-28 rounded-full" />
            </div>
        </div>
    );
}

export function AdminDashboardSkeleton() {
    return (
        <div
            className="flex flex-1 flex-col gap-6"
            data-test="admin-skeleton-dashboard"
        >
            <AdminPageHeaderSkeleton />

            {/* 2x2 Summary Cards + Website Overview */}
            <div className="grid gap-5 xl:grid-cols-12">
                <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <div
                            key={index}
                            className="flex min-h-[168px] flex-col justify-between rounded-[20px] border border-border/80 bg-card p-5"
                        >
                            <div className="flex items-center justify-between">
                                <Skeleton className="h-4 w-28" />
                                <Skeleton className="size-9 rounded-full" />
                            </div>
                            <div className="space-y-2.5">
                                <div className="flex items-center gap-2.5">
                                    <Skeleton className="h-8 w-16 rounded-lg" />
                                    <Skeleton className="h-5 w-20 rounded-full" />
                                </div>
                                <Skeleton className="h-3.5 w-full" />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Website Overview */}
                <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 xl:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-36" />
                            <Skeleton className="h-3.5 w-60 max-w-full" />
                        </div>
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                    </div>
                    <div className="mt-5 flex flex-1 flex-col divide-y divide-border/70">
                        {Array.from({ length: 3 }).map((_, index) => (
                            <div
                                key={index}
                                className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                            >
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-28" />
                                    <Skeleton className="h-3 w-44" />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-8 w-16 rounded-full" />
                                    <Skeleton className="size-8 rounded-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Inquiries + Quick Actions */}
            <div className="grid gap-5 xl:grid-cols-12">
                <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 xl:col-span-7">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-3.5 w-72 max-w-full" />
                        </div>
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                    </div>
                    <div className="mt-5 space-y-3 rounded-2xl border border-border/70 p-6">
                        <Skeleton className="mx-auto size-12 rounded-2xl" />
                        <Skeleton className="mx-auto h-4 w-52" />
                        <Skeleton className="mx-auto h-3.5 w-72 max-w-full" />
                    </div>
                </div>

                <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 xl:col-span-5">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2">
                            <Skeleton className="h-5 w-32" />
                            <Skeleton className="h-3.5 w-56 max-w-full" />
                        </div>
                        <Skeleton className="size-10 shrink-0 rounded-full" />
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="rounded-2xl border border-border/75 p-4"
                            >
                                <Skeleton className="size-9 rounded-xl" />
                                <Skeleton className="mt-3 h-4 w-24" />
                                <Skeleton className="mt-2 h-3 w-full" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export function AdminTableSkeleton() {
    return (
        <div
            className="flex flex-1 flex-col gap-6"
            data-test="admin-skeleton-table"
        >
            <AdminPageHeaderSkeleton />

            <div className="overflow-hidden rounded-[20px] border border-border/80 bg-card">
                <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-64 max-w-full rounded-full" />
                        <Skeleton className="h-4 w-24" />
                    </div>
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-9 w-28 rounded-full" />
                        <Skeleton className="h-9 w-28 rounded-full" />
                    </div>
                </div>
                <div className="flex items-center justify-between border-b border-border/70 bg-muted/25 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-7 w-24 rounded-full" />
                        <Skeleton className="h-7 w-20 rounded-full" />
                        <Skeleton className="h-7 w-20 rounded-full" />
                    </div>
                    <Skeleton className="h-4 w-20" />
                </div>
                <div className="divide-y divide-border/65 p-4 sm:p-5">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                        >
                            <div className="flex items-center gap-3">
                                <Skeleton className="size-4 rounded" />
                                <Skeleton className="h-4 w-36" />
                            </div>
                            <Skeleton className="hidden h-4 w-32 sm:block" />
                            <Skeleton className="h-6 w-24 rounded-full" />
                            <Skeleton className="h-8 w-20 rounded-full" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function AdminMediaGridSkeleton() {
    return (
        <div
            className="flex flex-1 flex-col gap-6"
            data-test="admin-skeleton-media"
        >
            <AdminPageHeaderSkeleton />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, index) => (
                    <div
                        key={index}
                        className="rounded-[20px] border border-border/80 bg-card p-5"
                    >
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="mt-3 h-7 w-20 rounded-lg" />
                        <Skeleton className="mt-2 h-3.5 w-32" />
                    </div>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                    <div
                        key={index}
                        className="overflow-hidden rounded-[20px] border border-border/80 bg-card"
                    >
                        <Skeleton className="aspect-[16/10] w-full rounded-none" />
                        <div className="space-y-2 p-4">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-1/2" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function AdminPageEditorSkeleton() {
    return (
        <div
            className="flex flex-1 flex-col gap-6"
            data-test="admin-skeleton-editor"
        >
            <AdminPageHeaderSkeleton />

            <div className="grid gap-4 md:grid-cols-3">
                {Array.from({ length: 3 }).map((_, index) => (
                    <div
                        key={index}
                        className="space-y-2 rounded-[20px] border border-border/80 bg-card p-4"
                    >
                        <Skeleton className="h-3.5 w-28" />
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="h-3 w-32" />
                    </div>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 rounded-[20px] border border-border/80 bg-card p-5 lg:col-span-5 xl:col-span-4">
                    <Skeleton className="h-5 w-36" />
                    {Array.from({ length: 5 }).map((_, index) => (
                        <div
                            key={index}
                            className="space-y-2 rounded-2xl border border-border/75 p-3.5"
                        >
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-3 w-28" />
                        </div>
                    ))}
                </div>

                <div className="space-y-4 rounded-[20px] border border-border/80 bg-card p-5 lg:col-span-7 xl:col-span-8">
                    <div className="flex items-center justify-between gap-3">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-6 w-24 rounded-full" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-28 w-full rounded-2xl" />
                    <Skeleton className="h-28 w-full rounded-2xl" />
                </div>
            </div>
        </div>
    );
}

export function AdminPageContentSkeleton() {
    return (
        <div
            className="flex flex-1 flex-col gap-6"
            data-test="admin-skeleton-content"
        >
            <AdminPageHeaderSkeleton />

            <div className="grid gap-5 md:grid-cols-2">
                {Array.from({ length: 4 }).map((_, index) => (
                    <div
                        key={index}
                        className="space-y-3 rounded-[20px] border border-border/80 bg-card p-5"
                    >
                        <div className="flex items-center justify-between">
                            <Skeleton className="h-5 w-40" />
                            <Skeleton className="h-6 w-20 rounded-full" />
                        </div>
                        <Skeleton className="h-3.5 w-full" />
                        <Skeleton className="h-3.5 w-4/5" />
                        <Skeleton className="mt-2 h-9 w-32 rounded-full" />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function AdminRouteSkeleton({
    variant,
}: {
    variant: AdminSkeletonVariant;
}) {
    switch (variant) {
        case 'dashboard':
            return <AdminDashboardSkeleton />;
        case 'table':
            return <AdminTableSkeleton />;
        case 'media':
            return <AdminMediaGridSkeleton />;
        case 'editor':
            return <AdminPageEditorSkeleton />;
        case 'content':
        default:
            return <AdminPageContentSkeleton />;
    }
}
