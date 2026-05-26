"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadModal } from "@/components/upload-modal";

export default function UploadPage() {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  const onOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) {
        router.push("/library");
      }
    },
    [router],
  );

  return (
    <>
      <span className="sr-only">Upload documents</span>
      <UploadModal open={open} onOpenChange={onOpenChange} />
    </>
  );
}
