import React, { useRef, useState } from "react";
import { Upload, FileText, Image as ImageIcon, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  label: string;
  accept: string;
  onChange: (file: File | null) => void;
  value: File | null;
  icon?: "csv" | "image";
  required?: boolean;
}

export function FileUpload({ 
  label, 
  accept, 
  onChange, 
  value, 
  icon = "csv",
  required = false
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      // Basic validation based on extension/type
      // This is a rough check, proper validation happens in the parent or onChange
      onChange(file);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const clearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-semibold text-foreground mb-2">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative group cursor-pointer w-full border-2 border-dashed rounded-xl transition-all duration-200 ease-out p-6 flex flex-col items-center justify-center text-center gap-3",
          isDragging 
            ? "border-primary bg-primary/5 scale-[1.01]" 
            : "border-border hover:border-primary/50 hover:bg-muted/30",
          value ? "bg-primary/5 border-primary/20 border-solid" : "bg-background"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onChange(e.target.files[0]);
            }
          }}
        />

        {value ? (
          <div className="flex flex-col items-center animate-in fade-in zoom-in duration-200">
             <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600 mb-2">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-medium text-foreground truncate max-w-[200px]">{value.name}</p>
            <p className="text-xs text-muted-foreground">{(value.size / 1024).toFixed(1)} KB</p>
            <button 
              onClick={clearFile}
              className="mt-3 text-xs flex items-center gap-1 text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded hover:bg-destructive/10"
            >
              <XCircle className="w-3 h-3" />
              Eliminar archivo
            </button>
          </div>
        ) : (
          <>
            <div className={cn(
              "w-12 h-12 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110",
              isDragging ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {icon === "csv" ? (
                <FileText className="w-6 h-6" />
              ) : (
                <ImageIcon className="w-6 h-6" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                Haz clic o arrastra un archivo aquí
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {accept.split(',').join(', ')}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
