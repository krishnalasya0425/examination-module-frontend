
import React, { useEffect, useState } from "react";
import testAPI from "../entities/test";
import Users from "../entities/users";
import { useNavigate } from "react-router-dom";
import {
  FiEdit, FiTrash2, FiArrowRight, FiPlus, FiFilter,
  FiFileText, FiCheckCircle, FiClock, FiAward, FiUsers,
  FiDownload, FiSearch, FiChevronRight, FiX, FiLayers
} from "react-icons/fi";
import { FaClipboardList, FaFileSignature } from "react-icons/fa";
import GenerateTest from "./GenerateTest";

const Scoremodal = () => {
  const navigate = useNavigate();
  const role = localStorage.getItem("role");
  const userId = localStorage.getItem("id");

  const [tests, setTests] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [selectedInstructorId, setSelectedInstructorId] = useState("");
  const [editTestId, setEditTestId] = useState(null);
  const [editTestName, setEditTestName] = useState("");
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadTests();
  }, [selectedInstructorId]);

  const loadTests = async () => {
    try {
      let data;
      if (["admin", "Admin", "SuperAdmin", "Examiner"].includes(role)) {
        if (instructors.length === 0) {
          const inst = await Users.getByRole("Instructor");
          setInstructors(inst.filter(i => i.name !== "System Admin"));
        }
        data = selectedInstructorId ? await testAPI.getAllTests(selectedInstructorId) : await testAPI.getAllTests();
      } else if (role === "Student" || role === "User") {
        data = await testAPI.getAllTests(userId, "Student");
      } else {
        data = await testAPI.getAllTests(userId);
      }
      setTests(data);
    } catch (err) { console.error("Error loading tests", err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to permanently delete this test and all its sets?")) return;
    try {
      await testAPI.deleteTest(id);
      loadTests();
    } catch (err) { alert("Delete failed. You may not have permission."); }
  };

  const handleEdit = (id, name) => {
    setEditTestId(id);
    setEditTestName(name);
  };

  const handleUpdate = async () => {
    if (!editTestName.trim()) return;
    try {
      await testAPI.updateTest(editTestId, editTestName);
      setEditTestId(null); setEditTestName("");
      loadTests();
    } catch (err) { alert("Update failed"); }
  };

  const filteredTests = tests.filter(t =>
    (t.title || t.test_title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (t.class_name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="anim-slide-up h-full flex flex-col overflow-hidden" style={{ padding: '0px' }}>
      <div className="flex-1 overflow-y-auto px-6 py-4">

        {/* Sleek Header */}
        <div className="mb-6 flex items-center justify-between border-b border-black/5 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#1A0501] flex items-center justify-center text-[#D4AF37] shadow-sm"><FaFileSignature size={14} /></div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-[#1A0501]">Test Bank</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[8px] font-black uppercase tracking-widest text-[#D4AF37]">{filteredTests.length} Exams Available</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative group">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-black/20 group-focus-within:text-[#D4AF37]" size={12} />
              <input
                className="pl-8 pr-4 py-2 rounded-xl bg-[#FAEEEB]/40 border border-transparent focus:border-[#D4AF37] outline-none text-[10px] font-bold w-40 transition-all"
                placeholder="Search Tests..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            {(role === "admin" || role === "Admin" || role === "SuperAdmin") && (
              <select
                className="px-3 py-2 rounded-xl bg-[#1A0501] text-[#D4AF37] text-[10px] font-black uppercase tracking-widest outline-none border border-transparent focus:border-[#D4AF37]"
                value={selectedInstructorId}
                onChange={e => setSelectedInstructorId(e.target.value)}
              >
                <option value="">Staff: All</option>
                {instructors.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
              </select>
            )}
            {/* Only Examiners create tests */}
            {role === "Examiner" && (
              <button onClick={() => setOpen(true)} className="p-2.5 rounded-xl bg-[#D4AF37] text-[#1A0501] hover:scale-105 transition-all shadow-lg flex items-center gap-1.5 px-4 text-[9px] font-black uppercase tracking-widest">
                <FiPlus size={14} /> New Test
              </button>
            )}
          </div>
        </div>

        {/* Edit Overlay */}
        {editTestId && (
          <div className="mb-6 p-4 rounded-2xl bg-[#FAEEEB] border border-[#D4AF37]/30 flex items-center gap-4 anim-fade-in shadow-sm">
            <input className="flex-1 px-4 py-2 rounded-xl bg-white border border-black/5 outline-none text-[10px] font-black uppercase tracking-widest" value={editTestName} onChange={e => setEditTestName(e.target.value)} />
            <div className="flex gap-2">
              <button onClick={handleUpdate} className="px-4 py-2 bg-[#1A0501] text-[#D4AF37] rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">Save Changes</button>
              <button onClick={() => setEditTestId(null)} className="px-4 py-2 text-black/40 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">Cancel</button>
            </div>
          </div>
        )}

        {/* Minimal List */}
        <div className="space-y-2 pb-10">
          {filteredTests.length === 0 ? (
            <div className="text-center py-20 bg-black/[0.02] rounded-3xl border border-dashed border-black/5">
              <FiLayers size={32} className="mx-auto mb-3 text-black/10" />
              <p className="text-[9px] font-black uppercase tracking-widest text-black/20">No Tests Found</p>
            </div>
          ) : (
            filteredTests.map((test, idx) => (
              <div key={test.id} className="group bg-white rounded-2xl p-4 border border-black/5 hover:border-[#D4AF37]/40 shadow-sm transition-all flex items-center gap-5">
                <div className="w-9 h-9 rounded-xl bg-[#1A0501] text-[#D4AF37] flex items-center justify-center font-black text-xs flex-shrink-0 transition-transform group-hover:scale-105">
                  {idx + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-[11px] font-black text-[#1A0501] uppercase tracking-tight truncate">{test.title || test.test_title}</h3>
                    {test.set_name && <span className="text-[7px] font-black px-1.5 py-0.5 rounded bg-[#FAEEEB] text-[#1A0501] border border-black/5">SET {test.set_name}</span>}
                    {/* TIMED / UNTIMED badge */}
                    {test.exam_type === "TIMED" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest"
                        style={{ background: "linear-gradient(135deg,#fff8e1,#fff3cd)", border: "1px solid #f59e0b", color: "#b45309" }}>
                        <FiClock size={8} style={{ color: "#f59e0b" }} />
                        TIMED{test.duration_minutes ? ` Â· ${test.duration_minutes}m` : ""}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest"
                        style={{ background: "#f0fdf4", border: "1px solid #86efac", color: "#15803d" }}>
                        UNTIMED
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 text-[8px] font-bold text-black/30 uppercase tracking-widest"><FiUsers size={10} className="text-[#D4AF37]" /> {test.class_name || 'Class: All'}</div>
                    <div className="flex items-center gap-1.5 text-[8px] font-bold text-black/30 uppercase tracking-widest"><FiFileText size={10} className="text-[#D4AF37]" /> {test.total_questions || 0} Questions</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {role === "Student" ? (
                    test.score === null ? (
                      <button onClick={() => navigate(`/${test.test_set_id}/questions`)} className="px-4 py-2 rounded-lg bg-[#1A0501] text-[#D4AF37] text-[9px] font-black uppercase tracking-widest transition-all hover:scale-105 shadow-md flex items-center gap-2 group/btn">Start Test <FiArrowRight size={10} className="group-hover/btn:translate-x-1 transition-transform" /></button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="px-3 py-2 rounded-lg bg-[#FAEEEB] border border-black/5 text-[#1A0501] text-[9px] font-black">Score: {test.score}/{test.total_questions}</div>
                        <button onClick={() => navigate(`/review/${test.test_set_id}/${userId}`)} className="p-2 rounded-lg border border-black/5 text-black/30 hover:bg-[#1A0501] hover:text-[#D4AF37] transition-all"><FiSearch size={14} /></button>
                      </div>
                    )
                  ) : (
                    <>
                      <button onClick={() => navigate(`/${test.id}/review`)} className="px-3 py-1.5 rounded-lg bg-[#FAEEEB] hover:bg-[#1A0501] text-[#1A0501] hover:text-[#D4AF37] text-[9px] font-black uppercase tracking-widest transition-all">Inspect</button>
                      {/* Examiners, Admins and Instructors can edit/delete tests */}
                      {(role === "Examiner" || role === "Admin" || role === "SuperAdmin" || role === "admin" || role === "Instructor" || role === "instructor") && (
                        <>
                          <button onClick={() => handleEdit(test.id, test.title)} className="p-1.5 rounded-lg border border-black/5 text-black/20 hover:text-[#1A0501] transition-all"><FiEdit size={12} /></button>
                          <button onClick={() => handleDelete(test.id)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white text-[9px] font-black uppercase tracking-widest transition-all" title="Delete test"><FiTrash2 size={11} /> Delete</button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      {open && <GenerateTest onClose={() => setOpen(false)} />}
    </div>
  );
};

export default Scoremodal;