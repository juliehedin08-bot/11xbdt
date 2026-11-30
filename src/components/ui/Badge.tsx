import React from 'react';
import { cn } from '../../lib/utils';
import { RequestStatus } from '../../types';

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  status: RequestStatus;
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, status, ...props }, ref) => {
    const statusStyles = {
      Pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      Processing: "bg-blue-500/10 text-blue-400 border-blue-500/20",
      Verified: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      Completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      Rejected: "bg-red-500/10 text-red-500 border-red-500/20",
    };

    return (
      <div
        ref={ref}
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
          statusStyles[status],
          className
        )}
        {...props}
      >
        {status}
      </div>
    );
  }
);
Badge.displayName = "Badge";
