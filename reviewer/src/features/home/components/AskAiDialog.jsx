import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  AlertCircle,
  Bot,
  FileText,
  LoaderCircle,
  Send,
} from "lucide-react";
import {
  askDocumentQuestion,
  clearQuestionResult,
  setSelectedDocument,
} from "../state/document.state.js";
import Modal, { ModalHeader } from "./Modal.jsx";

export default function AskAiDialog({ onClose }) {
  const dispatch = useDispatch();
  const {
    documents,
    selectedDocument,
    questionStatus,
    questionError,
    questionResult,
  } = useSelector((state) => state.documents);
  const [question, setQuestion] = useState("");
  const isLoading = questionStatus === "pending";
  const documentId = selectedDocument?._id || "";

  function handleDocumentChange(event) {
    const document = documents.find((item) => item._id === event.target.value);
    dispatch(setSelectedDocument(document || null));
    dispatch(clearQuestionResult());
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!documentId || !question.trim() || isLoading) return;

    dispatch(
      askDocumentQuestion({
        documentId,
        question: question.trim(),
      }),
    );
  }

  return (
    <Modal titleId="ask-ai-dialog-title" onClose={onClose} size="max-w-2xl">
      <ModalHeader
        titleId="ask-ai-dialog-title"
        title="Ask about a paper"
        description="Get an answer grounded in the selected document."
        onClose={onClose}
      />

      <div className="overflow-y-auto px-5 py-5 sm:px-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-[11px] font-semibold text-slate-600">
            Research paper
            <select
              value={documentId}
              onChange={handleDocumentChange}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
              required
            >
              {documents.map((document) => (
                <option key={document._id} value={document._id}>
                  {document.title}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-2 text-[11px] font-semibold text-slate-600">
            Your question
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="What is the paper's main contribution?"
              rows={4}
              className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs leading-5 text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
              required
            />
          </label>

          {questionError && (
            <div
              className="flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-700"
              role="alert"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {questionError}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!documentId || !question.trim() || isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {isLoading ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Send size={14} />
              )}
              {isLoading ? "Finding an answer..." : "Ask AI"}
            </button>
          </div>
        </form>

        {questionResult && (
          <section className="mt-6 rounded-xl border border-teal-100 bg-teal-50/40 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-900">
              <Bot size={16} />
              Answer
            </div>
            <p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-700">
              {questionResult.answer}
            </p>
            {Array.isArray(questionResult.sources) &&
              questionResult.sources.length > 0 && (
                <div className="mt-5 border-t border-teal-100 pt-4">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Paper excerpts
                  </p>
                  <div className="space-y-2">
                    {questionResult.sources.map((source, index) => (
                      <details
                        key={`${source.chunkIndex ?? "source"}-${index}`}
                        className="rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                      >
                        <summary className="flex cursor-pointer list-none items-center gap-2 text-[11px] font-medium text-slate-600">
                          <FileText size={13} className="text-teal-700" />
                          Source {index + 1}
                          {source.chunkIndex != null &&
                            ` (chunk ${source.chunkIndex})`}
                          {typeof source.score === "number" && (
                            <span className="ml-auto text-[10px] text-slate-400">
                              Match {Math.round(source.score * 100)}%
                            </span>
                          )}
                        </summary>
                        <p className="mt-2 whitespace-pre-wrap border-t border-slate-100 pt-2 text-[11px] leading-5 text-slate-600">
                          {source.text}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            {selectedDocument && (
              <p className="mt-4 text-[10px] text-slate-400">
                Answered from “{selectedDocument.title}”.
              </p>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
