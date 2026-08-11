import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Reply,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type CommentRow = {
  id: string;
  material_id: string;
  parent_id: string | null;
  user_id: string;
  user_name: string;
  user_role: "student" | "faculty";
  comment: string;
  likes: number;
  dislikes: number;
  created_at: string;
};

type ReactionRow = {
  id: string;
  comment_id: string;
  user_id: string;
  reaction: "like" | "dislike";
};

type SortMode = "newest" | "top";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const AVATAR_COLORS_FACULTY = ["bg-indigo-600", "bg-violet-600", "bg-purple-600", "bg-fuchsia-600"];
const AVATAR_COLORS_STUDENT = ["bg-teal-600", "bg-emerald-600", "bg-cyan-600", "bg-sky-600"];

function avatarColor(name: string, role: string) {
  const colors = role === "faculty" ? AVATAR_COLORS_FACULTY : AVATAR_COLORS_STUDENT;
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function avatarInitial(name: string) {
  return (name || "?").charAt(0).toUpperCase();
}

function timeAgo(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function MaterialComments({
  materialId,
  currentProfile,
}: {
  materialId: string;
  currentProfile: { id: string; name: string | null; role: string } | null;
}) {
  const queryClient = useQueryClient();
  const [sortMode, setSortMode] = useState<SortMode>("newest");

  /* ---- Fetch comments ---- */
  const { data: allComments = [], isFetching } = useQuery({
    queryKey: ["material-comments", materialId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select(
          "id, material_id, parent_id, user_id, user_name, user_role, comment, likes, dislikes, created_at",
        )
        .eq("material_id", materialId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as CommentRow[];
    },
  });

  /* ---- Fetch user's reactions ---- */
  const { data: myReactions = [] } = useQuery({
    queryKey: ["my-reactions", materialId, currentProfile?.id],
    enabled: !!currentProfile?.id,
    queryFn: async () => {
      const commentIds = allComments.map((c) => c.id);
      if (commentIds.length === 0) return [];
      const { data, error } = await supabase
        .from("comment_reactions")
        .select("id, comment_id, user_id, reaction")
        .eq("user_id", currentProfile!.id)
        .in("comment_id", commentIds);
      if (error) throw error;
      return data as ReactionRow[];
    },
  });

  const myReactionMap = useMemo(() => {
    const map: Record<string, ReactionRow> = {};
    for (const r of myReactions) map[r.comment_id] = r;
    return map;
  }, [myReactions]);

  /* ---- Real-time synchronization ---- */
  useEffect(() => {
    const channel = supabase
      .channel(`material-comments-${materialId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `material_id=eq.${materialId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newComment = payload.new as CommentRow;
            queryClient.setQueryData<CommentRow[]>(
              ["material-comments", materialId],
              (old = []) => {
                if (old.some((c) => c.id === newComment.id)) return old;
                return [...old, newComment];
              },
            );
          } else if (payload.eventType === "DELETE") {
            const deletedId = payload.old["id"];
            queryClient.setQueryData<CommentRow[]>(["material-comments", materialId], (old = []) =>
              old.filter((c) => c.id !== deletedId),
            );
          } else if (payload.eventType === "UPDATE") {
            const updated = payload.new as CommentRow;
            queryClient.setQueryData<CommentRow[]>(["material-comments", materialId], (old = []) =>
              old.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)),
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [materialId, queryClient]);

  /* ---- Sort & thread ---- */
  const { topLevel, repliesMap, totalCount } = useMemo(() => {
    const top = allComments.filter((c) => !c.parent_id);
    const replies: Record<string, CommentRow[]> = {};
    for (const c of allComments) {
      if (c.parent_id) {
        if (!replies[c.parent_id]) replies[c.parent_id] = [];
        replies[c.parent_id]!.push(c);
      }
    }
    // Sort top-level
    const sorted =
      sortMode === "top"
        ? [...top].sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes))
        : [...top].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          );
    return { topLevel: sorted, repliesMap: replies, totalCount: allComments.length };
  }, [allComments, sortMode]);

  return (
    <div className="mt-4 rounded-2xl border border-border bg-card/50 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">
            {totalCount} Comment{totalCount !== 1 ? "s" : ""}
          </h3>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setSortMode("top")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              sortMode === "top"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Top comments
          </button>
          <button
            type="button"
            onClick={() => setSortMode("newest")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              sortMode === "newest"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            Newest first
          </button>
        </div>
      </div>

      {/* Main comment input */}
      <div className="px-4 pt-4">
        <CommentInput materialId={materialId} currentProfile={currentProfile} parentId={null} />
      </div>

      {/* Comments List */}
      <div className="max-h-[420px] space-y-0 overflow-y-auto px-4 pb-4 pt-2">
        {isFetching && allComments.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading comments…
          </div>
        ) : topLevel.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No comments yet. Be the first to start a discussion!
          </p>
        ) : (
          topLevel.map((c) => (
            <CommentThread
              key={c.id}
              comment={c}
              replies={repliesMap[c.id] ?? []}
              currentProfile={currentProfile}
              materialId={materialId}
              myReactionMap={myReactionMap}
            />
          ))
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  YouTube-style Comment Input                                        */
/* ------------------------------------------------------------------ */

function CommentInput({
  materialId,
  currentProfile,
  parentId,
  onCancel,
  onPosted,
  autoFocus,
  placeholder,
}: {
  materialId: string;
  currentProfile: { id: string; name: string | null; role: string } | null;
  parentId: string | null;
  onCancel?: () => void;
  onPosted?: () => void;
  autoFocus?: boolean;
  placeholder?: string;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(autoFocus ?? false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus && textareaRef.current) textareaRef.current.focus();
  }, [autoFocus]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const postComment = useMutation({
    mutationFn: async (commentText: string) => {
      if (!currentProfile) throw new Error("You must be logged in to comment.");
      const { error } = await supabase.from("comments").insert({
        material_id: materialId,
        parent_id: parentId,
        user_id: currentProfile.id,
        user_name: currentProfile.name || "Anonymous",
        user_role: (currentProfile.role === "faculty" ? "faculty" : "student") as
          "student" | "faculty",
        comment: commentText,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setText("");
      setFocused(false);
      queryClient.invalidateQueries({ queryKey: ["material-comments", materialId] });
      onPosted?.();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to post comment.");
    },
  });

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    postComment.mutate(trimmed);
  };

  const handleCancel = () => {
    setText("");
    setFocused(false);
    onCancel?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const initial = avatarInitial(currentProfile?.name ?? "?");
  const color = avatarColor(currentProfile?.name ?? "?", currentProfile?.role ?? "student");

  return (
    <div className="flex gap-3">
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${color}`}
      >
        {initial}
      </div>

      {/* Input area */}
      <div className="min-w-0 flex-1">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? "Add a comment…"}
          rows={1}
          className="w-full resize-none border-b border-input bg-transparent pb-1.5 pt-1 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />

        {/* Action buttons — visible when focused (YouTube behavior) */}
        {focused && (
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted"
            >
              Cancel
            </button>
            <Button
              size="sm"
              disabled={postComment.isPending || !text.trim()}
              onClick={handleSubmit}
              className="gap-1.5 rounded-full px-4 text-xs font-semibold"
            >
              {postComment.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Comment
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Single Comment Thread (Parent + Replies)                           */
/* ------------------------------------------------------------------ */

function CommentThread({
  comment,
  replies,
  currentProfile,
  materialId,
  myReactionMap,
}: {
  comment: CommentRow;
  replies: CommentRow[];
  currentProfile: { id: string; name: string | null; role: string } | null;
  materialId: string;
  myReactionMap: Record<string, ReactionRow>;
}) {
  const [showReplies, setShowReplies] = useState(false);
  const [replying, setReplying] = useState(false);

  return (
    <div className="border-b border-border/40 py-3 last:border-b-0">
      {/* Parent comment */}
      <SingleComment
        comment={comment}
        currentProfile={currentProfile}
        materialId={materialId}
        myReaction={myReactionMap[comment.id]}
        onReply={() => setReplying(true)}
      />

      {/* Reply toggle */}
      {replies.length > 0 && (
        <button
          type="button"
          onClick={() => setShowReplies(!showReplies)}
          className="ml-11 mt-1 flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
        >
          {showReplies ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
          {replies.length} {replies.length === 1 ? "reply" : "replies"}
        </button>
      )}

      {/* Threaded replies */}
      {showReplies && (
        <div className="ml-11 mt-1 space-y-0 border-l-2 border-border/40 pl-4">
          {replies.map((r) => (
            <div key={r.id} className="py-2">
              <SingleComment
                comment={r}
                currentProfile={currentProfile}
                materialId={materialId}
                myReaction={myReactionMap[r.id]}
              />
            </div>
          ))}
        </div>
      )}

      {/* Reply input */}
      {replying && (
        <div className="ml-11 mt-2">
          <CommentInput
            materialId={materialId}
            currentProfile={currentProfile}
            parentId={comment.id}
            autoFocus
            placeholder={`Reply to ${comment.user_name}…`}
            onCancel={() => setReplying(false)}
            onPosted={() => {
              setReplying(false);
              setShowReplies(true);
            }}
          />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Single Comment Row (YouTube style)                                 */
/* ------------------------------------------------------------------ */

function SingleComment({
  comment: c,
  currentProfile,
  materialId,
  myReaction,
  onReply,
}: {
  comment: CommentRow;
  currentProfile: { id: string; name: string | null; role: string } | null;
  materialId: string;
  myReaction?: ReactionRow | undefined;
  onReply?: (() => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const isOwner = c.user_id === currentProfile?.id;
  const isFaculty = c.user_role === "faculty";
  const initial = avatarInitial(c.user_name);
  const color = avatarColor(c.user_name, c.user_role);

  /* ---- Delete ---- */
  const deleteComment = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("comments").delete().eq("id", c.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData<CommentRow[]>(["material-comments", materialId], (old = []) =>
        old.filter((x) => x.id !== c.id && x.parent_id !== c.id),
      );
      toast.success("Comment deleted");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete comment."),
  });

  /* ---- React (like/dislike) ---- */
  const react = useReaction(c, currentProfile, materialId, myReaction);

  return (
    <div className="group flex gap-3">
      {/* Avatar */}
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${color}`}
      >
        {initial}
      </div>

      {/* Body */}
      <div className="min-w-0 flex-1">
        {/* Header line */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] font-semibold text-foreground">{c.user_name}</span>
          {isFaculty && (
            <span className="rounded bg-indigo-500/15 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Faculty
            </span>
          )}
          <span className="text-[11px] text-muted-foreground">{timeAgo(c.created_at)}</span>
        </div>

        {/* Comment text */}
        <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-foreground/90">
          {c.comment}
        </p>

        {/* Action bar: like · dislike · reply · delete */}
        <div className="mt-1 flex items-center gap-0.5">
          {/* Like */}
          <button
            type="button"
            onClick={() => react("like")}
            className={`flex items-center gap-1 rounded-full p-1.5 text-xs transition-colors ${
              myReaction?.reaction === "like"
                ? "text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            title="Like"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            {c.likes > 0 && <span className="text-[11px]">{c.likes}</span>}
          </button>

          {/* Dislike */}
          <button
            type="button"
            onClick={() => react("dislike")}
            className={`flex items-center gap-1 rounded-full p-1.5 text-xs transition-colors ${
              myReaction?.reaction === "dislike"
                ? "text-destructive"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            title="Dislike"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            {c.dislikes > 0 && <span className="text-[11px]">{c.dislikes}</span>}
          </button>

          {/* Reply (only on top-level) */}
          {onReply && (
            <button
              type="button"
              onClick={onReply}
              className="ml-1 flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Reply className="h-3.5 w-3.5" /> Reply
            </button>
          )}

          {/* Delete (owner only, visible on hover) */}
          {isOwner && (
            <button
              type="button"
              onClick={() => deleteComment.mutate()}
              className="ml-auto rounded-full p-1.5 text-muted-foreground opacity-0 transition-all hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
              title="Delete comment"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Like / Dislike Reaction Hook                                       */
/* ------------------------------------------------------------------ */

function useReaction(
  comment: CommentRow,
  currentProfile: { id: string; name: string | null; role: string } | null,
  materialId: string,
  existing?: ReactionRow,
) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (type: "like" | "dislike") => {
      if (!currentProfile) throw new Error("Log in to react.");

      if (existing) {
        if (existing.reaction === type) {
          // Toggle off — remove reaction
          await supabase.from("comment_reactions").delete().eq("id", existing.id);
          // Decrement count
          if (type === "like") {
            await supabase
              .from("comments")
              .update({ likes: Math.max(0, comment.likes - 1) })
              .eq("id", comment.id);
          } else {
            await supabase
              .from("comments")
              .update({ dislikes: Math.max(0, comment.dislikes - 1) })
              .eq("id", comment.id);
          }
        } else {
          // Switch reaction
          await supabase.from("comment_reactions").update({ reaction: type }).eq("id", existing.id);
          // Adjust counts
          if (type === "like") {
            await supabase
              .from("comments")
              .update({ likes: comment.likes + 1, dislikes: Math.max(0, comment.dislikes - 1) })
              .eq("id", comment.id);
          } else {
            await supabase
              .from("comments")
              .update({ dislikes: comment.dislikes + 1, likes: Math.max(0, comment.likes - 1) })
              .eq("id", comment.id);
          }
        }
      } else {
        // New reaction
        await supabase.from("comment_reactions").insert({
          comment_id: comment.id,
          user_id: currentProfile.id,
          reaction: type,
        });
        if (type === "like") {
          await supabase
            .from("comments")
            .update({ likes: comment.likes + 1 })
            .eq("id", comment.id);
        } else {
          await supabase
            .from("comments")
            .update({ dislikes: comment.dislikes + 1 })
            .eq("id", comment.id);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["material-comments", materialId] });
      queryClient.invalidateQueries({
        queryKey: ["my-reactions", materialId, currentProfile?.id],
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Reaction failed.");
    },
  });

  return useCallback(
    (type: "like" | "dislike") => {
      if (!mutation.isPending) mutation.mutate(type);
    },
    [mutation],
  );
}
