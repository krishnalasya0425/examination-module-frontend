
import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import classAPI from "../../entities/class";
import api from "../../entities/axios";
import DocumentViewerWithProgress from "../../components/DocumentViewerWithProgress";
import UploadDocs from "../../components/UploadDocs";
import LaunchingAnimation from "../../components/LaunchingAnimation";
import AIGenerateModal from "../../components/AIGenerateModal";
import {
  FaFilePdf,
  FaFileImage,
  FaFile,
  FaUpload,
  FaClipboardList,
  FaMagic,
  FaFolderOpen,
  FaDownload,
  FaEye,
  FaTrash,
  FaUserPlus,
  FaUsers,
  FaCheckCircle,
  FaVrCardboard,
  FaVideo,
} from "react-icons/fa";
import { FiGrid, FiList, FiX } from "react-icons/fi";

const Docs = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [classData, setClassData] = useState({});
  const [docType, setDocType] = useState(null);
  const [uploadDoc, setUploadDoc] = useState(false);
  const [previewId, setPreviewId] = useState(null);
  const [viewMode, setViewMode] = useState("grid"); // grid or list
  const [activeFilter, setActiveFilter] = useState("all"); // all, pdf, image
  const [showAIModal, setShowAIModal] = useState(false);

  // Student management states
  const [showAddStudentsModal, setShowAddStudentsModal] = useState(false);
  const [showViewStudentsModal, setShowViewStudentsModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [classStudents, setClassStudents] = useState([]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [deleteMode, setDeleteMode] = useState(false);
  const [studentsToDelete, setStudentsToDelete] = useState([]);

  // Practice/VR launch states
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [launchMode, setLaunchMode] = useState("vr"); // "practice" or "vr"

  // Unity build management states
  const [showBuildModal, setShowBuildModal] = useState(false);
  const [buildPath, setBuildPath] = useState("");
  const [buildName, setBuildName] = useState("");
  const [existingBuilds, setExistingBuilds] = useState({ practice: null });
  const [loadingBuilds, setLoadingBuilds] = useState(false);
  const [showDeleteBuildModal, setShowDeleteBuildModal] = useState(false);
  const [buildToDelete, setBuildToDelete] = useState(null);

  // Validation error modal states
  const [showValidationErrorModal, setShowValidationErrorModal] = useState(false);
  const [validationError, setValidationError] = useState({
    message: '',
    missing: [],
    found: [],
    details: ''
  });


  const role = localStorage.getItem("role");
  const isManagement = ["Admin", "SuperAdmin", "admin"].includes(role);
  const isStudent = role === "User" || role === "Student";

  const loadDocs = async () => {
    try {
      const classInfo = await classAPI.getClassInfo(classId);
      setClassData(classInfo);

      const res = await classAPI.getDocs(classId);
      setDocs(res.docs);
    } catch (err) {
      console.error("Failed to load docs", err.message);
    }
  };

  useEffect(() => {
    loadDocs();
    loadUnityBuilds(); // Load Unity builds for all users (students need this to enable Practice button)
    if (!isStudent) {
      loadClassStudents();
    }
  }, [classId, uploadDoc]);

  const loadClassStudents = async () => {
    try {
      const response = await api.get(`/classes/${classId}/students`);
      setClassStudents(response.data || []);
    } catch (err) {
      console.error("Failed to load class students", err);
      setClassStudents([]);
    }
  };




  const loadAvailableStudents = async () => {
    try {
      setLoadingStudents(true);
      const response = await api.get(`/users?role=User&status=Approved`);
      // Filter out students already in this class
      const available = response.data.filter(
        student => !classStudents.some(cs => cs.id === student.id)
      );
      setAvailableStudents(available);
    } catch (err) {
      console.error("Failed to load students", err);
      setAvailableStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleAddStudentsClick = async () => {
    setShowAddStudentsModal(true);
    await loadAvailableStudents();
  };

  const handleViewStudentsClick = () => {
    setShowViewStudentsModal(true);
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudents(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleAddSelectedStudents = async () => {
    if (selectedStudents.length === 0) {
      alert("Please select at least one student");
      return;
    }

    try {
      await api.post(`/classes/${classId}/students`, {
        studentIds: selectedStudents,
        userRole: role // Pass role for permission check
      });
      alert(`Successfully added ${selectedStudents.length} student(s) to the class!`);
      setSelectedStudents([]);
      setShowAddStudentsModal(false);
      await loadClassStudents();
    } catch (err) {
      console.error("Failed to add students", err);
      const errorMsg = err.response?.data?.error || "Failed to add students. Please try again.";
      alert(errorMsg);
    }
  };

  const getFileIcon = (mime) => {
    if (!mime) return <FaFile size={40} className="text-gray-500" />;
    if (mime.includes("pdf")) return <FaFilePdf size={40} className="text-red-500" />;
    if (mime.startsWith("image")) return <FaFileImage size={40} className="text-blue-500" />;
    if (mime.startsWith("video")) return <FaVideo size={40} className="text-purple-500" />;
    return <FaFile size={40} className="text-gray-500" />;
  };

  const renderFileThumbnail = (doc, isSmall = false) => {
    const token = localStorage.getItem("token");
    const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    // Prioritize file_url from backend (direct static link) if available
    // Otherwise fallback to the streaming endpoint
    const fileURL = doc.file_url || `${BASE_URL}/classes/docs/file/${doc.id}${token ? `?token=${token}` : ''}`;

    const handleImageError = (e) => {
      e.target.parentElement.classList.add('bg-gray-100');
      e.target.style.display = 'none';
      if (e.target.nextSibling) {
        e.target.nextSibling.style.display = 'flex';
      }
    };

    if (doc.file_type?.startsWith('image')) {
      return (
        <div className="w-full h-full relative overflow-hidden flex items-center justify-center bg-black group">
          <img
            src={fileURL}
            alt={doc.doc_title}
            className="w-full h-full object-cover transition-all duration-500 group-hover:scale-110 group-hover:opacity-40"
            onError={handleImageError}
          />
          <div className="hidden absolute inset-0 items-center justify-center bg-gray-50 flex-col gap-2">
            {getFileIcon(doc.file_type)}
            <span className="text-[10px] text-gray-400 font-bold uppercase">No Preview</span>
          </div>
          {!isSmall && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <FaEye className="text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" size={32} />
            </div>
          )}
        </div>
      );
    }

    if (doc.file_type?.startsWith('video')) {
      return (
        <div className="w-full h-full relative overflow-hidden bg-black flex items-center justify-center group">
          <video
            src={`${fileURL}#t=0,2`}
            className="w-full h-full object-cover opacity-70 group-hover:opacity-40 transition-all"
            muted
            autoPlay
            loop
            playsInline
            onTimeUpdate={(e) => {
              if (e.target.currentTime >= 2) {
                e.target.currentTime = 0;
              }
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-12 h-12 rounded-full bg-white bg-opacity-90 flex items-center justify-center shadow-2xl transition-transform group-hover:scale-110">
              <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[14px] border-l-black border-b-[8px] border-b-transparent ml-1"></div>
            </div>
          </div>
        </div>
      );
    }

    if (doc.file_type?.includes('pdf')) {
      return (
        <div className={`w-full h-full flex flex-col items-center justify-center bg-[#1a1a1a] group-hover:bg-[#222] transition-colors ${isSmall ? 'gap-0' : 'gap-2'}`}>
          <div className={`${isSmall ? 'p-1' : 'p-4'} rounded-xl bg-white/5 shadow-inner transition-transform group-hover:scale-110 border border-white/10`}>
            <FaFilePdf size={isSmall ? 20 : 40} className="text-red-500" />
          </div>
          {!isSmall && (
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">PDF Document</span>
          )}
        </div>
      );
    }

    return (
      <div className="w-full h-full flex items-center justify-center bg-[#1a1a1a]">
        {getFileIcon(doc.file_type)}
      </div>
    );
  };

  const getFileTypeLabel = (mime) => {
    if (!mime) return "Unknown";
    if (mime.includes("pdf")) return "PDF Document";
    if (mime.startsWith("image")) return "Image";
    if (mime.startsWith("video")) return "Video";
    return "File";
  };

  const handleDeleteDoc = async (docId, docTitle) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${docTitle}"? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    try {
      await classAPI.deleteDoc(classId, docId);
      // Refresh the documents list
      loadDocs();
      alert("Document deleted successfully!");
    } catch (err) {
      console.error("Failed to delete document", err.message);
      alert("Failed to delete document. Please try again.");
    }
  };

  const toggleDeleteMode = () => {
    setDeleteMode(!deleteMode);
    setStudentsToDelete([]);
  };

  const studentId = localStorage.getItem('id');
  console.log(studentId)

  const toggleStudentForDeletion = (studentId) => {
    setStudentsToDelete(prev =>
      prev.includes(studentId)
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleRemoveSelectedStudents = async () => {
    if (studentsToDelete.length === 0) {
      alert("Please select at least one student to remove");
      return;
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to remove ${studentsToDelete.length} student(s) from this class?`
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/classes/${classId}/students`, {
        data: {
          studentIds: studentsToDelete,
          userRole: role // Pass role for permission check
        }
      });
      alert(`Successfully removed ${studentsToDelete.length} student(s) from the class!`);
      setStudentsToDelete([]);
      setDeleteMode(false);
      await loadClassStudents();
    } catch (err) {
      console.error("Failed to remove students", err);
      const errorMsg = err.response?.data?.error || "Failed to remove students. Please try again.";
      alert(errorMsg);
    }
  };



  // Load existing Unity builds for this class
  const loadUnityBuilds = async () => {
    try {
      setLoadingBuilds(true);
      const response = await api.get(`/unity/builds/${classId}`);
      const builds = response.data.builds || [];

      const buildsObj = {
        practice: builds.find(b => b.build_type === 'practice') || null
      };

      setExistingBuilds(buildsObj);
    } catch (err) {
      console.error('Failed to load Unity builds:', err);
      setExistingBuilds({ practice: null });
    } finally {
      setLoadingBuilds(false);
    }
  };



  // Add/Update Unity build
  const handleSaveBuild = async () => {
    if (!buildPath.trim()) {
      alert('Please enter a build path');
      return;
    }

    try {
      const uploaded_by = localStorage.getItem("id");

      await api.post('/unity/builds', {
        class_id: classId,
        build_type: 'practice',
        build_path: buildPath.trim(),
        build_name: buildName.trim() || undefined,
        uploaded_by
      });

      alert('Practice build path saved successfully!');
      setBuildPath('');
      setBuildName('');
      setShowBuildModal(false);
      await loadUnityBuilds();
    } catch (err) {
      console.error('Failed to save build:', err);

      // Show detailed validation error if available
      if (err.response?.data?.missing) {
        setValidationError({
          message: err.response.data.message,
          missing: err.response.data.missing,
          found: err.response.data.found || [],
          details: err.response.data.details || '',
          errorType: 'validation'
        });
        setShowValidationErrorModal(true);
      } else if (err.response?.data?.message) {
        // Check for common errors
        const errorMsg = err.response.data.message;

        if (errorMsg.includes('ENOTDIR') || errorMsg.includes('not a directory')) {
          setValidationError({
            message: 'Invalid Path',
            missing: [],
            found: [],
            details: 'You must provide the path to the BUILD FOLDER, not the .exe file.\n\n✅ Correct: C:\\Builds\\MyGame\n❌ Wrong: C:\\Builds\\MyGame\\MyGame.exe\n\nPlease remove the .exe filename from the path and try again.',
            errorType: 'path'
          });
          setShowValidationErrorModal(true);
        } else if (errorMsg.includes('does not exist')) {
          setValidationError({
            message: 'Path Not Found',
            missing: [],
            found: [],
            details: 'The specified path does not exist on the server.\n\nPlease check:\n• Path is correct\n• No typos in the path\n• Folder exists on this computer',
            errorType: 'notfound'
          });
          setShowValidationErrorModal(true);
        } else {
          setValidationError({
            message: 'Error',
            missing: [],
            found: [],
            details: errorMsg,
            errorType: 'generic'
          });
          setShowValidationErrorModal(true);
        }
      } else {
        setValidationError({
          message: 'Failed to save build path',
          missing: [],
          found: [],
          details: 'Please check the path and try again.',
          errorType: 'generic'
        });
        setShowValidationErrorModal(true);
      }
    }
  };

  // Delete Unity build
  const handleDeleteBuild = async () => {
    if (!buildToDelete) return;

    try {
      const response = await api.delete(`/unity/builds/${classId}/${buildToDelete.build_type}?delete_files=true`);

      const data = response.data;
      const message = data.files_deleted
        ? `${buildToDelete.build_type} build deleted successfully!\n\n✅ Build files have been permanently deleted from your PC.`
        : `${buildToDelete.build_type} build deleted successfully!${data.deletion_error ? `\n\n⚠️ Database entry removed, but: ${data.deletion_error}` : ''}`;
      alert(message);
      setShowDeleteBuildModal(false);
      setBuildToDelete(null);
      await loadUnityBuilds();
    } catch (err) {
      console.error('Failed to delete build:', err);
      alert('Failed to delete build. Please try again.');
    }
  };



  // Actual backend trigger for VR launch (updated to use new route)
  const handleActualLaunch = async () => {
    try {
      // const url = `http://localhost:5000/unity/practice/${classId}`;
      const url = `http://localhost:5000/unity/practice/${classId}?studentId=${studentId}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to launch VR build');
      }


    } catch (err) {
      console.error('Failed to trigger VR build:', err);
      alert(err.message || 'Failed to launch VR build. Please ensure a practice build is configured.');
    }
  };

  // Open the launch flow modal
  const launchVRPractice = () => {
    setLaunchMode("practice");
    setShowLaunchModal(true);
  };


  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: '#FAEEEB', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes slideUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        .doc-card { transition: all 0.35s cubic-bezier(0.25,0.46,0.45,0.94); background: white; border: 1.5px solid rgba(26,5,1,0.06); border-radius: 16px; overflow: hidden; position: relative; }
        .doc-card:hover { transform: translateY(-6px) scale(1.01); box-shadow: 0 20px 50px rgba(26,5,1,0.15), 0 0 0 2px rgba(212,175,55,0.3); }
        .doc-card:hover .doc-accent { background: linear-gradient(90deg,#D4AF37,#F7E98E,#D4AF37); }
        .doc-list-item { transition: all 0.2s ease; background: white; border: 1.5px solid rgba(26,5,1,0.06); border-radius: 14px; }
        .doc-list-item:hover { background: rgba(212,175,55,0.06); border-color: rgba(212,175,55,0.3); transform: translateX(4px); }
        .filter-chip { padding: 8px 14px; border-radius: 10px; cursor: pointer; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; transition: all 0.25s ease; display: flex; align-items: center; gap: 6px; }
        .filter-chip:hover { transform: scale(1.05); }
        .btn-action { display: flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 10px; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.12em; transition: all 0.25s ease; white-space: nowrap; }
        .btn-action:hover { transform: scale(1.05); box-shadow: 0 6px 20px rgba(26,5,1,0.3); }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(26,5,1,0.15); border-radius: 10px; }
      `}</style>
      <div className="max-w-7xl mx-auto">

        {/* AI Generate Modal */}
        {showAIModal && (
          <AIGenerateModal
            classId={classId}
            onClose={() => setShowAIModal(false)}
            onSuccess={(questions) => {
              setShowAIModal(false);
              alert(`✅ AI generated ${questions.length} questions! Go to Generate Test to create test sets.`);
            }}
          />
        )}

        {/* Header Section */}
        <div className="mb-8">
          {/* Title and Actions */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl shadow-md flex-shrink-0" style={{ backgroundColor: '#1A0501' }}>
                  <FaFolderOpen style={{ color: '#D4AF37' }} size={22} />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tighter mb-1" style={{ color: '#1A0501' }}>
                    {classData.class_name || 'Class Documents'}
                  </h1>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ backgroundColor: '#FAEEEB' }}>
                      <FaFile size={12} style={{ color: 'rgba(26,5,1,0.5)' }} />
                      <span className="text-xs font-black uppercase tracking-wider" style={{ color: 'rgba(26,5,1,0.5)' }}>
                        {docs.length} {docs.length === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                    {!isStudent && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ backgroundColor: '#1A0501' }}>
                        <FaUsers size={12} style={{ color: '#D4AF37' }} />
                        <span className="text-xs font-black uppercase tracking-wider" style={{ color: '#D4AF37' }}>
                          {classStudents.length} {classStudents.length === 1 ? 'student' : 'students'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons Group */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 w-full lg:w-auto">
              {!isStudent && (
                <>
                  {/* Management Tools Group */}
                  <div className="flex items-center p-1 rounded-xl gap-1" style={{ backgroundColor: 'white', border: '1.5px solid rgba(26,5,1,0.08)' }}>
                    {/* {role === "Instructor" && (
                      <>
                        <button
                          className="flex items-center gap-2 px-3 py-2 text-white rounded-lg text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm whitespace-nowrap"
                          style={{ backgroundColor: '#8B5CF6' }}
                          onClick={() => navigate(`/${classId}/generatetest`)}
                        >
                          <FaMagic size={12} />
                          <span className="hidden sm:inline">Generate Test</span>
                        </button>

                        <div className="w-px h-4 bg-gray-300 mx-1"></div>
                      </>
                    )} */}

                    <button
                      onClick={() => navigate(`/${classId}/subtopics`)}
                      className="btn-action text-white"
                      style={{ backgroundColor: '#1A0501', color: '#D4AF37' }}
                    >
                      <span>Subtopics</span>
                    </button>

                    {/* AI Generate Button */}
                    {/* {role === "Instructor" && (
                      <button
                        className="flex items-center gap-2 px-3 py-2 text-white rounded-lg text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm whitespace-nowrap mr-2"
                        style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                        onClick={() => setShowAIModal(true)}
                        title="Generate questions from class PDFs using AI"
                      >
                        <span>🤖</span>
                        <span className="hidden sm:inline">AI Generate</span>
                      </button>
                    )} */}

                    <button
                      className="btn-action"
                      style={{ backgroundColor: '#D4AF37', color: '#1A0501' }}
                      onClick={() => setUploadDoc(true)}
                    >
                      <FaUpload size={12} />
                      <span className="hidden sm:inline">Upload</span>
                    </button>
                  </div>

                  {/* Class Management Group */}
                  <div className="flex items-center p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/50 shadow-sm">
                    {/* Add Students button - Admin only */}
                    {isManagement && (
                      <>
                        <button
                          className="btn-action"
                          style={{ backgroundColor: '#1A0501', color: '#D4AF37' }}
                          onClick={handleAddStudentsClick}
                        >
                          <FaUserPlus size={12} />
                          <span className="hidden sm:inline">Add Students</span>
                        </button>
                      </>
                    )}

                    {/* View Students button */}
                    <button
                      className="btn-action"
                      style={{ backgroundColor: '#FAEEEB', color: '#1A0501' }}
                      onClick={handleViewStudentsClick}
                    >
                      <FaUsers size={12} />
                      <span className="hidden sm:inline">View Students</span>
                    </button>
                  </div>
                </>
              )}

              {isStudent && (
                <>
                  <div className="flex items-center p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/50 shadow-sm">
                    <button
                      onClick={() => navigate(`/${classId}/${studentId}/progress`)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm whitespace-nowrap"
                      style={{ backgroundColor: '#056005' }}
                    >
                      <FaVrCardboard size={12} />
                      <span className="hidden sm:inline">Progress</span>
                    </button>
                  </div>
                </>
              )}



              {/* VR Build Management Group - Separate row on mobile, inline on desktop */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
                {/* Practice Launch Button */}
                <div className="flex items-center p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/50 shadow-sm">
                  <button
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    style={{ backgroundColor: existingBuilds.practice ? '#10b981' : '#6b7280' }}
                    onClick={() => { setLaunchMode("practice"); setShowLaunchModal(true); }}
                    disabled={!existingBuilds.practice}
                    title={existingBuilds.practice ? 'Launch Practice Build' : 'No practice build configured'}
                  >
                    <FaVrCardboard size={12} />
                    <span className="hidden sm:inline">Practice</span>
                    {!existingBuilds.practice && <span className="text-[10px] opacity-75 ml-1">(Not Set)</span>}
                  </button>
                </div>

                {/* Build Management Buttons - Only for Instructors/Examiners */}
                {["Instructor", "Examiner"].includes(role) && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/50 shadow-sm">
                      <button
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm whitespace-nowrap"
                        style={{ backgroundColor: '#8B5CF6' }}
                        onClick={() => setShowBuildModal(true)}
                        title="Manage Practice Build"
                      >
                        <FaUpload size={12} />
                        <span className="hidden sm:inline">{existingBuilds.practice ? 'Update' : 'Add'} Build</span>
                        <span className="sm:hidden">{existingBuilds.practice ? 'Update' : 'Add'}</span>
                      </button>
                    </div>

                    {existingBuilds.practice && (
                      <div className="flex items-center p-1 bg-white/40 backdrop-blur-md rounded-xl border border-white/50 shadow-sm">
                        <button
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-white text-xs font-bold transition-all active:scale-95 hover:brightness-110 shadow-sm whitespace-nowrap"
                          style={{ backgroundColor: '#ef4444' }}
                          onClick={() => {
                            setBuildToDelete(existingBuilds.practice);
                            setShowDeleteBuildModal(true);
                          }}
                          title="Delete Practice Build"
                        >
                          <FaTrash size={12} />
                          <span className="hidden sm:inline">Remove</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* View Mode Toggle and Stats */}
          <div className="flex items-center justify-between p-4 rounded-2xl" style={{ backgroundColor: 'white', border: '1.5px solid rgba(26,5,1,0.06)', boxShadow: '0 2px 16px rgba(26,5,1,0.05)' }}>
            <div className="flex items-center gap-3">
              <div
                className="filter-chip"
                style={{ backgroundColor: activeFilter === 'pdf' ? '#fef2f2' : '#FAEEEB', color: activeFilter === 'pdf' ? '#991b1b' : 'rgba(26,5,1,0.5)', border: activeFilter === 'pdf' ? '1.5px solid #fca5a5' : '1.5px solid transparent' }}
                onClick={() => setActiveFilter(activeFilter === 'pdf' ? 'all' : 'pdf')}
              >
                <FaFilePdf className="text-red-500" size={14} />
                {docs.filter(d => d.file_type?.includes('pdf')).length} PDFs
              </div>
              <div
                className="filter-chip"
                style={{ backgroundColor: activeFilter === 'image' ? '#eff6ff' : '#FAEEEB', color: activeFilter === 'image' ? '#1e40af' : 'rgba(26,5,1,0.5)', border: activeFilter === 'image' ? '1.5px solid #93c5fd' : '1.5px solid transparent' }}
                onClick={() => setActiveFilter(activeFilter === 'image' ? 'all' : 'image')}
              >
                <FaFileImage className="text-blue-500" size={14} />
                {docs.filter(d => d.file_type?.startsWith('image')).length} Images
              </div>
              <div
                className="filter-chip"
                style={{ backgroundColor: activeFilter === 'video' ? '#f5f3ff' : '#FAEEEB', color: activeFilter === 'video' ? '#5b21b6' : 'rgba(26,5,1,0.5)', border: activeFilter === 'video' ? '1.5px solid #c4b5fd' : '1.5px solid transparent' }}
                onClick={() => setActiveFilter(activeFilter === 'video' ? 'all' : 'video')}
              >
                <FaVideo className="text-purple-500" size={14} />
                {docs.filter(d => d.file_type?.startsWith('video')).length} Videos
              </div>
            </div>

            {/* View Toggle */}
            <div className="flex items-center gap-1 p-1 rounded-xl" style={{ backgroundColor: '#FAEEEB' }}>
              <button onClick={() => setViewMode('grid')} className="p-2 rounded-lg transition-all" style={{ backgroundColor: viewMode === 'grid' ? '#1A0501' : 'transparent', color: viewMode === 'grid' ? '#D4AF37' : 'rgba(26,5,1,0.4)' }} title="Grid View">
                <FiGrid size={18} />
              </button>
              <button onClick={() => setViewMode('list')} className="p-2 rounded-lg transition-all" style={{ backgroundColor: viewMode === 'list' ? '#1A0501' : 'transparent', color: viewMode === 'list' ? '#D4AF37' : 'rgba(26,5,1,0.4)' }} title="List View">
                <FiList size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Documents Display */}
        {docs.length === 0 ? (
          <div className="text-center py-24">
            <div className="inline-flex p-8 rounded-3xl mb-6" style={{ backgroundColor: '#1A0501' }}>
              <FaFolderOpen size={56} style={{ color: '#D4AF37' }} />
            </div>
            <h3 className="text-xl font-black mb-2" style={{ color: '#1A0501' }}>No Documents Yet</h3>
            <p className="text-sm mb-6" style={{ color: 'rgba(26,5,1,0.4)' }}>
              {!isStudent ? 'Upload your first document to get started' : 'No documents have been uploaded for this class yet'}
            </p>
            {!isStudent && (
              <button
                onClick={() => setUploadDoc(true)}
                className="btn-action mx-auto"
                style={{ backgroundColor: '#D4AF37', color: '#1A0501', display: 'inline-flex' }}
              >
                <FaUpload size={16} /> Upload Document
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Grid View */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {docs
                  .filter(doc => {
                    if (activeFilter === 'pdf') return doc.file_type?.includes('pdf');
                    if (activeFilter === 'image') return doc.file_type?.startsWith('image');
                    if (activeFilter === 'video') return doc.file_type?.startsWith('video');
                    return true;
                  })
                  .map((doc, idx) => (
                    <div
                      key={doc.id}
                      className="doc-card group cursor-pointer"
                      style={{ animationDelay: `${idx * 50}ms`, boxShadow: '0 4px 20px rgba(26,5,1,0.06)' }}
                      onClick={() => {
                        if (doc.file_type.includes("pdf") || doc.file_type.startsWith("image") || doc.file_type.startsWith("video")) {
                          setPreviewId(doc.id);
                          setDocType(doc.file_type);
                        }
                      }}
                    >
                      {/* Top accent bar */}
                      <div className="doc-accent h-1.5 w-full" style={{ backgroundColor: '#1A0501', transition: 'all 0.3s ease' }} />

                      {/* Delete Button */}
                      {!isStudent && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDeleteDoc(doc.id, doc.doc_title); }}
                          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-red-500 text-white transition-all opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:scale-110"
                          title="Delete document"
                        >
                          <FaTrash size={12} />
                        </button>
                      )}

                      {/* Preview */}
                      <div className="h-44 flex items-center justify-center overflow-hidden" style={{ backgroundColor: '#FAEEEB' }}>
                        {renderFileThumbnail(doc)}
                      </div>

                      {/* Info */}
                      <div className="p-4">
                        <h3 className="font-black text-sm leading-tight truncate mb-1" style={{ color: '#1A0501' }} title={doc.doc_title}>
                          {doc.doc_title}
                        </h3>
                        <p className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'rgba(26,5,1,0.4)' }}>
                          {getFileTypeLabel(doc.file_type)}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* List View */}
            {viewMode === 'list' && (
              <div className="space-y-3">
                {docs
                  .filter(doc => {
                    if (activeFilter === 'pdf') return doc.file_type?.includes('pdf');
                    if (activeFilter === 'image') return doc.file_type?.startsWith('image');
                    if (activeFilter === 'video') return doc.file_type?.startsWith('video');
                    return true;
                  })
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="doc-list-item cursor-pointer"
                      onClick={() => {
                        if (doc.file_type.includes("pdf") || doc.file_type.startsWith("image") || doc.file_type.startsWith("video")) {
                          setPreviewId(doc.id);
                          setDocType(doc.file_type);
                        }
                      }}
                    >
                      <div className="flex items-center gap-4 p-4">
                        <div className="flex-shrink-0 w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center" style={{ backgroundColor: '#FAEEEB' }}>
                          {renderFileThumbnail(doc, true)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-black text-sm truncate" style={{ color: '#1A0501' }}>{doc.doc_title}</h3>
                          <p className="text-[9px] font-black uppercase tracking-wider mt-0.5" style={{ color: 'rgba(26,5,1,0.4)' }}>{getFileTypeLabel(doc.file_type)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}

        {/* Preview Modal */}
        {previewId && (
          <DocumentViewerWithProgress
            doc={docs.find(d => d.id === previewId)}
            classId={classId}
            studentId={localStorage.getItem("id")}
            onClose={() => setPreviewId(null)}
          />
        )}

        {/* Upload Modal */}
        {uploadDoc && (
          <UploadDocs
            classId={classId}
            uploadDocs={classAPI.uploadDocs}
            onClose={() => setUploadDoc(false)}
          />
        )}

        {/* Add Students Modal */}
        {showAddStudentsModal && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(26,5,1,0.5)', backdropFilter: 'blur(8px)' }}>
            <div className="rounded-3xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden" style={{ backgroundColor: 'white' }}>
              <div className="px-6 py-4 flex items-center justify-between" style={{ background: 'linear-gradient(135deg,#1A0501,#3d0c04)' }}>
                <h2 className="text-lg font-black flex items-center gap-2 text-white uppercase tracking-tight">
                  <FaUserPlus size={20} style={{ color: '#D4AF37' }} />
                  Add Students to Class
                </h2>
                <button onClick={() => { setShowAddStudentsModal(false); setSelectedStudents([]); }} className="p-2 rounded-xl hover:bg-white/10 transition-colors" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  <FiX size={20} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto max-h-[calc(80vh-180px)]">
                {loadingStudents ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: '#074F06' }}></div>
                    <p className="text-gray-600">Loading students...</p>
                  </div>
                ) : availableStudents.length === 0 ? (
                  <div className="text-center py-8">
                    <FaUsers size={48} className="mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      No Available Students
                    </h3>
                    <p className="text-gray-600">
                      All approved students are already in this class.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="mb-4 p-3 rounded-xl" style={{ backgroundColor: '#FAEEEB' }}>
                      <p className="text-xs font-black uppercase tracking-wider" style={{ color: '#1A0501' }}>
                        Select students to add to this class — {selectedStudents.length} selected
                      </p>
                    </div>
                    <div className="space-y-2">
                      {availableStudents.map((student) => (
                        <label
                          key={student.id}
                          className="flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all hover:shadow-md"
                          style={{
                            borderColor: selectedStudents.includes(student.id) ? '#074F06' : '#e5e7eb',
                            backgroundColor: selectedStudents.includes(student.id) ? '#FAEEEB' : 'white'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={selectedStudents.includes(student.id)}
                            onChange={() => toggleStudentSelection(student.id)}
                            className="w-5 h-5 rounded cursor-pointer"
                            style={{ accentColor: '#074F06' }}
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-gray-800">{student.name}</h4>
                              {selectedStudents.includes(student.id) && (
                                <FaCheckCircle size={16} style={{ color: '#074F06' }} />
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                              <span>Army No: {student.army_no}</span>
                              <span>Course No: {student.course_no || '-'}</span>
                              <span>Unit: {student.unit || '-'}</span>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="px-6 py-4 border-t flex items-center justify-end gap-3" style={{ borderColor: 'rgba(26,5,1,0.06)', backgroundColor: '#FAEEEB' }}>
                <button onClick={() => { setShowAddStudentsModal(false); setSelectedStudents([]); }} className="btn-action" style={{ backgroundColor: 'white', color: '#1A0501' }}>Cancel</button>
                <button onClick={handleAddSelectedStudents} disabled={selectedStudents.length === 0} className="btn-action disabled:opacity-40 disabled:cursor-not-allowed" style={{ backgroundColor: '#D4AF37', color: '#1A0501' }}>
                  Add {selectedStudents.length > 0 && `(${selectedStudents.length})`} Student{selectedStudents.length !== 1 ? 's' : ''}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* View Students Modal */}
        {showViewStudentsModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] overflow-hidden">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between" style={{ backgroundColor: '#D5F2D5' }}>
                <h2 className="text-2xl font-bold flex items-center gap-2" style={{ color: '#074F06' }}>
                  <FaUsers size={24} />
                  Students in {classData.class_name}
                </h2>
                <button
                  onClick={() => {
                    setShowViewStudentsModal(false);
                    setDeleteMode(false);
                    setStudentsToDelete([]);
                  }}
                  className="p-2 hover:bg-white rounded-lg transition-colors"
                >
                  <FiX size={24} style={{ color: '#074F06' }} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto max-h-[calc(80vh-180px)]">
                {classStudents.length === 0 ? (
                  <div className="text-center py-8">
                    <FaUsers size={48} className="mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      No Students Enrolled
                    </h3>
                    <p className="text-gray-600 mb-4">
                      This class doesn't have any students yet.
                    </p>
                    {/* Add Students button - Admin only */}
                    {isManagement && (
                      <button
                        onClick={() => {
                          setShowViewStudentsModal(false);
                          handleAddStudentsClick();
                        }}
                        className="px-5 py-2 rounded-lg font-semibold text-white transition-all"
                        style={{ backgroundColor: '#074F06' }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = '#053d05'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = '#074F06'}
                      >
                        Add Students
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="mb-4 p-3 rounded-lg flex items-center justify-between" style={{ backgroundColor: '#D5F2D5' }}>
                      <p className="text-sm font-semibold" style={{ color: '#074F06' }}>
                        {deleteMode
                          ? `${studentsToDelete.length} student${studentsToDelete.length !== 1 ? 's' : ''} selected for removal`
                          : `Total: ${classStudents.length} student${classStudents.length !== 1 ? 's' : ''}`
                        }
                      </p>
                      {/* Delete mode toggle - Admin only */}
                      {!deleteMode && isManagement && (
                        <button
                          onClick={toggleDeleteMode}
                          className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-white transition-all hover:shadow-md"
                          style={{ backgroundColor: '#dc2626' }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = '#b91c1c'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = '#dc2626'}
                        >
                          <FaTrash size={14} />
                          Remove Students
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="text-white" style={{ backgroundColor: '#074F06' }}>
                          <tr>
                            {deleteMode && (
                              <th className="px-4 py-3 text-left">
                                <input
                                  type="checkbox"
                                  checked={studentsToDelete.length === classStudents.length}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setStudentsToDelete(classStudents.map(s => s.id));
                                    } else {
                                      setStudentsToDelete([]);
                                    }
                                  }}
                                  className="w-5 h-5 rounded cursor-pointer"
                                  style={{ accentColor: '#dc2626' }}
                                />
                              </th>
                            )}
                            <th className="px-4 py-3 text-left">#</th>
                            <th className="px-4 py-3 text-left">Name</th>
                            <th className="px-4 py-3 text-left">Rank</th>
                            <th className="px-4 py-3 text-left">Army No</th>
                            <th className="px-4 py-3 text-left">Course No</th>
                            <th className="px-4 py-3 text-left">Unit</th>
                            <th className="px-4 py-3 text-center">Progress</th>
                          </tr>
                        </thead>
                        <tbody>
                          {classStudents.map((student, index) => (
                            <tr
                              key={student.id}
                              className={`border-b transition-colors ${deleteMode && studentsToDelete.includes(student.id)
                                ? 'bg-red-50'
                                : 'hover:bg-green-50'
                                }`}
                            >
                              {deleteMode && (
                                <td className="px-4 py-3">
                                  <input
                                    type="checkbox"
                                    checked={studentsToDelete.includes(student.id)}
                                    onChange={() => toggleStudentForDeletion(student.id)}
                                    className="w-5 h-5 rounded cursor-pointer"
                                    style={{ accentColor: '#dc2626' }}
                                  />
                                </td>
                              )}
                              <td className="px-4 py-3 font-semibold" style={{ color: '#074F06' }}>
                                {index + 1}
                              </td>
                              <td className="px-4 py-3 font-medium text-gray-800">
                                {student.name}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {student.rank || "-"}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {student.army_no}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {student.course_no}
                              </td>
                              <td className="px-4 py-3 text-gray-600">
                                {student.unit}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => window.location.href = `/${classId}/${student.id}/progress`}
                                  className="px-3 py-1.5 rounded-lg text-white text-xs font-bold hover:shadow-md transition-all"
                                  style={{ backgroundColor: '#074F06' }}
                                  onMouseEnter={(e) => e.target.style.backgroundColor = '#053d05'}
                                  onMouseLeave={(e) => e.target.style.backgroundColor = '#074F06'}
                                >
                                  View Progress
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3" style={{ backgroundColor: '#f9fafb' }}>
                {deleteMode ? (
                  <>
                    <button
                      onClick={() => {
                        setDeleteMode(false);
                        setStudentsToDelete([]);
                      }}
                      className="px-5 py-2 rounded-lg font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleRemoveSelectedStudents}
                      disabled={studentsToDelete.length === 0}
                      className="px-5 py-2 rounded-lg font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ backgroundColor: '#dc2626' }}
                      onMouseEnter={(e) => !e.target.disabled && (e.target.style.backgroundColor = '#b91c1c')}
                      onMouseLeave={(e) => !e.target.disabled && (e.target.style.backgroundColor = '#dc2626')}
                    >
                      Remove {studentsToDelete.length > 0 && `(${studentsToDelete.length})`} Student{studentsToDelete.length !== 1 ? 's' : ''}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setShowViewStudentsModal(false)}
                    className="px-5 py-2 rounded-lg font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </div>
        )}




        {/* Add/Update Build Modal */}
        {showBuildModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between" style={{ backgroundColor: '#D5F2D5' }}>
                <h2 className="text-2xl font-bold flex items-center gap-2" style={{ color: '#074F06' }}>
                  <FaVrCardboard size={24} />
                  {existingBuilds.practice ? 'Update' : 'Add'} Practice Build
                </h2>
                <button
                  onClick={() => {
                    setShowBuildModal(false);
                    setBuildPath('');
                    setBuildName('');
                  }}
                  className="p-2 hover:bg-white rounded-lg transition-colors"
                >
                  <FiX size={24} style={{ color: '#074F06' }} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                {existingBuilds.practice && (
                  <div className="mb-4 p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <p className="text-sm font-semibold text-blue-900 mb-1">Current Build:</p>
                    <p className="text-sm text-blue-700 font-mono break-all">{existingBuilds.practice.build_path}</p>
                    <p className="text-xs text-blue-600 mt-1">Uploaded: {new Date(existingBuilds.practice.uploaded_at).toLocaleString()}</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Build Path <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={buildPath}
                      onChange={(e) => {
                        // Automatically remove quotes if user pastes path with quotes
                        const value = e.target.value.replace(/^["']|["']$/g, '');
                        setBuildPath(value);
                      }}
                      placeholder="C:\path\to\unity\build\folder"
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-[#074F06] focus:outline-none font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Enter the full path to the folder containing your Unity build (.exe file)
                    </p>
                    <p className="text-xs text-amber-600 font-semibold mt-1">
                      ⚠️ Note: Enter the path without quotes (e.g., C:\Builds\MyApp not "C:\Builds\MyApp")
                    </p>
                    <p className="text-xs text-red-600 font-semibold mt-1">
                      ⚠️ Important: Enter the FOLDER path, not the .exe file path!
                    </p>
                    <div className="mt-2 p-2 rounded bg-green-50 border border-green-200">
                      <p className="text-xs text-green-800">
                        <strong>✅ Correct:</strong> <code className="bg-white px-1 rounded">C:\Builds\MyGame</code>
                      </p>
                    </div>
                    <div className="mt-1 p-2 rounded bg-red-50 border border-red-200">
                      <p className="text-xs text-red-800">
                        <strong>❌ Wrong:</strong> <code className="bg-white px-1 rounded">C:\Builds\MyGame\MyGame.exe</code>
                      </p>
                    </div>

                    {/* Required Files Information */}
                    <div className="mt-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                      <p className="text-xs font-semibold text-blue-900 mb-2">📋 Required Unity Build Files:</p>
                      <ul className="text-xs text-blue-800 space-y-1 ml-4">
                        <li className="list-disc"><strong>[GameName].exe</strong> - Main executable file</li>
                        <li className="list-disc"><strong>[GameName]_Data/</strong> - Game data folder</li>
                        <li className="list-disc"><strong>UnityPlayer.dll</strong> - Unity runtime library</li>
                      </ul>
                      <p className="text-xs text-blue-700 mt-2 italic">
                        All these files must be present in the build folder for it to be accepted.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Build Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={buildName}
                      onChange={(e) => setBuildName(e.target.value)}
                      placeholder="My VR Training Build"
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-[#074F06] focus:outline-none"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Optional friendly name for this build
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3" style={{ backgroundColor: '#f9fafb' }}>
                <button
                  onClick={() => {
                    setShowBuildModal(false);
                    setBuildPath('');
                    setBuildName('');
                  }}
                  className="px-5 py-2 rounded-lg font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveBuild}
                  disabled={!buildPath.trim()}
                  className="px-5 py-2 rounded-lg font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: '#074F06' }}
                  onMouseEnter={(e) => !e.target.disabled && (e.target.style.backgroundColor = '#053d05')}
                  onMouseLeave={(e) => !e.target.disabled && (e.target.style.backgroundColor = '#074F06')}
                >
                  {existingBuilds.practice ? 'Update Build' : 'Add Build'}
                </button>
              </div>
            </div>
          </div>
        )}



        {/* Validation Error Modal */}
        {showValidationErrorModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-red-50">
                <h2 className="text-2xl font-bold flex items-center gap-2 text-red-900">
                  <span className="text-3xl">❌</span>
                  Invalid Unity Build
                </h2>
                <button
                  onClick={() => setShowValidationErrorModal(false)}
                  className="p-2 hover:bg-white rounded-lg transition-colors"
                >
                  <FiX size={24} className="text-red-900" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                {/* Error Message */}
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{validationError.message}</h3>
                  {validationError.details && (
                    <p className="text-gray-700 whitespace-pre-line">{validationError.details}</p>
                  )}
                </div>

                {/* Missing Files Section */}
                {validationError.missing && validationError.missing.length > 0 && (
                  <div className="mb-6 p-4 rounded-lg bg-red-50 border-2 border-red-300">
                    <h4 className="text-lg font-bold text-red-900 mb-3 flex items-center gap-2">
                      <span>🚫</span> Missing Required Files
                    </h4>
                    <ul className="space-y-2">
                      {validationError.missing.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 text-red-800">
                          <span className="text-red-600 font-bold">•</span>
                          <span className="font-mono text-sm">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Found Files Section */}
                {validationError.found && validationError.found.length > 0 && (
                  <div className="mb-6 p-4 rounded-lg bg-green-50 border-2 border-green-300">
                    <h4 className="text-lg font-bold text-green-900 mb-3 flex items-center gap-2">
                      <span>✅</span> Found Files
                    </h4>
                    <ul className="space-y-2">
                      {validationError.found.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 text-green-800">
                          <span className="text-green-600 font-bold">•</span>
                          <span className="font-mono text-sm">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Help Section */}
                <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                  <h4 className="text-sm font-bold text-blue-900 mb-2">💡 What to do:</h4>
                  <ul className="text-sm text-blue-800 space-y-1 ml-4">
                    <li className="list-disc">Ensure you're pointing to the correct build folder</li>
                    <li className="list-disc">Verify all required Unity build files are present</li>
                    <li className="list-disc">Check that the build was exported correctly from Unity</li>
                    <li className="list-disc">Make sure you're providing the folder path, not the .exe file path</li>
                  </ul>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3 bg-gray-50">
                <button
                  onClick={() => setShowValidationErrorModal(false)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  Got it, I'll fix this
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Build Confirmation Modal */}
        {showDeleteBuildModal && buildToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-red-50">
                <h2 className="text-2xl font-bold flex items-center gap-2 text-red-900">
                  <FaTrash size={24} />
                  Delete Practice Build
                </h2>
                <button
                  onClick={() => {
                    setShowDeleteBuildModal(false);
                    setBuildToDelete(null);
                  }}
                  className="p-2 hover:bg-white rounded-lg transition-colors"
                >
                  <FiX size={24} className="text-red-900" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6">
                <div className="mb-4">
                  <p className="text-gray-700 mb-4 font-semibold text-lg">
                    ⚠️ Are you sure you want to permanently delete this practice build?
                  </p>

                  <div className="p-4 rounded-lg bg-red-50 border-2 border-red-300 mb-4">
                    <p className="text-sm font-bold text-red-900 mb-2">🗑️ WARNING: This action cannot be undone!</p>
                    <p className="text-sm text-red-800 mb-2">
                      This will <strong>permanently delete</strong>:
                    </p>
                    <ul className="text-sm text-red-800 ml-6 list-disc space-y-1">
                      <li>The build configuration from the database</li>
                      <li><strong>All build files from your PC</strong> (including .exe, _Data folder, and all assets)</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-gray-100 border border-gray-300">
                    <p className="text-sm font-semibold text-gray-900 mb-2">📂 Build Location:</p>
                    <p className="text-sm text-gray-800 font-mono break-all">
                      {buildToDelete.build_path}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-3" style={{ backgroundColor: '#f9fafb' }}>
                <button
                  onClick={() => {
                    setShowDeleteBuildModal(false);
                    setBuildToDelete(null);
                  }}
                  className="px-5 py-2 rounded-lg font-semibold text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteBuild}
                  className="px-5 py-2 rounded-lg font-semibold text-white transition-all"
                  style={{ backgroundColor: '#dc2626' }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#b91c1c'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#dc2626'}
                >
                  Delete Configuration
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Launching Animation Modal */}
        <LaunchingAnimation
          isOpen={showLaunchModal}
          onClose={() => setShowLaunchModal(false)}
          onConfirm={launchMode === 'vr' || launchMode === 'practice' ? handleActualLaunch : null}
          mode={launchMode}
        />
      </div>
    </div>
  );
};

export default Docs;