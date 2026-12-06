import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import {
  createPacket,
  createQuestionTemplate,
  deletePacket,
  deleteQuestionTemplate,
  downloadPacketTemplate,
  importPacketExcel,
  listPackets,
  listQuestionTemplates,
  previewPacketExcel,
  updatePacket,
  updateQuestionTemplate,
} from '../../api/valuation';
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
  { key: 'year', label: 'Year' },
  { key: 'semester', label: 'Semester' },
];

const PACKET_EXCEL_COLUMNS = [
  { key: 'packet_number', label: 'Packet Number' },
  { key: 'course_code', label: 'Course Code' },
  { key: 'department_code', label: 'Department' },
  { key: 'template_name', label: 'Template Name' },
  { key: 'number_of_answer_scripts', label: 'Scripts Count' },
  { key: 'examination_name', label: 'Examination' },
];

const EMPTY_COURSE_FORM = {
  course_code: '',
  course_title: '',
  department_code: '',
  year: '1',
  semester: '1',
};

const EMPTY_PACKET_FORM = {
  packet_number: '',
  course: '',
  template: '',
  examination: '',
  number_of_answer_scripts: '25',
};

const EMPTY_TEMPLATE_FORM = {
  template_name: '',
  description: '',
  total_marks: '75',
  is_active: true,
  details: [
    { question_number: 'Q1', category: 'LOT', marks_per_question: '15', is_compulsory: true },
    { question_number: 'Q2', category: 'MOT', marks_per_question: '30', is_compulsory: true },
    { question_number: 'Q3', category: 'HOT', marks_per_question: '30', is_compulsory: true },
  ],
};

const EMPTY_EXAM_FORM = {
  examination_name: '',
  start_date: '',
  end_date: '',
  status: 'ACTIVE',
};

export default function CourseManagementPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'courses';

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

  // Packets state
  const [packets, setPackets] = useState([]);
  const [packetsCount, setPacketsCount] = useState(0);
  const [packetsPage, setPacketsPage] = useState(1);
  const [packetsOrdering, setPacketsOrdering] = useState('');
  const [packetsLoading, setPacketsLoading] = useState(false);
  const [packetSearch, setPacketSearch] = useState('');
  const [packetFormOpen, setPacketFormOpen] = useState(false);
  const [editingPacket, setEditingPacket] = useState(null);
  const [packetForm, setPacketForm] = useState(EMPTY_PACKET_FORM);
  const [packetBulkOpen, setPacketBulkOpen] = useState(false);

  // Templates state
  const [templates, setTemplates] = useState([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState(EMPTY_TEMPLATE_FORM);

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

  const loadAllReferences = useCallback(async () => {
    try {
      const [crsAll, tplAll, exmAll] = await Promise.all([
        listCourses({ all: 'true' }),
        listQuestionTemplates({ all: 'true' }),
        listExaminations({ all: 'true' }),
      ]);
      setAllCourses(crsAll?.results || []);
      setTemplates(tplAll?.results || []);
      setExams(exmAll?.results || []);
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

  const loadPackets = useCallback(async () => {
    setPacketsLoading(true);
    try {
      const data = await listPackets({
        page: packetsPage,
        ordering: packetsOrdering || undefined,
        search: packetSearch.trim() || undefined,
      });
      setPackets(data?.results || []);
      setPacketsCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load packets.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setPacketsLoading(false);
    }
  }, [packetsPage, packetsOrdering, packetSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    try {
      const data = await listQuestionTemplates({ all: 'true' });
      setTemplates(data?.results || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load question templates.'));
    } finally {
      setTemplatesLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
    loadAllReferences();
  }, [loadAllReferences]);

  useEffect(() => {
    if (activeTab === 'courses') loadCourses();
    if (activeTab === 'packets') loadPackets();
    if (activeTab === 'templates') loadTemplates();
    if (activeTab === 'examinations') loadExams();
  }, [activeTab, loadCourses, loadPackets, loadTemplates, loadExams]);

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
      year: String(c.year),
      semester: String(c.semester),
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
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        ...courseForm,
        year: Number(courseForm.year),
        semester: Number(courseForm.semester),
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
      await Promise.all([loadCourses(), loadAllReferences()]);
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
      await Promise.all([loadCourses(), loadAllReferences()]);
    } catch (err) {
      const msg = extractApiError(err, 'Bulk course delete failed.');
      toast.error(msg);
      setBanner({ type: 'error', message: msg });
      setBulkDeleteCoursesOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  // Packet CRUD handlers
  const openCreatePacket = () => {
    setEditingPacket(null);
    setPacketForm({
      ...EMPTY_PACKET_FORM,
      course: allCourses[0]?.id ? String(allCourses[0].id) : '',
      template: templates[0]?.id ? String(templates[0].id) : '',
    });
    setFieldErrors({});
    setModalError('');
    setPacketFormOpen(true);
  };

  const openEditPacket = (p) => {
    setEditingPacket(p);
    setPacketForm({
      packet_number: p.packet_number,
      course: String(p.course),
      template: String(p.template),
      examination: p.examination ? String(p.examination) : '',
      number_of_answer_scripts: String(p.number_of_answer_scripts),
    });
    setFieldErrors({});
    setModalError('');
    setPacketFormOpen(true);
  };

  const handleSavePacket = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!packetForm.packet_number.trim()) errs.packet_number = 'Packet Number is required.';
    if (!packetForm.course) errs.course = 'Course is required.';
    if (!packetForm.template) errs.template = 'Question Template is required.';
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        packet_number: packetForm.packet_number.trim(),
        course: Number(packetForm.course),
        template: Number(packetForm.template),
        examination: packetForm.examination ? Number(packetForm.examination) : null,
        number_of_answer_scripts: Number(packetForm.number_of_answer_scripts),
      };
      if (editingPacket) {
        await updatePacket(editingPacket.id, payload);
        toast.success(`Packet '${payload.packet_number}' updated.`);
        setBanner({ type: 'success', message: `Packet '${payload.packet_number}' updated.` });
      } else {
        await createPacket(payload);
        toast.success(`Packet '${payload.packet_number}' created.`);
        setBanner({ type: 'success', message: `Packet '${payload.packet_number}' created.` });
      }
      setPacketFormOpen(false);
      await loadPackets();
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save packet.');
      if (Object.keys(mapped).length === 0) setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // Template CRUD handlers
  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm(EMPTY_TEMPLATE_FORM);
    setFieldErrors({});
    setModalError('');
    setTemplateFormOpen(true);
  };

  const openEditTemplate = (t) => {
    setEditingTemplate(t);
    setTemplateForm({
      template_name: t.template_name,
      description: t.description || '',
      total_marks: String(t.total_marks),
      is_active: t.is_active,
      details: (t.details || []).map((d) => ({
        question_number: d.question_number,
        category: d.category,
        marks_per_question: String(d.marks_per_question),
        is_compulsory: d.is_compulsory,
      })),
    });
    setFieldErrors({});
    setModalError('');
    setTemplateFormOpen(true);
  };

  const addQuestionRow = () => {
    setTemplateForm((prev) => ({
      ...prev,
      details: [
        ...prev.details,
        {
          question_number: `Q${prev.details.length + 1}`,
          category: 'LOT',
          marks_per_question: '10',
          is_compulsory: true,
        },
      ],
    }));
  };

  const updateQuestionRow = (idx, key, val) => {
    setTemplateForm((prev) => {
      const next = [...prev.details];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, details: next };
    });
  };

  const removeQuestionRow = (idx) => {
    setTemplateForm((prev) => ({
      ...prev,
      details: prev.details.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        template_name: templateForm.template_name.trim(),
        description: templateForm.description.trim(),
        total_marks: Number(templateForm.total_marks),
        is_active: templateForm.is_active,
        details: templateForm.details.map((d, idx) => ({
          question_number: d.question_number.trim(),
          category: d.category,
          marks_per_question: Number(d.marks_per_question),
          display_order: idx + 1,
          is_compulsory: Boolean(d.is_compulsory),
        })),
      };
      if (editingTemplate) {
        await updateQuestionTemplate(editingTemplate.id, payload);
        toast.success(`Question Template '${payload.template_name}' updated.`);
      } else {
        await createQuestionTemplate(payload);
        toast.success(`Question Template '${payload.template_name}' created.`);
      }
      setTemplateFormOpen(false);
      await loadTemplates();
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save question template.');
      if (Object.keys(mapped).length === 0) setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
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
        await Promise.all([loadCourses(), loadAllReferences()]);
      } else if (deleteConfirm.type === 'packet') {
        await deletePacket(deleteConfirm.item.id);
        await loadPackets();
      } else if (deleteConfirm.type === 'template') {
        await deleteQuestionTemplate(deleteConfirm.item.id);
        await loadTemplates();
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
    { key: 'year', label: 'Year', sortable: true, render: (r) => `Year ${r.year}` },
    { key: 'semester', label: 'Sem', sortable: true, render: (r) => `Sem ${r.semester}` },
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
                { label: 'Year', value: `Year ${r.year}` },
                { label: 'Semester', value: `Semester ${r.semester}` },
                { label: 'Linked Packets', value: String(r.packets_count ?? 0) },
              ],
            }),
          () => openEditCourse(r),
          () => setDeleteConfirm({ type: 'course', item: r, label: `Course '${r.course_code}'` })
        ),
    },
  ];

  const packetColumns = [
    {
      key: 'packet_number',
      label: 'Packet Number',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#0F766E]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      sortable: true,
      sortKey: 'course__course_code',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.course_code}</p>
          <p className="text-xs text-slate-500">{r.course_title}</p>
        </div>
      ),
    },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      sortKey: 'course__department_code',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    { key: 'template_name', label: 'Question Template' },
    {
      key: 'number_of_answer_scripts',
      label: 'Scripts / Students',
      sortable: true,
      render: (r) => (
        <span className="text-xs text-slate-700 tabular-nums">
          <strong>{r.uploaded_count}</strong> / {r.number_of_answer_scripts} uploaded •{' '}
          {r.registered_students_count} students
        </span>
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
              title: r.packet_number,
              subtitle: 'Packet Master Overview',
              fields: [
                { label: 'Packet Number', value: r.packet_number },
                { label: 'Department', value: r.department_code },
                { label: 'Course', value: `${r.course_code} — ${r.course_title}`, fullWidth: true },
                { label: 'Question Template', value: r.template_name },
                { label: 'Examination', value: r.examination_name || 'Not Linked' },
                { label: 'Expected Scripts', value: String(r.number_of_answer_scripts) },
                { label: 'Uploaded / Assigned', value: `${r.uploaded_count} uploaded / ${r.assigned_count} assigned` },
              ],
            }),
          () => openEditPacket(r),
          () => setDeleteConfirm({ type: 'packet', item: r, label: `Packet '${r.packet_number}'` })
        ),
    },
  ];

  const templateColumns = [
    {
      key: 'template_name',
      label: 'Template Name',
      render: (r) => <span className="font-semibold text-slate-900">{r.template_name}</span>,
    },
    {
      key: 'total_marks',
      label: 'Total Marks',
      render: (r) => <span className="font-semibold text-slate-800 tabular-nums">{r.total_marks}</span>,
    },
    {
      key: 'details',
      label: 'Questions',
      render: (r) => <span>{r.details?.length || 0} question slot(s)</span>,
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => (
        <StatusBadge label={r.is_active ? 'Active' : 'Inactive'} tone={r.is_active ? 'emerald' : 'slate'} />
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
              title: r.template_name,
              subtitle: `Total Marks: ${r.total_marks}`,
              fields: [
                { label: 'Template Name', value: r.template_name },
                { label: 'Status', value: r.is_active ? 'Active' : 'Inactive' },
                { label: 'Description', value: r.description || '—', fullWidth: true },
                {
                  label: 'Question Pattern',
                  value: (r.details || [])
                    .map((d) => `${d.question_number} (${d.category}: ${d.marks_per_question})`)
                    .join(', '),
                  fullWidth: true,
                },
              ],
            }),
          () => openEditTemplate(r),
          () => setDeleteConfirm({ type: 'template', item: r, label: `Template '${r.template_name}'` })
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
    if (activeTab === 'packets') {
      return (
        <>
          <button
            type="button"
            onClick={downloadPacketTemplate}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50"
          >
            <DownloadIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
            Template
          </button>
          <button
            type="button"
            onClick={() => setPacketBulkOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-teal-50/70 px-3.5 text-sm font-semibold whitespace-nowrap text-[#0F766E] hover:bg-teal-100"
          >
            <UploadCloudIcon className="h-4 w-4 shrink-0" />
            Bulk Upload Packets
          </button>
          <button
            type="button"
            onClick={openCreatePacket}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-slate-800"
          >
            <PlusIcon className="h-4 w-4 shrink-0" />
            Add Packet
          </button>
        </>
      );
    }
    if (activeTab === 'templates') {
      return (
        <button
          type="button"
          onClick={openCreateTemplate}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-slate-800"
        >
          <PlusIcon className="h-4 w-4 shrink-0" />
          Add Question Template
        </button>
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
        subtitle="Manage courses, answer script packets, question marking templates, and examination sessions."
        actions={renderTabActions()}
      />

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E5EAE8] bg-white p-1.5 shadow-xs">
        {[
          { key: 'courses', label: 'Courses' },
          { key: 'packets', label: 'Packets' },
          { key: 'templates', label: 'Question Templates' },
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

      {/* TAB 2: PACKETS */}
      {activeTab === 'packets' && (
        <>
          {(allCourses.length === 0 || templates.length === 0) && (
            <AlertBanner
              type="info"
              message="Ensure at least one Course and one Question Template exist before creating a Packet."
            />
          )}

          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={packetSearch}
                onChange={(e) => {
                  setPacketsPage(1);
                  setPacketSearch(e.target.value);
                }}
                placeholder="Search by Packet Number or Course..."
                className="h-10 w-full rounded-xl border border-slate-300 pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <DataTable
            columns={packetColumns}
            rows={packets}
            loading={packetsLoading}
            page={packetsPage}
            totalCount={packetsCount}
            onPageChange={setPacketsPage}
            ordering={packetsOrdering}
            onSortChange={(next) => {
              setPacketsPage(1);
              setPacketsOrdering(next);
            }}
            emptyTitle="No packets configured"
            emptyDescription="Create packets linking a Course, Question Template, and script count before adding students or uploading scripts."
          />
        </>
      )}

      {/* TAB 3: QUESTION TEMPLATES */}
      {activeTab === 'templates' && (
        <DataTable
          columns={templateColumns}
          rows={templates}
          loading={templatesLoading}
          emptyTitle="No question templates yet"
          emptyDescription="Define a marking pattern (LOT / MOT / HOT question distribution) for packets."
        />
      )}

      {/* TAB 4: EXAMINATIONS */}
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
                Year <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="6"
                value={courseForm.year}
                onChange={(e) => setCourseForm({ ...courseForm, year: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.year && <p className="mt-1 text-xs text-rose-600">{fieldErrors.year}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Semester <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="12"
                value={courseForm.semester}
                onChange={(e) => setCourseForm({ ...courseForm, semester: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.semester && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.semester}</p>
              )}
            </div>
          </div>
        </form>
      </Modal>

      {/* Packet Add/Edit Modal */}
      <Modal
        open={packetFormOpen}
        onClose={saving ? undefined : () => setPacketFormOpen(false)}
        title={editingPacket ? `Edit Packet (${editingPacket.packet_number})` : 'Create Packet'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPacketFormOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="packet-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingPacket ? 'Save Changes' : 'Create Packet'}
            </button>
          </>
        }
      >
        <form id="packet-form" onSubmit={handleSavePacket} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Packet Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={packetForm.packet_number}
              onChange={(e) => {
                setPacketForm({ ...packetForm, packet_number: e.target.value });
                setFieldErrors((prev) => ({ ...prev, packet_number: '' }));
              }}
              placeholder="e.g. PKT-CS301-01"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.packet_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.packet_number}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Course <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Course..."
              searchPlaceholder="Search course code or title..."
              value={packetForm.course}
              onChange={(val) => {
                setPacketForm({ ...packetForm, course: val });
                setFieldErrors((prev) => ({ ...prev, course: '' }));
              }}
              options={allCourses.map((c) => ({
                value: String(c.id),
                label: `${c.course_code} — ${c.course_title}`,
                sublabel: `Year ${c.year} • Sem ${c.semester}`,
                badge: c.department_code,
              }))}
            />
            {fieldErrors.course && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.course}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Question Template <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Question Template..."
              searchPlaceholder="Search template..."
              value={packetForm.template}
              onChange={(val) => {
                setPacketForm({ ...packetForm, template: val });
                setFieldErrors((prev) => ({ ...prev, template: '' }));
              }}
              options={templates.map((t) => ({
                value: String(t.id),
                label: t.template_name,
                badge: `${t.total_marks} Marks`,
              }))}
            />
            {fieldErrors.template && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.template}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Number of Answer Scripts <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={packetForm.number_of_answer_scripts}
                onChange={(e) =>
                  setPacketForm({ ...packetForm, number_of_answer_scripts: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.number_of_answer_scripts && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.number_of_answer_scripts}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Examination (Optional)
              </label>
              <select
                value={packetForm.examination}
                onChange={(e) => setPacketForm({ ...packetForm, examination: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0F766E]"
              >
                <option value="">None</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.examination_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Question Template Modal */}
      <Modal
        open={templateFormOpen}
        onClose={saving ? undefined : () => setTemplateFormOpen(false)}
        title={editingTemplate ? 'Edit Question Template' : 'Create Question Template'}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTemplateFormOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="template-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </>
        }
      >
        <form id="template-form" onSubmit={handleSaveTemplate} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Template Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={templateForm.template_name}
                onChange={(e) =>
                  setTemplateForm({ ...templateForm, template_name: e.target.value })
                }
                placeholder="e.g. UG 75 Marks Pattern"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.template_name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.template_name}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Total Marks <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={templateForm.total_marks}
                onChange={(e) => setTemplateForm({ ...templateForm, total_marks: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
            <input
              type="text"
              value={templateForm.description}
              onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
              placeholder="Optional description"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 uppercase">
                Question Pattern Rows
              </label>
              <button
                type="button"
                onClick={addQuestionRow}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0F766E] px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Add Question
              </button>
            </div>
            {fieldErrors.details && (
              <p className="text-xs text-rose-600">{fieldErrors.details}</p>
            )}

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              {templateForm.details.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    value={row.question_number}
                    onChange={(e) => updateQuestionRow(idx, 'question_number', e.target.value)}
                    placeholder="Q1"
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs outline-none"
                  />
                  <select
                    value={row.category}
                    onChange={(e) => updateQuestionRow(idx, 'category', e.target.value)}
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none"
                  >
                    <option value="LOT">LOT</option>
                    <option value="MOT">MOT</option>
                    <option value="HOT">HOT</option>
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={row.marks_per_question}
                    onChange={(e) => updateQuestionRow(idx, 'marks_per_question', e.target.value)}
                    placeholder="Marks"
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs outline-none"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={row.is_compulsory}
                      onChange={(e) => updateQuestionRow(idx, 'is_compulsory', e.target.checked)}
                    />
                    Req
                  </label>
                  <button
                    type="button"
                    onClick={() => removeQuestionRow(idx)}
                    disabled={templateForm.details.length <= 1}
                    className="col-span-1 text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-30"
                  >
                    ✕
                  </button>
                </div>
              ))}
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
          loadAllReferences();
        }}
      />

      <ExcelBulkModal
        open={packetBulkOpen}
        onClose={() => setPacketBulkOpen(false)}
        title="Bulk Upload Packets (Excel)"
        subtitle="Import Packet Master records referencing existing Courses and Question Templates."
        columns={PACKET_EXCEL_COLUMNS}
        onDownloadTemplate={downloadPacketTemplate}
        onPreviewFile={previewPacketExcel}
        onImportFile={importPacketExcel}
        onImportSuccess={(res) => {
          setBanner({
            type: res.rejected_count > 0 ? 'warning' : 'success',
            message: `Packet bulk import finished: ${res.imported_count} imported, ${res.rejected_count} rejected.`,
          });
          loadPackets();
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
