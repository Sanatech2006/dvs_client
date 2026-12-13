import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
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
import { listQuestionTemplates } from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import ExcelBulkModal from '../../components/common/ExcelBulkModal';
import {
  BookOpenIcon,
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
  { key: 'template_name', label: 'Question Template' },
  { key: 'year', label: 'Year (Optional)' },
  { key: 'semester', label: 'Semester (Optional)' },
];

const EMPTY_COURSE_FORM = {
  course_code: '',
  course_title: '',
  department_code: '',
  template: '',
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
  const [templates, setTemplates] = useState([]);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);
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
      const [crsAll, tplAll] = await Promise.all([
        listCourses({ all: 'true' }),
        listQuestionTemplates({ all: 'true' }),
      ]);
      setAllCourses(crsAll?.results || []);
      setTemplates(tplAll?.results || []);
    } catch {
      // Ignore secondary refresh error
    } finally {
      setTemplatesLoaded(true);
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
    const activeTemplates = templates.filter((t) => t.is_active);
    const defaultTemplate = activeTemplates[0] || templates[0];
    setCourseForm({
      ...EMPTY_COURSE_FORM,
      template: defaultTemplate?.id ? String(defaultTemplate.id) : '',
    });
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
      template: c.template ? String(c.template) : '',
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
    if (!courseForm.template) errs.template = 'Question Template is required.';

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
        template: Number(courseForm.template),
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
          className="dvs-btn-secondary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
        >
          <EyeIcon className="h-3.5 w-3.5 text-[#3E38F5]" />
          View
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="dvs-btn-edit inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
      >
        <PencilIcon className="h-3.5 w-3.5" />
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="dvs-btn-delete inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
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
      render: (r) => <span className="font-semibold text-[#12131A]">{r.course_code}</span>,
    },
    { key: 'course_title', label: 'Course Title', sortable: true },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'template_name',
      label: 'Question Template',
      sortable: true,
      sortKey: 'template__template_name',
      render: (r) =>
        r.template_name ? (
          <div>
            <p className="font-medium text-[#12131A]">{r.template_name}</p>
            {r.template_total_marks != null && (
              <p className="text-xs text-[#646A7B]">{r.template_total_marks} Marks</p>
            )}
          </div>
        ) : (
          <StatusBadge label="Not Configured" tone="amber" />
        ),
    },
    { key: 'year', label: 'Year', sortable: true, render: (r) => (r.year != null ? `Year ${r.year}` : '-') },
    { key: 'semester', label: 'Sem', sortable: true, render: (r) => (r.semester != null ? `Sem ${r.semester}` : '-') },
    {
      key: 'packets_count',
      label: 'Packets',
      sortable: true,
      sortKey: 'annotated_packets_count',
      render: (r) => (
        <span className="font-semibold text-[#12131A] tabular-nums">{r.packets_count ?? 0}</span>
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
                {
                  label: 'Question Template',
                  value: r.template_name
                    ? `${r.template_name}${r.template_total_marks != null ? ` (${r.template_total_marks} Marks)` : ''}`
                    : 'Not Configured',
                  fullWidth: true,
                },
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
      render: (r) => <span className="font-semibold text-[#12131A]">{r.examination_name}</span>,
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
            className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap"
          >
            <DownloadIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
            Template
          </button>
          <button
            type="button"
            onClick={() => setCourseBulkOpen(true)}
            className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
          >
            <UploadCloudIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
            Bulk Upload Excel
          </button>
          <button
            type="button"
            onClick={openCreateCourse}
            className="dvs-btn-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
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
        className="dvs-btn-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
      >
        <PlusIcon className="h-4 w-4 shrink-0" />
        Add Examination
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BookOpenIcon}
        title="Course Management"
        subtitle="Manage academic courses and examination sessions."
        actions={renderTabActions()}
      />

      {/* Sub-navigation Tabs */}
      <div className="dvs-card inline-flex flex-wrap gap-1 rounded-full border border-[#EAECEF] bg-white p-1">
        {[
          { key: 'courses', label: 'Courses' },
          { key: 'examinations', label: 'Examinations' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              activeTab === tab.key
                ? 'dvs-btn-primary'
                : 'text-[#5E6472] hover:bg-[#F5F6FB] hover:text-[#12131A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {templatesLoaded && templates.length === 0 && (
        <AlertBanner
          type="info"
          message={
            <>
              Ensure at least one Question Template (
              <Link to="/templates" className="font-semibold text-[#3E38F5] underline hover:text-[#312CD6]">
                Template Management
              </Link>
              ) exists before creating a Course.
            </>
          }
        />
      )}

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
          <div className="dvs-card flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8194]" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => {
                  setCoursesPage(1);
                  setCourseSearch(e.target.value);
                }}
                placeholder="Search by Course Code, Title, or Department..."
                className="dvs-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm"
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
                className="dvs-btn-secondary h-10 shrink-0 rounded-full px-4 text-sm font-medium"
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
                className="dvs-btn-delete inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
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
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="course-form"
              disabled={saving}
              className="dvs-btn-primary rounded-full px-5 py-2 text-sm font-semibold"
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
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Course Code <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="text"
                value={courseForm.course_code}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, course_code: e.target.value.toUpperCase() });
                  setFieldErrors((prev) => ({ ...prev, course_code: '' }));
                }}
                placeholder="e.g. CS301"
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm uppercase"
              />
              {fieldErrors.course_code && (
                <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.course_code}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Department Code <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="text"
                value={courseForm.department_code}
                onChange={(e) => {
                  setCourseForm({ ...courseForm, department_code: e.target.value.toUpperCase() });
                  setFieldErrors((prev) => ({ ...prev, department_code: '' }));
                }}
                placeholder="e.g. CSE"
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm uppercase"
              />
              {fieldErrors.department_code && (
                <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.department_code}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Course Title <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={courseForm.course_title}
              onChange={(e) => {
                setCourseForm({ ...courseForm, course_title: e.target.value });
                setFieldErrors((prev) => ({ ...prev, course_title: '' }));
              }}
              placeholder="e.g. Database Management Systems"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
            {fieldErrors.course_title && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.course_title}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Question Template <span className="text-[#E11D48]">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Question Template..."
              searchPlaceholder="Search template..."
              value={courseForm.template}
              onChange={(val) => {
                setCourseForm({ ...courseForm, template: val });
                setFieldErrors((prev) => ({ ...prev, template: '' }));
              }}
              options={templates.map((t) => ({
                value: String(t.id),
                label: t.template_name,
                sublabel: t.is_active ? 'Active' : 'Inactive',
                badge: `${t.total_marks} Marks`,
              }))}
            />
            {fieldErrors.template && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.template}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Year <span className="font-normal text-[#646A7B]">(Optional)</span>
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
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              />
              {fieldErrors.year && <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.year}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Semester <span className="font-normal text-[#646A7B]">(Optional)</span>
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
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              />
              {fieldErrors.semester && (
                <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.semester}</p>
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
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="exam-form"
              disabled={saving}
              className="dvs-btn-primary rounded-full px-5 py-2 text-sm font-semibold"
            >
              {saving ? 'Saving...' : 'Save Examination'}
            </button>
          </>
        }
      >
        <form id="exam-form" onSubmit={handleSaveExam} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Examination Name <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={examForm.examination_name}
              onChange={(e) => setExamForm({ ...examForm, examination_name: e.target.value })}
              placeholder="e.g. Nov/Dec 2026 End Semester"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Start Date <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="date"
                value={examForm.start_date}
                onChange={(e) => setExamForm({ ...examForm, start_date: e.target.value })}
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                End Date <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="date"
                value={examForm.end_date}
                onChange={(e) => setExamForm({ ...examForm, end_date: e.target.value })}
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              />
              {fieldErrors.end_date && (
                <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.end_date}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">Status</label>
            <select
              value={examForm.status}
              onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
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
