"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, FileText, X, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  label?: string;
  accept?: string;
  hint?: string;
  onFileSelected?: (file: File) => void;
  className?: string;
  multiple?: boolean;
}

export function FileUpload({
  label,
  accept = "*",
  hint,
  onFileSelected,
  className,
  multiple = false,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const arr = Array.from(fileList);
    setFiles((prev) => (multiple ? [...prev, ...arr] : arr));
    arr.forEach((f) => onFileSelected?.(f));
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className={cn("space-y-2", className)}>
      {label && <p className="text-sm font-medium text-ink">{label}</p>}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
          isDragging ? "border-brand bg-sage/50" : "border-sage hover:border-brand/50"
        )}
      >
        <UploadCloud className="h-8 w-8 text-brand/50 mx-auto mb-2" />
        <p className="text-sm text-ink/80">
          <span className="font-medium text-brand">Click to upload</span> or drag and drop
        </p>
        {hint && <p className="text-xs text-ink/50 mt-1">{hint}</p>}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, i) => (
            <li
              key={i}
              className="flex items-center gap-2 bg-sage/40 rounded-md px-3 py-2 text-sm"
            >
              <FileText className="h-4 w-4 text-brand flex-shrink-0" />
              <span className="flex-1 truncate text-ink">{f.name}</span>
              <span className="text-xs text-ink/50 flex-shrink-0">
                {(f.size / 1024).toFixed(1)} KB
              </span>
              <CheckCircle2 className="h-4 w-4 text-success flex-shrink-0" />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(i);
                }}
                className="text-ink/40 hover:text-error flex-shrink-0"
                aria-label="Remove file"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
