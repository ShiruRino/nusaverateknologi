import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAdminI18n } from '@/lib/admin-i18n';

type Props = {
    onSuccess: () => void;
};

export default function PasskeyRegistration({ onSuccess }: Props) {
    const { t } = useAdminI18n();
    const [name, setName] = useState(() => {
        const ua = navigator.userAgent;

        const browser = [
            { pattern: /Edg|Edge/, name: 'Edge' },
            { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
            { pattern: /Firefox|FxiOS/, name: 'Firefox' },
            { pattern: /Chrome|CriOS/, name: 'Chrome' },
            { pattern: /Safari/, name: 'Safari' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        const os = [
            { pattern: /iPhone/, name: 'iPhone' },
            { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
            { pattern: /Android/, name: 'Android' },
            { pattern: /Mac/, name: 'Mac' },
            { pattern: /Windows/, name: 'Windows' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        return [browser, os].filter(Boolean).join(' on ') || '';
    });

    const [showForm, setShowForm] = useState(false);
    const { register, isLoading, error, isSupported } = usePasskeyRegister({
        onSuccess: () => {
            setName('');
            setShowForm(false);
            onSuccess();
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            return;
        }

        await register(name);
    };

    const handleCancel = () => {
        setShowForm(false);
        setName('');
    };

    if (!isSupported) {
        return (
            <div className="text-sm text-muted-foreground">
                {t('settings.passkeys.unsupported')}
            </div>
        );
    }

    if (!showForm) {
        return (
            <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => setShowForm(true)}
            >
                {t('settings.passkeys.addButton')}
            </Button>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-border/80 bg-muted/40 p-4"
        >
            <div className="grid gap-2">
                <Label htmlFor="passkey-name">
                    {t('settings.passkeys.nameLabel')}
                </Label>
                <Input
                    id="passkey-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('settings.passkeys.namePlaceholder')}
                    className="h-10 rounded-xl"
                    autoFocus
                />
                <p className="text-xs text-muted-foreground">
                    {t('settings.passkeys.nameHelp')}
                </p>
            </div>

            {error && <InputError message={error} />}

            <div className="flex gap-2">
                <Button
                    type="submit"
                    className="rounded-xl"
                    disabled={isLoading || !name.trim()}
                >
                    {isLoading
                        ? t('settings.passkeys.registering')
                        : t('settings.passkeys.registerButton')}
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    className="rounded-xl"
                    onClick={handleCancel}
                >
                    {t('common.cancel')}
                </Button>
            </div>
        </form>
    );
}
