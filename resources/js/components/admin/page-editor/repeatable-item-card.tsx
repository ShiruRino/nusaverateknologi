import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    ChevronDown,
    ChevronUp,
    Copy,
    Eye,
    EyeOff,
    Trash2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { AdminStatusBadge } from '@/components/admin/admin-status-badge';
import { Button } from '@/components/ui/button';
import { useAdminI18n } from '@/lib/admin-i18n';
import { cn } from '@/lib/utils';

interface RepeatableItemCardProps {
    index: number;
    total: number;
    title: string;
    subtitle?: string | null;
    isActive: boolean;
    issueCount?: number;
    canMoveUp: boolean;
    canMoveDown: boolean;
    canDuplicate: boolean;
    canDelete: boolean;
    canToggleActive?: boolean;
    expanded: boolean;
    onToggleExpand: () => void;
    onToggleActive: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
    dataTestPrefix?: string;
    children: ReactNode;
}

export function RepeatableItemCard({
    index,
    title,
    subtitle,
    isActive,
    issueCount = 0,
    canMoveUp,
    canMoveDown,
    canDuplicate,
    canDelete,
    canToggleActive = true,
    expanded,
    onToggleExpand,
    onToggleActive,
    onMoveUp,
    onMoveDown,
    onDuplicate,
    onDelete,
    dataTestPrefix,
    children,
}: RepeatableItemCardProps) {
    const { t } = useAdminI18n();

    return (
        <div
            data-test={
                dataTestPrefix ? `${dataTestPrefix}-${index}` : undefined
            }
            className={cn(
                'overflow-hidden rounded-2xl border bg-background/70 transition-colors',
                issueCount > 0 ? 'border-destructive/50' : 'border-border/80',
            )}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/25 px-3.5 py-2.5">
                <button
                    type="button"
                    onClick={onToggleExpand}
                    data-test={
                        dataTestPrefix
                            ? `${dataTestPrefix}-${index}-toggle-expand`
                            : undefined
                    }
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-none"
                >
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold text-foreground tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                            {title || `#${index + 1}`}
                        </p>
                        {subtitle ? (
                            <p className="truncate text-[11px] text-muted-foreground">
                                {subtitle}
                            </p>
                        ) : null}
                    </div>

                    {expanded ? (
                        <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                    )}
                </button>

                <div className="flex flex-wrap items-center gap-1">
                    {issueCount > 0 ? (
                        <AdminStatusBadge tone="pending">
                            <AlertCircle className="size-3" />
                            {issueCount}
                        </AdminStatusBadge>
                    ) : null}

                    <Button
                        type="button"
                        size="sm"
                        variant={isActive ? 'secondary' : 'outline'}
                        disabled={!canToggleActive}
                        onClick={onToggleActive}
                        title={t('admin.pageEditor.form.itemActive')}
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-${index}-active`
                                : undefined
                        }
                        className="h-7 rounded-full px-2.5 text-[11px]"
                    >
                        {isActive ? (
                            <Eye className="size-3" />
                        ) : (
                            <EyeOff className="size-3" />
                        )}
                        {isActive ? t('common.active') : t('common.inactive')}
                    </Button>

                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={!canMoveUp}
                        onClick={onMoveUp}
                        aria-label={t('admin.pageEditor.action.moveUp')}
                        title={t('admin.pageEditor.action.moveUp')}
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-${index}-up`
                                : undefined
                        }
                        className="size-7 rounded-full"
                    >
                        <ArrowUp className="size-3.5" />
                    </Button>

                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={!canMoveDown}
                        onClick={onMoveDown}
                        aria-label={t('admin.pageEditor.action.moveDown')}
                        title={t('admin.pageEditor.action.moveDown')}
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-${index}-down`
                                : undefined
                        }
                        className="size-7 rounded-full"
                    >
                        <ArrowDown className="size-3.5" />
                    </Button>

                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={!canDuplicate}
                        onClick={onDuplicate}
                        aria-label={t('admin.pageEditor.action.duplicate')}
                        title={t('admin.pageEditor.action.duplicate')}
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-${index}-duplicate`
                                : undefined
                        }
                        className="size-7 rounded-full"
                    >
                        <Copy className="size-3.5" />
                    </Button>

                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={!canDelete}
                        onClick={onDelete}
                        aria-label={t('admin.pageEditor.action.delete')}
                        title={t('admin.pageEditor.action.delete')}
                        data-test={
                            dataTestPrefix
                                ? `${dataTestPrefix}-${index}-delete`
                                : undefined
                        }
                        className="size-7 rounded-full text-muted-foreground hover:text-destructive"
                    >
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            </div>

            {expanded ? (
                <div className="space-y-4 border-t border-border/70 p-4">
                    {children}
                </div>
            ) : null}
        </div>
    );
}
