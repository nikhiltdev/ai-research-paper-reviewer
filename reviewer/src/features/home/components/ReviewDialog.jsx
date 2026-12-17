import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertCircle,
  ClipboardCheck,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  generateReview,
  getDocumentReview,
} from "../state/reviews.state.js";
import Modal, { ModalHeader } from "./Modal.jsx";

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function ReviewSection({ title, children }) {
  return (
    <section className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h3>
      <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-700">
        {children || "Not provided in this review."}
      </p>
    </section>
  );
}

export default function ReviewDialog({ generateOnOpen = false, onClose }) {
  const dispatch = useDispatch();
  const document = useSelector((state) => state.documents.selectedDocument);
  const documentId = document?._id;
  const reviewState = useSelector((state) =>
    documentId ? state.reviewer.reviewsByDocument[documentId] : null,
  );
  const requestedDocumentRef = useRef(null);
  const generatedDocumentRef = useRef(null);

  useEffect(() => {
    if (!documentId || reviewState?.status === "pending") return;

    if (reviewState?.status === "fulfilled") {
      if (
        generateOnOpen &&
        generatedDocumentRef.current !== documentId &&
        reviewState.generateStatus !== "pending"
      ) {
        generatedDocumentRef.current = documentId;
        dispatch(generateReview(documentId));
      }
      return;
    }

    if (requestedDocumentRef.current === documentId) return;
    requestedDocumentRef.current = documentId;

    dispatch(getDocumentReview(documentId)).then((action) => {
      if (
        generateOnOpen &&
        getDocumentReview.fulfilled.match(action) &&
        generatedDocumentRef.current !== documentId
      ) {
        generatedDocumentRef.current = documentId;
        dispatch(generateReview(documentId));
      }
    });
  }, [
    dispatch,
    documentId,
    generateOnOpen,
    reviewState?.generateStatus,
    reviewState?.status,
  ]);

  if (!document) return null;

  const reviews = reviewState?.reviews || [];
  const isLoading = reviewState?.status === "pending";
  const isGenerating = reviewState?.generateStatus === "pending";
  const error = reviewState?.error || reviewState?.generateError;

  return (
    <Modal titleId="review-dialog-title" onClose={onClose}>
      <ModalHeader
        titleId="review-dialog-title"
        title="AI paper review"
        description={document.title}
        onClose={onClose}
      />

      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 sm:px-6">
        <p className="text-[11px] text-slate-500">
          Review sections are generated from the indexed paper content.
        </p>
        <button
          type="button"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-[10px] font-semibold text-white hover:bg-teal-800 disabled:opacity-55"
          onClick={() => dispatch(generateReview(documentId))}
          disabled={isLoading || isGenerating}
        >
          {isGenerating ? (
            <LoaderCircle size={13} className="animate-spin" />
          ) : (
            <Sparkles size={13} />
          )}
          {isGenerating ? "Generating..." : "Generate review"}
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-5 sm:px-6">
        {error && (
          <div
            className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700"
            role="alert"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span className="flex-1">{error}</span>
            {!isLoading && (
              <button
                type="button"
                className="shrink-0 font-semibold underline underline-offset-2"
                onClick={() => dispatch(getDocumentReview(documentId))}
              >
                Retry
              </button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="flex min-h-40 items-center justify-center gap-2 text-xs text-slate-500">
            <RefreshCw size={15} className="animate-spin text-teal-700" />
            Loading saved reviews...
          </div>
        ) : reviews.length > 0 ? (
          <div className="space-y-5">
            {reviews.map((review) => (
              <article
                key={review._id}
                className="space-y-3 rounded-xl border border-slate-200 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-800">
                    <ClipboardCheck size={14} />
                    Saved review
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <ReviewSection title="Final review">{review.finalReview}</ReviewSection>
                <div className="grid gap-3 md:grid-cols-2">
                  <ReviewSection title="Objectives">{review.objectives}</ReviewSection>
                  <ReviewSection title="Methodology">{review.methodology}</ReviewSection>
                  <ReviewSection title="Strengths">{review.strengths}</ReviewSection>
                  <ReviewSection title="Limitations">{review.limitations}</ReviewSection>
                </div>
              </article>
            ))}
          </div>
        ) : (
          !error && (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <span className="grid size-11 place-items-center rounded-xl bg-teal-50 text-teal-700">
                <ClipboardCheck size={21} />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-800">
                No saved review yet
              </h3>
              <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                Generate a review to see objectives, methodology, strengths, and
                limitations.
              </p>
            </div>
          )
        )}
      </div>
    </Modal>
  );
}
