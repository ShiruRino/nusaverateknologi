import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useAdminI18n } from '@/lib/admin-i18n';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const { t } = useAdminI18n();

    return (
        <>
            <Head title={t('auth.verifyEmail.headTitle')} />

            {status === 'verification-link-sent' && (
                <div className="mb-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-center text-sm font-medium text-emerald-700 dark:text-emerald-300">
                    {t('auth.verifyEmail.sentNotice')}
                </div>
            )}

            <Form {...send.form()} className="space-y-4 text-center">
                {({ processing }) => (
                    <>
                        <Button
                            disabled={processing}
                            className="h-10 w-full rounded-xl font-semibold"
                        >
                            {processing && <Spinner />}
                            {t('auth.verifyEmail.resendButton')}
                        </Button>

                        <div className="border-t border-border/70 pt-4">
                            <TextLink
                                href={logout()}
                                method="post"
                                as="button"
                                className="mx-auto block cursor-pointer text-xs font-medium text-muted-foreground hover:text-destructive"
                            >
                                {t('auth.verifyEmail.logout')}
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verify your email',
    titleKey: 'auth.verifyEmail.title' as const,
    description:
        'Please verify your email address by clicking the link we just emailed to you.',
    descriptionKey: 'auth.verifyEmail.description' as const,
};
