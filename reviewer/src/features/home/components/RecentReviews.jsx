import { AlertCircle, ClipboardCheck, FileText, RefreshCw } from "lucide-react";

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function RecentReviews({
  documents,
  reviewsByDocument,
  isLoading,
  error,
  onOpenReview,
  showAll = false,
}) {
  const reviewedDocuments = documents
    .map((document) => ({
      document,
      reviews: reviewsByDocument[document._id]?.reviews || [],
    }))
    .filter(({ reviews }) => reviews.length > 0)
    .sort(
      (a, b) =>
        new Date(b.reviews[0].createdAt).getTime() -
        new Date(a.reviews[0].createdAt).getTime(),
    );
  const unavailableCount = documents.filter(
    (document) => reviewsByDocument[document._id]?.status === "rejected",
  ).length;
  const isLoadingReviews =
    isLoading ||
    documents.some(
      (document) => reviewsByDocument[document._id]?.status === "pending",
    );
  const visibleReviews = showAll
    ? reviewedDocuments
    : reviewedDocuments.slice(0, 4);

  return (
    <section
      id="reviews"
      className="scroll-mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">AI reviews</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Saved reviews generated for your papers.
          </p>
        </div>
        <span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700">
          <ClipboardCheck size={17} />
        </span>
      </div>

      {error ? (
        <div className="flex min-h-40 items-center justify-center gap-2 px-6 text-center text-xs text-rose-700">
          <AlertCircle size={15} />
          {error}
        </div>
      ) : isLoadingReviews ? (
        <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-slate-500">
          <RefreshCw size={15} className="animate-spin text-teal-700" />
          Loading saved reviews...
        </div>
      ) : (
        <>
          {unavailableCount > 0 && (
            <p className="border-b border-amber-100 bg-amber-50/70 px-5 py-2.5 text-[11px] text-amber-800 sm:px-6">
              Review data could not be loaded for {unavailableCount}{" "}
              {unavailableCount === 1 ? "paper" : "papers"}.
            </p>
          )}

          {reviewedDocuments.length === 0 ? (
            <div className="flex min-h-40 flex-col items-center justify-center px-6 text-center">
              <FileText size={20} className="text-slate-300" />
              <p className="mt-3 text-xs font-medium text-slate-700">
                No saved reviews to show
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Generate a review from one of your documents to see it here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {visibleReviews.map(({ document, reviews }) => {
                const latestReview = reviews[0];
                const excerpt = latestReview.finalReview?.trim();

                return (
                  <article
                    key={document._id}
                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {document.title}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        Reviewed {formatDate(latestReview.createdAt)}
                        {reviews.length > 1 &&
                          ` · ${reviews.length} saved reviews`}
                      </p>
                      {excerpt && (
                        <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-slate-500">
                          {excerpt}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="shrink-0 rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                      onClick={() => onOpenReview(document, false)}
                    >
                      View review
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
