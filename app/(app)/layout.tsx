import { Sidebar, TopBar } from "@/components/app-shell/sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="pl-64 transition-all duration-300">
        <TopBar />
        <main id="main-content" role="main" className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
