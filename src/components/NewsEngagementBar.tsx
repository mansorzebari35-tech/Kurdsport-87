import { Heart, MessageCircle, Send, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, normalizeArticleDocId, OperationType } from '../lib/firebase';

export interface ArticleCommentItem {
  id: string;
  articleId: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  text: string;
  createdAt?: Timestamp | null;
}

interface NewsEngagementBarProps {
  articleId: string;
  onRequestAuth: () => void;
  showCommentsSection?: boolean;
  onOpenComments?: () => void;
}

function formatCommentTime(ts?: Timestamp | null): string {
  if (!ts) return 'ئێستا';
  try {
    const d = ts.toDate();
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Baghdad',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return 'ئێستا';
  }
}

export function NewsEngagementBar({
  articleId,
  onRequestAuth,
  showCommentsSection = false,
  onOpenComments,
}: NewsEngagementBarProps) {
  const { user, displayName } = useAuth();
  const safeId = useMemo(() => normalizeArticleDocId(articleId), [articleId]);

  const [likesCount, setLikesCount] = useState(0);
  const [likedByMe, setLikedByMe] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);

  const [comments, setComments] = useState<ArticleCommentItem[]>([]);
  const [commentsCount, setCommentsCount] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  useEffect(() => {
    const likesPath = `news_articles/${safeId}/likes`;
    const likesQuery = query(collection(db, 'news_articles', safeId, 'likes'), limit(500));
    const unsubLikes = onSnapshot(
      likesQuery,
      (snap) => {
        setLikesCount(snap.size);
        setLikedByMe(user ? snap.docs.some((d) => d.id === user.uid) : false);
      },
      (error) => {
        console.warn('Likes listener error:', likesPath, error.message);
      },
    );
    return unsubLikes;
  }, [safeId, user]);

  useEffect(() => {
    const commentsPath = `news_articles/${safeId}/comments`;
    const commentsQuery = query(
      collection(db, 'news_articles', safeId, 'comments'),
      orderBy('createdAt', 'desc'),
      limit(showCommentsSection ? 50 : 20),
    );
    const unsubComments = onSnapshot(
      commentsQuery,
      (snap) => {
        setCommentsCount(snap.size);
        if (showCommentsSection) {
          setComments(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ArticleCommentItem, 'id'>),
            })),
          );
        }
      },
      (error) => {
        console.warn('Comments listener error:', commentsPath, error.message);
      },
    );
    return unsubComments;
  }, [safeId, showCommentsSection]);

  async function handleToggleLike() {
    if (!user) {
      onRequestAuth();
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    const path = `news_articles/${safeId}/likes/${user.uid}`;
    const ref = doc(db, 'news_articles', safeId, 'likes', user.uid);
    try {
      if (likedByMe) {
        await deleteDoc(ref);
      } else {
        await setDoc(ref, {
          articleId: safeId,
          userId: user.uid,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, likedByMe ? OperationType.DELETE : OperationType.CREATE, path);
    } finally {
      setLikeBusy(false);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequestAuth();
      return;
    }
    const clean = commentText.trim().slice(0, 600);
    if (!clean) return;
    setCommentBusy(true);
    setCommentError(null);
    const path = `news_articles/${safeId}/comments`;
    try {
      await addDoc(collection(db, 'news_articles', safeId, 'comments'), {
        articleId: safeId,
        authorId: user.uid,
        authorName: (displayName || user.displayName || 'بەکارهێنەر').trim().slice(0, 60),
        authorPhoto: (user.photoURL || '').slice(0, 500),
        text: clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCommentText('');
    } catch (error) {
      setCommentError('نەتوانرا کۆمێنتەکەت بنێردرێت.');
      console.error('Comment error:', path, error);
    } finally {
      setCommentBusy(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!user) return;
    const path = `news_articles/${safeId}/comments/${commentId}`;
    try {
      await deleteDoc(doc(db, 'news_articles', safeId, 'comments', commentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleLike}
          disabled={likeBusy}
          className={`h-8 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors tabular-nums cursor-pointer ${
            likedByMe
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400'
              : 'bg-slate-50 dark:bg-[#141f19] border-slate-200 dark:border-[#1f2d25] text-slate-600 dark:text-slate-300 hover:border-rose-400/50 hover:text-rose-500'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-current' : ''}`} />
          <span>{likesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (onOpenComments) onOpenComments();
          }}
          className="h-8 px-3 rounded-lg border border-slate-200 dark:border-[#1f2d25] bg-slate-50 dark:bg-[#141f19] hover:border-emerald-500/50 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 inline-flex items-center gap-1.5 transition-colors tabular-nums cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{commentsCount}</span>
        </button>
      </div>

      {showCommentsSection && (
        <section className="space-y-4 pt-4 border-t border-slate-100 dark:border-[#1a261f]">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-emerald-500" />
              <span>کۆمێنتەکان ({commentsCount})</span>
            </h3>
            {!user && (
              <button
                type="button"
                onClick={onRequestAuth}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                چوونەژوورەوە بۆ کۆمێنت
              </button>
            )}
          </div>

          <form onSubmit={handleAddComment} className="space-y-2">
            {commentError && (
              <p className="text-xs font-semibold text-rose-500">{commentError}</p>
            )}
            <div className="flex items-start gap-2">
              <textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={600}
                rows={2}
                placeholder={
                  user
                    ? `بە ناوی «${displayName}» کۆمێنتێک بنووسە...`
                    : 'بۆ نووسینی کۆمێنت سەرەتا بچۆ ژوورەوە...'
                }
                onFocus={() => {
                  if (!user) onRequestAuth();
                }}
                className="flex-1 rounded-xl bg-slate-50 dark:bg-[#121c16] border border-slate-200 dark:border-[#1f2d25] px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 resize-none"
              />
              <button
                type="submit"
                disabled={commentBusy || !commentText.trim()}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>ناردن</span>
              </button>
            </div>
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
              هێشتا هیچ کۆمێنتێک نییە. ببە یەکەم کەس کە ڕای خۆت دەنووسێت!
            </p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((c) => {
                const isMine = user?.uid === c.authorId;
                return (
                  <div
                    key={c.id}
                    className="rounded-xl bg-slate-50 dark:bg-[#121c16] border border-slate-200/70 dark:border-[#1f2d25] p-3 flex items-start gap-2.5"
                  >
                    {c.authorPhoto ? (
                      <img
                        src={c.authorPhoto}
                        alt={c.authorName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs flex items-center justify-center shrink-0">
                        {(c.authorName || 'ک').slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {c.authorName}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatCommentTime(c.createdAt)}
                          </span>
                        </div>
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteComment(c.id)}
                            aria-label="سڕینەوەی کۆمێنت"
                            className="p-1 rounded-md text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                        {c.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
