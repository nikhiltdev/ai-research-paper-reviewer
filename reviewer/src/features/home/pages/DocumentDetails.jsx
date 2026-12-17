import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useOutletContext, useParams } from "react-router";
import { ArrowLeft, ArrowUpRight, LoaderCircle } from "lucide-react";
import AskAiDialog from "../components/AskAiDialog.jsx";
import RecentReviews from "../components/RecentReviews.jsx";
import ReviewDialog from "../components/ReviewDialog.jsx";
import {
  extractDocument,
  getDocumentFileUrl,
  setSelectedDocument,
} from "../state/document.state.js";

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function DocumentDetails() {
  const { documentId } = useParams();
  const dispatch = useDispatch();
  const { refreshDocuments } = useOutletContext();
  const { documents, listStatus, listError, fileAccessByDocument } =
    useSelector((state) => state.documents);
  const reviewsByDocument = useSelector(
    (state) => state.reviewer.reviewsByDocument,
  );
  const document = documents.find((item) => item._id === documentId);
  const [dialog, setDialog] = useState(null);
  const fileAccess = fileAccessByDocument[documentId];
  const processingRequest = useSelector(
    (state) => state.documents.processingByDocument[documentId],
  );

  async function openPdf() {
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    const action = await dispatch(getDocumentFileUrl(documentId));
    if (getDocumentFileUrl.fulfilled.match(action)) {
      if (popup) popup.location.href = action.payload.url;
      else window.location.assign(action.payload.url);
    } else if (popup) {
      popup.close();
    }
  }

  function openReview() {
    dispatch(setSelectedDocument(document));
    setDialog("review");
  }

  function openQuestion() {
    dispatch(setSelectedDocument(document));
    setDialog("ask");
  }

  async function processDocument() {
    const action = await dispatch(extractDocument(documentId));
    if (extractDocument.fulfilled.match(action)) {
      await refreshDocuments();
    }
  }

  if (!document && (listStatus === "idle" || listStatus === "pending")) {
    return (
      <main className="p-8 text-center text-sm text-slate-500" role="status">
        <LoaderCircle className="mx-auto mb-2 animate-spin" size={18} />
        Loading document...
      </main>
    );
  }

  if (!document) {
    return (
      <main className="mx-auto max-w-3xl p-8">
        <p className="text-sm text-rose-700" role="alert">
          {listError || "Document not found."}
        </p>
        <Link className="mt-4 inline-flex text-sm font-semibold text-teal-800" to="/documents">
          <ArrowLeft className="mr-2" size={16} />
          Back to documents
        </Link>
      </main>
    );
  }

  const processingStatus = document.ingestionStatus || "uploaded";

  return (
    <main className="mx-auto max-w-[1100px] space-y-5 px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <Link
        className="inline-flex items-center gap-2 text-xs font-semibold text-teal-800 hover:text-teal-950"
        to="/documents"
      >
        <ArrowLeft size={14} />
        Back to documents
      </Link>

      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-teal-700">
          Research paper
        </p>
        <h2 className="mt-2 break-words text-xl font-semibold text-slate-900">
          {document.title}
        </h2>
        <p className="mt-2 text-xs text-slate-500">
          Uploaded {formatDate(document.createdAt)}
        </p>
        <p className="mt-2 text-xs text-slate-600">
          Processing status: <strong>{processingStatus}</strong>
        </p>
        {document.ingestionError && (
          <p className="mt-2 text-xs text-rose-700" role="alert">
            {document.ingestionError}
          </p>
        )}
        {processingRequest?.error && (
          <p className="mt-2 text-xs text-rose-700" role="alert">
            {processingRequest.error}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {(processingStatus === "uploaded" || processingStatus === "failed") && (
            <button
              type="button"
              className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800 disabled:opacity-50"
              onClick={processDocument}
              disabled={processingRequest?.status === "pending"}
            >
              {processingRequest?.status === "pending"
                ? "Processing..."
                : processingStatus === "uploaded"
                  ? "Process PDF"
                  : "Retry processing"}
            </button>
          )}
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
            onClick={openPdf}
            disabled={fileAccess?.status === "pending"}
          >
            {fileAccess?.status === "pending" ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <ArrowUpRight size={14} />
            )}
            Open PDF
          </button>
          <button
            type="button"
            className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            onClick={openReview}
            disabled={processingStatus !== "completed"}
          >
            View review
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
            onClick={openQuestion}
            disabled={processingStatus !== "completed"}
          >
            Ask about this paper
          </button>
        </div>
        {fileAccess?.error && (
          <p className="mt-3 text-xs text-rose-700" role="alert">
            {fileAccess.error}
          </p>
        )}
      </section>

      <RecentReviews
        documents={[document]}
        reviewsByDocument={reviewsByDocument}
        isLoading={
          !reviewsByDocument[documentId] ||
          ["idle", "pending"].includes(reviewsByDocument[documentId].status)
        }
        error={reviewsByDocument[documentId]?.error}
        onOpenReview={openReview}
        showAll
      />

      {dialog === "review" && (
        <ReviewDialog onClose={() => setDialog(null)} />
      )}
      {dialog === "ask" && (
        <AskAiDialog onClose={() => setDialog(null)} />
      )}
    </main>
  );
}
