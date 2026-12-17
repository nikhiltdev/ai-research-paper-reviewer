import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AlertCircle, CheckCircle2, FileUp, LoaderCircle, Upload } from "lucide-react";
import { resetUploadState } from "../state/document.state.js";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function formatFileSize(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadDropzone({ onUpload, onRetryExtraction }) {
  const dispatch = useDispatch();
  const {
    uploadStatus,
    uploadError,
    uploadProgress,
    extractionStatus,
    extractionError,
    uploadedDocument,
  } = useSelector((state) => state.documents);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const isBusy =
    uploadStatus === "pending" || extractionStatus === "pending";
  const statusMessage =
    uploadStatus === "pending"
      ? "Uploading your PDF..."
      : uploadStatus === "rejected"
        ? uploadError
        : extractionStatus === "pending"
          ? "Upload complete. Extracting and indexing paper text..."
          : extractionStatus === "rejected"
            ? `The paper was uploaded, but extraction or indexing failed: ${extractionError}`
            : extractionStatus === "fulfilled"
              ? "Your paper was uploaded and indexed successfully."
              : uploadStatus === "fulfilled"
                ? "Upload complete. Preparing to extract paper text..."
                : "";
  const statusHasError =
    uploadStatus === "rejected" || extractionStatus === "rejected";

  function chooseFile(file) {
    if (!file) return;
    dispatch(resetUploadState());

    if (file.type !== "application/pdf") {
      setSelectedFile(null);
      setValidationError("Choose a PDF file to continue.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setValidationError("The PDF must be 10 MB or smaller.");
      return;
    }

    setValidationError("");
    setSelectedFile(file);
  }

  function handleFileChange(event) {
    chooseFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  }

  async function handleUpload() {
    if (!selectedFile || isBusy) return;

    const succeeded =
      uploadedDocument && extractionStatus === "rejected"
        ? await onRetryExtraction(uploadedDocument._id)
        : await onUpload(selectedFile);
    if (succeeded) setSelectedFile(null);
  }

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02]">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Add a paper</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Upload a PDF to add it to your workspace.
          </p>
        </div>
        <span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500">
          <Upload size={17} />
        </span>
      </div>

      <label
        className={`flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-5 text-center transition-colors ${
          isDragging
            ? "border-teal-500 bg-teal-50/70"
            : "border-slate-300 bg-slate-50/60 hover:border-teal-400 hover:bg-teal-50/40"
        } ${isBusy ? "pointer-events-none opacity-60" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          disabled={isBusy}
          onChange={handleFileChange}
        />
        <span className="mb-3 grid size-10 place-items-center rounded-full bg-white text-teal-700 shadow-sm ring-1 ring-slate-200/70">
          <FileUp size={19} strokeWidth={1.8} />
        </span>
        <span className="text-xs font-semibold text-slate-700">
          Drop your PDF here
        </span>
        <span className="mt-1 text-[11px] text-slate-400">
          or <span className="font-semibold text-teal-700">browse files</span>
        </span>
        <span className="mt-3 text-[10px] text-slate-400">
          PDF only · up to 10 MB
        </span>
      </label>

      {selectedFile && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-700">
              {selectedFile.name}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 rounded px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100"
            onClick={() => setSelectedFile(null)}
            disabled={isBusy}
          >
            Remove
          </button>
        </div>
      )}

      {validationError && (
        <p className="mt-3 flex items-center gap-2 text-[11px] text-rose-700" role="alert">
          <AlertCircle size={14} />
          {validationError}
        </p>
      )}

      {statusMessage && (
        <p
          className={`mt-3 flex items-center gap-2 text-[11px] ${
            statusHasError
              ? "text-rose-700"
              : extractionStatus === "fulfilled"
                ? "text-emerald-700"
                : "text-teal-700"
          }`}
          role={statusHasError ? "alert" : "status"}
        >
          {extractionStatus === "fulfilled" ? (
            <CheckCircle2 size={14} />
          ) : statusHasError ? (
            <AlertCircle size={14} />
          ) : (
            <LoaderCircle size={14} className="animate-spin" />
          )}
          {statusMessage}
        </p>
      )}

      {uploadStatus === "pending" && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="PDF upload progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={uploadProgress}
        >
          <div
            className="h-full rounded-full bg-teal-600 transition-[width]"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      <button
        type="button"
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-45"
        disabled={!selectedFile || isBusy}
        onClick={handleUpload}
      >
        {isBusy && <LoaderCircle size={15} className="animate-spin" />}
        {extractionStatus === "pending"
          ? "Extracting paper..."
          : uploadStatus === "pending"
            ? "Uploading..."
            : uploadedDocument && extractionStatus === "rejected"
              ? "Retry processing"
              : "Upload and analyze"}
      </button>
    </section>
  );
}
