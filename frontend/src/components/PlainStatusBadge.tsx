import React from 'react';
import { CheckCircle2, Eye, AlertCircle } from 'lucide-react';

interface PlainStatusBadgeProps {
  status: 'All good' | 'Keep an eye' | 'Needs action' | string;
}

export const PlainStatusBadge: React.FC<PlainStatusBadgeProps> = ({ status }) => {
  if (status === 'Needs action') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-alert-soft text-alert border border-alert/20">
        <AlertCircle className="w-4 h-4" strokeWidth={1.5} />
        Needs action
      </span>
    );
  }
  if (status === 'Keep an eye') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-watch-soft text-watch border border-watch/20">
        <Eye className="w-4 h-4" strokeWidth={1.5} />
        Keep an eye
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-normal-soft text-normal border border-normal/20">
      <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
      All good
    </span>
  );
};
