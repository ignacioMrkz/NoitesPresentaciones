import { useState } from "react";
import { FileUpload } from "@/components/FileUpload";
import { useGeneratePPTX } from "@/hooks/use-generate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Loader2, Download, Presentation, Info } from "lucide-react";

export default function Home() {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [folderName, setFolderName] = useState<string>("");
  const [useImage, setUseImage] = useState<boolean>(false);
  
  const { mutate: generate, isPending } = useGeneratePPTX();

  const handleGenerate = () => {
    if (!csvFile) return;
    if (useImage && !imageFile) return;

    // Default folder name if empty
    const finalFolderName = folderName.trim() || `Presentaciones_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
    
    generate({
      csvFile,
      imageFile: useImage ? imageFile : null,
      folderName: finalFolderName
    });
  };

  const isReady = !!csvFile && (useImage ? !!imageFile : true);

  return (
    <div className="min-h-screen bg-slate-50 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-br from-primary to-purple-600 opacity-10 pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -left-24 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <main className="container max-w-4xl mx-auto px-4 py-12 relative z-10">
        <header className="text-center mb-12 animate-in slide-in-from-top-4 duration-500">
          <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-lg shadow-primary/10 mb-6">
            <Presentation className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">
            Generador de PPTX
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Automatiza la creación de diapositivas a partir de datos CSV e imágenes. 
            Sube tus archivos y obtén un ZIP listo para usar.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Main Form Card */}
          <div className="md:col-span-2">
            <Card className="glass-card rounded-2xl p-6 md:p-8 animate-slide-up" style={{ animationDelay: "100ms" }}>
              <div className="space-y-8">
                
                {/* Step 1: CSV Upload */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">1</span>
                    <h3 className="text-lg font-semibold">Datos CSV</h3>
                  </div>
                  <FileUpload 
                    label="Sube el archivo CSV" 
                    accept=".csv"
                    value={csvFile}
                    onChange={setCsvFile}
                    icon="csv"
                    required
                  />
                  <p className="text-xs text-muted-foreground pl-8">
                    El archivo debe contener las columnas requeridas para el template.
                  </p>
                </div>

                {/* Step 2: Image Upload (Optional) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">2</span>
                      <h3 className="text-lg font-semibold">Imagen Principal</h3>
                      <span className="text-xs text-muted-foreground">(Opcional)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium transition-colors ${useImage ? "text-primary" : "text-muted-foreground"}`}>
                        {useImage ? "Activada" : "Desactivada"}
                      </span>
                      <Switch 
                        checked={useImage}
                        onCheckedChange={setUseImage}
                        data-testid="toggle-image"
                      />
                    </div>
                  </div>
                  {useImage && (
                    <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                      <FileUpload 
                        label="Sube la imagen (izquierda)" 
                        accept=".png,.jpg,.jpeg"
                        value={imageFile}
                        onChange={setImageFile}
                        icon="image"
                        required={false}
                      />
                      <p className="text-xs text-muted-foreground pl-0">
                        Se colocará en el lado izquierdo de la diapositiva.
                      </p>
                    </div>
                  )}
                  {!useImage && (
                    <p className="text-xs text-muted-foreground pl-0 italic">
                      Se usará un fondo de color sólido en lugar de una imagen.
                    </p>
                  )}
                </div>

                {/* Step 3: Folder Name */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">3</span>
                    <h3 className="text-lg font-semibold">Configuración</h3>
                  </div>
                  <div className="pl-0">
                    <Label htmlFor="folderName" className="mb-2 block font-medium">Nombre de la carpeta de salida</Label>
                    <Input
                      id="folderName"
                      placeholder="Ej. Presentaciones_Enero_2024"
                      value={folderName}
                      onChange={(e) => setFolderName(e.target.value)}
                      className="h-12 rounded-xl border-border bg-white/50 focus:bg-white transition-all"
                    />
                    <p className="text-xs text-muted-foreground mt-2">
                      Si se deja vacío, se usará la fecha actual automáticamente.
                    </p>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-4 border-t border-border/50">
                  <Button
                    onClick={handleGenerate}
                    disabled={!isReady || isPending}
                    className="w-full h-14 text-lg font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Generando y Comprimiendo...
                      </>
                    ) : (
                      <>
                        <Download className="w-5 h-5 mr-2" />
                        Generar Presentaciones
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Info/Instructions Sidebar */}
          <div className="md:col-span-1 space-y-6 animate-slide-up" style={{ animationDelay: "200ms" }}>
            <Card className="bg-white rounded-2xl p-6 border border-border shadow-sm">
              <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                <Info className="w-5 h-5 text-accent" />
                Instrucciones
              </h3>
              <ul className="space-y-4 text-sm text-slate-600">
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                  <p>Asegúrate de que tu CSV tenga codificación UTF-8 para evitar problemas con caracteres especiales.</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                  <p>Las imágenes con relación de aspecto vertical funcionan mejor para el diseño de división izquierda.</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                  <p>El proceso puede tardar unos segundos dependiendo de la cantidad de filas en tu CSV.</p>
                </li>
              </ul>
            </Card>

            <div className="bg-gradient-to-br from-primary/5 to-purple-500/5 rounded-2xl p-6 border border-primary/10">
              <h4 className="font-bold text-primary mb-2">¿Necesitas ayuda?</h4>
              <p className="text-sm text-slate-600 mb-4">
                Verifica que las columnas del CSV coincidan con los placeholders del template maestro.
              </p>
            </div>
          </div>
        </div>
      </main>
      
      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm">
        <p>© {new Date().getFullYear()} Noites · Generador Automático de PPTX</p>
      </footer>
    </div>
  );
}
