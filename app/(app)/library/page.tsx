import Link from "next/link"
import { redirect } from "next/navigation"
import { Plus } from "lucide-react"
import { createServerClient } from "@/lib/supabase/server"
import type { Document } from "@/types/database"
import { Button } from "@/components/ui/button"
import LibraryClient from "@/components/library/library-client"

type LibraryPageProps = {
  searchParams?: Promise<{ search?: string }>
}

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const sp = searchParams == null ? {} : await searchParams
  const initialSearch = typeof sp.search === "string" ? sp.search : ""

  const supabase = await createServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data, error } = await supabase
    .from("documents")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  const documents = ((error ? [] : data) ?? []) as Document[]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Library</h1>
          <p className="text-muted-foreground mt-1">
            {documents.length} documents in your collection
          </p>
        </div>
        <Button className="gap-2" asChild>
          <Link href="/upload">
            <Plus className="h-4 w-4" />
            Upload Document
          </Link>
        </Button>
      </div>

      <LibraryClient initialDocuments={documents} initialSearch={initialSearch} />
    </div>
  )
}
