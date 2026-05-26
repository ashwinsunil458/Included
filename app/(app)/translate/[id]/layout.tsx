import { DocTabBar } from "@/components/app-shell/doc-tab-bar";

export default async function TranslateDocumentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="space-y-0">
      <DocTabBar documentId={id} />
      {children}
    </div>
  );
}
