
import React, { useEffect, useState } from "react";
import { classAPI } from "../../entities/class";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FiEdit, FiTrash2, FiArrowRight, FiPlus, FiUsers, FiBook,
  FiFilter, FiX, FiCheck, FiMenu, FiGrid, FiList, FiSearch,
  FiChevronRight, FiSettings, FiLogOut, FiActivity
} from "react-icons/fi";
import {
  FaChalkboardTeacher, FaUserGraduate, FaSignOutAlt, FaUsers, FaMagic, FaFileSignature, FaShieldAlt
} from "react-icons/fa";
import Users from "../../entities/users";
import { useAuth } from "../../context/AuthContext";
import TestMaker from "../../components/ParseQuestions";
import TestManagement from "../../components/Scoremodal";

const MODAL = { NONE: null, ADD: "add", EDIT: "edit", MANAGE_INSTRUCTORS: "manage_instructors" };

const Classes = () => {
  const navigate = useNavigate();
  const { logout: authLogout } = useAuth();
  const location = useLocation();

  const role = localStorage.getItem("role");
  const id = localStorage.getItem("id");
  const username = localStorage.getItem("name") || "User";
  const isManagement = ["Admin", "SuperAdmin", "admin"].includes(role);
  const isInstructor = role === "Instructor";
  const isExaminer = role === "Examiner";
  const isStudent = role === "User" || role === "Student";
  const canManageClasses = isManagement || isInstructor; // can create/edit/delete classes

  const [classes, setClasses] = useState([]);
  const [instructors, setInstructors] = useState([]);

  const navItems = React.useMemo(() => [
    { id: "dashboard", label: "Dashboard", icon: <FiGrid size={16} /> },
    { id: "classes", label: "Classes", icon: <FaUsers size={16} /> },
    { id: "test-maker", label: "Test Maker", icon: <FaMagic size={16} />, roles: ["Examiner"] },
    { id: "tests", label: "Tests", icon: <FaFileSignature size={16} />, roles: ["Instructor", "Admin", "SuperAdmin", "admin", "Examiner"] },
  ].filter(item => !item.roles || item.roles.includes(role)), [role]);
  const [adminFilterInstructor, setAdminFilterInstructor] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("classes");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeModal, setActiveModal] = useState(MODAL.NONE);

  const [addClassName, setAddClassName] = useState("");
  const [adminInstructorIds, setAdminInstructorIds] = useState([]);
  const [editClassId, setEditClassId] = useState(null);
  const [editClassName, setEditClassName] = useState("");
  const [selectedClassForInstructors, setSelectedClassForInstructors] = useState(null);
  const [classInstructors, setClassInstructors] = useState([]);

  useEffect(() => {
    if (location.state?.activeTab) {
      const tab = location.state.activeTab;
      const isValid = navItems.some(item => item.id === tab);
      if (isValid) setActiveTab(tab);
    }
  }, [location, navItems]);

  useEffect(() => { loadClasses(); }, [adminFilterInstructor]);

  const loadClasses = async () => {
    try {
      let data;
      if (isManagement) {
        if (instructors.length === 0) {
          const inst = await Users.getByRole("Instructor");
          setInstructors(inst.filter(i => i.name !== "System Admin"));
        }
        data = await classAPI.getAllClasses(adminFilterInstructor || null, role);
      } else if (isStudent) {
        data = await classAPI.getAllClasses(id, "User");
      } else if (isExaminer) {
        // Examiner sees all classes (read-only, to pick a class for test generation)
        data = await classAPI.getAllClasses(null, "Admin");
      } else {
        // Instructor sees their own classes
        data = await classAPI.getAllClasses(id, "Instructor");
      }
      setClasses(data);
    } catch (err) { console.error("Error loading classes", err); }
  };

  const closeModal = () => {
    setActiveModal(MODAL.NONE); setAddClassName(""); setAdminInstructorIds([]);
    setEditClassId(null); setEditClassName(""); setSelectedClassForInstructors(null); setClassInstructors([]);
  };

  const handleAdd = async () => {
    if (!addClassName.trim()) return;
    try {
      await classAPI.addClass(addClassName, adminInstructorIds.length > 0 ? adminInstructorIds : [id]);
      closeModal(); loadClasses();
    } catch (err) { alert(err.message || "Failed to add class"); }
  };

  const openEdit = (cls) => {
    setEditClassId(cls.id); setEditClassName(cls.class_name); setActiveModal(MODAL.EDIT);
  };

  const handleUpdate = async () => {
    if (!editClassName.trim()) return;
    try {
      await classAPI.updateClass(editClassId, editClassName);
      closeModal(); loadClasses();
    } catch (err) { alert(err.message || "Failed to update class"); }
  };

  const handleDelete = async (classId) => {
    if (!window.confirm("Are you sure? This will delete all class data.")) return;
    try {
      await classAPI.deleteClass(classId);
      loadClasses();
    } catch (err) { alert(err.message || "Failed to delete class"); }
  };

  const openManageInstructors = async (cls) => {
    try {
      setSelectedClassForInstructors(cls);
      const current = await classAPI.getInstructors(cls.id);
      setClassInstructors(current);
      if (instructors.length === 0) {
        const inst = await Users.getByRole("Instructor");
        setInstructors(inst.filter(i => i.name !== "System Admin"));
      }
      setActiveModal(MODAL.MANAGE_INSTRUCTORS);
    } catch (err) { alert("Failed to load instructors"); }
  };

  const handleToggleInstructor = async (instructorId) => {
    try {
      const isAssigned = classInstructors.some(i => i.id === instructorId);
      if (isAssigned) {
        await classAPI.removeInstructor(selectedClassForInstructors.id, instructorId);
      } else {
        await classAPI.addInstructor(selectedClassForInstructors.id, instructorId);
      }
      const updated = await classAPI.getInstructors(selectedClassForInstructors.id);
      setClassInstructors(updated);
    } catch (err) { alert("Action failed"); }
  };


  const filteredClasses = classes.filter(cls => cls.class_name?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#FBF7F5]" style={{ fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(26,5,1,0.1); border-radius: 10px; }
        .anim-slide-up { animation: slideUp 0.4s cubic-bezier(0,0,0.2,1) forwards; }
        @keyframes slideUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
        .card-minimal { transition: all 0.3s cubic-bezier(0.4,0,0.2,1); border: 1px solid rgba(26,5,1,0.05); }
        .card-minimal:hover { transform: translateY(-3px); border-color: #D4AF37; box-shadow: 0 10px 25px -10px rgba(26,5,1,0.1); }
      `}</style>

      <aside className="flex flex-col h-full z-50 transition-all duration-500 border-r border-black/5" style={{ width: sidebarCollapsed ? 70 : 220, backgroundColor: "#1A0501" }}>
        <div className="p-5 mb-4 flex items-center justify-between">
          {!sidebarCollapsed && <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-[#D4AF37] flex items-center justify-center font-black text-xs text-[#1A0501]">E</div><span className="text-xs font-black uppercase tracking-[0.2em] text-white">Exam Model</span></div>}
          <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-2 rounded-lg text-white/20 hover:text-white hover:bg-white/5 ml-auto"><FiMenu size={16} /></button>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {navItems.map(item => (
            <button key={item.id} onClick={() => {
              if (item.id === "dashboard") {
                navigate(isStudent ? "/student-dashboard" : "/dashboard");
              } else {
                setActiveTab(item.id);
              }
            }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${activeTab === item.id ? 'bg-[#D4AF37] text-[#1A0501] font-black' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
              <span className="flex-shrink-0">{item.icon}</span>
              {!sidebarCollapsed && <span className="text-[10px] font-bold uppercase tracking-wider">{item.label}</span>}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <button onClick={() => { localStorage.clear(); navigate("/login"); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-red-400/60 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition-all">
            <FiLogOut size={16} />
            {!sidebarCollapsed && <span className="text-[10px] font-bold uppercase tracking-wider">Sign Out</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-40 px-8 py-5 flex items-center justify-between bg-white border-b border-black/5">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#D4AF37]">Class Management</span>
              {/* <div className="w-1 h-1 rounded-full bg-black/10" /> */}
              {/* <span className="text-[9px] font-black uppercase tracking-widest text-black/30">System Overview</span> */}
            </div>
            <h1 className="text-md font-black text-[#1A0501] uppercase tracking-tight">Classes Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-center gap-2 justify-end mb-0.5">
                <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                  isManagement ? 'bg-[#D4AF37]/20 text-[#92720f] border border-[#D4AF37]/40' :
                  isInstructor ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                  isExaminer  ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                  'bg-green-50 text-green-700 border border-green-200'
                }`}>
                  {isManagement ? '🛡 Admin' : isInstructor ? '📚 Instructor' : isExaminer ? '📝 Examiner' : '🎓 Student'}
                </span>
              </div>
              <p className="text-[8px] font-black uppercase tracking-widest text-black/20">{username}</p>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#1A0501] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] shadow-lg"><FaUsers size={12} /></div>
          </div>
        </header>

        <div className="max-w-[1200px] mx-auto p-8">
          {activeTab === "classes" || isStudent ? (
            <div className="anim-slide-up">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                  { label: "Total Classes", val: classes.length, icon: <FiBook /> },
                  ...(isManagement ? [{ label: "Instructors", val: instructors.length, icon: <FaChalkboardTeacher /> }] : []),
                  { label: "Status", val: "Online", icon: <FiActivity /> }
                ].map((s, i) => (
                  <div key={i} className="bg-white p-4 rounded-2xl border border-black/5 shadow-sm">
                    <div className="flex items-center justify-between mb-2"><div className="p-2 rounded-lg bg-[#FAEEEB] text-[#D4AF37]">{s.icon}</div></div>
                    <p className="text-xl font-black text-[#1A0501]">{s.val}</p>
                    <p className="text-[9px] font-black uppercase tracking-widest text-[#1A0501]/30 mt-0.5">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col md:flex-row gap-4 mb-6">
                {/* Examiner read-only notice */}
                {isExaminer && (
                  <div className="w-full mb-2 px-4 py-3 rounded-2xl flex items-center gap-3 border"
                    style={{ background: 'linear-gradient(135deg,#f5f3ff,#ede9fe)', borderColor: '#c4b5fd' }}>
                    <span className="text-purple-500" style={{ fontSize: 18 }}>📖</span>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-purple-700">Read-Only Access</p>
                      <p className="text-[9px] text-purple-500 font-medium">As an Examiner, open any class to use its PDFs for test generation.</p>
                    </div>
                  </div>
                )}
                <div className="relative flex-1 group">
                  <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-black/20 group-focus-within:text-[#D4AF37]" size={14} />
                  <input className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-black/5 focus:border-[#D4AF37] outline-none text-xs font-bold transition-all shadow-sm" placeholder="Search classes..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
                </div>
                <div className="flex items-center gap-2 p-1 bg-white rounded-xl border border-black/5 shadow-sm">
                  <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? 'bg-[#1A0501] text-[#D4AF37]' : 'text-black/20'}`}><FiGrid size={14} /></button>
                  <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? 'bg-[#1A0501] text-[#D4AF37]' : 'text-black/20'}`}><FiList size={14} /></button>
                </div>
                {canManageClasses && <button onClick={() => setActiveModal(MODAL.ADD)} className="px-5 py-2.5 bg-[#1A0501] text-[#D4AF37] rounded-xl text-[9px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg flex items-center gap-2"><FiPlus size={14} /> Add New Class</button>}
              </div>

              {filteredClasses.length === 0 ? (
                <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-black/10"><FiBook size={40} className="mx-auto mb-4 text-black/10" /><p className="text-[10px] font-black uppercase tracking-widest text-black/30">No classes found</p></div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredClasses.map((cls, idx) => (
                    <div key={cls.id} className="card-minimal bg-white rounded-2xl p-5 relative overflow-hidden group shadow-sm flex flex-col items-center text-center">
                      <div className="w-8 h-8 rounded-lg bg-[#1A0501] text-[#D4AF37] flex items-center justify-center font-black text-xs mb-4">{idx + 1}</div>
                      <h3 className="text-[11px] font-black text-[#1A0501] mb-1 truncate uppercase tracking-tight w-full">{cls.class_name}</h3>
                      <p className="text-[8px] font-black uppercase tracking-widest text-black/20 mb-5">ID: {cls.id}</p>

                      <div className="flex items-center gap-2 w-full mt-auto">
                        <button onClick={() => navigate(`/${cls.id}/docs`)} className="flex-1 py-2.5 rounded-xl bg-[#FAEEEB] text-[#1A0501] font-black text-[9px] uppercase tracking-widest hover:bg-[#1A0501] hover:text-[#D4AF37] transition-all flex items-center justify-center gap-2">Open Class <FiArrowRight size={10} /></button>
                        {canManageClasses && (
                          <div className="flex gap-1">
                            <button onClick={() => openEdit(cls)} className="p-2.5 rounded-xl bg-[#FAEEEB] text-black/30 hover:text-black hover:bg-white border border-black/5 transition-all"><FiEdit size={12} /></button>
                            {isManagement && <button onClick={() => openManageInstructors(cls)} className="p-2.5 rounded-xl bg-[#FAEEEB] text-black/30 hover:text-[#D4AF37] hover:bg-[#1A0501] border border-black/5 transition-all"><FiUsers size={12} /></button>}
                            <button onClick={() => handleDelete(cls.id)} className="p-2.5 rounded-xl bg-[#FAEEEB] text-black/30 hover:text-red-500 hover:bg-red-50 border border-black/5 transition-all"><FiTrash2 size={12} /></button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-black/5 overflow-hidden shadow-sm">
                  {filteredClasses.map((cls, idx) => (
                    <div key={cls.id} className="flex items-center gap-4 p-4 border-b border-black/5 hover:bg-[#FAEEEB]/30 transition-all group last:border-0 cursor-pointer" onClick={() => navigate(`/${cls.id}/docs`)}>
                      <div className="w-8 h-8 rounded bg-[#1A0501] text-[#D4AF37] flex items-center justify-center font-black text-[10px]">{idx + 1}</div>
                      <div className="flex-1 min-w-0"><p className="text-[11px] font-black text-[#1A0501] uppercase tracking-tight">{cls.class_name}</p><p className="text-[8px] font-bold text-black/30 uppercase tracking-widest">Class ID: {cls.id}</p></div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all" onClick={e => e.stopPropagation()}>
                        {canManageClasses && (
                          <>
                            <button onClick={() => openEdit(cls)} className="p-2 rounded-lg text-black/30 hover:text-black"><FiEdit size={14} /></button>
                            <button onClick={() => handleDelete(cls.id)} className="p-2 rounded-lg text-black/30 hover:text-red-500"><FiTrash2 size={14} /></button>
                          </>
                        )}
                        <FiArrowRight size={16} className="text-[#D4AF37] ml-2" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "test-maker" && !isStudent ? (
            <div className="anim-slide-up bg-white rounded-3xl border border-black/5 shadow-sm p-4 h-[calc(100vh-160px)]"><TestMaker /></div>
          ) : (
            <div className="anim-slide-up bg-white rounded-3xl border border-black/5 shadow-sm p-4 h-[calc(100vh-160px)]"><TestManagement /></div>
          )}
        </div>
      </main>

      {activeModal !== MODAL.NONE && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#1A0501]/60 backdrop-blur-sm transition-all" onClick={closeModal}>
          <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl transition-all" onClick={e => e.stopPropagation()}>
            <div className="p-5 border-b border-black/5 flex justify-between items-center bg-[#FAEEEB]/30">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-[#1A0501]">{activeModal === MODAL.ADD ? 'Add New Class' : activeModal === MODAL.EDIT ? 'Edit Class Details' : 'Manage Instructors'}</h3>
              <button onClick={closeModal} className="text-black/20 hover:text-black transition-all"><FiX size={16} /></button>
            </div>

            <div className="p-6">
              {activeModal === MODAL.ADD && (
                <div className="space-y-4">
                  <div><label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">Class Name</label><input autoFocus className="w-full px-4 py-3 rounded-xl bg-[#FAEEEB]/40 border border-transparent focus:border-[#D4AF37] outline-none text-xs font-bold" value={addClassName} onChange={e => setAddClassName(e.target.value)} placeholder="e.g. Map Reading" /></div>
                  <button onClick={handleAdd} className="w-full py-3.5 rounded-xl bg-[#1A0501] text-[#D4AF37] text-[9px] font-black uppercase tracking-widest shadow-xl">Create Class</button>
                </div>
              )}
              {activeModal === MODAL.EDIT && (
                <div className="space-y-4">
                  <div><label className="text-[8px] font-black uppercase tracking-widest text-black/30 mb-2 block">New Name</label><input autoFocus className="w-full px-4 py-3 rounded-xl bg-[#FAEEEB]/40 border border-transparent focus:border-[#D4AF37] outline-none text-xs font-bold" value={editClassName} onChange={e => setEditClassName(e.target.value)} /></div>
                  <button onClick={handleUpdate} className="w-full py-3.5 rounded-xl bg-[#1A0501] text-[#D4AF37] text-[9px] font-black uppercase tracking-widest shadow-xl">Save Changes</button>
                </div>
              )}
              {activeModal === MODAL.MANAGE_INSTRUCTORS && (
                <div className="space-y-4">
                  <p className="text-[9px] font-black uppercase text-[#1A0501]/40 mb-2">Available Instructors</p>
                  <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                    {instructors.map(i => {
                      const active = classInstructors.some(ci => ci.id === i.id);
                      return (
                        <div key={i.id} onClick={() => handleToggleInstructor(i.id)} className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${active ? 'bg-[#1A0501] border-transparent text-[#D4AF37]' : 'bg-white border-black/5 text-[#1A0501] hover:bg-[#FAEEEB]'}`}>
                          <p className="text-[10px] font-black uppercase">{i.name}</p>
                          {active && <FiCheck size={14} />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Classes;
