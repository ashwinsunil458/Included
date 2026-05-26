"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Search,
  Grid3X3,
  List,
  Filter,
  SortDesc,
  FileText,
  MoreHorizontal,
  Calendar,
  Clock,
  BookOpen,
  Play,
  Plus,
  Pencil,
  Trash2,
  FolderPlus,
  Download,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import type { Document } from "@/types/database"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { StatusPill } from "@/components/ui/status-pill"
import { cn, relativeTime } from "@/lib/utils"

interface LibraryClientProps {
  initialDocuments: Document[]
  initialSearch?: string
}

const DOC_COLORS = [
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-cyan-500",
  "bg-yellow-500",
  "bg-indigo-500",
] as const

function docColorClass(id: string, index: number): string {
  let h = 0
  for (let i = 0; i < id.length; i++) {
    h = (h + id.charCodeAt(i)) % DOC_COLORS.length
  }
  return DOC_COLORS[(h + index) % DOC_COLORS.length]
}

function docProgress(doc: Document): number {
  if (!doc.total_sections || doc.total_sections <= 0) return 0
  return Math.round(
    (doc.processed_sections / doc.total_sections) * 100,
  )
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
}

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
}

export default function LibraryClient({
  initialDocuments,
  initialSearch = "",
}: LibraryClientProps) {
  const router = useRouter()
  const [documents, setDocuments] = useState<Document[]>(initialDocuments)
  const [search, setSearch] = useState(initialSearch || "")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [selectedType, setSelectedType] = useState("all")
  const [sortBy, setSortBy] = useState("recent")

  useEffect(() => {
    setDocuments(initialDocuments)
  }, [initialDocuments])

  useEffect(() => {
    setSearch(initialSearch || "")
  }, [initialSearch])

  const filtered = documents
    .filter((doc) => {
      const q = search.toLowerCase()
      const matchesSearch =
        doc.title?.toLowerCase().includes(q) ||
        doc.filename.toLowerCase().includes(q)
      const ft = doc.file_type?.toLowerCase() ?? ""
      const matchesType =
        selectedType === "all" ||
        ft === selectedType.toLowerCase()
      return matchesSearch && matchesType
    })
    .sort((a, b) => {
      if (sortBy === "recent") {
        return (
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
        )
      }
      if (sortBy === "title") {
        const ta = (a.title || a.filename).toLowerCase()
        const tb = (b.title || b.filename).toLowerCase()
        return ta.localeCompare(tb)
      }
      if (sortBy === "progress") {
        return docProgress(b) - docProgress(a)
      }
      return 0
    })

  useEffect(() => {
    function getNonReady() {
      return documents.filter(
        (d) => d.status !== "ready" && d.status !== "error",
      )
    }

    if (getNonReady().length === 0) return

    pollingRef.current = setInterval(async () => {
      const nonReady = getNonReady()
      if (nonReady.length === 0) {
        if (pollingRef.current) {
          clearInterval(pollingRef.current)
          pollingRef.current = null
        }
        return
      }

      await Promise.all(
        nonReady.map(async (doc) => {
          try {
            const res = await fetch(`/api/documents/${doc.id}/status`)
            if (!res.ok) return
            const data = await res.json()
            setDocuments((prev) =>
              prev.map((d) =>
                d.id === doc.id
                  ? {
                      ...d,
                      status: data.status,
                      total_sections: data.total_sections,
                      processed_sections: data.processed_sections,
                      error_message: data.error_message ?? d.error_message,
                    }
                  : d,
              ),
            )
          } catch (err) {
            console.error("Poll error:", err)
          }
        }),
      )
    }, 3000)

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
  }, [documents])

  async function handleDelete(doc: Document) {
    const confirmed = window.confirm(
      `Delete "${doc.title || doc.filename}"? This cannot be undone.`,
    )
    if (!confirmed) return

    setDeletingId(doc.id)
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Delete failed")

      setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
      toast.success("Document deleted")
      router.refresh()
    } catch {
      toast.error("Failed to delete document")
    } finally {
      setDeletingId(null)
    }
  }

  const displayTitle = (doc: Document) => doc.title || doc.filename
  const typeLabel = (doc: Document) =>
    doc.file_type?.toUpperCase() ?? "FILE"

  return (
    <div className="space-y-6">
      {/* Filters & Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-32">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="pdf">PDF</SelectItem>
            <SelectItem value="docx">DOCX</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-40">
            <SortDesc className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="title">Title A-Z</SelectItem>
            <SelectItem value="progress">Progress</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center border rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={cn(
              "p-2 transition-colors",
              viewMode === "grid"
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={cn(
              "p-2 transition-colors",
              viewMode === "list"
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Documents */}
      {filtered.length > 0 && (
      <AnimatePresence mode="wait">
        {viewMode === "grid" ? (
          <motion.div
            key="grid"
            variants={container}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            className="grid grid-cols-4 gap-4"
          >
            {filtered.map((doc, index) => (
              <motion.div
                key={doc.id}
                variants={item}
                layout
                className="group relative bg-card rounded-xl border border-border overflow-hidden hover:shadow-lg hover:border-primary/30 transition-all"
              >
                <div
                  className={cn(
                    "h-40 relative",
                    docColorClass(doc.id, index),
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20" />
                  <div className="absolute top-3 left-3">
                    <Badge variant="secondary" className="bg-white/90 text-foreground">
                      {typeLabel(doc)}
                    </Badge>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <Progress value={docProgress(doc)} className="h-1.5 bg-white/30" />
                  </div>
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Link href={`/read/${doc.id}`}>
                      <Button size="sm" variant="secondary" className="gap-1">
                        <Play className="h-4 w-4" />
                        Read
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="p-4">
                  <Link href={`/read/${doc.id}`}>
                    <h3 className="font-semibold text-foreground line-clamp-2 hover:text-primary transition-colors">
                      {displayTitle(doc)}
                    </h3>
                  </Link>
                  <div className="mt-2">
                    <StatusPill status={doc.status} />
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      {doc.total_sections} sections
                    </span>
                    <span>•</span>
                    <span>{docProgress(doc)}% complete</span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-3">
                    <Badge variant="outline" className="text-xs">
                      {typeLabel(doc)}
                    </Badge>
                  </div>
                </div>

                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="icon"
                        variant="secondary"
                        className="h-8 w-8"
                        aria-label={`More actions for ${displayTitle(doc)}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/read/${doc.id}`}>
                          <BookOpen className="h-4 w-4 mr-2" />
                          Open
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Pencil className="h-4 w-4 mr-2" />
                        Rename
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <FolderPlus className="h-4 w-4 mr-2" />
                        Add to Collection
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        disabled={deletingId === doc.id}
                        onSelect={(e) => {
                          e.preventDefault()
                          void handleDelete(doc)
                        }}
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="list"
            variants={container}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            className="space-y-2"
          >
            {filtered.map((doc, index) => (
              <motion.div
                key={doc.id}
                variants={item}
                layout
                className="group flex items-center gap-4 p-4 bg-card rounded-xl border border-border hover:shadow-md hover:border-primary/30 transition-all"
              >
                <div
                  className={cn(
                    "w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0",
                    docColorClass(doc.id, index),
                  )}
                >
                  {typeLabel(doc)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/read/${doc.id}`}>
                      <h3 className="font-semibold text-foreground hover:text-primary transition-colors">
                        {displayTitle(doc)}
                      </h3>
                    </Link>
                    <StatusPill status={doc.status} />
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground flex-wrap">
                    <span className="flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {doc.total_sections} sections
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Added{" "}
                      {new Date(doc.created_at).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Updated {relativeTime(doc.updated_at)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="text-xs">
                    {typeLabel(doc)}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <div className="w-24">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Progress</span>
                      <span>{docProgress(doc)}%</span>
                    </div>
                    <Progress value={docProgress(doc)} className="h-1.5" />
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/read/${doc.id}`}>
                      <Button size="sm" variant="ghost" className="gap-1">
                        Read →
                      </Button>
                    </Link>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          aria-label={`More actions for ${displayTitle(doc)}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/read/${doc.id}`}>
                            <BookOpen className="h-4 w-4 mr-2" />
                            Open
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Pencil className="h-4 w-4 mr-2" />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <FolderPlus className="h-4 w-4 mr-2" />
                          Add to Collection
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          disabled={deletingId === doc.id}
                          onSelect={(e) => {
                            e.preventDefault()
                            void handleDelete(doc)
                          }}
                        >
                          {deletingId === doc.id ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4 mr-2" />
                          )}
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      )}

      {/* Empty State */}
      {filtered.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
            <FileText className="h-8 w-8 text-muted-foreground" />
          </div>
          {documents.length === 0 && search.trim() === "" ? (
            <>
              <h3 className="text-lg font-semibold text-foreground">
                No documents yet
              </h3>
              <p className="text-muted-foreground mt-1 mb-6">
                Upload a document to get started.
              </p>
              <Button asChild className="gap-2">
                <Link href="/upload">
                  <Plus className="h-4 w-4" />
                  Upload Document
                </Link>
              </Button>
            </>
          ) : search.trim() !== "" ? (
            <>
              <h3 className="text-lg font-semibold text-foreground">
                No documents match your search
              </h3>
              <p className="text-muted-foreground mt-1">
                Try a different search term
              </p>
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-foreground">
                No documents found
              </h3>
              <p className="text-muted-foreground mt-1">
                Try adjusting your search or filters
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
