import { Form, Head, Link, usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useAdminI18n } from '@/lib/admin-i18n';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';

type PageProps = {
    auth: Auth;
};

export default function Profile({
    mustVerifyEmail,
    status,
}: {
    mustVerifyEmail: boolean;
    status?: string;
}) {
    const { auth } = usePage<PageProps>().props;
    const { t } = useAdminI18n();

    return (
        <>
            <Head title={t('settings.profile.headTitle')} />

            <h1 className="sr-only">{t('settings.profile.headTitle')}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={t('settings.profile.heading')}
                    description={t('settings.profile.description')}
                />

                <Form
                    {...ProfileController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    className="space-y-5"
                >
                    {({ processing, errors, recentlySuccessful }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="name">
                                    {t('settings.profile.nameLabel')}
                                </Label>

                                <Input
                                    id="name"
                                    className="h-10 rounded-xl"
                                    defaultValue={auth.user.name}
                                    name="name"
                                    required
                                    autoComplete="name"
                                    placeholder={t(
                                        'settings.profile.namePlaceholder',
                                    )}
                                />

                                <InputError message={errors.name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    {t('settings.profile.emailLabel')}
                                </Label>

                                <Input
                                    id="email"
                                    type="email"
                                    className="h-10 rounded-xl"
                                    defaultValue={auth.user.email}
                                    name="email"
                                    required
                                    autoComplete="username"
                                    placeholder={t(
                                        'settings.profile.emailPlaceholder',
                                    )}
                                />

                                <InputError message={errors.email} />
                            </div>

                            {mustVerifyEmail &&
                                auth.user.email_verified_at === null && (
                                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-sm">
                                        <p className="text-muted-foreground">
                                            {t(
                                                'settings.profile.unverifiedNotice',
                                            )}{' '}
                                            <Link
                                                href={send()}
                                                method="post"
                                                as="button"
                                                className="cursor-pointer font-medium text-brand-secondary underline underline-offset-4 hover:text-brand-primary dark:text-brand-primary"
                                            >
                                                {t(
                                                    'settings.profile.resendVerification',
                                                )}
                                            </Link>
                                        </p>

                                        {status ===
                                            'verification-link-sent' && (
                                            <div className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                                {t(
                                                    'settings.profile.verificationSent',
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                            <div className="flex items-center gap-4 pt-1">
                                <Button
                                    disabled={processing}
                                    className="h-10 rounded-xl px-5 font-semibold"
                                    data-test="update-profile-button"
                                >
                                    {processing && <Spinner />}
                                    {t('settings.profile.save')}
                                </Button>

                                {recentlySuccessful && (
                                    <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                        {t('settings.profile.saved')}
                                    </span>
                                )}
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-brand-primary/25 bg-accent/55 p-4 dark:bg-accent/35">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary/15 text-brand-secondary dark:text-brand-primary">
                    <ShieldCheck className="size-4" />
                </span>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        {t('settings.profile.deletionDisabledTitle')}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        {t('settings.profile.deletionDisabledDesc')}
                    </p>
                </div>
            </div>
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            titleKey: 'settings.profile.headTitle' as const,
            href: edit(),
        },
    ],
};
