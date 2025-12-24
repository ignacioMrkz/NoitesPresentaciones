import React, { useRef, useState } from "react";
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
      onChange(file);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div className="w-full">
      <label className="block text-[11px] text-[#1E395B] mb-1">
        {label}
      </label>
      
      <div className="flex gap-2 items-center">
        <div
          onClick={handleClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex-1 bg-white border h-[22px] flex items-center px-2 text-[11px] shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)] cursor-default overflow-hidden whitespace-nowrap select-none",
            isDragging ? "border-[#316AC5] bg-[#E3EFFF]" : "border-[#7F9DB9]",
            value ? "text-black" : "text-gray-500"
          )}
        >
          {value ? value.name : "No file selected"}
        </div>
        
        <button 
          onClick={handleClick}
          type="button"
          className="xp-button px-3 h-[22px] text-[11px] flex items-center justify-center whitespace-nowrap"
        >
          Browse...
        </button>
      </div>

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
    </div>
  );
}
