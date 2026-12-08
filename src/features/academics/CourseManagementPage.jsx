import { useCallback, useEffect, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import {
  bulkDeleteCourses,
  createCourse,
  createExamination,
  deleteCourse,
  deleteExamination,
  downloadCourseTemplate,
  importCourseExcel,
  listCourses,
  listExaminations,
  previewCourseExcel,
  updateCourse,
  updateExamination,
} from '../../api/academics';
import { extractApiError, extractFieldErrors } from '../../api/client';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import ExcelBulkModal from '../../components/common/ExcelBulkModal';
import {
  DownloadIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../../components/common/Icons';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

const COURSE_EXCEL_COLUMNS = [
  { key: 'course_code', label: 'Course Code' },
  { key: 'course_title', label: 'Course Title' },
  { key: 'department_code', label: 'Department' },
  { key: 'year', label: 'Year (Optional)' },
  { key: 'semester', label: 'Semester (Optional)' },
];

const EMPTY_COURSE_FORM = {
  course_code: '',
  course_title: '',
  department_code: '',
  year: '',
  semester: '',
};

function preventNonWholeIntKeyDown(e) {
  if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) {
    e.preventDefault();
  }
}

const EMPTY_EXAM_FORM = {
  examination_name: '',
  start_date: '',
  end_date: '',
  status: 'ACTIVE',
};

export default function CourseManagementPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'courses';

  const activeTab = rawTab === 'examinations' ? 'examinations' : 'courses';

  const setActiveTab = (tab) => {
    setSearchParams(tab === 'courses' ? {} : { tab });
  };

  const [banner, setBanner] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);

  // Courses state
  const [courses, setCourses] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [coursesCount, setCoursesCount] = useState(0);
  const [coursesPage, setCoursesPage] = useState(1);
  const [coursesOrdering, setCoursesOrdering] = useState('');
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [courseSearch, setCourseSearch] = useState('');
  const [courseDeptFilter, setCourseDeptFilter] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [bulkDeleteCoursesOpen, setBulkDeleteCoursesOpen] = useState(false);
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE_FORM);
  const [courseBulkOpen, setCourseBulkOpen] = useState(false);

  // Examinations state
  const [exams, setExams] = useState([]);
  const [examsLoading, setExamsLoading] = useState(false);
  const [examFormOpen, setExamFormOpen] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [examForm, setExamForm] = useState(EMPTY_EXAM_FORM);

  // Shared modal state
  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAllCourses = useCallback(async () => {
    try {
      const crsAll = await listCourses({ all: 'true' });
      setAllCourses(crsAll?.results || []);
    } catch {
      // Ignore secondary refresh error
    }
  }, []);

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const data = await listCourses({
        page: coursesPage,
        ordering: coursesOrdering || undefined,
        search: courseSearch.trim() || undefined,
        department_code: courseDeptFilter || undefined,
      });
      setCourses(data?.results || []);
      setCoursesCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load courses.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setCoursesLoading(false);
    }
  }, [coursesPage, coursesOrdering, courseSearch, courseDeptFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadExams = useCallback(async () => {
    setExamsLoading(true);
    try {
      const data = await listExaminations({ all: 'true' });
      setExams(data?.results || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load examinations.'));
    } finally {
      setExamsLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (rawTab === 'packets' || rawTab === 'templates') return;
    loadAllCourses();
  }, [loadAllCourses, rawTab]);

  useEffect(() => {
    if (rawTab === 'packets' || rawTab === 'templates') return;
    if (activeTab === 'courses') loadCourses();
    if (activeTab === 'examinations') loadExams();
  }, [activeTab, loadCourses, loadExams, rawTab]);

  if (rawTab === 'packets') {
    return <Navigate to="/packets" replace />;
  }
  if (rawTab === 'templates') {
    return <Navigate to="/templates" replace />;
  }

  // Course CRUD handlers
  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm(EMPTY_COURSE_FORM);
    setFieldErrors({});
    setModalError('');
    setCourseFormOpen(true);
  };

  const openEditCourse = (c) => {
    setEditingCourse(c);
    setCourseForm({
      course_code: c.course_code,
      course_title: c.course_title,
      department_code: c.department_code,
      year: c.year != null ? String(c.year) : '',
      semester: c.semester != null ? String(c.semester) : '',
    });
    setFieldErrors({});
    setModalError('');
    setCourseFormOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!courseForm.course_code.trim()) errs.course_code = 'Course Code is required.';
    if (!courseForm.course_title.trim()) errs.course_title = 'Course Title is required.';
    if (!courseForm.department_code.trim()) errs.department_code = 'Department Code is required.';

    const trimmedYear = String(courseForm.year ?? '').trim();
    const trimmedSemester = String(courseForm.semester ?? '').trim();
    if (trimmedYear !== '') {
      const yearNum = Number(trimmedYear);
      if (!Number.isInteger(yearNum) || yearNum < 1 || yearNum > 6) {
        errs.year = 'Year must be a whole integer between 1 and 6.';
      }
    }
    if (trimmedSemester !== '') {
      const semNum = Number(trimmedSemester);
      if (!Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
        errs.semester = 'Semester must be a whole integer between 1 and 12.';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        course_code: courseForm.course_code.trim().toUpperCase(),
        course_title: courseForm.course_title.trim(),
        department_code: courseForm.department_code.trim().toUpperCase(),
        year: trimmedYear !== '' ? Number(trimmedYear) : null,
        semester: trimmedSemester !== '' ? Number(trimmedSemester) : null,
      };
      if (editingCourse) {
        await updateCourse(editingCourse.id, payload);
        toast.success(`Course '${payload.course_code}' updated.`);
        setBanner({ type: 'success', message: `Course '${payload.course_code}' updated.` });
      } else {
        await createCourse(payload);
        toast.success(`Course '${payload.course_code}' added.`);
        setBanner({ type: 'success', message: `Course '${payload.course_code}' added.` });
      }
      setCourseFormOpen(false);
      await Promise.all([loadCourses(), loadAllCourses()]);
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save course.');
      if (Object.keys(mapped).length === 0) setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleBulkDeleteCourses = async () => {
    setDeleting(true);
    try {
      const res = await bulkDeleteCourses(selectedCourseIds);
      const msg = `Deleted ${res.deleted_count} course record(s).`;
      toast.success(msg);
      setBanner({ type: 'success', message: msg });
      setSelectedCourseIds([]);
      setBulkDeleteCoursesOpen(false);
      await Promise.all([loadCourses(), loadAllCourses()]);
    } catch (err) {
      const msg = extractApiError(err, 'Bulk course delete failed.');
      toast.error(msg);
      setBanner({ type: 'error', message: msg });
      setBulkDeleteCoursesOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  // Exam CRUD handlers
  const openCreateExam = () => {
    setEditingExam(null);
    setExamForm(EMPTY_EXAM_FORM);
    setFieldErrors({});
    setModalError('');
    setExamFormOpen(true);
  };

  const openEditExam = (ex) => {
    setEditingExam(ex);
    setExamForm({
      examination_name: ex.examination_name,
      start_date: ex.start_date,
      end_date: ex.end_date,
      status: ex.status,
    });
    setFieldErrors({});
    setModalError('');
    setExamFormOpen(true);
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      if (editingExam) {
        await updateExamination(editingExam.id, examForm);
        toast.success(`Examination '${examForm.examination_name}' updated.`);
      } else {
        await createExamination(examForm);
        toast.success(`Examination '${examForm.examination_name}' created.`);
      }
      setExamFormOpen(false);
      await loadExams();
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save examination.');
      if (Object.keys(mapped).length === 0) setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      if (deleteConfirm.type === 'course') {
        await deleteCourse(deleteConfirm.item.id);
        setSelectedCourseIds((prev) => prev.filter((id) => id !== deleteConfirm.item.id));
        await Promise.all([loadCourses(), loadAllCourses()]);
      } else if (deleteConfirm.type === 'exam') {
        await deleteExamination(deleteConfirm.item.id);
        await loadExams();
      }
      toast.success(`${deleteConfirm.label} deleted successfully.`);
      setBanner({ type: 'success', message: `${deleteConfirm.label} deleted successfully.` });
    } catch (err) {
      const msg = extractApiError(err, 'Delete operation failed.');
      toast.error(msg);
      setBanner({ type: 'error', message: msg });
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
    }
  };

  const uniqueDepts = Array.from(new Set(allCourses.map((c) => c.department_code))).sort();

  const renderRowActions = (onView, onEdit, onDelete) => (
    <div className="inline-flex items-center gap-1.5">
      {onView && (
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
          View
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
      >
        <PencilIcon className="h-3.5 w-3.5 text-slate-500" />
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
      >
        <TrashIcon className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  const courseColumns = [
    {
      key: 'course_code',
      label: 'Course Code',
      sortable: true,
      render: (r) => <span className="font-semibold text-slate-900">{r.course_code}</span>,
    },
    { key: 'course_title', label: 'Course Title', sortable: true },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    { key: 'year', label: 'Year', sortable: true, render: (r) => (r.year != null ? `Year ${r.year}` : '-') },
    { key: 'semester', label: 'Sem', sortable: true, render: (r) => (r.semester != null ? `Sem ${r.semester}` : '-') },
    {
      key: 'packets_count',
      label: 'Packets',
      sortable: true,
      sortKey: 'annotated_packets_count',
      render: (r) => (
        <span className="font-semibold text-slate-700 tabular-nums">{r.packets_count ?? 0}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (r) =>
        renderRowActions(
          () =>
            setViewRecord({
              title: `${r.course_code} — ${r.course_title}`,
              subtitle: 'Course Master Record',
              fields: [
                { label: 'Course Code', value: r.course_code },
                { label: 'Department', value: r.department_code },
                { label: 'Course Title', value: r.course_title, fullWidth: true },
                { label: 'Year', value: r.year != null ? `Year ${r.year}` : '-' },
                { label: 'Semester', value: r.semester != null ? `Semester ${r.semester}` : '-' },
                { label: 'Linked Packets', value: String(r.packets_count ?? 0) },
              ],
            }),
          () => openEditCourse(r),
          () => setDeleteConfirm({ type: 'course', item: r, label: `Course '${r.course_code}'` })
        ),
    },
  ];

  const examColumns = [
    {
      key: 'examination_name',
      label: 'Examination Name',
      render: (r) => <span className="font-semibold text-slate-900">{r.examination_name}</span>,
    },
    { key: 'start_date', label: 'Start Date' },
    { key: 'end_date', label: 'End Date' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <StatusBadge
          label={r.status}
          tone={r.status === 'ACTIVE' ? 'emerald' : r.status === 'COMPLETED' ? 'teal' : 'amber'}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (r) =>
        renderRowActions(
          null,
          () => openEditExam(r),
          () => setDeleteConfirm({ type: 'exam', item: r, label: `Examination '${r.examination_name}'` })
        ),
    },
  ];

  const renderTabActions = () => {
    if (activeTab === 'courses') {
      return (
        <>
          <button
            type="button"
            onClick={downloadCourseTemplate}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50"
          >
            <DownloadIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
            Template
          </button>
          <button
            type="button"
            onClick={() => setCourseBulkOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-teal-50/70 px-3.5 text-sm font-semibold whitespace-nowrap text-[#0F766E] hover:bg-teal-100"
          >
            <UploadCloudIcon className="h-4 w-4 shrink-0" />
            Bulk Upload Excel
          </button>
          <button
            type="button"
            onClick={openCreateCourse}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-slate-800"
          >
            <PlusIcon className="h-4 w-4 shrink-0" />
            Add Course
          </button>
        </>
      );
    }
    return (
      <button
        type="button"
        onClick={openCreateExam}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-slate-800"
      >
        <PlusIcon className="h-4 w-4 shrink-0" />
        Add Examination
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Management"
        subtitle="Manage academic courses and examination sessions."
        actions={renderTabActions()}
      />

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E5EAE8] bg-white p-1.5 shadow-xs">
        {[
          { key: 'courses', label: 'Courses' },
          { key: 'examinations', label: 'Examinations' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.key
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {banner && (
        <AlertBanner
          type={banner.type}
          message={banner.message}
          onClose={() => setBanner(null)}
        />
      )}

      {/* TAB 1: COURSES */}
      {activeTab === 'courses' && (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => {
                  setCoursesPage(1);
                  setCourseSearch(e.target.value);
                }}
                placeholder="Search by Course Code, Title, or Department..."
                className="h-10 w-full rounded-xl border border-slate-300 pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
              />
            </div>
            <SearchableSelect
              className="w-full sm:w-56"
              placeholder="All Departments"
              searchPlaceholder="Filter department..."
              value={courseDeptFilter}
              onChange={(val) => {
                setCoursesPage(1);
                setCourseDeptFilter(val);
              }}
              options={uniqueDepts.map((d) => ({ value: d, label: d }))}
            />
            {(courseSearch || courseDeptFilter || coursesOrdering) && (
              <button
                type="button"
                onClick={() => {
                  setCoursesPage(1);
                  setCourseSearch('');
                  setCourseDeptFilter('');
                  setCoursesOrdering('');
                }}
                className="h-10 shrink-0 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </div>

          <DataTable
            columns={courseColumns}
            rows={courses}
            loading={coursesLoading}
            page={coursesPage}
            totalCount={coursesCount}
            onPageChange={setCoursesPage}
            ordering={coursesOrdering}
            onSortChange={(next) => {
              setCoursesPage(1);
              setCoursesOrdering(next);
            }}
            selectable
            selectedIds={selectedCourseIds}
            onSelectionChange={setSelectedCourseIds}
            isRowSelectable={(r) => (r.packets_count ?? 0) === 0}
            bulkActions={
              <button
                type="button"
                onClick={() => setBulkDeleteCoursesOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                Delete Selected
              </button>
            }
            emptyTitle="No courses configured"
            emptyDescription="Add courses manually or upload the Course Master Excel template."
          />
        </>
      )}

      {/* TAB 2: EXAMINATIONS */}
      {activeTab === 'examinations' && (
        <DataTable
          columns={examColumns}
          rows={exams}
          loading={examsLoading}
          emptyTitle="No examinations yet"
          emptyDescription="Optionally configure examination windows to group your packets."
        />
      )}

      <DetailModal
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord?.title || 'Details'}
        subtitle={viewRecord?.subtitle}
        fields={viewRecord?.fields || []}
      />

      {/* Course Add/Edit Modal */}
      <Modal
        open={courseFormOpen}
        onClose={saving ? undefined : () => setCourseFormOpen(false)}
        title={editingCourse ? `Edit Course (${editingCourse.course_code})` : 'Add Course'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCourseFormOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="course-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingCourse ? 'Save Changes' : 'Create Course'}
            </button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSaveCourse} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Course Code <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={courseForm.course_code}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, course_code: e.target.value.toUpperCase() });
                  setFieldErrors((prev) => ({ ...prev, course_code: '' }));
                }}
                placeholder="e.g. CS301"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm uppercase outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.course_code && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.course_code}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Department Code <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={courseForm.department_code}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, department_code: e.target.value.toUpperCase() });
                  setFieldErrors((prev) => ({ ...prev, department_code: '' }));
                }}
                placeholder="e.g. CSE"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm uppercase outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.department_code && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.department_code}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Course Title <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={courseForm.course_title}
              onChange={(e) => {
                setCourseForm({ ...courseForm, course_title: e.target.value });
                setFieldErrors((prev) => ({ ...prev, course_title: '' }));
              }}
              placeholder="e.g. Database Management Systems"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.course_title && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.course_title}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Year <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="number"
                min="1"
                max="6"
                step="1"
                value={courseForm.year}
                onKeyDown={preventNonWholeIntKeyDown}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, year: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, year: '' }));
                }}
                placeholder="e.g. 2"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.year && <p className="mt-1 text-xs text-rose-600">{fieldErrors.year}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Semester <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="number"
                min="1"
                max="12"
                step="1"
                value={courseForm.semester}
                onKeyDown={preventNonWholeIntKeyDown}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, semester: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, semester: '' }));
                }}
                placeholder="e.g. 4"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.semester && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.semester}</p>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* Examination Modal */}
      <Modal
        open={examFormOpen}
        onClose={saving ? undefined : () => setExamFormOpen(false)}
        title={editingExam ? 'Edit Examination' : 'Add Examination'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setExamFormOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="exam-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Examination'}
            </button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSaveExam} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Examination Name <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={examForm.examination_name}
              onChange={(e) => setExamForm({ ...examForm, examination_name: e.target.value })}
              placeholder="e.g. Nov/Dec 2026 End Semester"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Start Date <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                value={examForm.start_date}
                onChange={(e) => setExamForm({ ...examForm, start_date: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                End Date <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                value={examForm.end_date}
                onChange={(e) => setExamForm({ ...examForm, end_date: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.end_date && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.end_date}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
            <select
              value={examForm.status}
              onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0F766E]"
            >
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </form>
      </Modal>

      <ExcelBulkModal
        open={courseBulkOpen}
        onClose={() => setCourseBulkOpen(false)}
        title="Bulk Upload Courses (Excel)"
        subtitle="Preview and validate Course Master records before importing."
        columns={COURSE_EXCEL_COLUMNS}
        onDownloadTemplate={downloadCourseTemplate}
        onPreviewFile={previewCourseExcel}
        onImportFile={importCourseExcel}
        onImportSuccess={(res) => {
          setBanner({
            type: res.rejected_count > 0 ? 'warning' : 'success',
            message: `Course bulk import finished: ${res.imported_count} imported, ${res.rejected_count} rejected.`,
          });
          loadCourses();
          loadAllCourses();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        danger
        loading={deleting}
        title="Confirm Deletion"
        message={deleteConfirm ? `Are you sure you want to delete ${deleteConfirm.label}?` : ''}
        confirmLabel="Delete"
      />

      <ConfirmModal
        open={bulkDeleteCoursesOpen}
        onClose={() => setBulkDeleteCoursesOpen(false)}
        onConfirm={handleBulkDeleteCourses}
        danger
        loading={deleting}
        title="Bulk Delete Courses"
        message={`Delete ${selectedCourseIds.length} selected course record(s)?`}
        confirmLabel={`Delete ${selectedCourseIds.length} Course(s)`}
      />
    </div>
  );
}
