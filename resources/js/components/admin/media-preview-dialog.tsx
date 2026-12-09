import { useForm } from '@inertiajs/react';
import { Info, Lock, Save, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { useAdminI18n } from '@/lib/admin-i18n';
import {
    formatDocumentKeyLabel,
    formatFileSize,
    formatMediaDate,
    formatMediaTypeLabel,
} from '@/lib/media-utils';
import { update as mediaUpdate } from '@/routes/admin/media';
import type { MediaItem } from '@/types';

interface MediaPreviewDialogProps {
    media: MediaItem | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onRequestDelete: (media: MediaItem) => void;
}

export function MediaPreviewDialog({
    media,
    open,
    onOpenChange,
    onRequestDelete,
}: MediaPreviewDialogProps) {
    const { locale, dateLocale, t } = useAdminI18n();

    const { data, setData, patch, processing, errors, clearErrors } = useForm({
        alt_text: media?.alt_text ?? '',
    });

    useEffect(() => {
        if (media) {
            setData('alt_text', media.alt_text);
            clearErrors();
        }
    }, [media, setData, clearErrors]);

    if (!media) {
        return null;
    }

    const isDirty = data.alt_text.trim() !== media.alt_text.trim();

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        patch(mediaUpdate.url(media.id), {
            preserveScroll: true,
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[20px] sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{t('admin.media.preview.title')}</DialogTitle>
                    <DialogDescription>
                        {t('admin.media.preview.description')}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 md:grid-cols-12">
                    <div className="flex flex-col gap-3 md:col-span-6">
                        <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-border/80 bg-muted/40 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:12px_12px] p-4 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
                            <img
                                src={media.url}
                                alt={media.alt_text}
                                className="max-h-full max-w-full object-contain"
                            />
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
                            <Info className="mt-0.5 size-4 shrink-0 text-brand-primary" />
                            <span>
                                {t('admin.media.preview.immutableNote')}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 md:col-span-6">
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                            <div className="col-span-2">
                                <dt className="text-muted-foreground">
                                    {t('admin.media.preview.fileName')}
                                </dt>
                                <dd className="mt-0.5 font-medium break-all text-foreground">
                                    {media.original_name}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    {t('admin.media.preview.mediaId')}
                                </dt>
                                <dd className="mt-0.5 font-mono font-semibold text-foreground">
                                    #{media.id}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    {t('admin.media.preview.fileSize')}
                                </dt>
                                <dd className="mt-0.5 font-medium text-foreground tabular-nums">
                                    {formatFileSize(media.size)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    {t('admin.media.preview.fileType')}
                                </dt>
                                <dd className="mt-0.5 font-medium text-foreground">
                                    {formatMediaTypeLabel(media.mime_type)} (
                                    {media.mime_type})
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground">
                                    {t('admin.media.preview.uploadedAt')}
                                </dt>
                                <dd className="mt-0.5 font-medium text-foreground">
                                    {formatMediaDate(
                                        media.created_at,
                                        dateLocale,
                                    )}
                                </dd>
                            </div>
                        </dl>

                        <Separator />

                        <div className="space-y-2">
                            <p className="text-xs font-semibold text-foreground">
                                {t('admin.media.preview.usageTitle')}
                            </p>

                            {media.usages.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                    {media.usages.map((usage) => (
                                        <AdminStatusBadge
                                            key={`${usage.document_key}-${usage.state}`}
                                            tone={
                                                usage.state === 'published'
                                                    ? 'ready'
                                                    : 'pending'
                                            }
                                        >
                                            {formatDocumentKeyLabel(
                                                usage.document_key,
                                                locale,
                                            )}{' '}
                                            ·{' '}
                                            {usage.state === 'published'
                                                ? t(
                                                      'admin.media.state.published',
                                                  )
                                                : t('admin.media.state.draft')}
                                        </AdminStatusBadge>
                                    ))}
                                </div>
                            ) : (
                                <AdminStatusBadge tone="neutral">
                                    {t('admin.media.noUsage')}
                                </AdminStatusBadge>
                            )}
                        </div>

                        <Separator />

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="media-preview-alt">
                                    {t('admin.media.preview.altLabel')}
                                </Label>
                                <Input
                                    id="media-preview-alt"
                                    type="text"
                                    maxLength={255}
                                    required
                                    disabled={processing}
                                    value={data.alt_text}
                                    onChange={(event) => {
                                        clearErrors('alt_text');
                                        setData('alt_text', event.target.value);
                                    }}
                                    className="rounded-xl"
                                />
                                {errors.alt_text ? (
                                    <p className="text-xs font-medium text-destructive">
                                        {errors.alt_text}
                                    </p>
                                ) : null}
                            </div>

                            <Button
                                type="submit"
                                size="sm"
                                disabled={
                                    processing ||
                                    !isDirty ||
                                    data.alt_text.trim() === ''
                                }
                                className="rounded-full"
                            >
                                {processing ? (
                                    <>
                                        <Spinner className="size-3.5" />
                                        {t('admin.media.preview.savingAlt')}
                                    </>
                                ) : (
                                    <>
                                        <Save className="size-3.5" />
                                        {t('admin.media.preview.saveAlt')}
                                    </>
                                )}
                            </Button>
                        </form>

                        {media.is_used ? (
                            <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                                <Lock className="mt-0.5 size-3.5 shrink-0" />
                                <span>
                                    {t('admin.media.preview.deleteInUseNote')}
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>

                <DialogFooter className="flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-between">
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={media.is_used}
                        onClick={() => onRequestDelete(media)}
                        title={
                            media.is_used
                                ? t('admin.media.card.deleteBlockedHint')
                                : undefined
                        }
                        className="rounded-full"
                    >
                        <Trash2 className="size-3.5" />
                        {t('admin.media.card.delete')}
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="rounded-full"
                    >
                        {t('admin.media.preview.close')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
