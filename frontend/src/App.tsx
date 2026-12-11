import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  CircleHelp,
  Cloud,
  CloudUpload,
  FileImage,
  FileText,
  Folder,
  FolderOpen,
  Info,
  Layers3,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  Send,
  Settings,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";

const ACCEPTED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

type UploadItem = {
  id: string;
  name: string;
  size: number;
  progress: number;
  originalFile: File;
};
type DocumentItem = {
  _id: string;
  fichier: string;
  texte: string;
  categorie: string;
  probabilites: {
    facture: number;
    recu: number;
    document_administratif: number;
  };
  dateImportation: string;
};
type SelectedDocument = {
  id: string;
  name: string;
};


const navigation = [
  { label: "Tableau de bord", icon: LayoutDashboard },
  { label: "Mes documents", icon: Folder },
  { label: "Catégories", icon: Layers3 },
  { label: "Importer un document", icon: CloudUpload, active: true },
  { label: "Paramètres", icon: Settings },
  { label: "Aide et assistant", icon: CircleHelp },
];

function getExtension(filename: string) {
  return filename.split(".").pop()?.toLowerCase() ?? "";
}

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toLocaleString("fr-FR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} Mo`;
}

function getFileStyle(filename: string) {
  const extension = getExtension(filename);

  if (extension === "pdf") {
    return {
      icon: FileText,
      className: "bg-[#e84445] text-white",
      label: "PDF",
    };
  }

  if (["jpg", "jpeg", "png"].includes(extension)) {
    return {
      icon: FileImage,
      className: "bg-[#3477f6] text-white",
      label: "",
    };
  }

  return {
    icon: FileText,
    className: "bg-[#20a96b] text-white",
    label: extension.toUpperCase(),
  };
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadItem[]>([]);
  const [search, setSearch] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notice, setNotice] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [activePage, setActivePage] = useState("Importer un document");
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [documentsError, setDocumentsError] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<SelectedDocument | null>(null);
  const [selectedOcrDocument, setSelectedOcrDocument] =useState<DocumentItem | null>(null);

  const visibleFiles = useMemo(
    () =>
      files.filter((file) =>
        file.name.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr")),
      ),
    [files, search],
  );

  function addFiles(fileList: File[]) {
    const accepted: UploadItem[] = [];
    const rejected: string[] = [];

    fileList.forEach((file) => {
      const extension = getExtension(file.name);

      if (!ACCEPTED_EXTENSIONS.includes(extension)) {
        rejected.push(`${file.name} : format non accepté`);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        rejected.push(`${file.name} : le fichier dépasse 10 Mo`);
        return;
      }

      accepted.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        name: file.name,
        size: file.size,
        progress: 100,
        originalFile: file,
      });
    });

    if (accepted.length > 0) {
      setFiles((currentFiles) => [...currentFiles, ...accepted]);
    }

    setNotice(
      rejected.length > 0
        ? rejected.join(" · ")
        : accepted.length > 0
          ? `${accepted.length} fichier${accepted.length > 1 ? "s" : ""} ajouté${accepted.length > 1 ? "s" : ""} à la sélection.`
          : "",
    );
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.currentTarget.files ?? []));
    event.currentTarget.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  }

  async function handleImport() {
    if (files.length === 0) return;
  
    setIsImporting(true);
    setNotice("Importation et analyse en cours...");
  
    const resultats: string[] = [];
  
    try {
      for (const item of files) {
        const formData = new FormData();
        formData.append("file", item.originalFile);
  
        const response = await fetch(
          "http://localhost:3000/api/documents/upload",
          {
            method: "POST",
            body: formData,
          }
        );
  
        const data = await response.json();
  
        if (!response.ok) {
          throw new Error(data.erreur || data.message || "Erreur inconnue");
        }
  
        resultats.push(
          `${item.name} : catégorie prédite = ${data.categorie}`
        );
      }
  
      setNotice(resultats.join(" | "));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erreur inconnue";
  
      setNotice(`Erreur lors de l'importation : ${message}`);
    } finally {
      setIsImporting(false);
    }
  }
  async function loadDocuments() {
    setIsLoadingDocuments(true);
    setDocumentsError("");
  
    try {
      const response = await fetch("http://localhost:3000/api/documents");
      const data = await response.json();
  
      if (!response.ok) {
        throw new Error(data.message || "Impossible de récupérer les documents");
      }
  
      setDocuments(data.documents);
    } catch (error) {
      setDocumentsError(
        error instanceof Error ? error.message : "Erreur inconnue"
      );
    } finally {
      setIsLoadingDocuments(false);
    }
  }

  return (
    <div className={isDarkMode ? "dark" : ""}>
      <div className="flex min-h-screen bg-[#f3f5ff] text-[#101b3d] transition-colors dark:bg-[#0e1730] dark:text-slate-100">
        <aside className="group relative hidden w-[76px] shrink-0 md:block">
          <div className="absolute inset-y-0 left-0 z-30 flex w-[76px] flex-col overflow-hidden rounded-r-[26px] bg-gradient-to-b from-[#101a38] to-[#13244b] px-[11px] py-8 text-white transition-[width] duration-300 ease-in-out group-hover:w-[200px] group-focus-within:w-[200px]">
            <div className="flex items-center justify-center gap-3 transition-all group-hover:justify-start group-hover:px-3 group-focus-within:justify-start group-focus-within:px-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2854f5] shadow-lg shadow-blue-950/30">
              <FileText size={23} strokeWidth={2.2} />
            </div>
            <span className="max-w-0 overflow-hidden whitespace-nowrap text-[17px] font-extrabold tracking-tight opacity-0 transition-all duration-200 group-hover:max-w-[130px] group-hover:opacity-100 group-focus-within:max-w-[130px] group-focus-within:opacity-100">
              DOCUMIND
            </span>
          </div>

          <nav aria-label="Navigation principale" className="mt-12 space-y-2">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setActivePage(label);

                if (label === "Mes documents") {
                  loadDocuments();
                }
              }}
              aria-current={activePage === label ? "page" : undefined}
              className={`flex h-[42px] w-full items-center justify-center gap-4 rounded-lg px-0 text-left text-[13px] transition group-hover:justify-start group-hover:px-4 group-focus-within:justify-start group-focus-within:px-4 ${
                activePage === label
                  ? "bg-white font-semibold text-[#12204a] shadow-md shadow-blue-950/20"
                  : "text-slate-100 hover:bg-white/10"
              }`}
            >
              <Icon
                size={21}
                strokeWidth={activePage === label ? 2.1 : 1.8}
                className={`shrink-0 ${
                  activePage === label ? "text-[#2854f5]" : ""
                }`}
              />
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-[150px] group-hover:opacity-100 group-focus-within:max-w-[150px] group-focus-within:opacity-100">
                {label}
              </span>
            </button>
          ))}
          </nav>

          <div className="mt-auto border-t border-blue-200/20 pt-4">
            <button
              type="button"
              className="flex h-10 w-full items-center justify-center gap-4 rounded-lg px-0 text-left text-[13px] text-slate-100 transition hover:bg-white/10 group-hover:justify-start group-hover:px-4 group-focus-within:justify-start group-focus-within:px-4"
            >
              <LogOut size={20} className="shrink-0" />
              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-[130px] group-hover:opacity-100 group-focus-within:max-w-[130px] group-focus-within:opacity-100">
                Déconnexion
              </span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={isDarkMode}
              onClick={() => setIsDarkMode((current) => !current)}
              className="mt-2 flex h-10 w-full items-center justify-center gap-4 rounded-lg px-0 text-left text-[13px] text-slate-100 transition hover:bg-white/10 group-hover:justify-start group-hover:px-4 group-focus-within:justify-start group-focus-within:px-4"
            >
              {isDarkMode ? <Sun size={20} className="shrink-0" /> : <Moon size={20} className="shrink-0" />}
              <span className="max-w-0 flex-1 overflow-hidden whitespace-nowrap opacity-0 transition-all duration-200 group-hover:max-w-[110px] group-hover:opacity-100 group-focus-within:max-w-[110px] group-focus-within:opacity-100">
                Mode sombre
              </span>
              <span
                className={`h-5 w-0 shrink-0 overflow-hidden rounded-full p-0 opacity-0 transition-all duration-200 group-hover:w-9 group-hover:p-[2px] group-hover:opacity-100 group-focus-within:w-9 group-focus-within:p-[2px] group-focus-within:opacity-100 ${
                  isDarkMode ? "bg-[#2854f5]" : "bg-slate-500"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition-transform ${
                    isDarkMode ? "translate-x-4" : ""
                  }`}
                />
              </span>
            </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:px-10 lg:py-8">
          <header className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#dce5ff] text-[#2854f5] sm:h-[74px] sm:w-[74px]">
                <Upload size={34} strokeWidth={2.8} />
              </div>
              <div>
                <h1 className="text-[25px] font-bold leading-tight tracking-[-0.04em] sm:text-[30px] lg:text-[32px]">
                  Importer un document
                </h1>
                <p className="mt-1 text-[14px] text-[#51628e] dark:text-slate-300 sm:text-[16px]">
                  Ajoutez vos fichiers pour les organiser automatiquement
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <label className="flex h-[50px] min-w-0 flex-1 items-center gap-3 rounded-full border border-[#dce3ff] bg-white px-4 text-[#7181ad] shadow-sm shadow-blue-900/5 dark:border-slate-700 dark:bg-[#172342] sm:w-[310px] sm:flex-none sm:px-5">
                <Search size={21} className="shrink-0" />
                <input
                  aria-label="Rechercher un document"
                  value={search}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                  placeholder="Rechercher un document..."
                  className="min-w-0 flex-1 bg-transparent text-[14px] text-[#18264c] outline-none placeholder:text-[#8996bc] dark:text-white"
                />
              </label>
              <span className="hidden h-8 w-px bg-[#aab7dc] sm:block" />
              <button
                type="button"
                aria-label="Notifications"
                className="relative hidden h-10 w-10 items-center justify-center text-[#526696] transition hover:text-[#2854f5] sm:flex dark:text-slate-300"
              >
                <Bell size={23} strokeWidth={1.8} />
                <span className="absolute right-[7px] top-[6px] h-2 w-2 rounded-full bg-[#2854f5]" />
              </button>
              <button
                type="button"
                aria-label="Profil de Ny"
                className="flex shrink-0 items-center gap-2 text-[#526696] dark:text-slate-300"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2854f5] text-[14px] font-semibold text-white">
                  NA
                </span>
                <ChevronDown size={17} className="hidden sm:block" />
              </button>
            </div>
          </header>
          
{selectedDocument && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
    <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate font-semibold text-gray-900">
            {selectedDocument.name}
          </h2>
          <p className="text-sm text-gray-500">
            Aperçu du document PDF
          </p>
        </div>

        <button
          onClick={() => setSelectedDocument(null)}
          className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100"
        >
          Fermer ✕
        </button>
      </div>

      <iframe
        src={`http://localhost:3000/api/documents/${selectedDocument.id}/pdf`}
        title={selectedDocument.name}
        className="h-full w-full flex-1"
      />
    </div>
  </div>
)}

{selectedOcrDocument && (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
    <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#151f3c]">

      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-700">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-slate-800 dark:text-white">
            Texte OCR extrait
          </h2>
          <p className="mt-1 truncate text-sm text-slate-500">
            {selectedOcrDocument.fichier}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSelectedOcrDocument(null)}
          className="ml-4 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-white"
        >
          Fermer ✕
        </button>
      </div>

      <div className="overflow-y-auto p-6">
        <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-5 text-sm leading-7 text-slate-700 dark:bg-[#111a33] dark:text-slate-200">
          {selectedOcrDocument.texte || "Aucun texte extrait."}
        </pre>
      </div>

    </div>
  </div>
)}


          {activePage === "Mes documents" && (
            <section className="mt-7 rounded-[20px] bg-white p-5 shadow-panel dark:bg-[#151f3c] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold">Mes documents</h2>
                  <p className="mt-1 text-sm text-[#7181ad] dark:text-slate-300">
                    Retrouvez tous vos documents importés et analysés.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadDocuments}
                  disabled={isLoadingDocuments}
                  className="rounded-full bg-[#2854f5] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {isLoadingDocuments ? "Chargement..." : "Actualiser"}
                </button>
              </div>

              {documentsError && (
                <p className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {documentsError}
                </p>
              )}

              {isLoadingDocuments && (
                <p className="mt-6 text-center text-sm">Chargement des documents...</p>
              )}

              {!isLoadingDocuments && !documentsError && documents.length === 0 && (
                <p className="mt-8 rounded-lg border border-dashed p-8 text-center text-sm text-[#7181ad]">
                  Aucun document importé pour le moment.
                </p>
              )}

              
{!isLoadingDocuments && documents.length > 0 && (
  <div className="mt-6 space-y-6">

    {/* Cartes des catégories */}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[
        { key: "facture", label: "Factures", icon: "", color: "border-blue-200 bg-blue-50 dark:bg-blue-950/30" },
        { key: "recu", label: "Reçus", icon: "", color: "border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30" },
        { key: "document_administratif", label: "Documents administratifs", icon: "", color: "border-purple-200 bg-purple-50 dark:bg-purple-950/30" },
      ].map((cat) => (
        <div key={cat.key} className={`rounded-xl border p-4 ${cat.color}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-white">{cat.label}</p>
              <p className="mt-2 text-2xl font-bold">
                {documents.filter((doc) => doc.categorie === cat.key).length}
              </p>
              <p className="text-xs text-slate-500">Document(s)</p>
            </div>
            <span className="text-3xl">{cat.icon}</span>
          </div>
        </div>
      ))}
    </div>

    {/* Tableaux de documents */}
    {[
      { key: "facture", label: "Factures", icon: "" },
      { key: "recu", label: "Reçus", icon: "" },
      { key: "document_administratif", label: "Documents administratifs", icon: "" },
    ].map((cat) => {
      const liste = documents.filter((doc) => doc.categorie === cat.key);

      return (
        <section key={cat.key} className="overflow-hidden rounded-xl border border-[#dce4ff] bg-white dark:border-slate-700 dark:bg-[#111a33]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-700">
            <h3 className="font-bold text-slate-800 dark:text-white">
              {cat.icon} {cat.label}
            </h3>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
              {liste.length}
            </span>
          </div>

          {liste.length === 0 ? (
            <p className="px-5 py-5 text-sm text-slate-400">
              Aucun document dans cette catégorie.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-[#172342]">
                  <tr>
                    <th className="px-5 py-3">Nom du fichier</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {liste.map((doc) => (
                    <tr key={doc._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <FileText size={21} className="shrink-0 text-[#2854f5]" />
                          <span className="max-w-[220px] truncate font-medium">
                            {doc.fichier}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                        {new Date(doc.dateImportation).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                        <button
  type="button"
  onClick={() => setSelectedOcrDocument(doc)}
  className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300"
>
  Voir OCR
</button>

                          {doc.fichier.toLowerCase().endsWith(".pdf") && (
                            <button
                              onClick={() => setSelectedDocument({
                                id: doc._id,
                                name: doc.fichier,
                              })}
                              className="rounded-lg bg-[#2854f5] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Voir PDF
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      );
    })}
  </div>
)}
</section>
)}

         
         {activePage === "Importer un document" && (
  <section
    aria-label="Importer des fichiers"
            className="mt-7 rounded-[20px] bg-white p-4 shadow-panel dark:bg-[#151f3c] sm:mt-8 sm:p-6 lg:p-7"
          >
            <div
              onDragEnter={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setIsDragging(false);
                }
              }}
              onDrop={handleDrop}
              className={`flex min-h-[230px] flex-col items-center justify-center rounded-[17px] border-2 border-dashed px-4 py-7 text-center transition sm:min-h-[256px] ${
                isDragging
                  ? "border-[#2854f5] bg-[#edf2ff] dark:bg-blue-950/40"
                  : "border-[#c6d3ff] bg-[#fbfcff] dark:border-slate-600 dark:bg-[#111a33]"
              }`}
            >
              <Cloud
                aria-hidden="true"
                size={62}
                strokeWidth={1.8}
                className="mb-2 text-[#6c8cf5]"
              />
              <h2 className="text-[21px] font-bold tracking-tight sm:text-[24px]">
                Déposez vos fichiers ici
              </h2>
              <p className="mt-0.5 text-[16px] text-[#526696] dark:text-slate-300 sm:text-[18px]">
                ou cliquez sur le bouton pour parcourir
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#2854f5] px-7 text-[14px] font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-[#1744e7] focus:outline-none focus:ring-4 focus:ring-blue-200"
              >
                <FolderOpen size={22} fill="currentColor" strokeWidth={1.5} />
                Parcourir les fichiers
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <p className="mx-auto -mt-2 w-fit bg-white px-3 text-center text-[13px] text-[#435780] dark:bg-[#151f3c] dark:text-slate-300 sm:text-[14px]">
              Formats acceptés : PDF, DOCX, XLSX, JPG, PNG
            </p>

            <div className="mt-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-[17px] font-bold sm:text-[19px]">
                  <FileText size={22} className="text-[#2854f5]" />
                  Fichiers sélectionnés ({files.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setNotice("");
                  }}
                  disabled={files.length === 0}
                  className="inline-flex items-center gap-2 text-[13px] font-medium text-[#e54153] transition hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40 sm:text-[14px]"
                >
                  <Trash2 size={18} />
                  Tout supprimer
                </button>
              </div>

              <div className="space-y-2">
                {visibleFiles.map((file) => {
                  const fileStyle = getFileStyle(file.name);
                  const FileIcon = fileStyle.icon;

                  return (
                    <div
                      key={file.id}
                      className="grid grid-cols-[minmax(0,1fr)_24px] items-center gap-3 rounded-[10px] border border-[#dce4ff] bg-[#f8f9ff] px-3 py-3 dark:border-slate-700 dark:bg-[#111a33] sm:grid-cols-[minmax(0,1.35fr)_100px_minmax(130px,1fr)_88px_24px] sm:gap-3 sm:px-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-7 shrink-0 flex-col items-center justify-center rounded-[4px] ${fileStyle.className}`}
                        >
                          <FileIcon size={17} strokeWidth={2} />
                          {fileStyle.label && (
                            <span className="text-[7px] font-bold leading-none">
                              {fileStyle.label}
                            </span>
                          )}
                        </span>
                        <span className="truncate text-[14px] font-medium text-[#18264c] dark:text-slate-100">
                          {file.name}
                        </span>
                      </div>

                      <span className="col-span-2 pl-10 text-[13px] text-[#26365e] dark:text-slate-300 sm:col-span-1 sm:pl-0 sm:text-[14px]">
                        {formatFileSize(file.size)}
                      </span>

                      <div
                        className="col-span-2 h-[11px] overflow-hidden rounded-full bg-[#dfe5fa] sm:col-span-1"
                        role="progressbar"
                        aria-label={`Progression de ${file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={file.progress}
                      >
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2854f5] to-[#3263ff]"
                          style={{ width: `${file.progress}%` }}
                        />
                      </div>

                      <div className="col-span-2 flex items-center gap-2 pl-10 text-[13px] sm:col-span-1 sm:pl-0 sm:text-[14px]">
                        {file.progress === 100 ? (
                          <>
                            <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#1caf64] text-white">
                              <Check size={15} strokeWidth={3} />
                            </span>
                            <span className="text-[#168b50]">Prêt</span>
                          </>
                        ) : (
                          <span className="text-[#26365e] dark:text-slate-300">
                            {file.progress}%
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label={`Supprimer ${file.name}`}
                        onClick={() => {
                          setFiles((currentFiles) =>
                            currentFiles.filter((currentFile) => currentFile.id !== file.id),
                          );
                        }}
                        className="col-start-2 row-start-1 justify-self-end text-[#526696] transition hover:text-[#e54153] sm:col-auto sm:row-auto"
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                  );
                })}

                {visibleFiles.length === 0 && (
                  <p className="rounded-lg border border-dashed border-[#dce4ff] px-4 py-8 text-center text-sm text-[#7181ad] dark:border-slate-700 dark:text-slate-400">
                    {files.length === 0
                      ? "Aucun fichier sélectionné."
                      : "Aucun document ne correspond à votre recherche."}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-4 rounded-[13px] bg-[#f0f3ff] p-3 dark:bg-[#1d2b50] sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3">
              <p className="flex items-center gap-3 text-[13px] font-medium text-[#25365f] dark:text-slate-200 sm:text-[14px]">
                <Info size={24} className="shrink-0 text-[#2854f5]" />
                Taille maximale : 10 Mo par fichier
              </p>
              <button
                type="button"
                onClick={handleImport}
                disabled={files.length === 0}
                className="inline-flex h-12 items-center justify-center gap-3 rounded-full bg-[#2854f5] px-6 text-[14px] font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-[#1744e7] focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[205px]"
              >
                <Send size={20} fill="currentColor" />
                Importer ({files.length} fichier{files.length > 1 ? "s" : ""})
              </button>
            </div>

            {notice && (
              <p
                role="status"
                className="mt-3 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:bg-blue-950/50 dark:text-blue-200"
              >
                {notice}
              </p>
            )}
          </section>
         )}
        </main>
      </div>
    </div>
  );
}

export default App;
