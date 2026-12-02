"use client";

import Link from "next/link";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import type { BlogStatus } from "@/lib/blog/schema";

export type BlogTableRow = {
  id: string;
  title: string;
  slug: string;
  status: BlogStatus;
  tags: string[];
  created_at: string;
  updated_at: string;
  published_at?: string | null;
};

export type BlogTableProps = {
  rows: BlogTableRow[];
  onDelete?: (row: BlogTableRow) => void;
  onToggleStatus?: (id: string, next: BlogStatus) => void;
  className?: string;
};

const STATUS_LABEL: Record<BlogStatus, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

/** Badge tone per status (see .zc-badge in table.css). */
const STATUS_TONE: Record<BlogStatus, "info" | "success" | "warning"> = {
  draft: "info",
  published: "success",
  archived: "warning",
};

/** draft → published, published → draft (unpublish), archived → draft (restore). */
function nextStatus(current: BlogStatus): BlogStatus {
  return current === "draft" ? "published" : "draft";
}

const ACTION_LABEL: Record<BlogStatus, string> = {
  draft: "Publish",
  published: "Unpublish",
  archived: "Restore as draft",
};

function formatDate(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BlogTable({
  rows,
  onDelete,
  onToggleStatus,
  className,
}: BlogTableProps) {
  return (
    <div className={className}>
      <div className="zc-table-wrap">
        <table className="zc-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th className="zc-hide-sm">Tags</th>
              <th className="zc-hide-sm">Created</th>
              <th className="zc-hide-sm">Published</th>
              <th className="zc-table__col-actions">
                <span className="zc-sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr aria-hidden="true" style={{ height: '8px' }} />
            <AnimatePresence initial={false}>
              {rows.map((row) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  <td>
                    <div className="zc-blog-cell">
                      <Link
                        href={`/studio/blog/${row.id}`}
                        className="zc-blog-cell__title"
                      >
                        {row.title || "Untitled"}
                      </Link>
                      <span className="zc-blog-cell__slug">/{row.slug}</span>
                    </div>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="zc-badge"
                      data-tone={STATUS_TONE[row.status]}
                      onClick={() =>
                        onToggleStatus?.(row.id, nextStatus(row.status))
                      }
                      title={ACTION_LABEL[row.status]}
                      aria-label={`${STATUS_LABEL[row.status]}. ${ACTION_LABEL[row.status]}`}
                    >
                      {STATUS_LABEL[row.status]}
                    </button>
                  </td>

                  <td className="zc-hide-sm">
                    <div className="zc-blog-tags">
                      {row.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="zc-blog-tag">
                          {tag}
                        </span>
                      ))}
                      {row.tags.length > 3 && (
                        <span className="zc-blog-tag">
                          +{row.tags.length - 3}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="zc-hide-sm zc-table__muted zc-table__nowrap">
                    {formatDate(row.created_at)}
                  </td>
                  <td className="zc-hide-sm zc-table__muted zc-table__nowrap">
                    {formatDate(row.published_at)}
                  </td>

                  <td className="zc-table__col-actions">
                    <div className="zc-table__actions">
                      <Link
                        href={`/studio/blog/${row.id}`}
                        className="zc-table__icon-btn"
                        aria-label={`Edit ${row.title}`}
                      >
                        <PencilSimple size={14} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        className="zc-table__icon-btn"
                        data-tone="danger"
                        onClick={() => onDelete?.(row)}
                        aria-label={`Delete ${row.title}`}
                      >
                        <Trash size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {rows.length === 0 && (
        <div className="zc-table__empty">
          <p>No posts match your filters.</p>
        </div>
      )}
    </div>
  );
}
