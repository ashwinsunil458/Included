"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  Upload,
  FileText,
  File,
  CheckCircle2,
  AlertCircle,
  Circle,
  Loader2,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { ConversionStep, Document } from "@/types/database"
import { CONVERSION_STEPS } from "@/types/database"

interface UploadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const getFileIcon = (type: string) => {
  if (type.includes("pdf") || type.includes("document")) return FileText
  return File
}

function getFileType(file: File): "pdf" | "docx" | null {
  const name = file.name.toLowerCase()
  if (name.endsWith(".pdf")) return "pdf"
  if (name.endsWith(".docx") || name.endsWith(".doc")) return "docx"
  return null
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function UploadModal({ open, onOpenChange }: UploadModalProps) {
  const router = useRouter()
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState("")
  const [phase, setPhase] = useState<
    "select" | "uploading" | "converting" | "complete" | "error"
  >("select")
  const [uploadProgress, setUploadProgress] = useState(0)
  const [conversionProgress, setConversionProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState("")
  const [steps, setSteps] = useState<ConversionStep[]>(
    CONVERSION_STEPS.map((s) => ({
      ...s,
      status: "pending" as const,
    })),
  )
  const [error, setError] = useState<string | null>(null)
  const [documentId, setDocumentId] = useState<string | null>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  function updateStepStatus(
    stepId: string,
    status: ConversionStep["status"],
  ) {
    setSteps((prev) =>
      prev.map((s) => (s.id === stepId ? { ...s, status } : s)),
    )
  }

  function mapStatusToStep(status: string): string {
    const map: Record<string, string> = {
      parsing: "parsing",
      segmenting: "segmenting",
      simplifying: "simplifying",
      generating_audio: "generating_audio",
      creating_pack: "creating_pack",
    }
    return map[status] || ""
  }

  function stopPolling() {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
  }

  function handleReset() {
    stopPolling()
    setFile(null)
    setTitle("")
    setPhase("select")
    setUploadProgress(0)
    setConversionProgress(0)
    setCurrentStep("")
    setError(null)
    setDocumentId(null)
    for (const step of CONVERSION_STEPS) {
      updateStepStatus(step.id, "pending")
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return

    const fileType = getFileType(selected)
    if (!fileType) {
      toast.error("Invalid file type. Please upload PDF or DOCX.")
      return
    }

    if (selected.size > 52428800) {
      toast.error("File too large. Maximum size is 50MB.")
      return
    }

    setFile(selected)
    setTitle(selected.name.replace(/\.[^/.]+$/, ""))
    setError(null)
    for (const step of CONVERSION_STEPS) {
      updateStepStatus(step.id, "pending")
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const dropped = e.dataTransfer.files[0]
    if (dropped) {
      const syntheticEvent = {
        target: { files: [dropped] },
      } as unknown as React.ChangeEvent<HTMLInputElement>
      handleFileSelect(syntheticEvent)
    }
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
  }

  function startPolling(docId: string) {
    stopPolling()
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/documents/${docId}/status`)
        if (!res.ok) return

        const data = await res.json()

        setConversionProgress(data.progress_percentage)
        setCurrentStep(data.current_step)

        const activeStepId = mapStatusToStep(data.status)

        setSteps((prev) =>
          prev.map((s) => {
            const stepIndex = CONVERSION_STEPS.findIndex((cs) => cs.id === s.id)
            const activeIndex = CONVERSION_STEPS.findIndex(
              (cs) => cs.id === activeStepId,
            )

            if (data.status === "ready") {
              return { ...s, status: "complete" }
            }
            if (data.status === "error") {
              return s.status === "active" ? { ...s, status: "error" } : s
            }
            if (stepIndex < activeIndex) {
              return { ...s, status: "complete" }
            }
            if (stepIndex === activeIndex && activeIndex >= 0) {
              return { ...s, status: "active" }
            }
            return { ...s, status: "pending" }
          }),
        )

        if (data.status === "ready") {
          stopPolling()
          setPhase("complete")
          setConversionProgress(100)
          router.refresh()
          toast.success("Document ready!")
        }

        if (data.status === "error") {
          stopPolling()
          setPhase("error")
          setError(data.error_message || "Conversion failed")
          toast.error(data.error_message || "Conversion failed")
        }
      } catch (err) {
        console.error("Polling error:", err)
      }
    }, 2000)
  }

  useEffect(() => {
    return () => stopPolling()
  }, [])

  async function handleUpload() {
    if (!file) return

    const fileType = getFileType(file)
    if (!fileType) return

    try {
      setPhase("uploading")
      setError(null)

      const createRes = await fetch("/api/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filename: file.name,
          file_type: fileType,
          file_size: file.size,
          title: title || file.name,
        }),
      })

      if (!createRes.ok) {
        const data = (await createRes.json()) as {
          error?: string
          details?: string
        }
        const msg = [data.error, data.details].filter(Boolean).join(" — ")
        throw new Error(msg || "Failed to create document")
      }

      const { document, signed_url } = (await createRes.json()) as {
        document: Document
        signed_url: string
      }
      setDocumentId(document.id)

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()

        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            const pct = Math.round((e.loaded / e.total) * 100)
            setUploadProgress(pct)
          }
        })

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve()
          } else {
            reject(new Error("File upload failed"))
          }
        })

        xhr.addEventListener("error", () => {
          reject(new Error("Network error during upload"))
        })

        xhr.open("PUT", signed_url)
        xhr.setRequestHeader(
          "Content-Type",
          file.type || "application/octet-stream",
        )
        xhr.send(file)
      })

      setPhase("converting")
      setUploadProgress(100)

      const convertRes = await fetch(`/api/documents/${document.id}/convert`, {
        method: "POST",
      })

      if (!convertRes.ok) {
        const data = await convertRes.json()
        throw new Error(
          data.error || data.details || "Conversion failed",
        )
      }

      startPolling(document.id)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong"
      setError(message)
      setPhase("error")
      toast.error(message)
      stopPolling()
    }
  }

  const handleClose = useCallback(() => {
    stopPolling()
    onOpenChange(false)
    setTimeout(() => handleReset(), 300)
  }, [onOpenChange])

  if (!open) return null

  const FileIcon = file ? getFileIcon(file.type) : File

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        onClick={handleClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Upload Documents</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Add PDFs, images, videos, or audio files to your library
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="rounded-full"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="p-6">
            {phase === "select" && (
              <>
                <div
                  onDragOver={(e) => {
                    handleDragOver(e)
                    setIsDragging(true)
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={cn(
                    "relative border-2 border-dashed rounded-xl p-8 transition-all duration-200 text-center",
                    isDragging
                      ? "border-primary bg-primary/5 scale-[1.02]"
                      : "border-border hover:border-primary/50 hover:bg-muted/50",
                  )}
                >
                  <input
                    type="file"
                    onChange={handleFileSelect}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept=".pdf,.doc,.docx"
                  />
                  <motion.div
                    animate={{ y: isDragging ? -5 : 0 }}
                    className="flex flex-col items-center gap-4 pointer-events-none"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                      <Upload className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium">
                        Drop files here or click to browse
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Supports PDF, Word, images, video, and audio
                      </p>
                    </div>
                  </motion.div>
                </div>

                {file && (
                  <div className="mt-6 space-y-3">
                    <h3 className="text-sm font-medium text-foreground">Uploads</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
                      >
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <FileIcon className="w-5 h-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {file.name}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {formatFileSize(file.size)}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setFile(null)}
                          className="shrink-0"
                        >
                          Remove
                        </Button>
                      </motion.div>
                    </div>
                  </div>
                )}
              </>
            )}

            {phase === "uploading" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Uploading{file ? ` ${file.name}` : ""}…
                </p>
                <Progress value={uploadProgress} className="h-2" />
                <p className="text-xs text-muted-foreground text-right">
                  {uploadProgress}%
                </p>
              </div>
            )}

            {(phase === "converting" || phase === "complete" || phase === "error") && (
              <div className="space-y-6">
                {phase === "converting" && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      Converting document
                    </p>
                    {currentStep ? (
                      <p className="text-xs text-muted-foreground">{currentStep}</p>
                    ) : null}
                    <Progress value={conversionProgress} className="h-2" />
                    <p className="text-xs text-muted-foreground text-right">
                      {conversionProgress}%
                    </p>
                  </div>
                )}

                {phase === "converting" && (
                  <div
                    className="space-y-3"
                    data-document-id={documentId ?? undefined}
                  >
                    <h3 className="text-sm font-medium text-foreground">Steps</h3>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {steps.map((step) => (
                        <div
                          key={step.id}
                          className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border"
                        >
                          <div className="flex-shrink-0">
                            {step.status === "pending" && (
                              <Circle className="w-5 h-5 text-muted-foreground" />
                            )}
                            {step.status === "active" && (
                              <Loader2 className="w-5 h-5 text-primary animate-spin" />
                            )}
                            {step.status === "complete" && (
                              <CheckCircle2 className="w-5 h-5 text-green-500" />
                            )}
                            {step.status === "error" && (
                              <XCircle className="w-5 h-5 text-destructive" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground">
                              {step.label}
                            </p>
                            {step.status === "active" && (
                              <p className="text-xs text-primary mt-0.5">
                                Processing…
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {phase === "complete" && (
                  <div className="rounded-xl border border-border bg-muted/30 p-6 text-center space-y-4">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
                    <p className="text-foreground font-medium">Document ready!</p>
                    <Button asChild>
                      <Link href="/library">Go to Library</Link>
                    </Button>
                  </div>
                )}

                {phase === "error" && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                      <p className="text-sm text-foreground">
                        {error || "Something went wrong"}
                      </p>
                    </div>
                    <Button variant="outline" onClick={handleReset}>
                      Try Again
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-muted/30">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            {phase === "select" && (
              <Button disabled={!file} onClick={handleUpload}>
                Upload
              </Button>
            )}
            {phase === "uploading" && (
              <Button disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading…
              </Button>
            )}
            {phase === "converting" && (
              <Button disabled>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Converting…
              </Button>
            )}
            {phase === "complete" && (
              <Button variant="default" onClick={handleClose}>
                Done
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
