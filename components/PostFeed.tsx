import type { SocialPost } from "@/lib/types";
import { timeAgo } from "@/lib/format";

const LABEL_COLOR: Record<SocialPost["sentiment"]["label"], string> = {
  positive: "text-positive",
  neutral: "text-neutral",
  negative: "text-negative",
};

export function PostFeed({ posts, now }: { posts: SocialPost[]; now: number }) {
  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {posts.map((post) => (
        <div key={post.id} className="px-4 py-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>@{post.author}</span>
            <span className="flex items-center gap-2">
              <span className={`font-semibold ${LABEL_COLOR[post.sentiment.label]}`}>
                {post.sentiment.label}
              </span>
              <span>{timeAgo(post.timestamp, now)}</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-200">{post.text}</p>
          <div className="mt-1 text-xs text-slate-500">
            {post.likes} likes · {post.reposts} reposts
          </div>
        </div>
      ))}
      {posts.length === 0 && (
        <div className="px-4 py-6 text-center text-sm text-slate-500">
          No posts in this window yet.
        </div>
      )}
    </div>
  );
}
