import { CheckCircle2, FileText, UploadCloud, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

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
    accept = '*',
    hint,
    onFileSelected,
    className,
    multiple = false,
}: FileUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [isDragging, setIsDragging] = useState(false);

    const handleFiles = (list: FileList | null) => {
        if (!list) {
            return;
        }

        const arr = Array.from(list);
        setFiles((prev) => (multiple ? [...prev, ...arr] : arr));
        arr.forEach((f) => onFileSelected?.(f));
    };

    return (
        <div className={cn('space-y-2', className)}>
            {label && <p className="text-sm font-medium text-ink">{label}</p>}
            <div
                role="button"
                tabIndex={0}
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
                onKeyDown={(e) =>
                    e.key === 'Enter' && inputRef.current?.click()
                }
                className={cn(
                    'rounded-lg border-2 border-dashed p-6 text-center transition-colors',
                    isDragging
                        ? 'border-brand bg-sage/50'
                        : 'border-sage hover:border-brand/50',
                )}
            >
                <UploadCloud className="mx-auto mb-2 h-8 w-8 text-brand/50" />
                <p className="text-sm text-ink/80">
                    <span className="font-medium text-brand">
                        Click to upload
                    </span>{' '}
                    or drag and drop
                </p>
                {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
                <Input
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
                            className="flex items-center gap-2 rounded-md bg-sage/40 px-3 py-2 text-sm"
                        >
                            <FileText className="h-4 w-4 flex-shrink-0 text-brand" />
                            <span className="flex-1 truncate text-ink">
                                {f.name}
                            </span>
                            <span className="flex-shrink-0 text-xs text-ink/50">
                                {(f.size / 1024).toFixed(1)} KB
                            </span>
                            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-success" />
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Remove file"
                                className="text-ink/40 hover:text-error"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setFiles((prev) =>
                                        prev.filter((_, idx) => idx !== i),
                                    );
                                }}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
