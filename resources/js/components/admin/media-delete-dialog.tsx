import { router } from '@inertiajs/react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useAdminI18n } from '@/lib/admin-i18n';
import { formatFileSize } from '@/lib/media-utils';
import { destroy as mediaDestroy } from '@/routes/admin/media';
import type { MediaItem } from '@/types';

interface MediaDeleteDialogProps {
    media: MediaItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onDeleted?: () => void;
}

export function MediaDeleteDialog({
    media,
    open,
    onOpenChange,
    onDeleted,
}: MediaDeleteDialogProps) {
    const { t } = useAdminI18n();
    const [deleting, setDeleting] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    if (!media) {
        return null;
    }

    const handleOpenChange = (nextOpen: boolean) => {
        if (deleting) {
            return;
        }

        if (!nextOpen) {
            setErrorMessage(null);
        }

        onOpenChange(nextOpen);
    };

    const handleConfirmDelete = () => {
        setErrorMessage(null);
        setDeleting(true);

        router.delete(mediaDestroy.url(media.id), {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                onDeleted?.();
            },
            onError: (errors) => {
                setErrorMessage(
                    errors.media ?? t('admin.media.delete.inUseBlocked'),
                );
            },
            onFinish: () => {
                setDeleting(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogContent className="rounded-[20px] sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('admin.media.delete.title')}</DialogTitle>
                    <DialogDescription>
                        {t('admin.media.delete.description')}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-muted/30 p-3">
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-background p-1.5">
                        <img
                            src={media.url}
                            alt={media.alt_text}
                            className="max-h-full max-w-full object-contain"
                        />
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                            {media.original_name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                            {media.alt_text}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                            #{media.id} · {formatFileSize(media.size)}
                        </p>
                    </div>
                </div>

                {media.is_used || errorMessage ? (
                    <Alert variant="destructive" className="rounded-xl">
                        <AlertTriangle className="size-4" />
                        <AlertDescription className="text-xs">
                            {errorMessage ??
                                t('admin.media.delete.inUseBlocked')}
                        </AlertDescription>
                    </Alert>
                ) : null}

                <DialogFooter className="pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={deleting}
                        onClick={() => handleOpenChange(false)}
                        className="rounded-full"
                    >
                        {t('admin.media.delete.cancel')}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={deleting || media.is_used}
                        onClick={handleConfirmDelete}
                        className="rounded-full"
                    >
                        {deleting ? (
                            <>
                                <Spinner className="size-3.5" />
                                {t('admin.media.delete.deleting')}
                            </>
                        ) : (
                            <>
                                <Trash2 className="size-3.5" />
                                {t('admin.media.delete.confirm')}
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
