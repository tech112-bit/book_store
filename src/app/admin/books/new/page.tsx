"use client";

import Link from "next/link";
import { useMemo, useState, type ChangeEvent } from "react";
import { fetchCsrfToken } from "@/lib/clientSecurity";

export default function AdminNewBookPage() {
  const MAX_PDF_SIZE_MB = 20;
  const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024;
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [uploadState, setUploadState] = useState<
    "idle" | "uploading" | "success" | "error"
  >("idle");
  const [uploadMessage, setUploadMessage] = useState("");
  const [fileError, setFileError] = useState("");

  const fileLabel = useMemo(() => {
    if (!pdfFile) {
      return "No PDF selected";
    }
    return `${pdfFile.name} (${Math.round(pdfFile.size / 1024)} KB)`;
  }, [pdfFile]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setPdfFile(null);
      setFileError("");
      return;
    }

    if (file.type !== "application/pdf") {
      setPdfFile(null);
      setFileError("Only PDF files are allowed.");
      setUploadState("idle");
      setUploadMessage("");
      return;
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      setPdfFile(null);
      setFileError(`PDF must be ${MAX_PDF_SIZE_MB}MB or less.`);
      setUploadState("idle");
      setUploadMessage("");
      return;
    }

    setPdfFile(file);
    setFileError("");
    setUploadState("idle");
    setUploadMessage("");
  };

  const handleUpload = async () => {
    if (!pdfFile) {
      setUploadState("error");
      setUploadMessage("Please choose a PDF file first.");
      return;
    }

    if (fileError) {
      setUploadState("error");
      setUploadMessage(fileError);
      return;
    }

    setUploadState("uploading");
    setUploadMessage("Uploading to VPS...");

    const formData = new FormData();
    formData.append("file", pdfFile);

    try {
      const csrfToken = await fetchCsrfToken();
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken },
        body: formData,
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "Upload failed.");
      }

      setPdfUrl(payload.url ?? "");
      setUploadState("success");
      setUploadMessage("Upload complete. Copy the PDF URL into the listing.");
    } catch (error) {
      setUploadState("error");
      setUploadMessage(
        error instanceof Error ? error.message : "Upload failed.",
      );
    }
  };

  return (
    <div className="admin-shell admin-shell--form">
      <header className="admin-header">
        <div className="admin-container admin-header-inner">
          <div className="admin-brand">
            <span className="admin-badge">Admin</span>
            <div>
              <p className="admin-title">Create new book</p>
              <p className="admin-subtitle">Draft a new listing for the catalog.</p>
            </div>
          </div>
          <div className="admin-actions">
            <Link className="admin-button admin-button-secondary" href="/admin/dashboard">
              Back to dashboard
            </Link>
            <button className="admin-button" type="button">
              Save draft
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        <section className="admin-section">
          <div className="admin-container admin-form-layout">
            <form className="admin-panel admin-form">
              <div className="admin-form-head">
                <h3>Book information</h3>
                <p>Fill in the essentials to publish the book listing.</p>
              </div>
              <div className="admin-form-grid">
                <label className="admin-field">
                  <span>Title</span>
                  <input type="text" placeholder="The River Between Pines" />
                </label>
                <label className="admin-field">
                  <span>Author</span>
                  <input type="text" placeholder="Evelyn Harper" />
                </label>
                <label className="admin-field">
                  <span>Category</span>
                  <input type="text" placeholder="Fiction" />
                </label>
                <label className="admin-field">
                  <span>Price (MMK)</span>
                  <input type="number" placeholder="25000" />
                </label>
                <label className="admin-field">
                  <span>Rating</span>
                  <input type="number" placeholder="4.8" step="0.1" />
                </label>
                <label className="admin-field">
                  <span>Badge</span>
                  <input type="text" placeholder="Editor Pick" />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Short description</span>
                  <textarea
                    rows={4}
                    placeholder="A quiet-town mystery about family ties, second chances, and hidden letters."
                  />
                </label>
              </div>
            </form>

            <form className="admin-panel admin-form">
              <div className="admin-form-head">
                <h3>Digital asset</h3>
                <p>Provide file and metadata for the PDF.</p>
              </div>
              <div className="admin-form-grid admin-form-grid-compact">
                <label className="admin-field admin-field-wide">
                  <span>PDF upload</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                  />
                </label>
                {fileError ? (
                  <p className="admin-upload-status is-error">{fileError}</p>
                ) : null}
                <div className="admin-upload-row">
                  <p className="admin-upload-file">{fileLabel}</p>
                  <button
                    className="admin-button admin-button-secondary"
                    type="button"
                    onClick={handleUpload}
                    disabled={uploadState === "uploading" || !!fileError || !pdfFile}
                  >
                    {uploadState === "uploading" ? "Uploading..." : "Upload PDF"}
                  </button>
                </div>
                {uploadMessage ? (
                  <p
                    className={`admin-upload-status ${
                      uploadState === "success" ? "is-success" : ""
                    } ${uploadState === "error" ? "is-error" : ""}`}
                  >
                    {uploadMessage}
                  </p>
                ) : null}
                <label className="admin-field admin-field-wide">
                  <span>PDF URL (generated)</span>
                  <input
                    type="text"
                    placeholder="Upload to generate a URL"
                    value={pdfUrl}
                    readOnly
                  />
                </label>
                <label className="admin-field">
                  <span>PDF file name</span>
                  <input type="text" placeholder="book-sample.pdf" />
                </label>
                <label className="admin-field">
                  <span>File size</span>
                  <input type="text" placeholder="6.4 MB" />
                </label>
                <label className="admin-field">
                  <span>Format</span>
                  <input type="text" placeholder="PDF" />
                </label>
                <label className="admin-field">
                  <span>Pages</span>
                  <input type="number" placeholder="352" />
                </label>
                <label className="admin-field">
                  <span>Language</span>
                  <input type="text" placeholder="English" />
                </label>
                <label className="admin-field">
                  <span>Publisher</span>
                  <input type="text" placeholder="Hearthside Press" />
                </label>
                <label className="admin-field">
                  <span>Publish date</span>
                  <input type="text" placeholder="Sep 12, 2024" />
                </label>
                <label className="admin-field">
                  <span>ISBN</span>
                  <input type="text" placeholder="978-1-955874-21-9" />
                </label>
              </div>
            </form>

            <form className="admin-panel admin-form">
              <div className="admin-form-head">
                <h3>Highlights &amp; chapters</h3>
                <p>Add short bullet points and a quick table of contents.</p>
              </div>
              <div className="admin-form-grid">
                <label className="admin-field admin-field-wide">
                  <span>Highlights (one per line)</span>
                  <textarea
                    rows={4}
                    placeholder="Dual timeline mystery set in a riverside town."
                  />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Chapters (one per line)</span>
                  <textarea rows={4} placeholder="Chapter 1: Homecoming" />
                </label>
                <label className="admin-field admin-field-wide">
                  <span>Author bio</span>
                  <textarea
                    rows={4}
                    placeholder="Evelyn Harper writes literary mysteries about family legacies and small towns."
                  />
                </label>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
