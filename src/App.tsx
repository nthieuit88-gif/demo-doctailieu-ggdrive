import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Cloud, Download, ExternalLink, Eye, File, FileSpreadsheet, FileText, Folder, LayoutGrid, List, Presentation, Sparkles, UploadCloud, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';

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
  const folderId = "1SFQsOwSAELB80691eJGFdRIhdSbSD3zn";
  
  // State quản lý tệp
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [pageInput, setPageInput] = useState<string>('1');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset state khi mở file mới
  useEffect(() => {
    if (previewFile) {
      setScale(1.0);
      setPageNumber(1);
      setPageInput('1');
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

  const processFiles = (newFiles: File[]) => {
    const processedFiles = newFiles.map(file => {
      const extension = file.name.split('.').pop()?.toLowerCase() || '';
      return {
        id: Math.random().toString(36).substring(7),
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file),
        extension
      };
    });
    setFiles(prev => [...processedFiles, ...prev]);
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

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-slate-100 font-sans relative overflow-hidden selection:bg-purple-500/30">
      {/* Animated 3D Background Blobs */}
      <motion.div 
        animate={{ rotate: 360, scale: [1, 1.2, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-indigo-600/20 blur-[120px] pointer-events-none"
      />
      <motion.div 
        animate={{ rotate: -360, scale: [1, 1.5, 1] }}
        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
        className="absolute -bottom-[20%] -right-[10%] w-[60vw] h-[60vw] rounded-full bg-purple-600/20 blur-[120px] pointer-events-none"
      />

      {/* Header */}
      <header className="relative z-10 pt-16 pb-12 px-4 text-center">
        <motion.div 
          initial={{ opacity: 0, y: -50, rotateX: -20 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
          className="max-w-4xl mx-auto"
          style={{ perspective: 1000 }}
        >
          <motion.div 
            whileHover={{ scale: 1.1, rotateZ: 5 }}
            className="inline-flex items-center justify-center p-4 mb-6 rounded-2xl bg-white/5 border border-white/10 shadow-[0_0_30px_rgba(79,70,229,0.3)] backdrop-blur-xl"
          >
            <Folder className="w-12 h-12 text-indigo-400" />
          </motion.div>
          <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 drop-shadow-lg">
            Không Gian Lưu Trữ 3D
          </h1>
          <p className="text-lg md:text-xl text-slate-300 mb-3 font-light">
            Thư mục: <strong className="text-white font-semibold px-3 py-1 bg-white/10 rounded-lg ml-2 border border-white/5 shadow-inner">DEMO WEB2026</strong>
          </p>
          <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto">
            Trải nghiệm giao diện Dashboard hiện đại với hiệu ứng 3D mượt mà. Tải lên tệp từ máy tính hoặc đồng bộ từ Google Drive.
          </p>
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 pb-20 space-y-16">
        
        {/* Upload Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="bg-[#111827]/80 backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 shadow-2xl"
        >
          <h2 className="text-2xl font-semibold mb-6 flex items-center gap-3 text-pink-300">
            <div className="p-2.5 bg-pink-500/20 rounded-xl border border-pink-500/20 shadow-inner">
              <UploadCloud className="w-6 h-6 text-pink-400" />
            </div>
            Tải Lên Tệp Từ Máy Tính
          </h2>
          
          {/* Dropzone */}
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative overflow-hidden border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 ${
              isDragging 
                ? 'border-pink-400 bg-pink-500/10' 
                : 'border-white/20 bg-white/5 hover:border-pink-500/50 hover:bg-white/10'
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
              <div className="p-4 bg-white/5 rounded-full">
                <UploadCloud className={`w-10 h-10 ${isDragging ? 'text-pink-400' : 'text-slate-400'}`} />
              </div>
              <div>
                <p className="text-lg font-medium text-slate-200">Kéo thả tệp vào đây hoặc click để chọn</p>
                <p className="text-sm text-slate-400 mt-2">Hỗ trợ: PDF, Word, Excel, PowerPoint</p>
              </div>
            </div>
          </div>

          {/* Uploaded Files Grid */}
          {files.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-medium text-slate-300 mb-4">Tệp đã tải lên ({files.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatePresence>
                  {files.map((file) => (
                    <motion.div
                      key={file.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      whileHover={{ y: -5 }}
                      className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-3 group hover:bg-white/10 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="p-3 bg-[#0a0f1c] rounded-lg border border-white/5 shadow-inner">
                          {getFileIcon(file.extension)}
                        </div>
                        <button 
                          onClick={() => setPreviewFile(file)}
                          className="p-2 bg-indigo-500/20 text-indigo-300 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-indigo-500/40"
                          title="Xem trước"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium text-slate-200 truncate" title={file.name}>
                          {file.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">{formatSize(file.size)}</p>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </motion.section>

        {/* Google Drive Dashboard Grid */}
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
              <div className="flex-grow bg-[#0a0f1c]/80 rounded-2xl overflow-hidden border border-white/5 shadow-inner relative group/iframe">
                <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_20px_rgba(0,0,0,0.6)] z-10 rounded-2xl transition-opacity duration-300 group-hover/iframe:opacity-50"></div>
                <iframe 
                  src={`https://drive.google.com/embeddedfolderview?id=${folderId}#list`}
                  className="w-full h-[500px] border-0 relative z-0"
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
              <div className="flex-grow bg-[#0a0f1c]/80 rounded-2xl overflow-hidden border border-white/5 shadow-inner relative group/iframe">
                <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_20px_rgba(0,0,0,0.6)] z-10 rounded-2xl transition-opacity duration-300 group-hover/iframe:opacity-50"></div>
                <iframe 
                  src={`https://drive.google.com/embeddedfolderview?id=${folderId}#grid`}
                  className="w-full h-[500px] border-0 relative z-0"
                  title="Google Drive Folder Grid View"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          </motion.section>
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
              <div className="flex-grow bg-[#0a0f1c] relative overflow-hidden flex items-center justify-center min-h-[50vh]">
                {previewFile.extension === 'pdf' ? (
                  <div className="flex flex-col w-full h-full bg-[#0f172a]">
                    {/* PDF Toolbar */}
                    <div className="flex flex-wrap items-center justify-between px-4 py-3 bg-[#1e293b] border-b border-white/10 shadow-md z-10 gap-4">
                      {/* Pagination Controls */}
                      <div className="flex items-center gap-1 sm:gap-2">
                        <button
                          disabled={pageNumber <= 1}
                          onClick={() => setPageNumber(1)}
                          className="p-1.5 sm:p-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Trang đầu"
                        >
                          <ChevronsLeft className="w-5 h-5" />
                        </button>
                        <button
                          disabled={pageNumber <= 1}
                          onClick={() => setPageNumber(prev => prev - 1)}
                          className="p-1.5 sm:p-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Trang trước"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        
                        <div className="flex items-center gap-2 text-slate-300 mx-2">
                          <input
                            type="text"
                            value={pageInput}
                            onChange={handlePageChange}
                            onKeyDown={handlePageSubmit}
                            onBlur={() => setPageInput(pageNumber.toString())}
                            className="w-12 px-1 py-1 text-center bg-[#0f172a] border border-white/20 rounded focus:outline-none focus:border-indigo-500 text-white text-sm"
                            title="Nhập số trang và nhấn Enter"
                          />
                          <span className="text-sm">/ {numPages || '--'}</span>
                        </div>

                        <button
                          disabled={pageNumber >= (numPages || 1)}
                          onClick={() => setPageNumber(prev => prev + 1)}
                          className="p-1.5 sm:p-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Trang sau"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                        <button
                          disabled={pageNumber >= (numPages || 1)}
                          onClick={() => setPageNumber(numPages || 1)}
                          className="p-1.5 sm:p-2 bg-white/5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-lg transition-colors"
                          title="Trang cuối"
                        >
                          <ChevronsRight className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Zoom Controls */}
                      <div className="flex items-center gap-2 bg-[#0f172a] rounded-lg p-1 border border-white/10">
                        <button 
                          onClick={handleZoomOut} 
                          disabled={scale <= 0.5} 
                          className="p-1.5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-md transition-colors"
                          title="Thu nhỏ"
                        >
                          <ZoomOut className="w-5 h-5" />
                        </button>
                        <span 
                          className="text-slate-300 w-14 text-center text-sm font-medium cursor-pointer hover:text-white" 
                          onClick={() => setScale(1.0)} 
                          title="Đặt lại 100%"
                        >
                          {Math.round(scale * 100)}%
                        </span>
                        <button 
                          onClick={handleZoomIn} 
                          disabled={scale >= 3.0} 
                          className="p-1.5 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 rounded-md transition-colors"
                          title="Phóng to"
                        >
                          <ZoomIn className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* PDF Document Container */}
                    <div className="flex-grow overflow-auto p-4 sm:p-8 bg-[#0a0f1c] flex justify-center items-start">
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
                  </div>
                ) : (
                  <div className="text-center p-8 flex flex-col items-center">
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