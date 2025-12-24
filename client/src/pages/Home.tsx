import { useState } from "react";
import { FileUpload } from "@/components/FileUpload";
import { useGeneratePPTX } from "@/hooks/use-generate";
import { Loader2, Minus, Square, X, Monitor, FolderOpen, Save, FileSpreadsheet, Image as ImageIcon, Settings } from "lucide-react";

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
    const finalFolderName = folderName.trim() || `Presentation_${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
    
    generate({
      csvFile,
      imageFile: useImage ? imageFile : null,
      folderName: finalFolderName
    });
  };

  const isReady = !!csvFile && (useImage ? !!imageFile : true);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      
      {/* Main XP Window */}
      <div className="xp-window w-full max-w-2xl relative">
        
        {/* Title Bar */}
        <div className="xp-title-bar h-8 select-none">
          <div className="flex items-center gap-2">
            <Monitor className="w-4 h-4 text-white" />
            <span className="font-bold text-white text-[13px] tracking-wide shadow-black drop-shadow-md">Nachinho Hacks XP - Profesional Edition</span>
          </div>
          <div className="flex items-center gap-1">
            <button className="w-5 h-5 bg-[#0050E6] rounded-[3px] border border-white/30 flex items-center justify-center hover:brightness-110 active:brightness-90">
              <Minus className="w-3 h-3 text-white" strokeWidth={4} />
            </button>
            <button className="w-5 h-5 bg-[#0050E6] rounded-[3px] border border-white/30 flex items-center justify-center hover:brightness-110 active:brightness-90">
              <Square className="w-2.5 h-2.5 text-white" strokeWidth={4} />
            </button>
            <button className="w-5 h-5 bg-[#E64032] rounded-[3px] border border-white/30 flex items-center justify-center hover:brightness-110 active:brightness-90">
              <X className="w-3 h-3 text-white" strokeWidth={4} />
            </button>
          </div>
        </div>

        {/* Menu Bar (Visual only) */}
        <div className="bg-[#ECE9D8] px-2 py-1 border-b border-[#D0D0BF] flex gap-4 text-black text-xs">
          <span className="hover:bg-[#316AC5] hover:text-white px-2 cursor-default">Archivo</span>
          <span className="hover:bg-[#316AC5] hover:text-white px-2 cursor-default">Editar</span>
          <span className="hover:bg-[#316AC5] hover:text-white px-2 cursor-default">Vista</span>
          <span className="hover:bg-[#316AC5] hover:text-white px-2 cursor-default">Herramientas</span>
          <span className="hover:bg-[#316AC5] hover:text-white px-2 cursor-default">Ayuda XP</span>
        </div>

        {/* Toolbar (Visual only) */}
        <div className="bg-[#ECE9D8] px-2 py-1 border-b border-white flex gap-2 mb-1">
           <div className="h-6 w-[1px] bg-[#9E9E9E] mx-1"></div>
           <button className="p-1 hover:bg-[#C1D2EE] border border-transparent hover:border-[#316AC5] rounded-sm">
             <FolderOpen className="w-5 h-5 text-[#215DC6]" />
           </button>
           <button className="p-1 hover:bg-[#C1D2EE] border border-transparent hover:border-[#316AC5] rounded-sm">
             <Save className="w-5 h-5 text-[#215DC6]" />
           </button>
        </div>

        {/* Content Area */}
        <div className="p-3 bg-[#ECE9D8] flex gap-4">
          
          {/* Left Sidebar (Tasks) */}
          <div className="w-48 hidden md:block">
            <div className="bg-[#7BA2CE] rounded-t-md overflow-hidden">
               <div className="bg-gradient-to-r from-white/30 to-transparent p-2 flex justify-between items-center cursor-pointer">
                 <span className="font-bold text-[#215DC6]">Tareas de Nachinho</span>
                 <div className="bg-white/50 rounded-full p-0.5">
                   <div className="w-3 h-3 border-t-2 border-r-2 border-[#215DC6] rotate-45 transform mt-0.5 mr-0.5"></div>
                 </div>
               </div>
            </div>
            <div className="bg-[#D6DFF7] p-3 border-x border-b border-white space-y-2 mb-4">
               <div className="flex items-center gap-2 text-[#215DC6] hover:underline cursor-pointer">
                 <FileSpreadsheet className="w-4 h-4" />
                 <span>Importar CSV (sin miedo)</span>
               </div>
               <div className="flex items-center gap-2 text-[#215DC6] hover:underline cursor-pointer">
                 <ImageIcon className="w-4 h-4" />
                 <span>Agregar Imagen (queda fachero)</span>
               </div>
               <div className="flex items-center gap-2 text-[#215DC6] hover:underline cursor-pointer">
                 <Settings className="w-4 h-4" />
                 <span>Configuración de salida</span>
               </div>
            </div>

            <div className="bg-[#7BA2CE] rounded-t-md overflow-hidden">
               <div className="bg-gradient-to-r from-white/30 to-transparent p-2 flex justify-between items-center">
                 <span className="font-bold text-[#215DC6]">Detalles secretos</span>
               </div>
            </div>
            <div className="bg-[#D6DFF7] p-3 border-x border-b border-white text-xs text-[#1E395B] min-h-[100px]">
              <p>Nachinho Hacks XP</p>
              <p className="mt-2">Genera presentaciones con magia XP y buen humor.</p>
            </div>
          </div>

          {/* Main Content Form */}
          <div className="flex-1">
            <div className="xp-group-box mb-4">
              <span className="xp-group-legend">Paso 1: Origen de Datos</span>
              <div className="mt-2">
                <p className="mb-2 text-[#1E395B]">Selecciona el CSV con tu agenda (prometo no romper nada):</p>
                <FileUpload 
                  label="CSV File location:" 
                  accept=".csv"
                  value={csvFile}
                  onChange={setCsvFile}
                  icon="csv"
                  required
                />
              </div>
            </div>

            <div className="xp-group-box mb-4">
              <div className="flex justify-between items-center mb-2">
                 <span className="xp-group-legend">Paso 2: Activos Visuales</span>
                 <div className="flex items-center gap-2 absolute top-[-10px] right-2 bg-[#ECE9D8] px-1">
                    <input 
                      type="checkbox" 
                      id="useImage" 
                      checked={useImage} 
                      onChange={() => setUseImage(!useImage)}
                      className="w-3 h-3"
                    />
                    <label htmlFor="useImage" className="text-[#1E395B] cursor-pointer select-none">Incluir Imagen (más bonito)</label>
                 </div>
              </div>
              
              <div className={`mt-2 transition-opacity ${useImage ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                <p className="mb-2 text-[#1E395B]">Elige la imagen principal para la diapositiva:</p>
                <FileUpload 
                  label="Image File location:" 
                  accept=".png,.jpg,.jpeg"
                  value={imageFile}
                  onChange={setImageFile}
                  icon="image"
                  required={false}
                />
              </div>
            </div>

            <div className="xp-group-box mb-6">
              <span className="xp-group-legend">Paso 3: Salida</span>
              <div className="mt-2 flex items-center gap-4">
                 <label htmlFor="folderName" className="text-[#1E395B] whitespace-nowrap">Nombre de carpeta:</label>
                 <input
                    id="folderName"
                    placeholder="Auto-generated if empty"
                    value={folderName}
                    onChange={(e) => setFolderName(e.target.value)}
                    className="xp-input w-full"
                  />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#D0D0BF]">
               <button className="xp-button w-24" title="Cancelar (no recomendado)">
                  Cancelar
               </button>
               <button 
                  onClick={handleGenerate}
                  disabled={!isReady || isPending}
                  className="xp-button xp-button-primary w-28 flex items-center justify-center gap-1 disabled:opacity-50"
                  title="Generar magia XP"
               >
                  {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  Generar XP
               </button>
            </div>

          </div>
        </div>
        
        {/* Status Bar */}
        <div className="bg-[#ECE9D8] border-t border-[#D0D0BF] p-1 flex justify-between text-[10px] text-[#1E395B] shadow-inner inset-x-0 bottom-0">
          <div className="border border-[#9E9E9E] bg-[#ECE9D8] px-2 py-0.5 w-1/2 shadow-inner inset">
            {isPending ? "Generando archivos... por favor no apagar el PC" : "Listo para hacer magia"}
          </div>
          <div className="border border-[#9E9E9E] bg-[#ECE9D8] px-2 py-0.5 w-24 shadow-inner inset flex items-center gap-1">
             <div className="w-2 h-2 bg-green-500 rounded-full border border-green-700"></div>
             Online
          </div>
        </div>

      </div>
    </div>
  );
}
