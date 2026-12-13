import {
    Bold,
    Eraser,
    Image as ImageIcon,
    Italic,
    Link2,
    List,
    ListOrdered,
    Pilcrow,
    Sparkles,
    Trash2,
} from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { useId, useMemo, useRef, useState } from 'react';
import { MediaPickerDialog } from '@/components/admin/media-picker-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type AdminTranslationKey, useAdminI18n } from '@/lib/admin-i18n';
import { formatFileSize, formatMediaTypeLabel } from '@/lib/media-utils';
import { isPlainRecord, readStringValue } from '@/lib/page-editor-utils';
import type { ValidationIssue } from '@/lib/page-section-registry';
import { sanitizeRestrictedHtml } from '@/lib/public-html';
import { cn } from '@/lib/utils';
import type { EditorMediaReference, MediaPickerItem } from '@/types';

export function formatValidationIssue(
    issue: ValidationIssue | null | undefined,
    t: (
        key: AdminTranslationKey,
        params?: Record<string, string | number>,
    ) => string,
): string | null {
    if (!issue) {
        return null;
    }

    switch (issue.messageKey) {
        case 'required':
            return t('admin.pageEditor.validation.required');
        case 'maxLength':
            return t('admin.pageEditor.validation.maxLength', issue.params);
        case 'range':
            return t('admin.pageEditor.validation.range', issue.params);
        case 'invalidUrl':
            return t('admin.pageEditor.validation.invalidUrl');
        case 'mediaRequired':
            return t('admin.pageEditor.validation.mediaRequired');
        case 'minItems':
            return t('admin.pageEditor.validation.minItems', issue.params);
        case 'activeSlideRequired':
            return t('admin.pageEditor.validation.activeSlideRequired');
        case 'clientsVisibleEmpty':
            return t('admin.pageEditor.validation.clientsVisibleEmpty');
        case 'server':
            return issue.serverMessage ?? t('common.somethingWentWrong');
    }
}

export function findFieldIssue(
    issues: readonly ValidationIssue[],
    field: string,
): ValidationIssue | null {
    return issues.find((issue) => issue.field === field) ?? null;
}

export function AdminTextarea({
    className,
    ...props
}: ComponentProps<'textarea'>) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                'flex min-h-22 w-full min-w-0 rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
                className,
            )}
            {...props}
        />
    );
}

interface FieldWrapperProps {
    label: string;
    htmlFor?: string;
    optional?: boolean;
    charCount?: number;
    maxLength?: number;
    hint?: string;
    error?: string | null;
    children: ReactNode;
    className?: string;
}

export function FieldWrapper({
    label,
    htmlFor,
    optional = false,
    charCount,
    maxLength,
    hint,
    error,
    children,
    className,
}: FieldWrapperProps) {
    const { t } = useAdminI18n();
    const overLimit =
        typeof charCount === 'number' &&
        typeof maxLength === 'number' &&
        charCount > maxLength;

    return (
        <div className={cn('space-y-1.5', className)}>
            <div className="flex items-center justify-between gap-2">
                <Label
                    htmlFor={htmlFor}
                    className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
                >
                    <span>{label}</span>
                    {optional ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            {t('admin.pageEditor.form.optionalBadge')}
                        </span>
                    ) : null}
                </Label>

                {typeof charCount === 'number' &&
                typeof maxLength === 'number' ? (
                    <span
                        className={cn(
                            'text-[11px] tabular-nums',
                            overLimit
                                ? 'font-semibold text-destructive'
                                : 'text-muted-foreground',
                        )}
                    >
                        {charCount}/{maxLength}
                    </span>
                ) : null}
            </div>

            {children}

            {error ? (
                <p className="text-xs font-medium text-destructive">{error}</p>
            ) : hint ? (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {hint}
                </p>
            ) : null}
        </div>
    );
}

interface TextFieldProps {
    label: string;
    value: string | null | undefined;
    onChange: (next: string) => void;
    maxLength: number;
    optional?: boolean;
    multiline?: boolean;
    rows?: number;
    placeholder?: string;
    hint?: string;
    issue?: ValidationIssue | null;
    dataTest?: string;
    className?: string;
}

export function TextFieldControl({
    label,
    value,
    onChange,
    maxLength,
    optional = false,
    multiline = false,
    rows = 3,
    placeholder,
    hint,
    issue,
    dataTest,
    className,
}: TextFieldProps) {
    const { t } = useAdminI18n();
    const id = useId();
    const text = typeof value === 'string' ? value : '';
    const error = formatValidationIssue(issue, t);

    return (
        <FieldWrapper
            label={label}
            htmlFor={id}
            optional={optional}
            charCount={text.length}
            maxLength={maxLength}
            hint={hint}
            error={error}
            className={className}
        >
            {multiline ? (
                <AdminTextarea
                    id={id}
                    rows={rows}
                    value={text}
                    placeholder={placeholder}
                    aria-invalid={Boolean(error)}
                    data-test={dataTest}
                    onChange={(event) => onChange(event.target.value)}
                />
            ) : (
                <Input
                    id={id}
                    type="text"
                    value={text}
                    placeholder={placeholder}
                    aria-invalid={Boolean(error)}
                    data-test={dataTest}
                    className="rounded-xl"
                    onChange={(event) => onChange(event.target.value)}
                />
            )}
        </FieldWrapper>
    );
}

interface NumberFieldProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    hint?: string;
    issue?: ValidationIssue | null;
    dataTest?: string;
    onChange: (next: number) => void;
}

export function NumberFieldControl({
    label,
    value,
    min,
    max,
    step = 100,
    hint,
    issue,
    dataTest,
    onChange,
}: NumberFieldProps) {
    const { t } = useAdminI18n();
    const id = useId();
    const error = formatValidationIssue(issue, t);

    return (
        <FieldWrapper label={label} htmlFor={id} hint={hint} error={error}>
            <Input
                id={id}
                type="number"
                min={min}
                max={max}
                step={step}
                value={Number.isFinite(value) ? value : 0}
                aria-invalid={Boolean(error)}
                data-test={dataTest}
                className="rounded-xl tabular-nums"
                onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    onChange(Number.isNaN(parsed) ? 0 : parsed);
                }}
            />
        </FieldWrapper>
    );
}

interface MediaFieldControlProps {
    label: string;
    mediaId: number | null;
    altText: string | null;
    altMaxLength: number;
    nullable?: boolean;
    disabledHint?: string;
    mediaReferences: Record<string, EditorMediaReference>;
    onMediaResolved: (media: MediaPickerItem) => void;
    onChangeMedia: (nextMediaId: number | null, nextAlt: string | null) => void;
    onChangeAlt: (nextAlt: string) => void;
    mediaIssue?: ValidationIssue | null;
    altIssue?: ValidationIssue | null;
    dataTestPrefix?: string;
}

export function MediaFieldControl({
    label,
    mediaId,
    altText,
    altMaxLength,
    nullable = false,
    disabledHint,
    mediaReferences,
    onMediaResolved,
    onChangeMedia,
    onChangeAlt,
    mediaIssue,
    altIssue,
    dataTestPrefix,
}: MediaFieldControlProps) {
    const { t } = useAdminI18n();
    const [pickerOpen, setPickerOpen] = useState(false);

    const media =
        typeof mediaId === 'number' && mediaId > 0
            ? (mediaReferences[String(mediaId)] ?? null)
            : null;
    const mediaError = formatValidationIssue(mediaIssue, t);
    const altValue = typeof altText === 'string' ? altText : '';

    const handlePick = (picked: MediaPickerItem) => {
        onMediaResolved(picked);
        const currentAltTrimmed = altValue.trim();
        const previousDefaultAlt = media?.alt_text?.trim() ?? '';
        const shouldAutofillAlt =
            currentAltTrimmed === '' ||
            (previousDefaultAlt !== '' &&
                currentAltTrimmed === previousDefaultAlt);
        const nextAlt = shouldAutofillAlt ? picked.alt_text : altValue;
        onChangeMedia(picked.id, nextAlt.slice(0, altMaxLength));
    };

    return (
        <div className="space-y-3 rounded-2xl border border-border/75 bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">
                        {label}
                    </span>
                    {nullable ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            {t('admin.pageEditor.form.optionalBadge')}
                        </span>
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-pick`
                                : undefined
                        }
                        onClick={() => setPickerOpen(true)}
                        className="h-8 rounded-full px-3 text-xs"
                    >
                        <ImageIcon className="size-3.5" />
                        {mediaId
                            ? t('admin.pageEditor.action.replaceMedia')
                            : t('admin.pageEditor.action.chooseMedia')}
                    </Button>

                    {nullable && mediaId !== null ? (
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            data-test={
                                dataTestPrefix
                                    ? `${dataTestPrefix}-clear`
                                    : undefined
                            }
                            onClick={() => onChangeMedia(null, null)}
                            className="h-8 rounded-full px-2.5 text-xs text-muted-foreground hover:text-destructive"
                        >
                            <Trash2 className="size-3.5" />
                            {t('admin.pageEditor.action.clearMedia')}
                        </Button>
                    ) : null}
                </div>
            </div>

            {disabledHint ? (
                <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                    {disabledHint}
                </p>
            ) : null}

            {mediaId !== null && mediaId > 0 ? (
                media ? (
                    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card p-2.5">
                        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-muted/40 p-1">
                            <img
                                src={media.url}
                                alt={altValue || media.alt_text}
                                className="max-h-full max-w-full object-contain"
                                loading="lazy"
                            />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate font-semibold text-foreground">
                                    {media.original_name}
                                </span>
                                <code className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                                    #{media.id}
                                </code>
                                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {formatMediaTypeLabel(media.mime_type)}
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                {formatFileSize(media.size)} · {media.alt_text}
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-border/80 bg-card p-3 text-xs">
                        <ImageIcon className="size-4 text-muted-foreground" />
                        <span className="font-medium text-foreground">
                            {t('admin.pageEditor.field.mediaMissing', {
                                id: mediaId,
                            })}
                        </span>
                    </div>
                )
            ) : (
                <div className="rounded-xl border border-dashed border-border/80 bg-background/60 px-3.5 py-3 text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">
                        {t('admin.pageEditor.form.noMediaSelected')}
                    </p>
                    <p className="mt-0.5 text-[11px]">
                        {t('admin.pageEditor.form.mediaPickerHint')}
                    </p>
                </div>
            )}

            {mediaError ? (
                <p className="text-xs font-medium text-destructive">
                    {mediaError}
                </p>
            ) : null}

            {!nullable || mediaId !== null ? (
                <TextFieldControl
                    label={t('admin.pageEditor.prop.altText')}
                    value={altValue}
                    maxLength={altMaxLength}
                    optional={nullable && mediaId === null}
                    issue={altIssue}
                    dataTest={
                        dataTestPrefix ? `${dataTestPrefix}-alt` : undefined
                    }
                    onChange={onChangeAlt}
                />
            ) : null}

            <MediaPickerDialog
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                selectedMediaId={mediaId}
                onSelect={handlePick}
            />
        </div>
    );
}

interface CtaFieldGroupProps {
    title: string;
    value: unknown;
    nullable?: boolean;
    labelIssue?: ValidationIssue | null;
    urlIssue?: ValidationIssue | null;
    dataTestPrefix?: string;
    onChange: (next: { label: string; url: string } | null) => void;
}

export function CtaFieldGroup({
    title,
    value,
    nullable = true,
    labelIssue,
    urlIssue,
    dataTestPrefix,
    onChange,
}: CtaFieldGroupProps) {
    const { t } = useAdminI18n();
    const toggleId = useId();
    const ctaRecord = isPlainRecord(value) ? value : null;
    const isEnabled = !nullable || ctaRecord !== null;

    const currentLabel =
        ctaRecord && typeof ctaRecord.label === 'string' ? ctaRecord.label : '';
    const currentUrl =
        ctaRecord && typeof ctaRecord.url === 'string' ? ctaRecord.url : '';

    return (
        <div className="space-y-3 rounded-2xl border border-border/75 bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Link2 className="size-3.5 text-muted-foreground" />
                    <span>{title}</span>
                    {nullable ? (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            {t('admin.pageEditor.form.optionalBadge')}
                        </span>
                    ) : null}
                </div>

                {nullable ? (
                    <label
                        htmlFor={toggleId}
                        className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground"
                    >
                        <Checkbox
                            id={toggleId}
                            checked={isEnabled}
                            data-test={
                                dataTestPrefix
                                    ? `${dataTestPrefix}-toggle`
                                    : undefined
                            }
                            onCheckedChange={(checked) => {
                                if (checked === true) {
                                    onChange({
                                        label:
                                            readStringValue(currentLabel) ??
                                            'Contact Us',
                                        url:
                                            readStringValue(currentUrl) ??
                                            '/contact',
                                    });
                                } else {
                                    onChange(null);
                                }
                            }}
                        />
                        <span>{t('admin.pageEditor.form.enableCta')}</span>
                    </label>
                ) : null}
            </div>

            {isEnabled ? (
                <div className="grid gap-3 sm:grid-cols-2">
                    <TextFieldControl
                        label={t('admin.pageEditor.form.ctaLabel')}
                        value={currentLabel}
                        maxLength={40}
                        issue={labelIssue}
                        dataTest={
                            dataTestPrefix
                                ? `${dataTestPrefix}-label`
                                : undefined
                        }
                        onChange={(nextLabel) =>
                            onChange({
                                label: nextLabel,
                                url: currentUrl,
                            })
                        }
                    />
                    <TextFieldControl
                        label={t('admin.pageEditor.form.ctaUrl')}
                        value={currentUrl}
                        maxLength={255}
                        placeholder="/contact"
                        hint={t('admin.pageEditor.form.safeUrlHint')}
                        issue={urlIssue}
                        dataTest={
                            dataTestPrefix ? `${dataTestPrefix}-url` : undefined
                        }
                        onChange={(nextUrl) =>
                            onChange({
                                label: currentLabel,
                                url: nextUrl,
                            })
                        }
                    />
                </div>
            ) : null}
        </div>
    );
}

interface RestrictedRichTextFieldProps {
    label: string;
    value: string;
    mode: 'block' | 'inline';
    maxLength: number;
    issue?: ValidationIssue | null;
    dataTest?: string;
    onChange: (next: string) => void;
}

export function RestrictedRichTextField({
    label,
    value,
    mode,
    maxLength,
    issue,
    dataTest,
    onChange,
}: RestrictedRichTextFieldProps) {
    const { t } = useAdminI18n();
    const id = useId();
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const [tab, setTab] = useState<'source' | 'preview'>('source');
    const error = formatValidationIssue(issue, t);

    const sanitizedPreview = useMemo(
        () => sanitizeRestrictedHtml(value, mode),
        [value, mode],
    );

    const wrapSelection = (
        openTag: string,
        closeTag: string,
        fallback: string,
    ) => {
        const el = textareaRef.current;
        if (!el) {
            onChange(`${value}${openTag}${fallback}${closeTag}`);
            return;
        }

        const start = el.selectionStart ?? value.length;
        const end = el.selectionEnd ?? value.length;
        const selected = value.slice(start, end) || fallback;
        const next = `${value.slice(0, start)}${openTag}${selected}${closeTag}${value.slice(end)}`;
        onChange(next);
    };

    const insertLink = () => {
        wrapSelection('<a href="/contact">', '</a>', 'Link');
    };

    return (
        <FieldWrapper
            label={label}
            htmlFor={id}
            charCount={value.length}
            maxLength={maxLength}
            hint={
                mode === 'block'
                    ? t('admin.pageEditor.form.richTextBlockHint')
                    : t('admin.pageEditor.form.richTextInlineHint')
            }
            error={error}
        >
            <div className="overflow-hidden rounded-2xl border border-input bg-background/60">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/75 bg-muted/35 px-2.5 py-2">
                    <div className="flex flex-wrap items-center gap-1">
                        {mode === 'block' ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                title="<p>"
                                onClick={() =>
                                    wrapSelection('<p>', '</p>', 'Paragraph')
                                }
                                className="h-7 rounded-lg px-2 text-xs"
                            >
                                <Pilcrow className="size-3.5" />
                            </Button>
                        ) : null}
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="<strong>"
                            onClick={() =>
                                wrapSelection('<strong>', '</strong>', 'Teks')
                            }
                            className="h-7 rounded-lg px-2 text-xs"
                        >
                            <Bold className="size-3.5" />
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="<em>"
                            onClick={() =>
                                wrapSelection('<em>', '</em>', 'Teks')
                            }
                            className="h-7 rounded-lg px-2 text-xs"
                        >
                            <Italic className="size-3.5" />
                        </Button>
                        {mode === 'block' ? (
                            <>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    title="<ul>"
                                    onClick={() =>
                                        wrapSelection(
                                            '<ul><li>',
                                            '</li></ul>',
                                            'Item',
                                        )
                                    }
                                    className="h-7 rounded-lg px-2 text-xs"
                                >
                                    <List className="size-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    title="<ol>"
                                    onClick={() =>
                                        wrapSelection(
                                            '<ol><li>',
                                            '</li></ol>',
                                            'Item',
                                        )
                                    }
                                    className="h-7 rounded-lg px-2 text-xs"
                                >
                                    <ListOrdered className="size-3.5" />
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    title="<a href>"
                                    onClick={insertLink}
                                    className="h-7 rounded-lg px-2 text-xs"
                                >
                                    <Link2 className="size-3.5" />
                                </Button>
                            </>
                        ) : null}
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                                onChange(sanitizeRestrictedHtml(value, mode))
                            }
                            className="h-7 rounded-lg px-2 text-[11px]"
                        >
                            <Eraser className="size-3" />
                            {t('admin.pageEditor.form.richTextClean')}
                        </Button>
                    </div>

                    <div className="flex items-center gap-1 rounded-full bg-background p-0.5">
                        <button
                            type="button"
                            onClick={() => setTab('source')}
                            className={cn(
                                'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                                tab === 'source'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {t('admin.pageEditor.form.richTextSource')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('preview')}
                            className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                                tab === 'preview'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <Sparkles className="size-3" />
                            {t('admin.pageEditor.form.richTextRendered')}
                        </button>
                    </div>
                </div>

                {tab === 'source' ? (
                    <textarea
                        ref={textareaRef}
                        id={id}
                        rows={mode === 'block' ? 5 : 2}
                        value={value}
                        aria-invalid={Boolean(error)}
                        data-test={dataTest}
                        onChange={(event) => onChange(event.target.value)}
                        className="w-full resize-y border-0 bg-transparent px-3 py-2.5 font-mono text-xs leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
                    />
                ) : (
                    <div
                        className="prose prose-sm dark:prose-invert max-w-none px-3.5 py-3 text-sm leading-relaxed text-foreground"
                        // Sanitized strictly through sanitizeRestrictedHtml() allowlist
                        dangerouslySetInnerHTML={{
                            __html: sanitizedPreview || '<p>—</p>',
                        }}
                    />
                )}
            </div>
        </FieldWrapper>
    );
}
