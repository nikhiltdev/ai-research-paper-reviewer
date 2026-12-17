import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  FileText,
  MessageCircleQuestion,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  deleteDocument,
  extractDocument,
  getDocumentFileUrl,
} from "../state/document.state.js";
import Modal, { ModalHeader } from "./Modal.jsx";

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function ReviewStatus({ summary }) {
  if (!summary || summary.status === "idle" || summary.status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">
        <RefreshCw size={11} className="animate-spin" />
        Checking reviews
      </span>
    );
  }

  if (summary.status === "rejected") {
    return (
      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-700">
        Review info unavailable
      </span>
    );
  }

  if (summary.status === "fulfilled" && summary.reviews.length > 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">
        <ClipboardCheck size={12} />
        Reviewed
      </span>
    );
  }

  if (summary.status === "fulfilled") {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">
        No review yet
      </span>
    );
  }

  return null;
}

export default function DocumentList({
  title = "Recent research papers",
  description = "Your newest uploads and their saved review status.",
  documents,
  reviewsByDocument,
  isLoading,
  error,
  onRetry,
  onOpenReview,
  onAskQuestion,
}) {
  const dispatch = useDispatch();
  const fileAccessByDocument = useSelector(
    (state) => state.documents.fileAccessByDocument,
  );
  const processingByDocument = useSelector(
    (state) => state.documents.processingByDocument,
  );
  const deletionByDocument = useSelector(
    (state) => state.documents.deletionByDocument,
  );
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteNotice, setDeleteNotice] = useState("");

  async function openPdf(documentId) {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;

    const action = await dispatch(getDocumentFileUrl(documentId));
    if (getDocumentFileUrl.fulfilled.match(action)) {
      if (popup) {
        popup.location.href = action.payload.url;
      } else {
        window.location.assign(action.payload.url);
      }
    } else if (popup) {
      popup.close();
    }
  }

  async function retryProcessing(documentId) {
    const action = await dispatch(extractDocument(documentId));
    if (extractDocument.fulfilled.match(action)) {
      await onRetry?.();
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const action = await dispatch(deleteDocument(deleteTarget._id));
    if (deleteDocument.fulfilled.match(action)) {
      setDeleteNotice(
        action.payload.cleanupPending
          ? "Document removed. External file/vector cleanup is queued for retry."
          : "Document and related resources were deleted.",
      );
      setDeleteError("");
      setDeleteTarget(null);
    } else {
      setDeleteError(
        action.payload?.message || action.error.message || "Deletion failed.",
      );
    }
  }

  function closeDeleteDialog() {
    if (deletionByDocument[deleteTarget?._id]?.status === "pending") return;
    setDeleteTarget(null);
    setDeleteError("");
  }

  return (
    <section
      id="documents"
      className="scroll-mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            {title}
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            {description}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
          {documents.length} {documents.length === 1 ? "paper" : "papers"}
        </span>
      </div>

      {deleteNotice && (
        <p className="m-5 rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs text-emerald-800" role="status">
          {deleteNotice}
        </p>
      )}

      {error && (
        <div className="m-5 flex items-start justify-between gap-4 rounded-lg border border-rose-100 bg-rose-50/70 px-4 py-3">
          <p className="text-xs leading-5 text-rose-700" role="alert">{error}</p>
          <button
            type="button"
            className="shrink-0 text-xs font-semibold text-rose-700 hover:text-rose-900"
            onClick={onRetry}
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-56 items-center justify-center gap-3 text-xs text-slate-500">
          <RefreshCw size={16} className="animate-spin text-teal-700" />
          Loading your library...
        </div>
      ) : documents.length === 0 && !error ? (
        <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-slate-50 text-slate-400">
            <FileText size={22} strokeWidth={1.6} />
          </span>
          <h3 className="mt-4 text-sm font-semibold text-slate-800">
            Your library is ready
          </h3>
          <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
            Upload a research paper to see it here and start exploring its findings.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {documents.map((document) => {
            const summary = reviewsByDocument[document._id];
            const fileAccess = fileAccessByDocument[document._id];
            const deletion = deletionByDocument[document._id];
            const processing =
              processingByDocument[document._id]?.status ||
              document.ingestionStatus ||
              "uploaded";
            const isProcessing = processing === "extracting" ||
              processing === "indexing" ||
              processing === "pending";
            const isReady = processing === "completed";
            const isReviewLoading = summary?.status === "pending";
            return (
              <article
                key={document._id}
                className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-slate-50/50 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-teal-700">
                    <FileText size={18} strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="max-w-[min(100%,480px)] truncate text-xs font-semibold text-slate-800 sm:text-[13px]">
                        <Link
                          to={`/documents/${document._id}`}
                          className="hover:text-teal-800 hover:underline"
                        >
                          {document.title}
                        </Link>
                      </h3>
                      <ReviewStatus summary={summary} />
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                      <CalendarDays size={12} />
                      Uploaded {formatDate(document.createdAt)}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      Processing: {isProcessing ? "in progress" : processing}
                    </p>
                    {document.ingestionError && processing === "failed" && (
                      <p className="mt-1 text-[10px] text-rose-700">
                        {document.ingestionError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-[52px] lg:pl-0">
                  {(processing === "failed" || processing === "uploaded") && (
                    <button
                      type="button"
                      className="rounded-md border border-amber-200 px-2.5 py-2 text-[10px] font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                      onClick={() => retryProcessing(document._id)}
                      disabled={isProcessing}
                    >
                      {processing === "uploaded" ? "Process PDF" : "Retry processing"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-2 text-[10px] font-semibold text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => onOpenReview(document, false)}
                    disabled={isReviewLoading || !isReady}
                  >
                    <ClipboardCheck size={13} />
                    View review
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-2 text-[10px] font-semibold text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => onOpenReview(document, true)}
                    disabled={isReviewLoading || !isReady}
                  >
                    <Sparkles size={13} />
                    Generate
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-2.5 py-2 text-[10px] font-semibold text-white transition-colors hover:bg-teal-800"
                    onClick={() => onAskQuestion(document)}
                    disabled={!isReady}
                  >
                    <MessageCircleQuestion size={13} />
                    Ask AI
                  </button>
                  <button
                    type="button"
                    onClick={() => openPdf(document._id)}
                    disabled={fileAccess?.status === "pending"}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    aria-label={`Open ${document.title} PDF`}
                  >
                    {fileAccess?.status === "pending" ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <ArrowUpRight size={13} />
                    )}
                    View PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError("");
                      setDeleteTarget(document);
                    }}
                    disabled={deletion?.status === "pending"}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-2.5 py-2 text-[10px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    aria-label={`Delete ${document.title}`}
                  >
                    {deletion?.status === "pending" ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                    Delete
                  </button>
                </div>
                {fileAccess?.error && (
                  <p className="pl-[52px] text-[10px] text-rose-700" role="alert">
                    {fileAccess.error}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <Modal
          titleId="delete-document-title"
          size="max-w-md"
          onClose={() => closeDeleteDialog()}
        >
          <ModalHeader
            titleId="delete-document-title"
            title="Delete research paper?"
            description={deleteTarget.title}
            onClose={() => closeDeleteDialog()}
          />
          <div className="p-5">
            <p className="text-sm leading-6 text-slate-600">
              This removes the paper and its saved reviews. Associated file and
              AI index cleanup will be retried if an external service is
              temporarily unavailable.
            </p>
            {deleteError && (
              <p className="mt-3 flex items-start gap-2 text-xs text-rose-700" role="alert">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {deleteError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError("");
                }}
                disabled={deletionByDocument[deleteTarget._id]?.status === "pending"}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                onClick={confirmDelete}
                disabled={deletionByDocument[deleteTarget._id]?.status === "pending"}
              >
                {deletionByDocument[deleteTarget._id]?.status === "pending"
                  ? "Deleting..."
                  : "Delete paper"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}
