/* eslint-disable react-hooks/refs */
"use client";

import {
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Controller,
  useForm,
  useWatch,
  type UseFormRegisterReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ArrowSquareOut, Trash, WarningCircle, X } from "@phosphor-icons/react";

import { useDirtyForm } from "@/components/ui/dirty/useDirtyForm";
import { BlogEditor } from "./blog-editor";
import { ConfirmDialog } from "./blog-confirm-dialog";
import {
  blogFormSchema,
  blogStatusOptions,
  slugify,
  type BlogFormValues,
  type BlogStatus,
} from "@/lib/blog/schema";
import {
  createBlogAction,
  deleteBlogAction,
  updateBlogAction,
  type BlogActionState,
} from "@/lib/blog/actions";
import { StatusSelect } from "../ui/status-select";

export type BlogFormMode = "create" | "edit";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  cover_image_url: string | null;
  status: BlogStatus;
  tags: string[] | null;
};

export type BlogFormProps = {
  mode: BlogFormMode;
  post?: BlogPost | null;
  readOnly?: boolean;
};

const IDLE: BlogActionState = { status: "idle" };

function toDefaults(post?: BlogPost | null): BlogFormValues {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    content: post?.content ?? "",
    cover_image_url: post?.cover_image_url ?? "",
    status: post?.status ?? "draft",
    tags: Array.isArray(post?.tags) ? post.tags : [],
  };
}

/** Real word count: strips HTML tags / entities from the editor output. */
function countWords(html: string | null | undefined): number {
  if (!html) return 0;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  return text ? text.split(/\s+/).length : 0;
}

/* ── small pieces ─────────────────────────────────────── */

/**
 * Auto-growing textarea wired to react-hook-form.
 * Height is set from scrollHeight (and `overflow: hidden` in CSS), so the
 * title/excerpt never show an inner scrollbar, in any browser.
 */
function AutoTextarea({
  reg,
  value,
  ...props
}: {
  reg: UseFormRegisterReturn;
  value: string;
} & Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "onChange" | "onBlur" | "name" | "ref"
>) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const fit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(fit, [value, fit]);

  useEffect(() => {
    window.addEventListener("resize", fit);
    void document.fonts?.ready.then(fit);
    return () => window.removeEventListener("resize", fit);
  }, [fit]);

  const { ref: regRef, onChange, ...rest } = reg;

  return (
    <textarea
      {...rest}
      {...props}
      ref={(el) => {
        ref.current = el;
        regRef(el);
      }}
      onChange={(e) => {
        void onChange(e);
        fit();
      }}
    />
  );
}

function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="zc-blog-form__field">
      <label className="zc-blog-form__label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="zc-blog-form__helper">{hint}</p>}
      {error && (
        <p className="zc-blog-form__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function TagInput({
  value,
  onChange,
  disabled,
  max = 8,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  disabled?: boolean;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const tag = raw.trim().toLowerCase();
    setDraft("");
    if (!tag || value.includes(tag) || value.length >= max) return;
    onChange([...value, tag]);
  };

  return (
    <div className="zc-tags" data-disabled={disabled || undefined}>
      {value.map((tag) => (
        <span key={tag} className="zc-tags__chip">
          {tag}
          {!disabled && (
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(value.filter((t) => t !== tag))}
            >
              <X size={10} weight="bold" />
            </button>
          )}
        </span>
      ))}
      {!disabled && value.length < max && (
        <input
          className="zc-tags__input"
          value={draft}
          placeholder={value.length ? "" : "Add a tag…"}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => add(draft)}
        />
      )}
    </div>
  );
}

/* ── form ─────────────────────────────────────────────── */

export function BlogForm({ mode, post, readOnly = false }: BlogFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && !!post;

  const [state, formAction, pending] = useActionState<
    BlogActionState,
    FormData
  >(isEdit ? updateBlogAction : createBlogAction, IDLE);
  const [deleteState, deleteFormAction, deletePending] = useActionState<
    BlogActionState,
    FormData
  >(deleteBlogAction, IDLE);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<BlogFormValues>({
    resolver: zodResolver(blogFormSchema),
    mode: "onChange",
    defaultValues: toDefaults(post),
  });

  /* Slug follows the title until the user edits it by hand. Existing posts never auto-change (URLs!). */
  const title = useWatch({ control, name: "title" });
  const slug = useWatch({ control, name: "slug" });
  const cover = useWatch({ control, name: "cover_image_url" });
  const excerpt = useWatch({ control, name: "excerpt" });
  const content = useWatch({ control, name: "content" });
  const status = useWatch({ control, name: "status" });
  const slugTouched = useRef(isEdit);

  useEffect(() => {
    if (slugTouched.current) return;
    setValue("slug", slugify(title ?? ""), {
      shouldDirty: true,
      shouldValidate: !!title,
    });
  }, [title, setValue]);

  const slugField = register("slug");

  /* Save */
  const submittedRef = useRef<BlogFormValues | null>(null);

  const save = handleSubmit((values) => {
    submittedRef.current = values;
    const fd = new FormData();
    fd.append("title", values.title);
    fd.append("slug", values.slug);
    fd.append("excerpt", values.excerpt);
    fd.append("content", values.content);
    fd.append("cover_image_url", values.cover_image_url);
    fd.append("status", values.status);
    values.tags.forEach((t) => fd.append("tags", t));
    if (isEdit && post) fd.append("id", post.id);
    // useActionState dispatchers must run inside a transition.
    startTransition(() => formAction(fd));
  });

  const discard = useCallback(() => {
    reset();
    slugTouched.current = isEdit;
  }, [reset, isEdit]);

  /* Result of save */
  useEffect(() => {
    if (state.status === "success") {
      if (submittedRef.current) reset(submittedRef.current); // clears dirty, keeps values
      if (isEdit) router.refresh();
      else
        router.replace(
          state.payload?.id
            ? `/studio/blog/${state.payload.id}`
            : "/studio/blog",
        );
    }
    if (state.status === "error" && state.fieldErrors) {
      for (const [key, message] of Object.entries(state.fieldErrors)) {
        if (message)
          setError(key as keyof BlogFormValues, { type: "server", message });
      }
    }
  }, [state, reset, setError, router, isEdit]);

  /* Result of delete */
  useEffect(() => {
    if (deleteState.status === "success") {
      router.replace("/studio/blog");
      router.refresh();
    }
    if (deleteState.status === "error")
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setConfirmDelete(false);
  }, [deleteState, router]);

  const handleDelete = () => {
    if (!post) return;
    const fd = new FormData();
    fd.append("id", post.id);
    startTransition(() => deleteFormAction(fd));
  };

  /* ⌘/Ctrl+S — handler reads the latest closures through a ref, so it's registered once. */
  const latest = useRef({ save, dirty: isDirty, readOnly });
  useEffect(() => {
    latest.current = { save, dirty: isDirty, readOnly };
  });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        const { save: run, dirty, readOnly: ro } = latest.current;
        if (!ro && dirty) void run();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* Warn before leaving with unsaved edits. */
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const error =
    (state.status === "error" ? state.message : null) ??
    (deleteState.status === "error" ? deleteState.message : null) ??
    null;

  useDirtyForm({
    id: `blog-${mode}`,
    label: "Blog post",
    dirty: isDirty,
    pending: pending || deletePending,
    error: error ?? undefined,
    saveLabel: "Save post",
    onSave: useCallback(() => {
      void save();
    }, [save]),
    onDiscard: discard,
    enabled: !readOnly,
  });

  /* Derived UI state.
     "Unsaved changes" is already shown by the floating dirty bar, so the
     footer shows the word count and the post status instead of repeating it. */
  const words = useMemo(() => countWords(content), [content]);
  const readMins = Math.max(1, Math.ceil(words / 200));
  const statusLabel =
    blogStatusOptions.find((o) => o.value === status)?.label ?? "Draft";

  const liveUrl =
    isEdit && status === "published" && slug
      ? `https://zerocraft.in/blog/${slug}`
      : null;
  const showCover = /^https?:\/\//i.test(cover ?? "");
  const showSideActions = !!liveUrl || (isEdit && !readOnly);

  return (
    <div className="zc-blog-form">
      {error && (
        <div className="zc-blog-form__error-banner" role="alert">
          <WarningCircle size={15} weight="fill" /> {error}
        </div>
      )}

      <form
        className="zc-blog-form__layout"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        noValidate
      >
        {/* centre column: scroll area + pinned footer */}
        <section className="zc-blog-form__center">
          <div id="editor-main" className="zc-blog-form__main">
            <div className="zc-blog-form__canvas">
              <div className="zc-blog-form__head">
                <AutoTextarea
                  reg={register("title")}
                  value={title ?? ""}
                  rows={1}
                  placeholder="Untitled post"
                  aria-label="Title"
                  className="zc-blog-form__title"
                  disabled={readOnly}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                />
                {errors.title && (
                  <p className="zc-blog-form__error">{errors.title.message}</p>
                )}

                <AutoTextarea
                  reg={register("excerpt")}
                  value={excerpt ?? ""}
                  rows={1}
                  placeholder="A short summary shown in lists and link previews."
                  aria-label="Excerpt"
                  className="zc-blog-form__excerpt"
                  disabled={readOnly}
                />
                {(errors.excerpt || (excerpt?.length ?? 0) > 0) && (
                  <div className="zc-blog-form__excerpt-meta">
                    {errors.excerpt ? (
                      <span className="zc-blog-form__error">
                        {errors.excerpt.message}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span data-over={(excerpt?.length ?? 0) > 300 || undefined}>
                      {excerpt?.length ?? 0}/300
                    </span>
                  </div>
                )}
              </div>

              <Controller
                name="content"
                control={control}
                render={({ field }) => (
                  <BlogEditor
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={readOnly}
                  />
                )}
              />
              {errors.content && (
                <p className="zc-blog-form__error">{errors.content.message}</p>
              )}
            </div>
          </div>

          {/* pinned to the bottom of the centre column; the ONLY word count */}
          <footer className="zc-blog-form__footer">
            <span className="zc-blog-form__words">
              {words} {words === 1 ? "word" : "words"}
              <span aria-hidden>·</span>
              {readMins} min read
            </span>
            <span className="zc-blog-form__state" data-status={status}>
              <i aria-hidden />
              {statusLabel}
            </span>
          </footer>
        </section>

        {/* right panel: full height, never scrolls with the editor */}
        <aside className="zc-blog-form__side">
          <Field label="Status" htmlFor="blog-status">
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <StatusSelect
                  id="blog-status"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={readOnly}
                />
              )}
            />
          </Field>

          <Field
            label="Slug"
            htmlFor="blog-slug"
            error={errors.slug?.message}
            hint={
              isEdit
                ? "Changing a published slug breaks existing links."
                : "Generated from the title."
            }
          >
            <div
              className="zc-field-group"
              data-disabled={readOnly || undefined}
            >
              <span className="zc-field-group__prefix">zerocraft.in/blog/</span>
              <input
                id="blog-slug"
                {...slugField}
                onChange={(e) => {
                  slugTouched.current = true;
                  void slugField.onChange(e);
                }}
                placeholder="my-post-title"
                autoComplete="off"
                spellCheck={false}
                disabled={readOnly}
              />
            </div>
          </Field>

          <Field
            label="Cover image"
            htmlFor="blog-cover"
            error={errors.cover_image_url?.message}
          >
            <input
              id="blog-cover"
              {...register("cover_image_url")}
              className="zc-field-input"
              type="url"
              placeholder="https://cdn.example.com/cover.jpg"
              autoComplete="off"
              spellCheck={false}
              disabled={readOnly}
            />
            {showCover && (
              <div className="zc-cover-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={cover}
                  src={cover}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}
          </Field>

          <Field
            label="Tags"
            error={errors.tags?.message as string | undefined}
            hint="Press Enter or comma to add. Up to 8."
          >
            <Controller
              name="tags"
              control={control}
              render={({ field }) => (
                <TagInput
                  value={field.value}
                  onChange={field.onChange}
                  disabled={readOnly}
                />
              )}
            />
          </Field>

          {showSideActions && (
            <div className="zc-blog-form__side-actions">
              {liveUrl && (
                <a
                  className="zc-btn"
                  href={liveUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ArrowSquareOut size={14} /> View live
                </a>
              )}
              {isEdit && !readOnly && (
                <button
                  type="button"
                  className="zc-btn zc-btn--ghost-danger"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deletePending}
                >
                  <Trash size={14} /> Delete post
                </button>
              )}
            </div>
          )}
        </aside>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this post?"
        description="This permanently removes the post from Zerocraft. This can't be undone."
        pending={deletePending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
