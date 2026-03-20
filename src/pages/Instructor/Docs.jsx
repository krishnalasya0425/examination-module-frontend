
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import classAPI from "../../entities/class";
import api from "../../entities/axios";
import DocumentViewerWithProgress from "../../components/DocumentViewerWithProgress";
import UploadDocs from "../../components/UploadDocs";
import LaunchingAnimation from "../../components/LaunchingAnimation";
import AIGenerateModal from "../../components/AIGenerateModal";
import {
  FaFilePdf, FaFileImage, FaFile, FaUpload, FaClipboardList,
  FaMagic, FaFolderOpen, FaDownload, FaEye, FaTrash, FaUserPlus,
  FaUsers, FaCheckCircle, FaVrCardboard, FaVideo,
  FaSignOutAlt, FaChalkboardTeacher, FaUserGraduate, FaFileSignature
} from "react-icons/fa";
import {
  FiGrid, FiList, FiX, FiArrowLeft, FiSearch, FiZap,
  FiSettings, FiChevronRight, FiPlus, FiPackage, FiMenu, FiCommand, FiActivity, FiUsers
} from "react-icons/fi";

const Docs = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [classData, setClassData] = useState({});
  const [uploadDoc, setUploadDoc] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showViewStudentsModal, setShowViewStudentsModal] = useState(false);
  const [classStudents, setClassStudents] = useState([]);
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [launchMode, setLaunchMode] = useState("practice");
  const [existingBuilds, setExistingBuilds] = useState({ practice: null });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [docProgress, setDocProgress] = useState([]);

  const role = localStorage.getItem("role");
  const studentId = localStorage.getItem("id");
  const isStudent = role === "User" || role === "Student";
  const isManagement = ["Admin", "SuperAdmin", "admin"].includes(role);

  useEffect(() => { loadDocs(); loadUnityBuilds(); if (!isStudent) loadClassStudents(); }, [classId, uploadDoc]);

  const loadDocs = async () => {
    try {
      const classInfo = await classAPI.getClassInfo(classId); setClassData(classInfo);
      const res = await classAPI.getDocs(classId); setDocs(res.docs);
      if (isStudent) {
        const progRes = await api.get(`/progress/class/${studentId}/${classId}/documents`);
        setDocProgress(progRes.data || []);
      }
    } catch (err) { console.error("Failed to load docs", err.message); }
  };

  const loadClassStudents = async () => {
    try { const r = await api.get(`/classes/${classId}/students`); setClassStudents(r.data || []); }
    catch { setClassStudents([]); }
  };

  const loadUnityBuilds = async () => {
    try {
      const r = await api.get(`/unity/builds/${classId}`);
      const builds = r.data.builds || [];
      setExistingBuilds({ practice: builds.find(b => b.build_type === 'practice') || null });
    } catch { setExistingBuilds({ practice: null }); }
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: <FiGrid size={16} /> },
    { id: "classes", label: "Classes", icon: <FaUsers size={16} /> },
    { id: "test-maker", label: "Test Maker", icon: <FaMagic size={16} />, roles: ["Instructor", "Admin", "SuperAdmin", "admin", "Examiner"] },
    { id: "tests", label: "Tests", icon: <FaFileSignature size={16} />, roles: ["Instructor", "Admin", "SuperAdmin", "admin", "Examiner"] },
  ].filter(item => !item.roles || item.roles.includes(role));

  const filtered = docs.filter(d => {
    const matchFilter = activeFilter === 'all' || (activeFilter === 'pdf' && d.file_type?.includes('pdf')) || (activeFilter === 'image' && d.file_type?.startsWith('image')) || (activeFilter === 'video' && d.file_type?.startsWith('video'));
    const matchSearch = !searchQuery || d.doc_title?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchFilter && matchSearch;
  });

  const renderThumb = (doc) => {
    const token = localStorage.getItem("token");
    const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const url = doc.file_url || `${BASE}/classes/docs/file/${doc.id}${token ? `?token=${token}` : ''}`;
    if (doc.file_type?.startsWith('image')) return <img src={url} className="w-full h-full object-cover" />;
    return <div className="w-full h-full flex items-center justify-center bg-[#1A0501]/5 text-[#1A0501]/20">{doc.file_type?.includes('pdf') ? <FaFilePdf size={24} /> : <FiCommand size={24} />}</div>;
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FBF7F5]" style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(26,5,1,0.1); border-radius: 10px; }
        .doc-card { transition: all 0.3s cubic-bezier(0.4,0,0.2,1); border: 1px solid rgba(26,5,1,0.05); }
        .doc-card:hover { transform: translateY(-3px); border-color: #D4AF37; box-shadow: 0 10px 25px -10px rgba(26,5,1,0.1); }
      `}</style>

      {/* ══ SIDEBAR ══════════════════════════════════════════ */}
      <aside className="flex flex-col h-full z-50 transition-all duration-500 border-r border-black/5" style={{ width: sidebarCollapsed ? 70 : 220, backgroundColor: "#1A0501" }}>
        <div className="p-5 mb-4 flex items-center justify-between">
          <button onClick={() => navigate('/classes')} className="p-2 rounded-lg text-white/20 hover:text-[#D4AF37] hover:bg-white/5"><FiArrowLeft size={16} /></button>
          {!sidebarCollapsed && <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#D4AF37] ml-2">Documents</span>}
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-2 rounded-lg text-white/20 hover:text-white ml-auto"><FiMenu size={16} /></button>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map(item => (
            <button key={item.id} onClick={() => {
              if (item.id === "dashboard") {
                navigate(isStudent ? "/student-dashboard" : "/dashboard");
              } else {
                navigate("/classes", { state: { activeTab: item.id } });
              }
            }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all">
              <span className="flex-shrink-0">{item.icon}</span>
              {!sidebarCollapsed && <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      {/* ══ CONTENT ══════════════════════════════════════════ */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="px-8 py-5 flex items-center justify-between bg-white border-b border-black/5">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#D4AF37]">Active Class</span>
              <div className="w-1 h-1 rounded-full bg-black/10" />
              <span className="text-[9px] font-black uppercase tracking-widest text-[#1A0501]/40">{classData.id || '...'}</span>
            </div>
            <h1 className="text-md font-black text-[#1A0501] uppercase tracking-tight">{classData.class_name || 'Loading...'}</h1>
          </div>

          <div className="flex items-center gap-2">
            {!isStudent && (
              <>
                <button onClick={() => setUploadDoc(true)} className="px-4 py-2 bg-[#1A0501] text-[#D4AF37] rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all"><FiPlus size={12} /> Upload Document</button>
                <button onClick={() => setShowViewStudentsModal(true)} className="px-4 py-2 bg-[#FAEEEB] text-[#1A0501] rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-[#1A0501] hover:text-[#D4AF37] transition-all"><FiUsers size={12} /> Students</button>
              </>
            )}
            <button disabled={!existingBuilds.practice} onClick={() => { setLaunchMode("practice"); setShowLaunchModal(true); }} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all ${existingBuilds.practice ? 'bg-[#10b981] text-white hover:scale-105' : 'bg-black/5 text-black/20'}`}><FiActivity size={12} /> Launch VR</button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-[1200px] mx-auto">
            {/* Toolbar */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex bg-white px-1.5 py-1.5 rounded-xl border border-black/5 shadow-sm">
                {['all', 'pdf', 'image', 'video'].map(f => (
                  <button key={f} onClick={() => setActiveFilter(f)} className={`px-4 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${activeFilter === f ? 'bg-[#1A0501] text-[#D4AF37]' : 'text-black/30 hover:text-black'}`}>{f}</button>
                ))}
              </div>
              <div className="relative group w-64">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-black/20 group-focus-within:text-[#D4AF37]" size={12} />
                <input className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-[10px] font-bold transition-all" placeholder="Search Documents..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
            </div>

            {/* Grid */}
            {filtered.length === 0 ? (
              <div className="py-24 text-center bg-white rounded-3xl border border-dashed border-black/10"><FiPackage size={40} className="mx-auto mb-4 text-black/10" /><p className="text-[10px] font-black uppercase tracking-widest text-black/30">No documents found</p></div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {filtered.map(doc => (
                  <div key={doc.id} onClick={() => setPreviewId(doc.id)} className="doc-card bg-white rounded-2xl overflow-hidden cursor-pointer flex flex-col shadow-sm group">
                    <div className="aspect-[4/3] relative overflow-hidden bg-black/5">
                      {renderThumb(doc)}
                      <div className="absolute inset-0 bg-[#1A0501]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#D4AF37]"><FaEye size={20} /></div>
                    </div>
                    <div className="p-3">
                      <p className="text-[9px] font-black uppercase tracking-tight text-[#1A0501] truncate">{doc.doc_title}</p>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className="text-[7px] font-black uppercase tracking-widest text-black/20">{doc.file_type?.split('/')[1] || 'FILE'}</p>
                        {isStudent && (
                          <span className={`text-[7px] font-black uppercase tracking-widest ${docProgress.find(p => p.doc_id === doc.id)?.completion_percentage >= 100 ? 'text-green-500' : 'text-[#D4AF37]'}`}>
                            {Math.round(docProgress.find(p => p.doc_id === doc.id)?.completion_percentage || 0)}%
                          </span>
                        )}
                      </div>
                      {isStudent && (
                        <div className="w-full h-0.5 bg-black/5 rounded-full mt-2 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${docProgress.find(p => p.doc_id === doc.id)?.completion_percentage >= 100 ? 'bg-green-500' : 'bg-[#D4AF37]'}`}
                            style={{ width: `${docProgress.find(p => p.doc_id === doc.id)?.completion_percentage || 0}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modals */}
      {previewId && <DocumentViewerWithProgress doc={docs.find(d => d.id === previewId)} classId={classId} studentId={localStorage.getItem("id")} onClose={() => setPreviewId(null)} />}
      {uploadDoc && <UploadDocs classId={classId} uploadDocs={classAPI.uploadDocs} onClose={() => setUploadDoc(false)} />}
      <LaunchingAnimation isOpen={showLaunchModal} onClose={() => setShowLaunchModal(false)} onConfirm={() => { try { fetch(`http://localhost:5000/unity/practice/${classId}?studentId=${studentId}`); } catch (e) { } }} mode={launchMode} />

      {showViewStudentsModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#1A0501]/60 backdrop-blur-sm transition-all" onClick={() => setShowViewStudentsModal(false)}>
          <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-black/5 flex justify-between items-center bg-[#FAEEEB]/30">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A0501]">Students</h3>
              <button onClick={() => setShowViewStudentsModal(false)} className="text-black/20 hover:text-black transition-all"><FiX size={16} /></button>
            </div>
            <div className="p-5 max-h-[60vh] overflow-y-auto space-y-2">
              {classStudents.length === 0 ? (
                <p className="text-[10px] font-black uppercase text-black/20 text-center py-10">No Students assigned</p>
              ) : (
                classStudents.map((s, i) => (
                  <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#FAEEEB]/30 border border-black/5">
                    <div className="w-6 h-6 rounded bg-[#1A0501] text-[#D4AF37] flex items-center justify-center font-black text-[9px]">{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black uppercase text-[#1A0501] truncate">{s.name}</p>
                      <p className="text-[8px] font-bold text-black/30 uppercase tracking-widest">{s.army_no || 'NO-ID'}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Docs;