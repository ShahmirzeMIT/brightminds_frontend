import type { ReactNode } from 'react';
export const PageHeader = ({ title, subtitle, extra, icon }: { title: string; subtitle?: string; extra?: ReactNode; icon?: ReactNode }) => (
  <div className="bm-page-head">
    <div className="bm-page-head-text">
      {icon && <span className="bm-card-icon bm-page-icon">{icon}</span>}
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
    </div>
    {extra && <div className="bm-page-head-extra">{extra}</div>}
  </div>
);
