import { Form, Head } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminI18n } from '@/lib/admin-i18n';
import { login } from '@/routes';
import { email } from '@/routes/password';

export default function ForgotPassword({ status }: { status?: string }) {
    const { t } = useAdminI18n();

    return (
        <>
            <Head title={t('auth.forgotPassword.headTitle')} />

            {status && (
                <div className="mb-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-center text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <div className="space-y-5">
                <Form {...email.form()}>
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="email">
                                    {t('auth.forgotPassword.emailLabel')}
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="off"
                                    autoFocus
                                    placeholder={t(
                                        'auth.forgotPassword.emailPlaceholder',
                                    )}
                                    className="h-10 rounded-xl"
                                />

                                <InputError message={errors.email} />
                            </div>

                            <div className="mt-5 flex items-center justify-start">
                                <Button
                                    className="h-10 w-full rounded-xl font-semibold"
                                    disabled={processing}
                                    data-test="email-password-reset-link-button"
                                >
                                    {processing && (
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                    )}
                                    {t('auth.forgotPassword.submit')}
                                </Button>
                            </div>
                        </>
                    )}
                </Form>

                <div className="space-x-1 border-t border-border/70 pt-4 text-center text-xs text-muted-foreground">
                    <span>{t('auth.forgotPassword.backPrompt')}</span>
                    <TextLink
                        href={login()}
                        className="font-medium text-brand-secondary hover:text-brand-primary dark:text-brand-primary"
                    >
                        {t('auth.forgotPassword.backToLogin')}
                    </TextLink>
                </div>
            </div>
        </>
    );
}

ForgotPassword.layout = {
    title: 'Reset your password',
    titleKey: 'auth.forgotPassword.title' as const,
    description:
        'Enter your administrator email to receive a password reset link.',
    descriptionKey: 'auth.forgotPassword.description' as const,
};
