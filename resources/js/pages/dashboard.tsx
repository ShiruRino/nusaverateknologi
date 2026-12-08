import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Calendar,
    ExternalLink,
    Eye,
    FileText,
    Globe,
    Image,
    Inbox,
    Layers,
    Mail,
    SlidersHorizontal,
    Users,
} from 'lucide-react';
import { AdminStatCard } from '@/components/admin/admin-stat-card';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { dashboard, home } from '@/routes';
import { index as inquiriesIndex } from '@/routes/admin/inquiries';
import { index as mediaIndex } from '@/routes/admin/media';
import { index as pagesIndex } from '@/routes/admin/pages';
import { index as previewIndex } from '@/routes/admin/preview';
import { index as settingsIndex } from '@/routes/admin/settings';
import { index as usersIndex } from '@/routes/admin/users';
import type { FixedPageSummary } from '@/types';

interface DashboardProps {
    adminUsersCount: number;
    fixedPages: FixedPageSummary[];
}

export default function Dashboard({
    adminUsersCount,
    fixedPages,
}: DashboardProps) {
    const { auth } = usePage().props;
    const displayName = auth?.user?.name?.trim() || 'Admin';
    const firstName = displayName.split(/\s+/)[0] || displayName;

    const todayLabel = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date());

    const quickActions = [
        {
            title: 'Manage Pages',
            description: 'Review fixed Home, About, and Contact shells',
            href: pagesIndex(),
            icon: FileText,
            external: false,
        },
        {
            title: 'Media Library',
            description: 'Centralized private media workspace',
            href: mediaIndex(),
            icon: Image,
            external: false,
        },
        {
            title: 'View Public Website',
            description: 'Open live public company profile in a new tab',
            href: home.url(),
            icon: Globe,
            external: true,
        },
        {
            title: 'Global Settings',
            description: 'Branding, contact, map, and social configuration',
            href: settingsIndex(),
            icon: SlidersHorizontal,
            external: false,
        },
    ];

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-6">
                {/* Welcome area */}
                <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="space-y-1.5">
                        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[30px]">
                            Welcome back, {firstName}!
                        </h1>
                        <p className="max-w-2xl text-sm text-muted-foreground">
                            Manage Nusavera Teknologi&apos;s company profile
                            pages, media assets, global settings, and incoming
                            inquiries from one workspace.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-2 text-xs font-medium whitespace-nowrap text-muted-foreground shadow-2xs">
                            <Calendar className="size-3.5 shrink-0 text-brand-primary" />
                            {todayLabel}
                        </span>
                        <Link
                            href={usersIndex()}
                            prefetch
                            className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-2 text-xs font-medium whitespace-nowrap text-foreground shadow-2xs transition-colors hover:border-brand-primary/50 hover:text-brand-secondary dark:hover:text-brand-primary"
                        >
                            <Users className="size-3.5 shrink-0 text-brand-primary" />
                            <span>
                                {adminUsersCount}{' '}
                                {adminUsersCount === 1
                                    ? 'Admin Account'
                                    : 'Admin Accounts'}
                            </span>
                        </Link>
                    </div>
                </section>

                {/* Primary grid: 2x2 Summary Cards + Website Overview */}
                <section className="grid gap-5 xl:grid-cols-12">
                    <div className="grid gap-4 sm:grid-cols-2 xl:col-span-7">
                        <AdminStatCard
                            featured
                            label="Website Pages"
                            value={fixedPages.length}
                            badgeLabel="Fixed v1"
                            caption="Home, About, and Contact public routes are active and structured."
                            href={pagesIndex()}
                            hrefLabel="Manage website pages"
                        />

                        <AdminStatCard
                            label="Draft Content"
                            value="—"
                            badgeLabel="Not connected"
                            badgeTone="pending"
                            caption="Draft & published snapshot storage will connect in NSV-04."
                            href={previewIndex()}
                            hrefLabel="Open preview workspace"
                        />

                        <AdminStatCard
                            label="New Inquiries"
                            value="—"
                            badgeLabel="Not connected"
                            badgeTone="pending"
                            caption="Contact inquiry inbox persistence will connect in NSV-05."
                            href={inquiriesIndex()}
                            hrefLabel="Open contact inquiries"
                        />

                        <AdminStatCard
                            label="Media Assets"
                            value="—"
                            badgeLabel="Not connected"
                            badgeTone="pending"
                            caption="Centralized private media library will connect in NSV-04."
                            href={mediaIndex()}
                            hrefLabel="Open media library"
                        />
                    </div>

                    {/* Website Overview Card */}
                    <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] xl:col-span-5 dark:shadow-none">
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base font-semibold text-foreground">
                                        Website Overview
                                    </h2>
                                    <AdminStatusBadge tone="brand">
                                        3 Fixed Pages
                                    </AdminStatusBadge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Public routes currently served from static
                                    development fixtures until NSV-04.
                                </p>
                            </div>

                            <Link
                                href={pagesIndex()}
                                prefetch
                                aria-label="Go to Pages module"
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sidebar-primary-foreground transition-transform hover:-translate-y-0.5"
                            >
                                <ArrowUpRight className="size-4" />
                            </Link>
                        </div>

                        <div className="mt-5 flex flex-1 flex-col justify-between divide-y divide-border/70">
                            {fixedPages.map((page) => (
                                <div
                                    key={page.key}
                                    className="flex flex-1 flex-col justify-center gap-3 py-3.5 first:pt-1 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-foreground">
                                                {page.title}
                                            </span>
                                            <code className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                {page.path}
                                            </code>
                                        </div>
                                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Layers className="size-3 shrink-0 text-brand-primary" />
                                            <span>
                                                Essential section:{' '}
                                                <span className="font-medium text-foreground/85">
                                                    {page.essential_section}
                                                </span>
                                            </span>
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <Link
                                            href={pagesIndex()}
                                            prefetch
                                            className="inline-flex h-8 items-center gap-1 rounded-full border border-border/80 bg-background px-3 text-xs font-medium text-foreground transition-colors hover:border-brand-primary/50 hover:text-brand-secondary dark:hover:text-brand-primary"
                                        >
                                            Manage
                                        </Link>
                                        <a
                                            href={page.path}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`View public ${page.title} page`}
                                            className="inline-flex size-8 items-center justify-center rounded-full border border-border/80 bg-background text-muted-foreground transition-colors hover:border-brand-primary/50 hover:text-foreground"
                                        >
                                            <ExternalLink className="size-3.5" />
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Secondary grid: Recent Inquiries + Quick Actions */}
                <section className="grid gap-5 xl:grid-cols-12">
                    {/* Recent Inquiries Card */}
                    <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] xl:col-span-7 dark:shadow-none">
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-base font-semibold text-foreground">
                                        Recent Inquiries
                                    </h2>
                                    <AdminStatusBadge tone="pending">
                                        Backend Pending · NSV-05
                                    </AdminStatusBadge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Incoming messages submitted through the
                                    public Contact page will appear here.
                                </p>
                            </div>

                            <Link
                                href={inquiriesIndex()}
                                prefetch
                                aria-label="View Contact Inquiries module"
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-muted/85 text-foreground transition-transform hover:-translate-y-0.5 hover:bg-brand-primary/15 hover:text-brand-secondary dark:hover:text-brand-primary"
                            >
                                <ArrowUpRight className="size-4" />
                            </Link>
                        </div>

                        <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border/90 bg-background/60 px-6 py-10 text-center">
                            <div className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                                <Inbox className="size-5" />
                            </div>
                            <h3 className="mt-3 text-sm font-semibold text-foreground">
                                Inquiry database is not connected yet
                            </h3>
                            <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                                Storage for <code>contact_inquiries</code> and
                                inbox status filters (New, Read, Contacted,
                                Archived) will be activated during NSV-05.
                            </p>
                            <Link
                                href={inquiriesIndex()}
                                prefetch
                                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand-primary/50 hover:text-brand-secondary dark:hover:text-brand-primary"
                            >
                                <Mail className="size-3.5 text-brand-primary" />
                                Inspect Inquiries Shell
                            </Link>
                        </div>
                    </div>

                    {/* Quick Actions Card */}
                    <div className="flex flex-col rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] xl:col-span-5 dark:shadow-none">
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                                <h2 className="text-base font-semibold text-foreground">
                                    Quick Actions
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Direct shortcuts to core CMS workspace areas
                                    and the live site.
                                </p>
                            </div>
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                                <Eye className="size-4" />
                            </span>
                        </div>

                        <div className="mt-4 grid flex-1 gap-3 sm:grid-cols-2">
                            {quickActions.map((action) => {
                                const Icon = action.icon;
                                const content = (
                                    <>
                                        <div className="flex items-center justify-between">
                                            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-brand-primary group-hover:text-white">
                                                <Icon className="size-4" />
                                            </span>
                                            {action.external ? (
                                                <ExternalLink className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                                            ) : (
                                                <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                                            )}
                                        </div>
                                        <div className="mt-3 space-y-1">
                                            <p className="text-sm font-semibold text-foreground">
                                                {action.title}
                                            </p>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {action.description}
                                            </p>
                                        </div>
                                    </>
                                );

                                const cardClass =
                                    'group flex flex-col justify-between rounded-2xl border border-border/75 bg-background/65 p-4 text-left transition-all hover:border-brand-primary/45 hover:bg-card hover:shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none';

                                return action.external ? (
                                    <a
                                        key={action.title}
                                        href={action.href as string}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={cardClass}
                                    >
                                        {content}
                                    </a>
                                ) : (
                                    <Link
                                        key={action.title}
                                        href={action.href}
                                        prefetch
                                        className={cardClass}
                                    >
                                        {content}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
