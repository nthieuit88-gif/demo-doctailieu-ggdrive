import { ChevronLeft, ChevronRight, SkipBack, SkipForward, Cloud, Download, ExternalLink, Eye, File, FileSpreadsheet, FileText, Folder, LayoutGrid, List, Presentation, Sparkles, UploadCloud, X, ZoomIn, ZoomOut, Book, Library, BookOpen, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import * as mammoth from 'mammoth';
import * as XLSX from 'xlsx';

// Cấu hình worker cho react-pdf
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

// Kiểu dữ liệu cho tệp tải lên
interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  extension: string;
}

export default function App() {
  const [folderId, setFolderId] = useState("1SFQsOwSAELB80691eJGFdRIhdSbSD3zn");
  const [driveInput, setDriveInput] = useState("https://drive.google.com/drive/folders/1SFQsOwSAELB80691eJGFdRIhdSbSD3zn");
  
  // State quản lý tệp
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [pageInput, setPageInput] = useState<string>('1');
  const [officeHtml, setOfficeHtml] = useState<string | null>(null);
  const [isLoadingOffice, setIsLoadingOffice] = useState(false);
  const [officeError, setOfficeError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state khi mở file mới
  useEffect(() => {
    if (previewFile) {
      setScale(1.0);
      setPageNumber(1);
      setPageInput('1');
      setOfficeHtml(null);
      setOfficeError(null);

      if (previewFile.extension === 'docx') {
        setIsLoadingOffice(true);
        fetch(previewFile.url)
          .then(res => res.arrayBuffer())
          .then(buffer => mammoth.convertToHtml({ arrayBuffer: buffer }))
          .then(result => {
            setOfficeHtml(result.value);
            setIsLoadingOffice(false);
          })
          .catch(err => {
            console.error(err);
            setOfficeError('Không thể đọc tệp Word này. Vui lòng tải xuống để xem.');
            setIsLoadingOffice(false);
          });
      } else if (['xlsx', 'xls'].includes(previewFile.extension)) {
        setIsLoadingOffice(true);
        fetch(previewFile.url)
          .then(res => res.arrayBuffer())
          .then(buffer => {
            const workbook = XLSX.read(buffer, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const html = XLSX.utils.sheet_to_html(worksheet);
            setOfficeHtml(html);
            setIsLoadingOffice(false);
          })
          .catch(err => {
            console.error(err);
            setOfficeError('Không thể đọc tệp Excel này. Vui lòng tải xuống để xem.');
            setIsLoadingOffice(false);
          });
      }
    }
  }, [previewFile]);

  // Đồng bộ input với pageNumber
  useEffect(() => {
    setPageInput(pageNumber.toString());
  }, [pageNumber]);

  // Xử lý zoom
  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 3.0));
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.5));

  // Xử lý nhập trang
  const handlePageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };
  
  const handlePageSubmit = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const newPage = parseInt(pageInput);
      if (!isNaN(newPage) && newPage >= 1 && numPages && newPage <= numPages) {
        setPageNumber(newPage);
      } else {
        setPageInput(pageNumber.toString());
      }
    }
  };

  // Xử lý khi chọn tệp
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
  };

  // Xử lý kéo thả
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const processFiles = async (newFiles: File[]) => {
    setIsUploading(true);
    
    try {
      const uploadedFiles: UploadedFile[] = [];
      
      for (const file of newFiles) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('folderId', folderId);
        
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || 'Lỗi tải lên tệp');
        }
        
        const extension = file.name.split('.').pop()?.toLowerCase() || '';
        uploadedFiles.push({
          id: data.file.id || Math.random().toString(36).substring(7),
          name: file.name,
          type: file.type,
          size: file.size,
          url: URL.createObjectURL(file), // Vẫn dùng URL local để xem trước nhanh
          extension
        });
      }
      
      setFiles(prev => [...uploadedFiles, ...prev]);
      alert('Tải lên Google Drive thành công!');
    } catch (error: any) {
      console.error('Lỗi khi tải lên:', error);
      alert('Lỗi khi tải lên Google Drive: ' + error.message);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Xử lý khi load PDF thành công
  const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
  };

  // Lấy icon tương ứng với loại tệp
  const getFileIcon = (ext: string, className: string = "w-8 h-8") => {
    if (['pdf'].includes(ext)) return <FileText className={`${className} text-red-400`} />;
    if (['doc', 'docx'].includes(ext)) return <FileText className={`${className} text-blue-400`} />;
    if (['xls', 'xlsx'].includes(ext)) return <FileSpreadsheet className={`${className} text-green-400`} />;
    if (['ppt', 'pptx'].includes(ext)) return <Presentation className={`${className} text-orange-400`} />;
    return <File className={`${className} text-slate-400`} />;
  };

  // Định dạng dung lượng
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Xử lý thay đổi link Google Drive
  const handleDriveInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDriveInput(val);
    
    // Trích xuất ID từ URL
    // Hỗ trợ các định dạng:
    // https://drive.google.com/drive/folders/1SFQsOwSAELB80691eJGFdRIhdSbSD3zn
    // https://drive.google.com/drive/u/0/folders/1SFQsOwSAELB80691eJGFdRIhdSbSD3zn
    // 1SFQsOwSAELB80691eJGFdRIhdSbSD3zn
    const match = val.match(/folders\/([a-zA-Z0-9_-]+)/);
    if (match && match[1]) {
      setFolderId(match[1]);
    } else if (val.length > 20 && !val.includes('/')) {
      // Giả sử người dùng nhập trực tiếp ID
      setFolderId(val);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans relative overflow-hidden selection:bg-indigo-500/30">
      {/* Animated 3D Background Blobs */}
      <motion.div 
        animate={{ rotate: 360, scale: [1, 1.2, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/20 blur-[120px] pointer-events-none"
      />
      <motion.div 
        animate={{ rotate: -360, scale: [1, 1.5, 1] }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute -bottom-[20%] -right-[10%] w-[60vw] h-[60vw] rounded-full bg-blue-600/20 blur-[120px] pointer-events-none"
      />

      {/* Hero Banner Section */}
      <header className="relative z-10 w-full overflow-hidden">
        {/* Banner Background */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://picsum.photos/seed/library/1920/600?blur=2" 
            alt="Library Banner" 
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0f172a]/80 to-[#0f172a]"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 pt-24 pb-16 lg:pt-32 lg:pb-24 flex flex-col lg:flex-row items-center justify-between gap-12">
          
          {/* Text Content */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, type: "spring" }}
            className="flex-1 text-center lg:text-left"
          >
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="inline-flex items-center gap-2 px-4 py-2 mb-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 backdrop-blur-md"
            >
              <Library className="w-5 h-5" />
              <span className="text-sm font-medium uppercase tracking-wider">Thư Viện Số 3D</span>
            </motion.div>
            
            <h1 className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight text-white drop-shadow-2xl">
              Kho Sách <br/>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-blue-400 to-cyan-400">
                Tri Thức
              </span>
            </h1>
            
            <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl mx-auto lg:mx-0 font-light leading-relaxed">
              Khám phá không gian lưu trữ tài liệu với trải nghiệm 3D sống động. Tải lên, quản lý và đọc sách trực tiếp trên nền tảng web hiện đại.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <button disabled={isUploading} onClick={() => fileInputRef.current?.click()} className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:shadow-[0_0_30px_rgba(79,70,229,0.6)] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                {isUploading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <UploadCloud className="w-5 h-5" />
                )}
                {isUploading ? 'Đang Tải...' : 'Tải Sách Lên'}
              </button>
              <a href={`https://drive.google.com/drive/folders/${folderId}?usp=sharing`} target="_blank" rel="noopener noreferrer" className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold transition-all border border-white/10 backdrop-blur-md flex items-center gap-2">
                <Cloud className="w-5 h-5" />
                Mở Drive Gốc
              </a>
            </div>
          </motion.div>

          {/* 3D Animated Books Hero */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="flex-1 relative w-full max-w-md lg:max-w-lg aspect-square"
            style={{ perspective: 1000 }}
          >
            {/* Center Book */}
            <motion.div
              animate={{ y: [-10, 10, -10], rotateY: [-5, 5, -5] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 m-auto w-48 h-64 bg-gradient-to-br from-indigo-500 to-blue-600 rounded-r-xl rounded-l-sm shadow-[20px_20px_40px_rgba(0,0,0,0.5),inset_4px_0_10px_rgba(255,255,255,0.3)] border-l-4 border-indigo-300 flex items-center justify-center z-30"
              style={{ transformStyle: 'preserve-3d', rotateY: -15, rotateX: 10 }}
            >
              <BookOpen className="w-16 h-16 text-white/80" />
            </motion.div>
            
            {/* Left Book */}
            <motion.div
              animate={{ y: [10, -10, 10], rotateY: [5, -5, 5] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute top-1/4 left-0 w-40 h-56 bg-gradient-to-br from-purple-500 to-pink-600 rounded-r-xl rounded-l-sm shadow-[15px_15px_30px_rgba(0,0,0,0.4),inset_4px_0_10px_rgba(255,255,255,0.3)] border-l-4 border-purple-300 flex items-center justify-center z-20"
              style={{ transformStyle: 'preserve-3d', rotateY: -25, rotateX: 5, rotateZ: -10 }}
            >
              <FileText className="w-12 h-12 text-white/80" />
            </motion.div>

            {/* Right Book */}
            <motion.div
              animate={{ y: [-15, 5, -15], rotateY: [-10, 0, -10] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2 }}
              className="absolute bottom-1/4 right-0 w-44 h-60 bg-gradient-to-br from-cyan-500 to-teal-600 rounded-r-xl rounded-l-sm shadow-[25px_25px_50px_rgba(0,0,0,0.4),inset_4px_0_10px_rgba(255,255,255,0.3)] border-l-4 border-cyan-300 flex items-center justify-center z-40"
              style={{ transformStyle: 'preserve-3d', rotateY: -5, rotateX: 15, rotateZ: 10 }}
            >
              <Book className="w-14 h-14 text-white/80" />
            </motion.div>
          </motion.div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 pb-20 space-y-20">
        
        {/* Bookshelf / Uploaded Files Grid */}
        <section className="relative">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold flex items-center gap-3 text-white">
              <BookOpen className="w-8 h-8 text-indigo-400" />
              Sách Đã Tải Lên
            </h2>
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline-block px-4 py-1.5 bg-indigo-500/20 text-indigo-300 rounded-full text-sm font-medium border border-indigo-500/30">
                {files.length} Cuốn
              </span>
              {files.length > 0 && (
                <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                    title="Chế độ lưới"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-indigo-500 text-white shadow-md' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                    title="Chế độ danh sách"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {files.length === 0 ? (
            <div 
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative overflow-hidden border-2 border-dashed rounded-3xl p-16 text-center cursor-pointer transition-all duration-300 ${
                isDragging 
                  ? 'border-indigo-400 bg-indigo-500/10' 
                  : 'border-white/10 bg-white/5 hover:border-indigo-500/50 hover:bg-white/10'
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                multiple 
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              />
              <div className="flex flex-col items-center justify-center gap-4">
                <div className="p-5 bg-indigo-500/20 rounded-full border border-indigo-500/30">
                  {isUploading ? (
                    <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <UploadCloud className={`w-12 h-12 ${isDragging ? 'text-indigo-400' : 'text-slate-400'}`} />
                  )}
                </div>
                <div>
                  <p className="text-xl font-medium text-slate-200">
                    {isUploading ? 'Đang tải lên Google Drive...' : 'Kéo thả sách/tài liệu vào đây'}
                  </p>
                  <p className="text-slate-400 mt-2">Hỗ trợ: PDF, Word, Excel, PowerPoint</p>
                </div>
              </div>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-8">
              <AnimatePresence>
                {files.map((file, index) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                    whileHover={{ y: -10, scale: 1.05, zIndex: 10 }}
                    className="relative group cursor-pointer"
                    onClick={() => setPreviewFile(file)}
                    style={{ perspective: 1000 }}
                  >
                    {/* 3D Book Cover */}
                    <div 
                      className="relative aspect-[2/3] w-full rounded-r-xl rounded-l-sm shadow-[10px_10px_20px_rgba(0,0,0,0.5),inset_2px_0_5px_rgba(255,255,255,0.2)] transition-transform duration-300 group-hover:rotate-y-[-10deg] overflow-hidden flex flex-col"
                      style={{ 
                        background: `linear-gradient(135deg, hsl(${(index * 45) % 360}, 60%, 30%), hsl(${(index * 45) % 360}, 60%, 20%))`,
                        borderLeft: '4px solid rgba(255,255,255,0.3)'
                      }}
                    >
                      {/* Book Spine Highlight */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-r from-white/40 to-transparent z-10"></div>
                      
                      <div className="flex-grow flex items-center justify-center p-4 relative z-0">
                        <div className="p-4 bg-black/20 rounded-full backdrop-blur-sm border border-white/10">
                          {getFileIcon(file.extension, "w-10 h-10")}
                        </div>
                      </div>
                      
                      <div className="p-4 bg-gradient-to-t from-black/80 to-transparent relative z-10">
                        <p className="text-sm font-bold text-white line-clamp-2 leading-tight drop-shadow-md" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-xs text-slate-300 mt-1">{formatSize(file.size)}</p>
                      </div>

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px] z-20">
                        <div className="p-3 bg-indigo-600 text-white rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-transform">
                          <Eye className="w-6 h-6" />
                        </div>
                      </div>
                    </div>
                    
                    {/* Shelf Shadow */}
                    <div className="absolute -bottom-2 left-2 right-2 h-4 bg-black/40 blur-md rounded-full -z-10"></div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <AnimatePresence>
                {files.map((file, index) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors group cursor-pointer"
                    onClick={() => setPreviewFile(file)}
                  >
                    <div className="flex items-center gap-4 overflow-hidden">
                      <div className="p-3 bg-black/20 rounded-lg shrink-0 border border-white/5">
                        {getFileIcon(file.extension, "w-6 h-6")}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-base font-medium text-slate-200 truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-sm text-slate-400 mt-0.5">{formatSize(file.size)} • {file.extension.toUpperCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        className="p-2 bg-indigo-500/20 text-indigo-300 rounded-lg hover:bg-indigo-500/40 transition-colors"
                        title="Xem trước"
                        onClick={(e) => { e.stopPropagation(); setPreviewFile(file); }}
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Hidden File Input for Hero Button */}
        {files.length > 0 && (
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            multiple 
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          />
        )}

        {/* Google Drive Integration */}
        <div className="space-y-6">
          {/* Drive Link Input */}
          <div className="bg-[#111827]/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 shadow-2xl flex flex-col md:flex-row items-center gap-4">
            <div className="p-3 bg-indigo-500/20 rounded-xl border border-indigo-500/20 shadow-inner shrink-0">
              <Cloud className="w-6 h-6 text-indigo-400" />
            </div>
            <div className="flex-grow w-full">
              <label htmlFor="drive-link" className="block text-sm font-medium text-slate-300 mb-2">
                Đường dẫn thư mục Google Drive của bạn (Hoặc ID thư mục):
              </label>
              <input
                id="drive-link"
                type="text"
                value={driveInput}
                onChange={handleDriveInputChange}
                placeholder="Ví dụ: https://drive.google.com/drive/folders/1SFQsOwSAELB80691eJGFdRIhdSbSD3zn"
                className="w-full bg-[#0a0f1c] border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
              />
            </div>
          </div>

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 sm:p-6 text-yellow-200/90 text-sm sm:text-base flex items-start gap-4 shadow-lg">
            <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-yellow-400" />
            <div>
              <p className="font-semibold text-yellow-400 mb-1">Lưu ý về Google Drive Iframe:</p>
              <p>Nếu bạn không thấy nội dung thư mục hiển thị bên dưới (màn hình trống hoặc báo lỗi), có thể do: <br/>
                1. Thư mục Drive chưa được bật quyền <strong>"Bất kỳ ai có liên kết" (Anyone with the link)</strong>.<br/>
                2. Trình duyệt của bạn đang chặn <strong>Cookie của bên thứ ba</strong> (thường gặp ở chế độ Ẩn danh hoặc Safari).
              </p>
              <p className="mt-2">Vui lòng nhấn nút <strong>"Truy Cập Drive Gốc"</strong> ở dưới cùng để xem trực tiếp trên Google Drive.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" style={{ perspective: 1200 }}>
            {/* List View Card */}
            <motion.section 
              initial={{ opacity: 0, x: -50, rotateY: -15 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.2, type: "spring" }}
              whileHover={{ scale: 1.02, rotateY: 2, rotateX: 2, zIndex: 20 }}
              className="flex flex-col relative group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-[2rem] blur-xl group-hover:blur-2xl transition-all duration-500 opacity-0 group-hover:opacity-100"></div>
              <div className="relative h-full bg-[#111827]/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 shadow-2xl flex flex-col transition-all duration-300 group-hover:border-indigo-500/30 group-hover:shadow-[0_20px_40px_rgba(79,70,229,0.2)]">
                <h2 className="text-xl md:text-2xl font-semibold mb-6 flex items-center gap-3 text-indigo-300">
                  <div className="p-2.5 bg-indigo-500/20 rounded-xl border border-indigo-500/20 shadow-inner">
                    <List className="w-6 h-6 text-indigo-400" />
                  </div>
                  Drive: Chế Độ Danh Sách
                </h2>
                <div className="flex-grow bg-[#0a0f1c]/80 rounded-2xl overflow-hidden border border-white/5 shadow-inner relative group/iframe flex items-center justify-center">
                  <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_20px_rgba(0,0,0,0.6)] z-10 rounded-2xl transition-opacity duration-300 group-hover/iframe:opacity-50"></div>
                  
                  {/* Fallback Text behind iframe */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-6 text-center z-0">
                    <Cloud className="w-12 h-12 mb-4 opacity-50" />
                    <p>Đang tải Google Drive...</p>
                    <p className="text-sm mt-2">Nếu không tải được, vui lòng mở Drive gốc.</p>
                  </div>

                  <iframe 
                    src={`https://drive.google.com/embeddedfolderview?id=${folderId}#list`}
                    className="w-full h-[500px] border-0 relative z-10 bg-transparent"
                    title="Google Drive Folder List View"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            </motion.section>

            {/* Grid View Card */}
            <motion.section 
              initial={{ opacity: 0, x: 50, rotateY: 15 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              transition={{ duration: 0.8, delay: 0.4, type: "spring" }}
              whileHover={{ scale: 1.02, rotateY: -2, rotateX: 2, zIndex: 20 }}
              className="flex flex-col relative group"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-[2rem] blur-xl group-hover:blur-2xl transition-all duration-500 opacity-0 group-hover:opacity-100"></div>
              <div className="relative h-full bg-[#111827]/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-6 shadow-2xl flex flex-col transition-all duration-300 group-hover:border-purple-500/30 group-hover:shadow-[0_20px_40px_rgba(168,85,247,0.2)]">
                <h2 className="text-xl md:text-2xl font-semibold mb-6 flex items-center gap-3 text-purple-300">
                  <div className="p-2.5 bg-purple-500/20 rounded-xl border border-purple-500/20 shadow-inner">
                    <LayoutGrid className="w-6 h-6 text-purple-400" />
                  </div>
                  Drive: Chế Độ Lưới
                </h2>
                <div className="flex-grow bg-[#0a0f1c]/80 rounded-2xl overflow-hidden border border-white/5 shadow-inner relative group/iframe flex items-center justify-center">
                  <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_20px_rgba(0,0,0,0.6)] z-10 rounded-2xl transition-opacity duration-300 group-hover/iframe:opacity-50"></div>
                  
                  {/* Fallback Text behind iframe */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-6 text-center z-0">
                    <Cloud className="w-12 h-12 mb-4 opacity-50" />
                    <p>Đang tải Google Drive...</p>
                    <p className="text-sm mt-2">Nếu không tải được, vui lòng mở Drive gốc.</p>
                  </div>

                  <iframe 
                    src={`https://drive.google.com/embeddedfolderview?id=${folderId}#grid`}
                    className="w-full h-[500px] border-0 relative z-10 bg-transparent"
                    title="Google Drive Folder Grid View"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            </motion.section>
          </div>
        </div>

        {/* Call to Action */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center pt-4"
        >
          <motion.a 
            whileHover={{ scale: 1.05, boxShadow: "0 0 40px rgba(168,85,247,0.4)" }}
            whileTap={{ scale: 0.95 }}
            href={`https://drive.google.com/drive/folders/${folderId}?usp=sharing`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative inline-flex items-center gap-3 px-10 py-5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white text-lg font-bold rounded-2xl transition-all overflow-hidden group border border-white/20"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out"></div>
            <Cloud className="w-6 h-6 relative z-10" />
            <span className="relative z-10 drop-shadow-md">Truy Cập Drive Gốc</span>
            <ExternalLink className="w-5 h-5 relative z-10" />
          </motion.a>
        </motion.div>
      </main>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setPreviewFile(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#111827] border border-white/10 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
                <div className="flex items-center gap-3 overflow-hidden">
                  {getFileIcon(previewFile.extension, "w-6 h-6")}
                  <h3 className="text-lg font-semibold text-white truncate">{previewFile.name}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <a 
                    href={previewFile.url} 
                    download={previewFile.name}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-300 hover:text-white"
                    title="Tải xuống"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                  <button 
                    onClick={() => setPreviewFile(null)}
                    className="p-2 hover:bg-red-500/20 rounded-lg transition-colors text-slate-300 hover:text-red-400"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="flex-grow bg-[#0a0f1c] relative overflow-hidden flex flex-col h-[75vh]">
                {previewFile.extension === 'pdf' ? (
                  <div className="relative w-full h-full bg-[#0f172a]">
                    
                    {/* PDF Document Container */}
                    <div className="absolute inset-0 overflow-auto p-4 pb-28 sm:p-8 sm:pb-28 bg-[#0a0f1c] flex justify-center items-start">
                      <Document
                        file={previewFile.url}
                        onLoadSuccess={onDocumentLoadSuccess}
                        className="flex flex-col items-center"
                        loading={
                          <div className="flex flex-col items-center justify-center h-64 text-indigo-400 mt-20">
                            <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <p>Đang tải tài liệu PDF...</p>
                          </div>
                        }
                        error={
                          <div className="text-red-400 p-4 bg-red-500/10 rounded-lg border border-red-500/20 mt-20">
                            Lỗi khi tải tệp PDF. Vui lòng thử lại.
                          </div>
                        }
                      >
                        <Page 
                          pageNumber={pageNumber} 
                          scale={scale}
                          renderTextLayer={false} 
                          renderAnnotationLayer={false}
                          className="shadow-[0_0_40px_rgba(0,0,0,0.5)] rounded-sm overflow-hidden bg-white"
                        />
                      </Document>
                    </div>

                    {/* Floating PDF Toolbar */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 sm:gap-4 px-3 py-2 sm:px-4 sm:py-3 bg-[#1e293b]/95 backdrop-blur-xl border border-white/20 shadow-[0_10px_40px_rgba(0,0,0,0.5)] rounded-2xl z-50 w-[95%] sm:w-auto transition-all">
                      
                      {/* Pagination Controls */}
                      <div className="flex items-center gap-1 bg-[#0f172a] p-1 rounded-xl border border-white/10">
                        <button
                          disabled={pageNumber <= 1 || !numPages}
                          onClick={() => setPageNumber(1)}
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors flex items-center"
                          title="Về trang đầu (|<)"
                        >
                          <SkipBack className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <button
                          disabled={pageNumber <= 1 || !numPages}
                          onClick={() => setPageNumber(prev => prev - 1)}
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors flex items-center"
                          title="Trang trước (<)"
                        >
                          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        
                        <div className="flex items-center gap-1 sm:gap-2 text-slate-300 mx-1 sm:mx-2">
                          <input
                            type="text"
                            value={pageInput}
                            onChange={handlePageChange}
                            onKeyDown={handlePageSubmit}
                            onBlur={() => setPageInput(pageNumber.toString())}
                            className="w-10 sm:w-12 px-1 py-1 text-center bg-white/5 border border-white/20 rounded-md focus:outline-none focus:border-indigo-500 text-white text-xs sm:text-sm font-medium"
                            title="Nhập số trang và nhấn Enter"
                          />
                          <span className="text-xs sm:text-sm font-medium whitespace-nowrap">/ {numPages || '--'}</span>
                        </div>

                        <button
                          disabled={pageNumber >= (numPages || 1) || !numPages}
                          onClick={() => setPageNumber(prev => prev + 1)}
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors flex items-center"
                          title="Trang sau (>)"
                        >
                          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <button
                          disabled={pageNumber >= (numPages || 1) || !numPages}
                          onClick={() => setPageNumber(numPages || 1)}
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors flex items-center"
                          title="Đến trang cuối (>|)"
                        >
                          <SkipForward className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>

                      {/* Zoom Controls */}
                      <div className="flex items-center gap-1 bg-[#0f172a] rounded-xl p-1 border border-white/10">
                        <button 
                          onClick={handleZoomOut} 
                          disabled={scale <= 0.5 || !numPages} 
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Thu nhỏ"
                        >
                          <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                        <span 
                          className="text-slate-300 w-10 sm:w-12 text-center text-xs sm:text-sm font-medium cursor-pointer hover:text-white" 
                          onClick={() => setScale(1.0)} 
                          title="Đặt lại 100%"
                        >
                          {Math.round(scale * 100)}%
                        </span>
                        <button 
                          onClick={handleZoomIn} 
                          disabled={scale >= 3.0 || !numPages} 
                          className="p-1.5 sm:p-2 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Phóng to"
                        >
                          <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : ['docx', 'xlsx', 'xls'].includes(previewFile.extension) ? (
                  <div className="flex-grow overflow-auto p-4 sm:p-8 bg-[#0a0f1c] flex justify-center items-start">
                    {isLoadingOffice ? (
                      <div className="flex flex-col items-center justify-center h-64 text-indigo-400 mt-20">
                        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p>Đang tải tài liệu Office...</p>
                      </div>
                    ) : officeError ? (
                      <div className="text-center p-8 flex flex-col items-center">
                        <div className="p-6 bg-white/5 rounded-full mb-6 border border-white/10">
                          {getFileIcon(previewFile.extension, "w-20 h-20")}
                        </div>
                        <h4 className="text-xl font-medium text-white mb-2">Không thể xem trước tệp này</h4>
                        <p className="text-slate-400 max-w-md mb-8">
                          {officeError}
                        </p>
                        <a 
                          href={previewFile.url} 
                          download={previewFile.name}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-colors"
                        >
                          <Download className="w-5 h-5" />
                          Tải xuống tệp này
                        </a>
                      </div>
                    ) : (
                      <div className="w-full max-w-5xl bg-white text-black p-8 sm:p-12 rounded-lg shadow-[0_0_40px_rgba(0,0,0,0.5)] overflow-x-auto">
                        <style>{`
                          .office-preview table { border-collapse: collapse; width: 100%; margin-bottom: 1rem; }
                          .office-preview td, .office-preview th { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
                          .office-preview tr:nth-child(even) { background-color: #f3f4f6; }
                          .office-preview h1 { font-size: 2em; font-weight: bold; margin-bottom: 0.5em; }
                          .office-preview h2 { font-size: 1.5em; font-weight: bold; margin-bottom: 0.5em; }
                          .office-preview p { margin-bottom: 1em; line-height: 1.5; }
                          .office-preview ul { list-style-type: disc; padding-left: 2em; margin-bottom: 1em; }
                          .office-preview ol { list-style-type: decimal; padding-left: 2em; margin-bottom: 1em; }
                        `}</style>
                        <div 
                          className="office-preview"
                          dangerouslySetInnerHTML={{ __html: officeHtml || '' }} 
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-grow flex flex-col items-center justify-center text-center p-8">
                    <div className="p-6 bg-white/5 rounded-full mb-6 border border-white/10">
                      {getFileIcon(previewFile.extension, "w-20 h-20")}
                    </div>
                    <h4 className="text-xl font-medium text-white mb-2">Không thể xem trước tệp Office ngoại tuyến</h4>
                    <p className="text-slate-400 max-w-md mb-8">
                      Trình duyệt không hỗ trợ xem trước trực tiếp các tệp Word, Excel, PowerPoint từ bộ nhớ tạm. Vui lòng tải xuống để xem nội dung.
                    </p>
                    <a 
                      href={previewFile.url} 
                      download={previewFile.name}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-colors"
                    >
                      <Download className="w-5 h-5" />
                      Tải xuống tệp này
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <motion.footer 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 1 }}
        className="relative z-10 text-center py-8 text-slate-500 text-sm border-t border-white/5 bg-[#0a0f1c]/80 backdrop-blur-md"
      >
        <p className="flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          Dashboard UI/UX 3D - Cập nhật: Ngày 10 tháng 3, 2026 | Dành cho nguyen trung tại Vị Thanh, Cần Thơ
        </p>
      </motion.footer>
    </div>
  );
}