import { Head } from '@inertiajs/react';
import {
    Building2,
    Lock,
    MapPin,
    Phone,
    Share2,
    SlidersHorizontal,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-page-header';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { index as settingsIndex } from '@/routes/admin/settings';

const settingGroups = [
    {
        key: 'branding',
        title: 'Branding & Identity',
        icon: Building2,
        description:
            'Site name, tagline, header logo reference from Media Library, and copyright notice.',
        fields: ['site_name', 'logo_media_id', 'logo_alt', 'footer_copyright'],
    },
    {
        key: 'contact',
        title: 'Public Contact Information',
        icon: Phone,
        description:
            'Primary email, phone display label, tel URI, and company address displayed across header, contact card, and footer.',
        fields: ['email', 'phone_display', 'phone_href', 'address'],
    },
    {
        key: 'map',
        title: 'Interactive Map Coordinates',
        icon: MapPin,
        description:
            'Latitude, longitude, zoom level, and marker popup label rendered on the Contact page Leaflet map.',
        fields: ['latitude', 'longitude', 'zoom', 'marker_label'],
    },
    {
        key: 'social_links',
        title: 'Social Media Links',
        icon: Share2,
        description:
            'Ordered repeatable list of allowlisted social profiles with visibility toggle for the public left rail.',
        fields: ['platform', 'label', 'url', 'is_active'],
    },
];

export default function AdminGlobalSettings() {
    return (
        <>
            <Head title="Global Settings" />

            <div className="flex flex-1 flex-col gap-6">
                <AdminPageHeader
                    title="Global Settings"
                    description="Structured configuration for the site_settings CMS document with draft, isolated preview, and atomic publish support. Public navigation routes remain fixed."
                    statusLabel="Backend Pending · NSV-05"
                    statusTone="pending"
                    actions={
                        <Button
                            type="button"
                            disabled
                            className="h-10 rounded-full px-4 text-xs font-semibold"
                        >
                            <SlidersHorizontal className="size-3.5" />
                            Save Draft (NSV-05)
                        </Button>
                    }
                />

                <div className="flex items-start gap-3 rounded-[20px] border border-brand-primary/25 bg-accent/60 p-4 dark:bg-accent/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                        <Lock className="size-4" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">
                            Fixed Public Navigation Policy
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Public navigation routes (<code>/</code>,{' '}
                            <code>/about</code>, <code>/contact</code>) are
                            intentionally fixed in CMS v1 and cannot be created
                            or deleted dynamically.
                        </p>
                    </div>
                </div>

                <section className="grid gap-5 md:grid-cols-2">
                    {settingGroups.map((group) => {
                        const Icon = group.icon;

                        return (
                            <div
                                key={group.key}
                                className="flex flex-col justify-between gap-4 rounded-[20px] border border-border/80 bg-card p-5 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] dark:shadow-none"
                            >
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                                                <Icon className="size-4" />
                                            </span>
                                            <div>
                                                <h2 className="text-base font-semibold text-foreground">
                                                    {group.title}
                                                </h2>
                                                <p className="text-xs text-muted-foreground">
                                                    Schema key:{' '}
                                                    <code>{group.key}</code>
                                                </p>
                                            </div>
                                        </div>
                                        <AdminStatusBadge tone="pending">
                                            Pending NSV-05
                                        </AdminStatusBadge>
                                    </div>

                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        {group.description}
                                    </p>
                                </div>

                                <div className="space-y-2 border-t border-border/70 pt-3.5">
                                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        Planned Fields
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {group.fields.map((field) => (
                                            <code
                                                key={field}
                                                className="rounded-lg border border-border/80 bg-background px-2.5 py-1 text-[11px] font-medium text-foreground/85"
                                            >
                                                {field}
                                            </code>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </section>
            </div>
        </>
    );
}

AdminGlobalSettings.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Global Settings', href: settingsIndex() },
    ],
};
