import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useOutletContext } from "react-router";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import { setSelectedDocument } from "../state/document.state.js";
import RecentReviews from "../components/RecentReviews.jsx";
import ReviewDialog from "../components/ReviewDialog.jsx";

export default function Reviews() {
  const dispatch = useDispatch();
  const { refreshDocuments } = useOutletContext();
  const { documents, selectedDocument, listStatus, listError } = useSelector(
    (state) => state.documents,
  );
  const reviewsByDocument = useSelector(
    (state) => state.reviewer.reviewsByDocument,
  );
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const hasPendingReviews = documents.some(
    (document) => reviewsByDocument[document._id]?.status === "pending",
  );

  function openReview(document) {
    dispatch(setSelectedDocument(document));
    setIsReviewDialogOpen(true);
  }

  return (
    <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-violet-700">
            Review library
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            AI reviews
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            Revisit the reviews saved for your research papers.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshDocuments}
          disabled={listStatus === "pending"}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={listStatus === "pending" ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 text-xs text-slate-500">
        <ClipboardCheck size={15} className="text-violet-700" />
        Reviews are loaded from the saved review records for your documents.
      </div>

      <RecentReviews
        documents={documents}
        reviewsByDocument={reviewsByDocument}
        isLoading={
          listStatus === "idle" ||
          listStatus === "pending" ||
          hasPendingReviews
        }
        error={listError}
        onOpenReview={openReview}
        showAll
      />

      {isReviewDialogOpen && selectedDocument && (
        <ReviewDialog onClose={() => setIsReviewDialogOpen(false)} />
      )}
    </main>
  );
}
