import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="zc-layout-page-header">
      <div className="zc-layout-page-header__start">
        <h1 className="zc-layout-page-header__title">{title}</h1>
        {description && (
          <p className="zc-layout-page-header__description">{description}</p>
        )}
      </div>
      {action && <div className="zc-layout-page-header__action">{action}</div>}
    </div>
  );
}
