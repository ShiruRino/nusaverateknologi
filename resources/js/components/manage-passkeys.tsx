import { router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { destroy } from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyRegistrationController';
import Heading from '@/components/heading';
import PasskeyItem from '@/components/passkey-item';
import PasskeyRegistration from '@/components/passkey-register';
import { useAdminI18n } from '@/lib/admin-i18n';
import type { Passkey } from '@/types/auth';

export type Props = {
    canManagePasskeys?: boolean;
    passkeys?: Passkey[];
};

const EmptyState = () => {
    const { t } = useAdminI18n();

    return (
        <div className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <KeyRound className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
                {t('settings.passkeys.emptyTitle')}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
                {t('settings.passkeys.emptyDesc')}
            </p>
        </div>
    );
};

export default function ManagePasskeys(props: Props) {
    const { t } = useAdminI18n();
    const passkeys = props.passkeys ?? [];

    const handleDelete = (id: number, onError: () => void) => {
        router.delete(destroy.url(id), {
            preserveScroll: true,
            onError,
        });
    };

    const handleRegisterSuccess = () => {
        router.reload();
    };

    if (!(props.canManagePasskeys ?? false)) {
        return null;
    }

    return (
        <div className="space-y-6 border-t border-border/70 pt-8">
            <Heading
                variant="small"
                title={t('settings.passkeys.heading')}
                description={t('settings.passkeys.description')}
            />

            <div className="overflow-hidden rounded-2xl border border-border/80 bg-background/50">
                {passkeys.length > 0 ? (
                    passkeys.map((passkey) => (
                        <PasskeyItem
                            key={passkey.id}
                            passkey={passkey}
                            onDelete={handleDelete}
                        />
                    ))
                ) : (
                    <EmptyState />
                )}
            </div>

            <PasskeyRegistration onSuccess={handleRegisterSuccess} />
        </div>
    );
}
