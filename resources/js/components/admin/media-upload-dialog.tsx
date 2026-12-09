import { useForm } from '@inertiajs/react';
import { AlertCircle, ImagePlus, Upload, X } from 'lucide-react';
import {
    type ChangeEvent,
    type DragEvent,
    type FormEvent,
    useEffect,
    useRef,
    useState,
} from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useAdminI18n } from '@/lib/admin-i18n';
import { formatFileSize, suggestAltTextFromFilename } from '@/lib/media-utils';
import { cn } from '@/lib/utils';
import { store as mediaStore } from '@/routes/admin/media';

interface MediaUploadDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    maxUploadKb: number;
}

export function MediaUploadDialog({
    open,
    onOpenChange,
    maxUploadKb,
}: MediaUploadDialogProps) {
    const { t } = useAdminI18n();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const {
        data,
        setData,
        post,
        processing,
        errors,
        progress,
        reset,
        clearErrors,
    } = useForm<{
        file: File | null;
        alt_text: string;
    }>({
        file: null,
        alt_text: '',
    });

    useEffect(() => {
        if (!data.file) {
            setPreviewUrl(null);

            return;
        }

        const objectUrl = URL.createObjectURL(data.file);
        setPreviewUrl(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [data.file]);

    const maxMb = Math.max(1, Math.round(maxUploadKb / 1024));

    const handleClose = (nextOpen: boolean) => {
        if (processing) {
            return;
        }

        if (!nextOpen) {
            reset();
            clearErrors();
            setIsDragging(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }

        onOpenChange(nextOpen);
    };

    const assignFile = (file: File | null) => {
        clearErrors('file');
        setData('file', file);

        if (file && data.alt_text.trim() === '') {
            setData('alt_text', suggestAltTextFromFilename(file.name));
        }
    };

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] ?? null;
        assignFile(selected);
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);

        const dropped = event.dataTransfer.files?.[0] ?? null;
        if (dropped) {
            assignFile(dropped);
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        post(mediaStore.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                clearErrors();
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                onOpenChange(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="rounded-[20px] sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t('admin.media.upload.title')}</DialogTitle>
                    <DialogDescription>
                        {t('admin.media.upload.description', { maxMb })}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div
                        onDragOver={(event) => {
                            event.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        className={cn(
                            'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors',
                            isDragging
                                ? 'border-brand-primary bg-brand-primary/8'
                                : 'border-border/80 bg-muted/25 hover:border-brand-primary/50',
                            errors.file &&
                                'border-destructive/60 bg-destructive/5',
                        )}
                    >
                        <input
                            ref={fileInputRef}
                            id="media-upload-file"
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
                            onChange={handleFileChange}
                            disabled={processing}
                            className="sr-only"
                        />

                        {data.file && previewUrl ? (
                            <div className="flex w-full flex-col items-center gap-3">
                                <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-muted/40 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:12px_12px] p-3 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)]">
                                    <img
                                        src={previewUrl}
                                        alt={data.alt_text || data.file.name}
                                        className="max-h-full max-w-full object-contain"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="icon"
                                        disabled={processing}
                                        onClick={() => {
                                            assignFile(null);
                                            if (fileInputRef.current) {
                                                fileInputRef.current.value = '';
                                            }
                                        }}
                                        aria-label={t(
                                            'admin.media.upload.changeFile',
                                        )}
                                        className="absolute top-2 right-2 size-7 rounded-full"
                                    >
                                        <X className="size-3.5" />
                                    </Button>
                                </div>
                                <div className="flex w-full items-center justify-between gap-2 text-left text-xs">
                                    <span className="truncate font-medium text-foreground">
                                        {data.file.name}
                                    </span>
                                    <span className="shrink-0 text-muted-foreground tabular-nums">
                                        {formatFileSize(data.file.size)}
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={processing}
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    className="rounded-full text-xs"
                                >
                                    {t('admin.media.upload.changeFile')}
                                </Button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                disabled={processing}
                                onClick={() => fileInputRef.current?.click()}
                                className="flex w-full flex-col items-center gap-2 py-4 focus-visible:outline-none"
                            >
                                <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-primary/14 text-brand-secondary dark:text-brand-primary">
                                    <ImagePlus className="size-5" />
                                </span>
                                <span className="text-sm font-semibold text-foreground">
                                    {t('admin.media.upload.dropzoneTitle')}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {t('admin.media.upload.dropzoneHint', {
                                        maxMb,
                                    })}
                                </span>
                            </button>
                        )}
                    </div>

                    {errors.file ? (
                        <Alert
                            variant="destructive"
                            className="rounded-xl py-2.5"
                        >
                            <AlertCircle className="size-4" />
                            <AlertDescription className="text-xs">
                                {errors.file}
                            </AlertDescription>
                        </Alert>
                    ) : null}

                    <div className="space-y-1.5">
                        <Label htmlFor="media-upload-alt">
                            {t('admin.media.upload.altLabel')}
                        </Label>
                        <Input
                            id="media-upload-alt"
                            type="text"
                            maxLength={255}
                            required
                            disabled={processing}
                            value={data.alt_text}
                            onChange={(event) => {
                                clearErrors('alt_text');
                                setData('alt_text', event.target.value);
                            }}
                            placeholder={t('admin.media.upload.altPlaceholder')}
                            className="rounded-xl"
                        />
                        <p className="text-xs text-muted-foreground">
                            {t('admin.media.upload.altHint')}
                        </p>
                        {errors.alt_text ? (
                            <p className="text-xs font-medium text-destructive">
                                {errors.alt_text}
                            </p>
                        ) : null}
                    </div>

                    {progress ? (
                        <div className="space-y-1">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full bg-brand-primary transition-all"
                                    style={{
                                        width: `${progress.percentage ?? 0}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ) : null}

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={processing}
                            onClick={() => handleClose(false)}
                            className="rounded-full"
                        >
                            {t('admin.media.upload.cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                processing ||
                                !data.file ||
                                data.alt_text.trim() === ''
                            }
                            className="rounded-full"
                        >
                            {processing ? (
                                <>
                                    <Spinner className="size-3.5" />
                                    {t('admin.media.upload.uploading')}
                                </>
                            ) : (
                                <>
                                    <Upload className="size-3.5" />
                                    {t('admin.media.upload.submit')}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
