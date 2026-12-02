"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MagnifyingGlass,
  PenNib,
  Plus,
  WarningCircle,
} from "@phosphor-icons/react";

import { EmptyState } from "@/components/layout/EmptyState";
import { BlogTable, type BlogTableRow } from "./blog-table";
import { ConfirmDialog } from "./blog-confirm-dialog";
import { Select } from "@/components/ui/select";
import { deleteBlogAction, toggleBlogStatusAction } from "@/lib/blog/actions";
import type { BlogStatus } from "@/lib/blog/schema";

type Filter = "all" | BlogStatus;
type Sort = "newest" | "oldest" | "title";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "archived", label: "Archived" },
];

const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "title", label: "Title A–Z" },
];

/**
 * Client wrapper around the table. The server page can't pass event handlers to a client
 * component, so all interactivity (search, filter, optimistic status, delete) lives here.
 */
export function BlogList({ initialRows }: { initialRows: BlogTableRow[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [toDelete, setToDelete] = useState<BlogTableRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
      all: rows.length,
      published: 0,
      draft: 0,
      archived: 0,
    };
    rows.forEach((r) => (c[r.status] += 1));
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.slug.includes(q) ||
        r.tags.some((t) => t.includes(q))
      );
    });
    return [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      const d =
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === "newest" ? -d : d;
    });
  }, [rows, query, filter, sort]);

  const handleToggle = (id: string, next: BlogStatus) => {
    const previous = rows;
    setError(null);
    setRows((r) =>
      r.map((x) =>
        x.id === id
          ? {
              ...x,
              status: next,
              published_at:
                next === "published"
                  ? (x.published_at ?? new Date().toISOString())
                  : x.published_at,
            }
          : x,
      ),
    );
    startTransition(async () => {
      const res = await toggleBlogStatusAction(id, next);
      if (res.status === "error") {
        setRows(previous);
        setError(res.message ?? "Could not update status.");
      } else {
        router.refresh();
      }
    });
  };

  const handleDelete = () => {
    if (!toDelete) return;
    const target = toDelete;
    const fd = new FormData();
    fd.append("id", target.id);
    startTransition(async () => {
      const res = await deleteBlogAction({ status: "idle" }, fd);
      if (res.status === "error") {
        setError(res.message ?? "Could not delete the post.");
      } else {
        setRows((r) => r.filter((x) => x.id !== target.id));
        router.refresh();
      }
      setToDelete(null);
    });
  };

  const newPost = (
    <Link href="/studio/blog/new" className="zc-btn zc-btn--primary">
      <Plus size={14} weight="bold" aria-hidden="true" /> New post
    </Link>
  );

  return (
    <div className="zc-list-layout">
      {/* Local header: title left, action pinned right. */}
      <header className="zc-list-head">
        <div>
          <h1 className="zc-list-head__title">Blog</h1>
          <p className="zc-list-head__desc">Posts published to zerocraft.in.</p>
        </div>
        {newPost}
      </header>

      {error && (
        <div className="zc-banner" role="alert">
          <WarningCircle size={15} weight="fill" /> {error}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="zc-blog-empty">
          <EmptyState
            icon={<PenNib size={20} />}
            title="No posts yet"
            description="Write a draft, then publish it straight to zerocraft.in."
          />
          {newPost}
        </div>
      ) : (
        <>
          <div className="zc-toolbar" role="search">
            <Select<Filter>
              label="Filter by status"
              value={filter}
              onChange={setFilter}
              options={FILTERS.map((f) => ({
                value: f.value,
                label: f.label,
                meta: counts[f.value],
              }))}
            />
            <span className="zc-toolbar__sep" aria-hidden="true" />
            <label className="zc-toolbar__search">
              <MagnifyingGlass size={15} aria-hidden="true" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posts"
                aria-label="Search posts"
              />
            </label>
            <Select<Sort>
              label="Sort posts"
              align="end"
              value={sort}
              onChange={setSort}
              options={SORTS}
            />
          </div>

          <BlogTable
            rows={visible}
            onDelete={setToDelete}
            onToggleStatus={handleToggle}
          />
        </>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete “${toDelete?.title ?? ""}”?`}
        description="This permanently removes the post from zerocraft.in. This can't be undone."
        confirmLabel="Delete post"
        pending={pending}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}