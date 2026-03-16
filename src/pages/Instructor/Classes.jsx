import React, { useEffect, useState } from "react";
import { classAPI } from "../../entities/class";
import { useNavigate } from "react-router-dom";
import { FiEdit, FiTrash2, FiArrowRight, FiPlus, FiUsers, FiBook, FiFilter, FiX, FiCheck } from "react-icons/fi";
import { FaChalkboardTeacher, FaUserGraduate } from "react-icons/fa";
import Users from "../../entities/users";

const Classes = () => {
  const navigate = useNavigate();

  const role = localStorage.getItem("role");
  const id = localStorage.getItem("id");
  const isManagement = ["Admin", "SuperAdmin", "admin"].includes(role);
  const isStudent = role === "User" || role === "Student";
  const isInstructor = role === "Instructor";

  const [classes, setClasses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [selectedInstructorId, setSelectedInstructorId] = useState("");

  const [addClassName, setAddClassName] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editClassId, setEditClassId] = useState(null);
  const [editClassName, setEditClassName] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const [adminClassName, setAdminClassName] = useState("");
  const [adminInstructorIds, setAdminInstructorIds] = useState([]);

  const [showManageInstructorsModal, setShowManageInstructorsModal] = useState(false);
  const [selectedClassForInstructors, setSelectedClassForInstructors] = useState(null);
  const [classInstructors, setClassInstructors] = useState([]);

  const [mounted, setMounted] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);

  useEffect(() => {
    setMounted(true);
    loadClasses();
  }, [selectedInstructorId]);

  const loadClasses = async () => {
    try {
      let data;
      if (isManagement) {
        if (instructors.length === 0) {
          const inst = await Users.getByRole("Instructor");
          const filteredInst = inst.filter(i => i.name !== "System Admin");
          setInstructors(filteredInst);
        }
        if (selectedInstructorId) {
          data = await classAPI.getAllClasses(selectedInstructorId, role);
        } else {
          data = await classAPI.getAllClasses(null, role);
        }
      } else if (isStudent) {
        data = await classAPI.getAllClasses(id, "User");
      } else {
        data = await classAPI.getAllClasses(id, "Instructor");
      }
      setClasses(data);
    } catch (err) {
      console.error("Error loading classes", err);
    }
  };

  const handleAdd = async () => {
    if (!addClassName.trim()) return;
    await classAPI.addClass(addClassName, id);
    setAddClassName("");
    setShowAddModal(false);
    loadClasses();
  };

  const handleDelete = async (classId) => {
    if (window.confirm("Are you sure you want to delete this class?")) {
      await classAPI.deleteClass(classId);
      loadClasses();
    }
  };

  const handleEdit = (classId, name) => {
    setEditMode(true);
    setEditClassId(classId);
    setEditClassName(name);
  };

  const handleUpdate = async () => {
    await classAPI.updateClass(editClassId, editClassName);
    setEditMode(false);
    setEditClassName("");
    setEditClassId(null);
    loadClasses();
  };

  const cancelEdit = () => {
    setEditMode(false);
    setEditClassName("");
    setEditClassId(null);
  };

  const submitAddClass = async () => {
    if (!adminClassName.trim()) {
      alert("Please enter a class name");
      return;
    }
    try {
      const formData = new FormData();
      formData.append("class_name", adminClassName);
      formData.append("created_by", id);
      if (adminInstructorIds.length > 0) {
        formData.append("instructor_ids", JSON.stringify(adminInstructorIds));
      }
      await classAPI.adminAddClass(formData);
      alert("Class created successfully");
      setShowAddModal(false);
      setAdminClassName("");
      setAdminInstructorIds([]);
      loadClasses();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to create class");
    }
  };

  const toggleInstructorSelection = (instructorId) => {
    setAdminInstructorIds(prev => {
      if (prev.includes(instructorId)) return prev.filter(id => id !== instructorId);
      return [...prev, instructorId];
    });
  };

  const openManageInstructorsModal = async (classItem) => {
    setSelectedClassForInstructors(classItem);
    try {
      const instructors = await classAPI.getInstructorsInClass(classItem.id);
      setClassInstructors(instructors.map(i => i.id));
      setShowManageInstructorsModal(true);
    } catch (err) {
      console.error("Failed to fetch instructors:", err);
      alert("Failed to load instructors");
    }
  };

  const toggleClassInstructor = (instructorId) => {
    setClassInstructors(prev => {
      if (prev.includes(instructorId)) return prev.filter(id => id !== instructorId);
      return [...prev, instructorId];
    });
  };

  const saveClassInstructors = async () => {
    try {
      await classAPI.updateClassInstructors(selectedClassForInstructors.id, classInstructors, role);
      alert("Instructors updated successfully");
      setShowManageInstructorsModal(false);
      setSelectedClassForInstructors(null);
      setClassInstructors([]);
      loadClasses();
    } catch (err) {
      console.error("Failed to update instructors:", err);
      alert("Failed to update instructors");
    }
  };

  const COLORS = [
    'from-amber-800 to-yellow-700',
    'from-yellow-700 to-amber-600',
    'from-stone-700 to-amber-800',
    'from-amber-900 to-yellow-800',
    'from-yellow-800 to-amber-700',
    'from-stone-800 to-amber-900',
  ];

  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: '#FAEEEB', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        .class-card { transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94); }
        .class-card:hover { transform: translateY(-8px) scale(1.01); }
        @keyframes slideUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeInScale { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes pulseGold { 0%, 100% { box-shadow: 0 0 0 0 rgba(212,175,55,0.4); } 50% { box-shadow: 0 0 0 10px rgba(212,175,55,0); } }
        @keyframes rotateIn { from { opacity: 0; transform: rotate(-5deg) scale(0.9); } to { opacity: 1; transform: rotate(0) scale(1); } }
        @keyframes glowPulse { 0%, 100% { opacity: 0.6; } 50% { opacity: 1; } }
        .slide-up { animation: slideUp 0.5s ease-out forwards; }
        .fade-scale { animation: fadeInScale 0.4s ease-out forwards; }
        .rotate-in { animation: rotateIn 0.4s ease-out forwards; }
        .gold-shimmer { background: linear-gradient(90deg, #D4AF37, #F7E98E, #D4AF37); background-size: 200% auto; animation: shimmer 3s linear infinite; -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .glow-gold { animation: pulseGold 2s infinite; }
        .modal-overlay { animation: fadeInScale 0.25s ease-out; }
        .btn-primary { background: #1A0501; color: white; transition: all 0.3s ease; }
        .btn-primary:hover { background: #2d0a02; transform: scale(1.04); box-shadow: 0 8px 25px rgba(26,5,1,0.4); }
        .btn-gold { background: #D4AF37; color: #1A0501; transition: all 0.3s ease; }
        .btn-gold:hover { background: #c9a52e; transform: scale(1.04); box-shadow: 0 8px 25px rgba(212,175,55,0.4); }
        .chip { display: inline-flex; align-items: center; gap: 4px; font-size: 9px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.15em; padding: 3px 10px; border-radius: 999px; }
        .sidebar-stat { transition: all 0.3s ease; }
        .sidebar-stat:hover { transform: translateX(4px); }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; } ::-webkit-scrollbar-thumb { background: rgba(26,5,1,0.2); border-radius: 10px; }
        .input-dark { background: #FAEEEB; border: 2px solid rgba(26,5,1,0.1); color: #1A0501; transition: all 0.3s ease; }
        .input-dark:focus { border-color: #D4AF37; box-shadow: 0 0 0 3px rgba(212,175,55,0.15); outline: none; }
        .card-number { font-feature-settings: 'tnum'; }
      `}</style>

      <div className="max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="mb-10 slide-up" style={{ animationDelay: '0ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] mb-2" style={{ color: 'rgba(26,5,1,0.35)' }}>
                {isManagement ? 'Management Console' : isInstructor ? 'Your Classes' : 'Enrolled Classes'}
              </p>
              <h1 className="text-4xl font-black tracking-tighter" style={{ color: '#1A0501' }}>
                Class Registry
              </h1>
              <p className="text-sm mt-1 font-medium" style={{ color: 'rgba(26,5,1,0.45)' }}>
                {isManagement ? "Manage all classes across instructors" :
                  isInstructor ? "View your assigned classes" : "View your enrolled classes"}
              </p>
            </div>

            {isManagement && (
              <button
                onClick={() => setShowAddModal(true)}
                className="btn-gold flex items-center gap-2 px-6 py-3 rounded-2xl font-black text-sm shadow-lg glow-gold"
              >
                <FiPlus size={18} />
                New Class
              </button>
            )}
          </div>
        </div>

        {/* ── Stats Row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Classes', value: classes.length, icon: <FiBook size={20} />, delay: 50 },
            ...(isManagement ? [{ label: 'Instructors', value: instructors.length, icon: <FaChalkboardTeacher size={20} />, delay: 100 }] : []),
            { label: isStudent ? 'Enrolled' : 'Active', value: classes.length, icon: <FaUserGraduate size={20} />, delay: 150 },
          ].map((stat, i) => (
            <div
              key={i}
              className="slide-up rounded-2xl p-5 border sidebar-stat"
              style={{
                backgroundColor: 'white',
                borderColor: 'rgba(26,5,1,0.06)',
                animationDelay: `${stat.delay}ms`,
                boxShadow: '0 2px 20px rgba(26,5,1,0.05)'
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#1A0501', color: '#D4AF37' }}>
                  {stat.icon}
                </div>
              </div>
              <p className="text-3xl font-black card-number" style={{ color: '#1A0501' }}>{stat.value}</p>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] mt-1" style={{ color: 'rgba(26,5,1,0.35)' }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* ── Instructor Filter (Admin Only) ── */}
        {isManagement && (
          <div className="slide-up mb-8" style={{ animationDelay: '200ms' }}>
            <div className="rounded-2xl p-5 border" style={{ backgroundColor: 'white', borderColor: 'rgba(26,5,1,0.06)', boxShadow: '0 2px 20px rgba(26,5,1,0.05)' }}>
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl" style={{ backgroundColor: '#1A0501' }}>
                    <FiFilter className="text-yellow-400" size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.15em]" style={{ color: '#1A0501' }}>Filter by Instructor</p>
                    <p className="text-[9px] mt-0.5" style={{ color: 'rgba(26,5,1,0.4)' }}>View classes by specific instructor</p>
                  </div>
                </div>
                <div className="flex-1 md:max-w-sm">
                  <select
                    className="input-dark w-full px-4 py-3 rounded-xl font-bold text-sm"
                    value={selectedInstructorId}
                    onChange={(e) => setSelectedInstructorId(e.target.value)}
                  >
                    <option value="">All Instructors ({instructors.length})</option>
                    {instructors.map((i) => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Classes Grid ── */}
        {classes.length === 0 ? (
          <div className="slide-up text-center py-24" style={{ animationDelay: '300ms' }}>
            <div className="inline-flex p-8 rounded-3xl mb-6" style={{ backgroundColor: '#1A0501' }}>
              <FiBook size={56} style={{ color: '#D4AF37' }} />
            </div>
            <h3 className="text-xl font-black mb-2" style={{ color: '#1A0501' }}>No Classes Found</h3>
            <p className="text-sm" style={{ color: 'rgba(26,5,1,0.4)' }}>
              {!isStudent && !isManagement ? "No classes assigned to you yet" : "No classes available yet"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((cls, idx) => (
              <div
                key={cls.id}
                className="class-card slide-up rounded-2xl overflow-hidden cursor-pointer"
                style={{
                  animationDelay: `${300 + idx * 60}ms`,
                  backgroundColor: 'white',
                  border: '2px solid rgba(26,5,1,0.06)',
                  boxShadow: hoveredCard === cls.id
                    ? '0 20px 60px rgba(26,5,1,0.15), 0 0 0 2px rgba(212,175,55,0.3)'
                    : '0 4px 20px rgba(26,5,1,0.06)',
                }}
                onMouseEnter={() => setHoveredCard(cls.id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                {/* Card Top Accent */}
                <div
                  className="h-2 w-full"
                  style={{
                    background: hoveredCard === cls.id
                      ? 'linear-gradient(90deg, #D4AF37, #F7E98E, #D4AF37)'
                      : '#1A0501'
                  }}
                />

                <div className="p-6">
                  {/* Number + Name */}
                  <div className="flex items-start gap-4 mb-5">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black flex-shrink-0 transition-all duration-300"
                      style={{
                        backgroundColor: hoveredCard === cls.id ? '#D4AF37' : '#1A0501',
                        color: hoveredCard === cls.id ? '#1A0501' : '#D4AF37',
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      {editMode && editClassId === cls.id ? (
                        <input
                          value={editClassName}
                          onChange={(e) => setEditClassName(e.target.value)}
                          className="input-dark w-full px-3 py-2 rounded-xl font-bold text-sm"
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <h3 className="text-lg font-black tracking-tight leading-tight" style={{ color: '#1A0501' }}>
                          {cls.class_name}
                        </h3>
                      )}
                      <p className="text-[9px] font-black uppercase tracking-[0.15em] mt-1" style={{ color: 'rgba(26,5,1,0.3)' }}>
                        Protocol ID: {cls.id}
                      </p>
                    </div>
                  </div>

                  {/* Instructor Section (Admin) */}
                  {isManagement && (
                    <div className="mb-5 p-3 rounded-xl" style={{ backgroundColor: '#FAEEEB' }}>
                      <p className="text-[8px] font-black uppercase tracking-[0.15em] mb-1" style={{ color: 'rgba(26,5,1,0.4)' }}>Assigned Staff</p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold truncate" style={{ color: '#1A0501' }}>
                          {cls.instructor_names || 'Unassigned'}
                        </p>
                        <button
                          onClick={(e) => { e.stopPropagation(); openManageInstructorsModal(cls); }}
                          className="flex-shrink-0 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all hover:scale-105"
                          style={{ backgroundColor: '#1A0501', color: '#D4AF37' }}
                        >
                          Manage
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/${cls.id}/docs`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-105 hover:shadow-lg"
                      style={{ backgroundColor: '#1A0501', color: '#D4AF37' }}
                    >
                      Open Class <FiArrowRight size={14} />
                    </button>

                    {isManagement && (
                      <>
                        {editMode && editClassId === cls.id ? (
                          <div className="flex gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleUpdate(); }}
                              className="p-3 rounded-xl transition-all hover:scale-110"
                              style={{ backgroundColor: '#D4AF37', color: '#1A0501' }}
                            >
                              <FiCheck size={16} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); cancelEdit(); }}
                              className="p-3 rounded-xl bg-gray-100 text-gray-600 transition-all hover:scale-110 hover:bg-gray-200"
                            >
                              <FiX size={16} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleEdit(cls.id, cls.class_name); }}
                              className="p-3 rounded-xl transition-all hover:scale-110"
                              style={{ backgroundColor: '#FAEEEB', color: '#1A0501' }}
                            >
                              <FiEdit size={16} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(cls.id); }}
                              className="p-3 rounded-xl bg-red-50 text-red-500 transition-all hover:scale-110 hover:bg-red-500 hover:text-white"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Add Class Modal ── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(26,5,1,0.5)', backdropFilter: 'blur(8px)' }}>
          <div className="modal-overlay w-full max-w-md rounded-3xl overflow-hidden shadow-2xl" style={{ backgroundColor: 'white' }}>
            <div className="p-2" style={{ background: 'linear-gradient(135deg, #1A0501, #3d0c04)' }}>
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tight">
                      {isManagement ? "Registry Entry" : "Create Class"}
                    </h3>
                    <p className="text-xs font-bold mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
                      {isManagement ? "Add new training class" : "Create a new class"}
                    </p>
                  </div>
                  <button
                    onClick={() => { setShowAddModal(false); setAddClassName(""); setAdminClassName(""); setAdminInstructorIds([]); }}
                    className="p-2 rounded-xl hover:bg-white/10 transition-all text-white/60 hover:text-white"
                  >
                    <FiX size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="text-[9px] font-black uppercase tracking-[0.2em] mb-2 block" style={{ color: 'rgba(26,5,1,0.5)' }}>
                  Class Name *
                </label>
                <input
                  type="text"
                  value={isManagement ? adminClassName : addClassName}
                  onChange={(e) => isManagement ? setAdminClassName(e.target.value) : setAddClassName(e.target.value)}
                  placeholder="e.g. Map Reading Alpha-23"
                  className="input-dark w-full px-4 py-3.5 rounded-xl font-bold text-sm"
                  autoFocus
                />
              </div>

              {isManagement && (
                <div>
                  <label className="text-[9px] font-black uppercase tracking-[0.2em] mb-2 block" style={{ color: 'rgba(26,5,1,0.5)' }}>
                    Assign Instructors (Optional)
                  </label>
                  <div className="max-h-48 overflow-y-auto p-3 rounded-xl space-y-2" style={{ backgroundColor: '#FAEEEB' }}>
                    {instructors.length === 0 ? (
                      <p className="text-xs text-gray-400 py-3 text-center">No instructors available</p>
                    ) : (
                      instructors.map((instructor) => (
                        <label key={instructor.id} className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-white/60 transition-all">
                          <input
                            type="checkbox"
                            checked={adminInstructorIds.includes(instructor.id)}
                            onChange={() => toggleInstructorSelection(instructor.id)}
                            className="w-4 h-4 rounded cursor-pointer"
                            style={{ accentColor: '#1A0501' }}
                          />
                          <span className="text-xs font-bold" style={{ color: '#1A0501' }}>{instructor.name}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowAddModal(false); setAddClassName(""); setAdminClassName(""); setAdminInstructorIds([]); }}
                  className="flex-1 px-4 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:bg-gray-100"
                  style={{ backgroundColor: '#FAEEEB', color: '#1A0501' }}
                >
                  Cancel
                </button>
                <button
                  onClick={isManagement ? submitAddClass : handleAdd}
                  disabled={isManagement ? !adminClassName.trim() : !addClassName.trim()}
                  className="flex-1 px-4 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ backgroundColor: '#D4AF37', color: '#1A0501' }}
                >
                  {isManagement ? "Add Class" : "Create Class"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Manage Instructors Modal ── */}
      {showManageInstructorsModal && selectedClassForInstructors && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(26,5,1,0.5)', backdropFilter: 'blur(8px)' }}>
          <div className="modal-overlay w-full max-w-md rounded-3xl overflow-hidden shadow-2xl" style={{ backgroundColor: 'white' }}>
            <div className="p-2" style={{ background: 'linear-gradient(135deg, #1A0501, #3d0c04)' }}>
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-white uppercase tracking-tight">Faculty Management</h3>
                    <p className="text-xs font-bold mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>
                      {selectedClassForInstructors.class_name}
                    </p>
                  </div>
                  <button
                    onClick={() => { setShowManageInstructorsModal(false); setSelectedClassForInstructors(null); setClassInstructors([]); }}
                    className="p-2 rounded-xl hover:bg-white/10 transition-all text-white/60 hover:text-white"
                  >
                    <FiX size={20} />
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="text-[9px] font-black uppercase tracking-[0.2em] mb-2 block" style={{ color: 'rgba(26,5,1,0.5)' }}>
                  Select Instructors — {classInstructors.length} selected
                </label>
                <div className="max-h-64 overflow-y-auto p-3 rounded-xl space-y-2" style={{ backgroundColor: '#FAEEEB' }}>
                  {instructors.length === 0 ? (
                    <p className="text-xs text-gray-400 py-3 text-center">No instructors available</p>
                  ) : (
                    instructors.map((instructor) => (
                      <label key={instructor.id} className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-white/60 transition-all">
                        <input
                          type="checkbox"
                          checked={classInstructors.includes(instructor.id)}
                          onChange={() => toggleClassInstructor(instructor.id)}
                          className="w-4 h-4 cursor-pointer"
                          style={{ accentColor: '#1A0501' }}
                        />
                        <span className="text-xs font-bold" style={{ color: '#1A0501' }}>{instructor.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowManageInstructorsModal(false); setSelectedClassForInstructors(null); setClassInstructors([]); }}
                  className="flex-1 px-4 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all"
                  style={{ backgroundColor: '#FAEEEB', color: '#1A0501' }}
                >
                  Cancel
                </button>
                <button
                  onClick={saveClassInstructors}
                  className="flex-1 px-4 py-3.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all hover:scale-105"
                  style={{ backgroundColor: '#D4AF37', color: '#1A0501' }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Classes;
