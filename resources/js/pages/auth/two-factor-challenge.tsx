import { Form, Head, setLayoutProps } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useMemo, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { useAdminI18n } from '@/lib/admin-i18n';
import { store } from '@/routes/two-factor/login';

export default function TwoFactorChallenge() {
    const { t } = useAdminI18n();
    const [showRecoveryInput, setShowRecoveryInput] = useState<boolean>(false);
    const [code, setCode] = useState<string>('');

    const authConfigContent = useMemo<{
        title: string;
        description: string;
        toggleText: string;
    }>(() => {
        if (showRecoveryInput) {
            return {
                title: t('auth.twoFactor.recoveryTitle'),
                description: t('auth.twoFactor.recoveryDescription'),
                toggleText: t('auth.twoFactor.recoveryToggle'),
            };
        }

        return {
            title: t('auth.twoFactor.codeTitle'),
            description: t('auth.twoFactor.codeDescription'),
            toggleText: t('auth.twoFactor.codeToggle'),
        };
    }, [showRecoveryInput, t]);

    setLayoutProps({
        title: authConfigContent.title,
        description: authConfigContent.description,
    });

    const toggleRecoveryMode = (clearErrors: () => void): void => {
        setShowRecoveryInput(!showRecoveryInput);
        clearErrors();
        setCode('');
    };

    return (
        <>
            <Head title={t('auth.twoFactor.headTitle')} />

            <div className="space-y-6">
                <Form
                    {...store.form()}
                    className="space-y-4"
                    resetOnError
                    resetOnSuccess={!showRecoveryInput}
                >
                    {({ errors, processing, clearErrors }) => (
                        <>
                            {showRecoveryInput ? (
                                <>
                                    <Input
                                        name="recovery_code"
                                        type="text"
                                        placeholder={t(
                                            'auth.twoFactor.recoveryPlaceholder',
                                        )}
                                        autoFocus={showRecoveryInput}
                                        required
                                        className="h-10 rounded-xl"
                                    />
                                    <InputError
                                        message={errors.recovery_code}
                                    />
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center space-y-3 text-center">
                                    <div className="flex w-full items-center justify-center">
                                        <InputOTP
                                            name="code"
                                            maxLength={OTP_MAX_LENGTH}
                                            value={code}
                                            onChange={(value) => setCode(value)}
                                            disabled={processing}
                                            pattern={REGEXP_ONLY_DIGITS}
                                            autoFocus
                                        >
                                            <InputOTPGroup>
                                                {Array.from(
                                                    { length: OTP_MAX_LENGTH },
                                                    (_, index) => (
                                                        <InputOTPSlot
                                                            key={index}
                                                            index={index}
                                                        />
                                                    ),
                                                )}
                                            </InputOTPGroup>
                                        </InputOTP>
                                    </div>
                                    <InputError message={errors.code} />
                                </div>
                            )}

                            <Button
                                type="submit"
                                className="h-10 w-full rounded-xl font-semibold"
                                disabled={processing}
                            >
                                {t('auth.twoFactor.submit')}
                            </Button>

                            <div className="border-t border-border/70 pt-4 text-center text-xs text-muted-foreground">
                                <span>{t('auth.twoFactor.orPrefix')} </span>
                                <button
                                    type="button"
                                    className="cursor-pointer font-medium text-brand-secondary underline decoration-brand-primary/40 underline-offset-4 transition-colors hover:text-brand-primary dark:text-brand-primary"
                                    onClick={() =>
                                        toggleRecoveryMode(clearErrors)
                                    }
                                >
                                    {authConfigContent.toggleText}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}
