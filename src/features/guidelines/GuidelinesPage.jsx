
const guidelines = [
  {
    title: 'Configure Question Paper (QP) Templates',
    description: (
      <>
        Configure Question Paper (QP) templates in the <strong>Template Management</strong> section.
        Template names may be assigned as T1, T2, T3, and so on.
        <p className="mt-2 text-sm text-[#646A7B]">
          This configuration is required only once, unless a new QP Template needs to be added.
        </p>
      </>
    ),
  },
  {
    title: 'Upload Course Details',
    description: 'Upload course details using the provided Excel template.',
    fields: ['Course Code', 'Course Title', 'Programme Code', 'QP Template'],
  },
  {
    title: 'Upload Packet Details',
    description: 'Upload packet details using the provided Excel template.',
    fields: [
      'Packet Number',
      'Course Code',
      'Programme Code',
      'Total Number of Scripts in the Packet',
    ],
    optional: 'Examination Name (e.g., ESE November 2026)',
  },
  {
    title: 'Upload Staff Details',
    description: 'Upload staff details using the provided Excel template.',
    fields: [
      'Staff ID',
      'Staff Name',
      'Programme Code',
      'Password (for accessing the Digital Valuation System)',
    ],
  },
  {
    title: 'Upload Student Details',
    description:
      'Upload details for all students whose answer scripts are to be evaluated using the provided Excel template.',
    fields: ['Register Number', 'Course Code', 'Packet Number'],
  },
];

export default function GuidelinesPage() {
  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div>
        <h1 className="text-2xl font-bold text-[#12131A]">
          Guidelines for Digital Valuation System
        </h1>
        <p className="mt-1 text-sm text-[#646A7B]">
          Follow the instructions below for system configuration and data uploads.
        </p>
      </div>

      {/* Guidelines List */}
      <div className="space-y-4">
        {guidelines.map((item, index) => (
          <div
            key={item.title}
            className="rounded-2xl border border-[#EAECEF] bg-white p-5 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-sm font-bold text-[#3E38F5]">
                {index + 1}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold text-[#12131A]">
                  {item.title}
                </h2>

                <div className="mt-2 text-sm leading-6 text-[#5E6472]">
                  {item.description}
                </div>

                {item.fields && (
                  <div className="mt-3">
                    <p className="mb-2 text-sm font-semibold text-[#343849]">
                      Required details:
                    </p>

                    <ul className="grid gap-2 sm:grid-cols-2">
                      {item.fields.map((field) => (
                        <li
                          key={field}
                          className="flex items-start gap-2 text-sm text-[#5E6472]"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7770E8]" />
                          {field}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.optional && (
                  <p className="mt-3 text-sm text-[#646A7B]">
                    <strong>Optional:</strong> {item.optional}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Important Note */}
      <div className="rounded-2xl border border-[#DCE3FF] bg-[#F5F6FF] p-5">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#3E38F5]">
            Important Note
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-[#5E6472]">
          Please ensure that all details are entered correctly in the
          respective Excel templates before uploading them to the Digital
          Valuation System.
        </p>
      </div>
    </div>
  );
}
