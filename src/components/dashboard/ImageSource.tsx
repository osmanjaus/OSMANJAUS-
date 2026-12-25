import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ImageIcon, LinkIcon, TrashIcon, UploadIcon } from "@/components/site/Icons";
import { imageFileProblem, imageLinkProblem } from "@/lib/post-schema";
import { previewSrc, storagePathOf, uploadImage } from "@/lib/writer";
import { cn } from "@/lib/utils";
import { errorClass, fieldClass } from "./fields";

/** Shows a stored picture value (link or uploaded file) in the writer's browser. */
export function PreviewImg({ value, alt, className }: { value: string; alt: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    void previewSrc(value).then((s) => live && setSrc(s));
    return () => {
      live = false;
    };
  }, [value]);
  if (failed || !src) {
    return (
      <div className={cn("grid place-items-center bg-secondary text-muted-foreground", className)}>
        <span className="flex flex-col items-center gap-1 p-4 text-center text-base">
          <ImageIcon className="h-7 w-7" />
          {failed ? "This picture can't be shown — check the link." : "Loading picture…"}
        </span>
      </div>
    );
  }
  return <img src={src} alt={alt} onError={() => setFailed(true)} referrerPolicy="no-referrer" className={cn("object-cover", className)} />;
}

export const UPLOAD_NOTE = "Uploaded pictures show on the public site once public picture storage is switched on for your workspace. Pasted links show right away.";

/** Pick a picture by direct upload or by pasting a link. Value is a link or storage path. */
export function ImageSource({ value, onChange, alt }: { value: string | null; onChange: (v: string | null) => void; alt: string }) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<"upload" | "link">("upload");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  async function take(file: File | undefined) {
    if (!file) return;
    const problem = imageFileProblem(file);
    if (problem) return setError(problem);
    setError("");
    setBusy(true);
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The picture could not be uploaded.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function applyLink() {
    const problem = imageLinkProblem(link);
    if (problem) return setError(problem);
    setError("");
    onChange(link.trim());
    setLink("");
  }

  if (value) {
    return (
      <div className="space-y-2">
        <div className="overflow-hidden rounded-xl border border-border">
          <PreviewImg value={value} alt={alt} className="aspect-[3/2] w-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)} className="text-base">
            <TrashIcon /> Remove picture
          </Button>
        </div>
        {storagePathOf(value) && <p className="text-[0.95rem] text-muted-foreground">{UPLOAD_NOTE}</p>}
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 rounded-full border border-border p-1 text-base" role="tablist" aria-label="Picture source">
        {(
          [
            ["upload", "Upload", UploadIcon],
            ["link", "Paste link", LinkIcon],
          ] as const
        ).map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => {
              setTab(k);
              setError("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full py-1.5 font-semibold transition ${tab === k ? "bg-brand text-primary-foreground dark:text-background" : "text-foreground/75 hover:text-brand"}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === "upload" ? (
        <label
          htmlFor={`${id}-file`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void take(e.dataTransfer.files[0]);
          }}
          className={`mt-3 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${drag ? "border-brand bg-brand/5" : "border-border hover:border-brand/60"}`}
        >
          <UploadIcon className="h-7 w-7 text-brand" />
          <span className="text-lg font-semibold">{busy ? "Uploading…" : "Choose a picture or drop it here"}</span>
          <span className="text-[0.95rem] text-muted-foreground">JPG, PNG, WebP, GIF or AVIF · up to 10 MB</span>
          <input ref={fileRef} id={`${id}-file`} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={busy} onChange={(e) => void take(e.target.files?.[0])} />
        </label>
      ) : (
        <div className="mt-3 flex gap-2">
          <label htmlFor={`${id}-link`} className="sr-only">Picture link</label>
          <input
            id={`${id}-link`}
            type="url"
            inputMode="url"
            placeholder="https://…/picture.jpg"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
            }}
            className={cn(fieldClass, "mt-0 py-2 text-base")}
          />
          <Button type="button" variant="editorial" className="h-auto rounded-xl px-4 text-base" onClick={applyLink}>Use</Button>
        </div>
      )}
      {error && <p role="alert" className={errorClass}>{error}</p>}
    </div>
  );
}
