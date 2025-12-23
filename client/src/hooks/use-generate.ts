import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

interface GenerateParams {
  csvFile: File;
  imageFile: File | null;
  folderName: string;
}

export function useGeneratePPTX() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ csvFile, imageFile, folderName }: GenerateParams) => {
      const formData = new FormData();
      formData.append("csv", csvFile);
      if (imageFile) {
        formData.append("image", imageFile);
      }
      formData.append("folderName", folderName);

      const res = await fetch(api.generate.path, {
        method: api.generate.method,
        body: formData,
        // Don't set Content-Type header manually for FormData, fetch does it
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to generate presentations");
      }

      // Return blob for download
      return await res.blob();
    },
    onSuccess: (blob, variables) => {
      // Create a link to download the blob
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      // Use the folder name + .zip, or a default
      const filename = variables.folderName 
        ? `${variables.folderName}.zip` 
        : "presentaciones.zip";
        
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "¡Éxito!",
        description: "Las presentaciones se han generado y descargado correctamente.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
