import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useOutletContext } from "react-router";
import {
  clearQuestionResult,
  setSelectedDocument,
} from "../state/document.state.js";
import AskAiDialog from "../components/AskAiDialog.jsx";
import DocumentList from "../components/DocumentList.jsx";
import ReviewDialog from "../components/ReviewDialog.jsx";

export default function Documents() {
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
  const [dialog, setDialog] = useState(null);

  function openDialog(document, type, generateOnOpen = false) {
    dispatch(setSelectedDocument(document));
    if (type === "ask") dispatch(clearQuestionResult());
    setDialog({ type, generateOnOpen });
  }

  return (
    <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-teal-700">
          Library
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          My documents
        </h2>
        <p className="mt-1.5 text-xs text-slate-500">
          Browse your uploaded research papers and open their reviews or ask a question.
        </p>
      </div>

      <DocumentList
        title="All research papers"
        description="Your uploaded papers, ordered by most recent."
        documents={documents}
        reviewsByDocument={reviewsByDocument}
        isLoading={listStatus === "idle" || listStatus === "pending"}
        error={listError}
        onRetry={refreshDocuments}
        onOpenReview={(document, shouldGenerate) =>
          openDialog(document, "review", shouldGenerate)
        }
        onAskQuestion={(document) => openDialog(document, "ask")}
      />

      {dialog?.type === "review" && selectedDocument && (
        <ReviewDialog
          generateOnOpen={dialog.generateOnOpen}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "ask" && selectedDocument && (
        <AskAiDialog onClose={() => setDialog(null)} />
      )}
    </main>
  );
}
