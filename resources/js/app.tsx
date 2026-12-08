import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const rawAppName = import.meta.env.VITE_APP_NAME;
const adminBrandTitle =
    rawAppName && rawAppName !== 'Laravel' ? rawAppName : 'Nusavera CMS';

void createInertiaApp({
    title: (title) => {
        if (!title) {
            return adminBrandTitle;
        }

        if (title.includes('Nusavera')) {
            return title;
        }

        return `${title} - ${adminBrandTitle}`;
    },
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name.startsWith('public/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#0eb4ad',
    },
});

// This will set light / dark mode on load...
initializeTheme();
