import type { PostStatus } from '@nova-builder/types';
import { CheckCircle, Clock, FileText, Send, AlertTriangle, CalendarClock } from 'lucide-react';
import { clsx } from 'clsx';

interface Props {
    status: PostStatus;
    size?: 'sm' | 'default';
}

const STATUS_CONFIG: Record<
    PostStatus,
    { label: string; icon: React.ComponentType<{ className?: string }>; className: string }
> = {
    draft: {
        label: 'Draft',
        icon: FileText,
        className: 'border border-border text-muted-foreground bg-transparent'
    },
    needs_approval: {
        label: 'Needs approval',
        icon: Clock,
        className: 'bg-warning/10 text-warning border border-warning/30'
    },
    approved: {
        label: 'Approved',
        icon: CheckCircle,
        className: 'bg-success/10 text-success border border-success/30'
    },
    scheduled: {
        label: 'Scheduled',
        icon: CalendarClock,
        className: 'bg-info/10 text-info border border-info/30'
    },
    published: {
        label: 'Published',
        icon: Send,
        className: 'bg-success/10 text-success border border-success/30'
    },
    failed: {
        label: 'Failed',
        icon: AlertTriangle,
        className: 'bg-destructive/10 text-destructive border border-destructive/30'
    }
};

export const PostStatusBadge = ({ status, size = 'default' }: Props) => {
    const { label, icon: Icon, className } = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
    return (
        <span
            className={clsx(
                'inline-flex items-center gap-1 rounded-full font-medium',
                size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
                className
            )}
        >
            <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
            {label}
        </span>
    );
};
