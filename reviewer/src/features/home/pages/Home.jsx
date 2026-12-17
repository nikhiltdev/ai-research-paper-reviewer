import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useOutletContext } from "react-router";
import {
  AlertCircle,
  ClipboardCheck,
  Files,
  RefreshCw,
} from "lucide-react";
import {
  clearQuestionResult,
  extractDocument,
  setSelectedDocument,
  uploadDocument,
} from "../state/document.state.js";
import AskAiDialog from "../components/AskAiDialog.jsx";
import DocumentList from "../components/DocumentList.jsx";
import RecentReviews from "../components/RecentReviews.jsx";
import ReviewDialog from "../components/ReviewDialog.jsx";
import StatCard from "../components/StatCard.jsx";
import UploadDropzone from "../components/UploadDropzone.jsx";

export default function Home() {
  const dispatch = useDispatch();
  const { refreshDocuments } = useOutletContext();
  const {
    documents,
    selectedDocument,
    listStatus,
    listError,
  } = useSelector((state) => state.documents);
  const reviewsByDocument = useSelector(
    (state) => state.reviewer.reviewsByDocument,
  );
  const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
  const [isAskDialogOpen, setIsAskDialogOpen] = useState(false);
  const [generateOnOpen, setGenerateOnOpen] = useState(false);
  const [pageLoadedAt] = useState(() => Date.now());

  function handleOpenReview(document, shouldGenerate) {
    dispatch(setSelectedDocument(document));
    setGenerateOnOpen(shouldGenerate);
    setIsReviewDialogOpen(true);
  }

  function handleOpenAsk(document) {
    dispatch(setSelectedDocument(document));
    dispatch(clearQuestionResult());
    setIsAskDialogOpen(true);
  }

  async function handleUpload(file) {
    const uploadAction = await dispatch(uploadDocument(file));
    if (!uploadDocument.fulfilled.match(uploadAction)) return false;

    const extractionAction = await dispatch(
      extractDocument(uploadAction.payload._id),
    );
    await refreshDocuments();

    return extractDocument.fulfilled.match(extractionAction);
  }

  async function handleRetryExtraction(documentId) {
    const action = await dispatch(extractDocument(documentId));
    await refreshDocuments();
    return extractDocument.fulfilled.match(action);
  }

  const isLoadingDocuments =
    listStatus === "idle" || listStatus === "pending";
  const reviewDataUnavailable = documents.some(
    (document) => reviewsByDocument[document._id]?.status === "rejected",
  );
  const reviewedCount = documents.filter(
    (document) =>
      reviewsByDocument[document._id]?.status === "fulfilled" &&
      reviewsByDocument[document._id].reviews.length > 0,
  ).length;
  const thirtyDaysAgo = pageLoadedAt - 30 * 24 * 60 * 60 * 1000;
  const recentUploadCount = documents.filter((document) => {
    const uploadedAt = new Date(document.createdAt).getTime();
    return Number.isFinite(uploadedAt) && uploadedAt >= thirtyDaysAgo;
  }).length;

  return (
    <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <section id="overview" className="scroll-mt-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-teal-700">
              Overview
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
              Welcome back
            </h2>
            <p className="mt-1.5 text-xs text-slate-500">
              Your research library, reviews, and questions in one place.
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

        {listError && (
          <div
            className="mb-5 flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-4 py-3 text-xs text-rose-700"
            role="alert"
          >
            <AlertCircle size={15} />
            {listError}
          </div>
        )}

        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Uploaded documents"
            value={
              isLoadingDocuments || listError ? "—" : documents.length
            }
            detail="Research papers in your library"
            icon={Files}
          />
          <StatCard
            label="Reviewed papers"
            value={
              isLoadingDocuments || listError || reviewDataUnavailable
                ? "—"
                : reviewedCount
            }
            detail={
              listError
                ? "Document data could not be loaded"
                : reviewDataUnavailable
                  ? "Some saved review data is unavailable"
                  : "Documents with at least one saved AI review"
            }
            icon={ClipboardCheck}
          />
          <StatCard
            label="Recent uploads"
            value={
              isLoadingDocuments || listError ? "—" : recentUploadCount
            }
            detail="Papers added in the last 30 days"
            icon={RefreshCw}
          />
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.82fr)]">
        <DocumentList
          documents={documents}
          reviewsByDocument={reviewsByDocument}
          isLoading={isLoadingDocuments}
          error={listError}
          onRetry={refreshDocuments}
          onOpenReview={handleOpenReview}
          onAskQuestion={handleOpenAsk}
        />
        <UploadDropzone
          onUpload={handleUpload}
          onRetryExtraction={handleRetryExtraction}
        />
      </div>

      <div className="mt-5">
        <RecentReviews
          documents={documents}
          reviewsByDocument={reviewsByDocument}
          isLoading={isLoadingDocuments}
          error={listError}
          onOpenReview={handleOpenReview}
        />
      </div>

      {isReviewDialogOpen && selectedDocument && (
        <ReviewDialog
          generateOnOpen={generateOnOpen}
          onClose={() => {
            setIsReviewDialogOpen(false);
            setGenerateOnOpen(false);
          }}
        />
      )}

      {isAskDialogOpen && selectedDocument && (
        <AskAiDialog onClose={() => setIsAskDialogOpen(false)} />
      )}
    </main>
  );
}
