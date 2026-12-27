/* ==========================================================================
   Iskolar ng Calumpit — Admin Web Data Store, RBAC & Helpers
   ========================================================================== */
(function (global) {
  'use strict';

  const ADMIN_DB_KEY = 'iskolar_calumpit_admin_v1';
  const MOBILE_DB_KEY = 'iskolar_calumpit_db_v1';
  const ADMIN_DB_VERSION = 2;

  const BARANGAYS = [
    'Balite', 'Balungao', 'Buguion', 'Bulusan', 'Calizon', 'Calumpang', 'Caniogan',
    'Corazon', 'Frances', 'Gatbuca', 'Gugo', 'Iba Este', 'Iba Oeste', 'Longos',
    'Meysulao', 'Meyto', 'Palimbang', 'Panducot', 'Pio Cruzcosa', 'Poblacion', 'Pungo',
    'San Jose', 'San Marcos', 'San Miguel', 'Santa Lucia', 'Santo Niño', 'Sapang Bayan',
    'Sergio Bayan', 'Sucol'
  ];

  const DOC_TYPES = [
    { id: 'psa_birth', name: 'PSA Birth Certificate' },
    { id: 'enrollment', name: 'Certificate of Enrollment' },
    { id: 'grades', name: 'Report Card or Transcript' },
    { id: 'income', name: 'Proof of Income' },
    { id: 'id_photo', name: '2×2 ID Photo' },
    { id: 'good_moral', name: 'Certificate of Good Moral Character' }
  ];

  const APP_STATUSES = {
    submitted: { label: 'Submitted', pill: 'pill--blue' },
    under_review: { label: 'Under Review', pill: 'pill--gold' },
    returned: { label: 'Returned for Correction', pill: 'pill--amber' },
    approved: { label: 'Approved', pill: 'pill--green' },
    rejected: { label: 'Rejected', pill: 'pill--red' }
  };

  const ROLES = {
    super_admin: {
      id: 'super_admin',
      label: 'Super Administrator',
      desc: 'Full system access including staff role management and all scholarship operations.',
      permissions: [
        'dashboard_view', 'applications_view', 'applications_review', 'applications_decide',
        'scholars_view', 'scholars_manage', 'programs_manage', 'periods_manage',
        'assistance_view', 'assistance_manage', 'assistance_record',
        'notifications_manage', 'reports_view', 'staff_view', 'staff_manage', 'staff_manage_super',
        'logs_view'
      ]
    },
    admin: {
      id: 'admin',
      label: 'Administrator',
      desc: 'Manages applications, scholars, programs, financial assistance, notifications, reports, and ordinary staff.',
      permissions: [
        'dashboard_view', 'applications_view', 'applications_review', 'applications_decide',
        'scholars_view', 'scholars_manage', 'programs_manage', 'periods_manage',
        'assistance_view', 'assistance_manage', 'assistance_record',
        'notifications_manage', 'reports_view', 'staff_view', 'staff_manage', 'logs_view'
      ]
    },
    reviewer: {
      id: 'reviewer',
      label: 'Application Reviewer',
      desc: 'Reviews submitted applications, inspects uploaded documents, and returns or recommends decisions.',
      permissions: [
        'dashboard_view', 'applications_view', 'applications_review', 'scholars_view'
      ]
    },
    distribution: {
      id: 'distribution',
      label: 'Distribution Staff',
      desc: 'Verifies scholar eligibility, records financial assistance claiming transactions, and views distribution reports.',
      permissions: [
        'dashboard_view', 'scholars_view', 'assistance_view', 'assistance_record', 'reports_view'
      ]
    }
  };

  function hasPerm(staff, perm) {
    if (!staff) return false;
    const role = ROLES[staff.role];
    if (!role) return false;
    if (staff.role === 'super_admin') return true;
    const custom = Array.isArray(staff.customPerms) ? staff.customPerms : null;
    if (custom) return custom.indexOf(perm) !== -1;
    return role.permissions.indexOf(perm) !== -1;
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtPeso(n) {
    const num = Number(n || 0);
    return '₱' + num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function fmtDate(val) {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  function fmtDateTime(val) {
    if (!val) return '—';
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return fmtDate(d) + ', ' + h + ':' + m + ' ' + ap;
  }

  function isoNow() {
    const d = new Date();
    const p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
      'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'IS';
    return (parts[0][0] + (parts[parts.length - 1][0] || '')).toUpperCase();
  }

  function seedDB() {
    const staff = [
      {
        id: 'stf_01', name: 'Elena M. Villanueva', username: 'superadmin', email: 'elena.villanueva@calumpit.gov.ph',
        contact: '0917 810 2201', role: 'super_admin', status: 'Active', password: 'password123',
        createdAt: '2025-06-01T08:00:00', lastLogin: '2026-12-27T08:15:00'
      },
      {
        id: 'stf_02', name: 'Roberto S. Cruz', username: 'admin.cruz', email: 'roberto.cruz@calumpit.gov.ph',
        contact: '0918 422 1190', role: 'admin', status: 'Active', password: 'password123',
        createdAt: '2025-06-15T09:00:00', lastLogin: '2026-12-27T09:02:00'
      },
      {
        id: 'stf_03', name: 'Clarissa R. Santos', username: 'reviewer.santos', email: 'clarissa.santos@calumpit.gov.ph',
        contact: '0919 305 4412', role: 'reviewer', status: 'Active', password: 'password123',
        createdAt: '2025-07-01T08:30:00', lastLogin: '2026-12-26T16:40:00'
      },
      {
        id: 'stf_04', name: 'Mark Anthony P. Reyes', username: 'dist.reyes', email: 'mark.reyes@calumpit.gov.ph',
        contact: '0920 778 9034', role: 'distribution', status: 'Active', password: 'password123',
        createdAt: '2025-08-10T08:30:00', lastLogin: '2026-12-26T14:10:00'
      }
    ];

    const programs = [
      {
        id: 'prog_iskolar',
        name: 'Iskolar Calumpit Educational Assistance Program',
        code: 'ICEAP',
        description: 'Flagship municipal educational assistance for deserving college and senior high school students residing in Calumpit, Bulacan.',
        level: 'College & Senior High School',
        amountPerSem: 5000,
        eligibility: 'Bonafide resident of Calumpit, Bulacan; minimum general average of 85%; household monthly income within municipal threshold.',
        requiredDocs: ['psa_birth', 'enrollment', 'grades', 'income', 'id_photo', 'good_moral'],
        status: 'Active'
      },
      {
        id: 'prog_shs',
        name: 'Calumpit Senior High Academic Grant',
        code: 'CSHAG',
        description: 'Targeted support for Grade 11 and Grade 12 students enrolled in public and private senior high schools.',
        level: 'Senior High School',
        amountPerSem: 3000,
        eligibility: 'Calumpit resident; enrolled in Grade 11 or 12; minimum general average of 83%.',
        requiredDocs: ['psa_birth', 'enrollment', 'grades', 'income', 'id_photo'],
        status: 'Active'
      },
      {
        id: 'prog_techvoc',
        name: 'Calumpit Tech-Voc & Skills Scholarship',
        code: 'CTVSS',
        description: 'Assistance for Calumpit youth pursuing TESDA-accredited technical and vocational courses.',
        level: 'Tech-Voc',
        amountPerSem: 3500,
        eligibility: 'Calumpit resident aged 17–30; enrolled in an accredited tech-voc program.',
        requiredDocs: ['psa_birth', 'enrollment', 'income', 'id_photo', 'good_moral'],
        status: 'Inactive'
      }
    ];

    const periods = [
      {
        id: 'per_2026_2',
        name: 'A.Y. 2026–2027 · 2nd Semester Applications',
        ay: '2026–2027',
        semester: '2nd Semester',
        programId: 'prog_iskolar',
        openDate: '2026-12-01',
        closeDate: '2027-01-15',
        isOpen: true,
        slots: 250
      },
      {
        id: 'per_2026_shs',
        name: 'A.Y. 2026–2027 · Senior High Grant Cycle',
        ay: '2026–2027',
        semester: '2nd Semester',
        programId: 'prog_shs',
        openDate: '2026-12-05',
        closeDate: '2027-01-20',
        isOpen: true,
        slots: 120
      },
      {
        id: 'per_2026_1',
        name: 'A.Y. 2026–2027 · 1st Semester Applications',
        ay: '2026–2027',
        semester: '1st Semester',
        programId: 'prog_iskolar',
        openDate: '2026-06-15',
        closeDate: '2026-07-31',
        isOpen: false,
        slots: 250
      }
    ];

    const applications = [
      {
        id: 'CMP-APP-2026-0412',
        mobileAccountId: 'acc_andrea',
        ay: '2026–2027',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        status: 'under_review',
        submittedAt: '2026-12-08T09:14:00',
        updatedAt: '2026-12-19T10:30:00',
        decidedAt: null,
        remarks: 'Documents verified. Endorsed to scholarship committee.',
        personal: {
          fullName: 'Andrea Mae C. Dizon', birthdate: '2007-07-22', sex: 'Female', civilStatus: 'Single',
          mobile: '0918 555 0173', email: 'andrea.dizon@example.ph',
          address: '12 Rizal Street, Brgy. Poblacion, Calumpit, Bulacan', barangay: 'Poblacion',
          emergency: 'Lourdes C. Dizon (Mother) · 0918 555 0174'
        },
        family: {
          father: 'Eduardo M. Dizon', mother: 'Lourdes C. Dizon', guardian: '',
          monthlyIncome: '₱10,001 – ₱20,000', dependents: 3
        },
        education: {
          school: 'Bulacan State University', schoolType: 'Public / State', level: 'College',
          course: 'BS Accountancy', yearLevel: '1st Year', average: 90.5, units: 21,
          schoolAddress: 'City of Malolos, Bulacan'
        },
        docs: {
          psa_birth: { fileName: 'dizon_psa_birth.pdf', uploadedAt: '2026-12-07T15:10:00' },
          enrollment: { fileName: 'dizon_certificate_of_enrollment.pdf', uploadedAt: '2026-12-07T15:12:00' },
          grades: { fileName: 'dizon_report_card.pdf', uploadedAt: '2026-12-07T15:14:00' },
          income: { fileName: 'dizon_certificate_of_indigency.pdf', uploadedAt: '2026-12-07T15:16:00' },
          id_photo: { fileName: 'dizon_2x2_photo.jpg', uploadedAt: '2026-12-07T15:18:00' },
          good_moral: { fileName: 'dizon_good_moral.pdf', uploadedAt: '2026-12-07T15:20:00' }
        }
      },
      {
        id: 'CMP-APP-2026-0437',
        mobileAccountId: 'acc_miguel',
        ay: '2026–2027',
        programId: 'prog_shs',
        programName: 'Calumpit Senior High Academic Grant',
        status: 'returned',
        submittedAt: '2026-12-09T16:10:00',
        updatedAt: '2026-12-18T11:15:00',
        decidedAt: null,
        remarks: 'Please upload a clear copy of your Proof of Income (Certificate of Indigency or ITR) on or before 8 January 2027.',
        personal: {
          fullName: 'Miguel Angelo T. Ramos', birthdate: '2008-11-04', sex: 'Male', civilStatus: 'Single',
          mobile: '0919 555 0198', email: 'miguel.ramos@example.ph',
          address: '45 Mabini Street, Brgy. Iba Este, Calumpit, Bulacan', barangay: 'Iba Este',
          emergency: 'Teresita T. Ramos (Mother) · 0919 555 0199'
        },
        family: {
          father: 'Danilo P. Ramos', mother: 'Teresita T. Ramos', guardian: '',
          monthlyIncome: 'Below ₱10,000', dependents: 4
        },
        education: {
          school: 'Calumpit National High School', schoolType: 'Public / State', level: 'Senior High School',
          course: 'STEM', yearLevel: 'Grade 12', average: 89.2, units: null,
          schoolAddress: 'Calumpit, Bulacan'
        },
        docs: {
          psa_birth: { fileName: 'ramos_psa_birth.pdf', uploadedAt: '2026-12-09T15:55:00' },
          enrollment: { fileName: 'ramos_enrollment.pdf', uploadedAt: '2026-12-09T15:56:00' },
          grades: { fileName: 'ramos_grades.pdf', uploadedAt: '2026-12-09T15:57:00' },
          id_photo: { fileName: 'ramos_photo.jpg', uploadedAt: '2026-12-09T15:58:00' },
          good_moral: { fileName: 'ramos_good_moral.pdf', uploadedAt: '2026-12-09T15:59:00' }
        }
      },
      {
        id: 'CMP-APP-2026-0451',
        ay: '2026–2027',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        status: 'submitted',
        submittedAt: '2026-12-24T14:22:00',
        updatedAt: '2026-12-24T14:22:00',
        decidedAt: null,
        remarks: '',
        personal: {
          fullName: 'Jericho V. Bautista', birthdate: '2006-03-15', sex: 'Male', civilStatus: 'Single',
          mobile: '0917 555 0244', email: 'jericho.bautista@example.ph',
          address: 'Purok 2, Brgy. San Jose, Calumpit, Bulacan', barangay: 'San Jose',
          emergency: 'Marites V. Bautista (Mother) · 0917 555 0245'
        },
        family: {
          father: 'Arturo B. Bautista', mother: 'Marites V. Bautista', guardian: '',
          monthlyIncome: '₱10,001 – ₱20,000', dependents: 2
        },
        education: {
          school: 'Bulacan State University', schoolType: 'Public / State', level: 'College',
          course: 'BS Information Technology', yearLevel: '2nd Year', average: 91.0, units: 22,
          schoolAddress: 'City of Malolos, Bulacan'
        },
        docs: {
          psa_birth: { fileName: 'bautista_psa.pdf', uploadedAt: '2026-12-24T14:10:00' },
          enrollment: { fileName: 'bautista_coe.pdf', uploadedAt: '2026-12-24T14:12:00' },
          grades: { fileName: 'bautista_grades.pdf', uploadedAt: '2026-12-24T14:14:00' },
          income: { fileName: 'bautista_indigency.pdf', uploadedAt: '2026-12-24T14:15:00' },
          id_photo: { fileName: 'bautista_2x2.jpg', uploadedAt: '2026-12-24T14:18:00' },
          good_moral: { fileName: 'bautista_good_moral.pdf', uploadedAt: '2026-12-24T14:20:00' }
        }
      },
      {
        id: 'CMP-APP-2026-0460',
        ay: '2026–2027',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        status: 'submitted',
        submittedAt: '2026-12-26T10:05:00',
        updatedAt: '2026-12-26T10:05:00',
        decidedAt: null,
        remarks: '',
        personal: {
          fullName: 'Katrina Joy M. Pangilinan', birthdate: '2005-09-10', sex: 'Female', civilStatus: 'Single',
          mobile: '0921 555 0311', email: 'katrina.pangilinan@example.ph',
          address: '88 Bonifacio St., Brgy. Caniogan, Calumpit, Bulacan', barangay: 'Caniogan',
          emergency: 'Renato P. Pangilinan (Father) · 0921 555 0312'
        },
        family: {
          father: 'Renato P. Pangilinan', mother: 'Alma M. Pangilinan', guardian: '',
          monthlyIncome: 'Below ₱10,000', dependents: 5
        },
        education: {
          school: 'La Consolacion University Philippines', schoolType: 'Private', level: 'College',
          course: 'BS Nursing', yearLevel: '3rd Year', average: 93.4, units: 24,
          schoolAddress: 'City of Malolos, Bulacan'
        },
        docs: {
          psa_birth: { fileName: 'pangilinan_psa.pdf', uploadedAt: '2026-12-26T09:50:00' },
          enrollment: { fileName: 'pangilinan_coe.pdf', uploadedAt: '2026-12-26T09:52:00' },
          grades: { fileName: 'pangilinan_tor.pdf', uploadedAt: '2026-12-26T09:55:00' },
          income: { fileName: 'pangilinan_indigency.pdf', uploadedAt: '2026-12-26T09:58:00' },
          id_photo: { fileName: 'pangilinan_photo.png', uploadedAt: '2026-12-26T10:00:00' },
          good_moral: { fileName: 'pangilinan_moral.pdf', uploadedAt: '2026-12-26T10:02:00' }
        }
      },
      {
        id: 'CMP-APP-2026-0389',
        ay: '2026–2027',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        status: 'rejected',
        submittedAt: '2026-11-28T13:40:00',
        updatedAt: '2026-12-10T15:00:00',
        decidedAt: '2026-12-10T15:00:00',
        remarks: 'Household monthly income exceeds the municipal educational assistance threshold for this cycle.',
        personal: {
          fullName: 'Rafael Luis G. Mendoza', birthdate: '2006-05-18', sex: 'Male', civilStatus: 'Single',
          mobile: '0917 555 0882', email: 'rafael.mendoza@example.ph',
          address: '19 Maharlika Hwy, Brgy. Gatbuca, Calumpit, Bulacan', barangay: 'Gatbuca',
          emergency: 'Grace G. Mendoza (Mother) · 0917 555 0883'
        },
        family: {
          father: 'Victorino M. Mendoza', mother: 'Grace G. Mendoza', guardian: '',
          monthlyIncome: 'Above ₱50,000', dependents: 1
        },
        education: {
          school: 'University of Santo Tomas', schoolType: 'Private', level: 'College',
          course: 'BS Architecture', yearLevel: '1st Year', average: 88.5, units: 22,
          schoolAddress: 'España, Manila'
        },
        docs: {
          psa_birth: { fileName: 'mendoza_psa.pdf', uploadedAt: '2026-11-28T13:20:00' },
          enrollment: { fileName: 'mendoza_coe.pdf', uploadedAt: '2026-11-28T13:25:00' },
          grades: { fileName: 'mendoza_grades.pdf', uploadedAt: '2026-11-28T13:28:00' },
          income: { fileName: 'mendoza_itr.pdf', uploadedAt: '2026-11-28T13:30:00' },
          id_photo: { fileName: 'mendoza_photo.jpg', uploadedAt: '2026-11-28T13:32:00' },
          good_moral: { fileName: 'mendoza_moral.pdf', uploadedAt: '2026-11-28T13:35:00' }
        }
      },
      {
        id: 'CMP-APP-2025-0187',
        mobileAccountId: 'acc_sofia',
        ay: '2025–2026',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        status: 'approved',
        submittedAt: '2025-07-02T10:00:00',
        updatedAt: '2025-07-18T14:00:00',
        decidedAt: '2025-07-18T14:00:00',
        remarks: 'Approved for A.Y. 2025–2026 and renewed for A.Y. 2026–2027.',
        personal: {
          fullName: 'Maria Sofia L. Dela Cruz', birthdate: '2006-04-14', sex: 'Female', civilStatus: 'Single',
          mobile: '0917 555 0142', email: 'sofia.delacruz@example.ph',
          address: '24 Purok 3, San Jose Road, Brgy. San Jose, Calumpit, Bulacan', barangay: 'San Jose',
          emergency: 'Ramon L. Dela Cruz (Father) · 0917 555 0108'
        },
        family: {
          father: 'Ramon L. Dela Cruz', mother: 'Lourdes L. Ledesma', guardian: '',
          monthlyIncome: '₱10,001 – ₱20,000', dependents: 3
        },
        education: {
          school: 'Bulacan State University', schoolType: 'Public / State', level: 'College',
          course: 'BS Civil Engineering', yearLevel: '2nd Year', average: 92.25, units: 20,
          schoolAddress: 'City of Malolos, Bulacan'
        },
        docs: {
          psa_birth: { fileName: 'delacruz_psa.pdf', uploadedAt: '2025-07-02T09:40:00' },
          enrollment: { fileName: 'delacruz_coe.pdf', uploadedAt: '2025-07-02T09:42:00' },
          grades: { fileName: 'delacruz_grades.pdf', uploadedAt: '2025-07-02T09:45:00' },
          income: { fileName: 'delacruz_indigency.pdf', uploadedAt: '2025-07-02T09:47:00' },
          id_photo: { fileName: 'delacruz_2x2.jpg', uploadedAt: '2025-07-02T09:50:00' },
          good_moral: { fileName: 'delacruz_moral.pdf', uploadedAt: '2025-07-02T09:52:00' }
        }
      }
    ];

    const scholars = [
      {
        scholarId: 'CMP-SCH-2025-0187',
        fullName: 'Maria Sofia L. Dela Cruz',
        email: 'sofia.delacruz@example.ph',
        mobile: '0917 555 0142',
        barangay: 'San Jose',
        address: '24 Purok 3, San Jose Road, Brgy. San Jose, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University',
        course: 'BS Civil Engineering',
        yearLevel: '2nd Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2025',
        approvedOn: '2025-07-18',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2025–2026', type: 'Initial Approval', date: '2025-07-18', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-05', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2025-0204',
        fullName: 'Christian Paul D. Navarro',
        email: 'christian.navarro@example.ph',
        mobile: '0918 555 0419',
        barangay: 'Balungao',
        address: '71 Sitio Uno, Brgy. Balungao, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University',
        course: 'BS Electrical Engineering',
        yearLevel: '3rd Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2024',
        approvedOn: '2024-07-22',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2024–2025', type: 'Initial Approval', date: '2024-07-22', status: 'Completed' },
          { ay: '2025–2026', type: 'Annual Renewal', date: '2025-07-29', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-04', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2024-0098',
        fullName: 'Bea Clarisse F. Evangelista',
        email: 'bea.evangelista@example.ph',
        mobile: '0917 555 0620',
        barangay: 'Poblacion',
        address: '104 Zamora St., Brgy. Poblacion, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Polytechnic University of the Philippines',
        course: 'BS Accountancy',
        yearLevel: '4th Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2023',
        approvedOn: '2023-07-14',
        activationStatus: 'Pending Activation',
        activationCode: 'ACT-2026-0098',
        history: [
          { ay: '2023–2024', type: 'Initial Approval', date: '2023-07-14', status: 'Completed' },
          { ay: '2024–2025', type: 'Annual Renewal', date: '2024-07-20', status: 'Completed' },
          { ay: '2025–2026', type: 'Annual Renewal', date: '2025-07-28', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-02', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2026-0311',
        fullName: 'Hannah Grace A. Tolentino',
        email: 'hannah.tolentino@example.ph',
        mobile: '0920 555 0731',
        barangay: 'San Marcos',
        address: '18 Purok 1, Brgy. San Marcos, Calumpit, Bulacan',
        programId: 'prog_shs',
        programName: 'Calumpit Senior High Academic Grant',
        school: 'St. John the Baptist Catholic School',
        course: 'ABM',
        yearLevel: 'Grade 12',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2026',
        approvedOn: '2026-07-25',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2026–2027', type: 'Initial Approval', date: '2026-07-25', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2026-0315',
        fullName: 'Joshua R. Dela Peña',
        email: 'joshua.delapena@example.ph',
        mobile: '0917 555 0812',
        barangay: 'Poblacion',
        address: '32 Marcelo St., Brgy. Poblacion, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University',
        course: 'BS Computer Science',
        yearLevel: '2nd Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2025',
        approvedOn: '2025-07-19',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2025–2026', type: 'Initial Approval', date: '2025-07-19', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-03', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2026-0319',
        fullName: 'Alyssa Nicole M. Cruz',
        email: 'alyssa.cruz@example.ph',
        mobile: '0918 555 0823',
        barangay: 'San Jose',
        address: '14 Purok 4, Brgy. San Jose, Calumpit, Bulacan',
        programId: 'prog_shs',
        programName: 'Calumpit Senior High Academic Grant',
        school: 'Calumpit National High School',
        course: 'STEM',
        yearLevel: 'Grade 11',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2026',
        approvedOn: '2026-07-26',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2026–2027', type: 'Initial Approval', date: '2026-07-26', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2025-0228',
        fullName: 'Marco Polo S. Gutierrez',
        email: 'marco.gutierrez@example.ph',
        mobile: '0919 555 0834',
        barangay: 'Iba Este',
        address: '56 Rizal Ave., Brgy. Iba Este, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University',
        course: 'BS Mechanical Engineering',
        yearLevel: '3rd Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2024',
        approvedOn: '2024-07-20',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2024–2025', type: 'Initial Approval', date: '2024-07-20', status: 'Completed' },
          { ay: '2025–2026', type: 'Annual Renewal', date: '2025-07-28', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-04', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2026-0322',
        fullName: 'Trisha Mae B. Adriano',
        email: 'trisha.adriano@example.ph',
        mobile: '0920 555 0845',
        barangay: 'Caniogan',
        address: '9 Mabini St., Brgy. Caniogan, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'La Consolacion University Philippines',
        course: 'BS Psychology',
        yearLevel: '1st Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2026',
        approvedOn: '2026-07-27',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2026–2027', type: 'Initial Approval', date: '2026-07-27', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2025-0241',
        fullName: 'Renz Carlo D. Manalang',
        email: 'renz.manalang@example.ph',
        mobile: '0921 555 0856',
        barangay: 'Gatbuca',
        address: '41 Maharlika Hwy, Brgy. Gatbuca, Calumpit, Bulacan',
        programId: 'prog_techvoc',
        programName: 'Calumpit Tech-Voc & Skills Scholarship',
        school: 'TESDA Regional Training Center',
        course: 'Electrical Installation & Maintenance NC II',
        yearLevel: 'Tech-Voc',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2025',
        approvedOn: '2025-08-02',
        activationStatus: 'Pending Activation',
        activationCode: 'ACT-2026-0241',
        history: [
          { ay: '2025–2026', type: 'Initial Approval', date: '2025-08-02', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2026-0327',
        fullName: 'Denise Kate P. Soriano',
        email: 'denise.soriano@example.ph',
        mobile: '0917 555 0867',
        barangay: 'Longos',
        address: '27 Purok 2, Brgy. Longos, Calumpit, Bulacan',
        programId: 'prog_shs',
        programName: 'Calumpit Senior High Academic Grant',
        school: 'Calumpit National High School',
        course: 'HUMSS',
        yearLevel: 'Grade 12',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2026',
        approvedOn: '2026-07-28',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2026–2027', type: 'Initial Approval', date: '2026-07-28', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2025-0255',
        fullName: 'Adrian Kyle T. Rivera',
        email: 'adrian.rivera@example.ph',
        mobile: '0918 555 0878',
        barangay: 'Balite',
        address: '8 Sitio Dos, Brgy. Balite, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Polytechnic University of the Philippines',
        course: 'BS Information Technology',
        yearLevel: '4th Year',
        ay: '2026–2027',
        status: 'Active',
        scholarSince: '2023',
        approvedOn: '2023-07-15',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2023–2024', type: 'Initial Approval', date: '2023-07-15', status: 'Completed' },
          { ay: '2026–2027', type: 'Annual Renewal', date: '2026-08-01', status: 'Completed' }
        ]
      },
      {
        scholarId: 'CMP-SCH-2024-0112',
        fullName: 'Jasmine Claire F. Ocampo',
        email: 'jasmine.ocampo@example.ph',
        mobile: '0919 555 0889',
        barangay: 'Iba Oeste',
        address: '63 Brgy. Iba Oeste, Calumpit, Bulacan',
        programId: 'prog_iskolar',
        programName: 'Iskolar Calumpit Educational Assistance Program',
        school: 'Bulacan State University',
        course: 'BS Education',
        yearLevel: '4th Year',
        ay: '2025–2026',
        status: 'Graduated',
        scholarSince: '2022',
        approvedOn: '2022-07-18',
        activationStatus: 'Activated',
        activationCode: null,
        history: [
          { ay: '2022–2023', type: 'Initial Approval', date: '2022-07-18', status: 'Completed' },
          { ay: '2025–2026', type: 'Graduated', date: '2026-06-15', status: 'Completed' }
        ]
      }
    ];

    const batches = [
      {
        id: 'batch_2026_1_ed',
        name: '1st Semester Educational Assistance',
        ay: '2026–2027',
        period: '1st Semester',
        programId: 'prog_iskolar',
        amount: 5000,
        releaseDate: '2026-09-12',
        status: 'Completed'
      },
      {
        id: 'batch_2026_1_book',
        name: '1st Semester Book Allowance',
        ay: '2026–2027',
        period: '1st Semester',
        programId: 'prog_iskolar',
        amount: 1500,
        releaseDate: '2026-10-06',
        status: 'Completed'
      },
      {
        id: 'batch_2026_2_ed',
        name: '2nd Semester Educational Assistance',
        ay: '2026–2027',
        period: '2nd Semester',
        programId: 'prog_iskolar',
        amount: 5000,
        releaseDate: '2027-01-18',
        status: 'Open for Claiming'
      }
    ];

    const transactions = [
      {
        id: 'tx_01', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2025-0187',
        scholarName: 'Maria Sofia L. Dela Cruz', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-12T09:30:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0912-0187', status: 'Successful'
      },
      {
        id: 'tx_02', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2025-0204',
        scholarName: 'Christian Paul D. Navarro', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-12T10:05:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0912-0204', status: 'Successful'
      },
      {
        id: 'tx_03', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2024-0098',
        scholarName: 'Bea Clarisse F. Evangelista', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-12T11:20:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0912-0098', status: 'Successful'
      },
      {
        id: 'tx_04', batchId: 'batch_2026_1_book', scholarId: 'CMP-SCH-2025-0187',
        scholarName: 'Maria Sofia L. Dela Cruz', amount: 1500,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-10-06T10:15:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-1006-0187', status: 'Successful'
      },
      {
        id: 'tx_05', batchId: 'batch_2026_1_book', scholarId: 'CMP-SCH-2025-0204',
        scholarName: 'Christian Paul D. Navarro', amount: 1500,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-10-06T10:42:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-1006-0204', status: 'Unsuccessful',
        note: 'Missing original school ID during initial verification; resolved next day.'
      },
      {
        id: 'tx_06', batchId: 'batch_2026_1_book', scholarId: 'CMP-SCH-2025-0204',
        scholarName: 'Christian Paul D. Navarro', amount: 1500,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-10-07T09:10:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-1007-0204', status: 'Successful'
      },
      {
        id: 'tx_07', batchId: 'batch_2026_2_ed', scholarId: 'CMP-SCH-2025-0187',
        scholarName: 'Maria Sofia L. Dela Cruz', amount: 5000,
        period: '2nd Semester', ay: '2026–2027', claimedAt: '2026-12-26T13:45:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-1226-0187', status: 'Successful'
      },
      {
        id: 'tx_08', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2026-0315',
        scholarName: 'Joshua R. Dela Peña', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-12T13:15:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0912-0315', status: 'Successful'
      },
      {
        id: 'tx_09', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2025-0228',
        scholarName: 'Marco Polo S. Gutierrez', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-12T14:00:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0912-0228', status: 'Successful'
      },
      {
        id: 'tx_10', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2026-0322',
        scholarName: 'Trisha Mae B. Adriano', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-13T09:20:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0913-0322', status: 'Successful'
      },
      {
        id: 'tx_11', batchId: 'batch_2026_1_ed', scholarId: 'CMP-SCH-2025-0255',
        scholarName: 'Adrian Kyle T. Rivera', amount: 5000,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-09-13T10:45:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0913-0255', status: 'Successful'
      },
      {
        id: 'tx_12', batchId: 'batch_2026_1_book', scholarId: 'CMP-SCH-2026-0315',
        scholarName: 'Joshua R. Dela Peña', amount: 1500,
        period: '1st Semester', ay: '2026–2027', claimedAt: '2026-10-06T11:30:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-1006-0315', status: 'Successful'
      },
      {
        id: 'tx_13', batchId: 'batch_2025_2_ed', scholarId: 'CMP-SCH-2024-0112',
        scholarName: 'Jasmine Claire F. Ocampo', amount: 5000,
        period: '2nd Semester', ay: '2025–2026', claimedAt: '2026-01-19T10:15:00',
        staffName: 'Mark Anthony P. Reyes', ref: 'CMP-FA-2026-0119-0112', status: 'Successful'
      }
    ];

    const notifications = [
      {
        id: 'not_01',
        title: '2nd Semester Educational Assistance Release Schedule',
        message: 'Qualified scholars may claim their ₱5,000.00 educational assistance starting 18 January 2027 at the Municipal Scholarship Office. Please bring your Scholar QR ID.',
        methods: ['In-app', 'SMS'],
        recipientCount: 3,
        recipientsSummary: 'Active College Scholars (A.Y. 2026–2027)',
        sentBy: 'Roberto S. Cruz',
        sentAt: '2026-12-20T09:00:00',
        status: 'Sent (In-app delivered; SMS simulated)'
      },
      {
        id: 'not_02',
        title: 'Application Deadline Reminder · A.Y. 2026–2027',
        message: 'Submission of new scholarship applications and incomplete requirements closes on 15 January 2027.',
        methods: ['In-app', 'Email'],
        recipientCount: 4,
        recipientsSummary: 'All Applicants & Scholars',
        sentBy: 'Elena M. Villanueva',
        sentAt: '2026-12-15T14:30:00',
        status: 'Sent (In-app delivered; Email simulated)'
      }
    ];

    const activityLogs = [
      { id: 'log_01', date: '2026-12-26T13:45:00', staff: 'Mark Anthony P. Reyes', action: 'Financial assistance recorded', target: 'CMP-SCH-2025-0187 · ₱5,000.00' },
      { id: 'log_02', date: '2026-12-20T09:00:00', staff: 'Roberto S. Cruz', action: 'Notification sent', target: '2nd Semester Release Schedule (3 scholars)' },
      { id: 'log_03', date: '2026-12-19T10:30:00', staff: 'Clarissa R. Santos', action: 'Application marked Under Review', target: 'CMP-APP-2026-0412 (Andrea Mae C. Dizon)' },
      { id: 'log_04', date: '2026-12-18T11:15:00', staff: 'Clarissa R. Santos', action: 'Application returned for correction', target: 'CMP-APP-2026-0437 (Miguel Angelo T. Ramos)' },
      { id: 'log_05', date: '2026-12-10T15:00:00', staff: 'Roberto S. Cruz', action: 'Application rejected', target: 'CMP-APP-2026-0389 (Rafael Luis G. Mendoza)' },
      { id: 'log_06', date: '2026-12-01T08:30:00', staff: 'Elena M. Villanueva', action: 'Scholarship period updated', target: 'A.Y. 2026–2027 · 2nd Semester opened' }
    ];

    const settings = {
      municipalityName: 'Municipality of Calumpit, Bulacan',
      officeName: 'Municipal Scholarship Office',
      officeAddress: 'Municipal Hall, Poblacion, Calumpit, Bulacan',
      officeHours: 'Monday to Friday · 8:00 AM – 5:00 PM',
      officePhone: '(044) 000-0000',
      officeEmail: 'scholarship@calumpit.gov.ph',
      systemName: 'Iskolar ng Calumpit — Scholarship Management System',
      currentAy: '2026–2027',
      currentSemester: '2nd Semester',
      allowNewApplications: true,
      requireAllDocsBeforeSubmit: true,
      notifyOnDecision: true,
      notifyOnDisbursement: true
    };

    return {
      version: ADMIN_DB_VERSION,
      sessionStaffId: null,
      staff: staff,
      programs: programs,
      periods: periods,
      applications: applications,
      scholars: scholars,
      batches: batches,
      transactions: transactions,
      notifications: notifications,
      activityLogs: activityLogs,
      settings: settings
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(ADMIN_DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === ADMIN_DB_VERSION && Array.isArray(parsed.staff)) {
          return parsed;
        }
      }
    } catch (e) { /* fall through to seed */ }
    const fresh = seedDB();
    saveDB(fresh);
    return fresh;
  }

  function saveDB(db) {
    try {
      localStorage.setItem(ADMIN_DB_KEY, JSON.stringify(db));
    } catch (e) { /* ignore */ }
  }

  function addLog(db, staff, action, target) {
    db.activityLogs.unshift({
      id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      date: isoNow(),
      staff: staff ? staff.name : 'System',
      action: action,
      target: target
    });
  }

  /* Optional local sync with Scholar Mobile App localStorage if present in same browser */
  function syncToMobile(fn) {
    try {
      const raw = localStorage.getItem(MOBILE_DB_KEY);
      if (!raw) return false;
      const mdb = JSON.parse(raw);
      if (!mdb || !mdb.accounts) return false;
      fn(mdb);
      localStorage.setItem(MOBILE_DB_KEY, JSON.stringify(mdb));
      return true;
    } catch (e) {
      return false;
    }
  }

  function downloadCsv(filename, headers, rows) {
    const clean = function (val) {
      const s = String(val == null ? '' : val).replace(/"/g, '""');
      return '"' + s + '"';
    };
    const lines = [headers.map(clean).join(',')].concat(rows.map(function (r) {
      return r.map(clean).join(',');
    }));
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  global.AdminData = {
    ADMIN_DB_KEY: ADMIN_DB_KEY,
    BARANGAYS: BARANGAYS,
    DOC_TYPES: DOC_TYPES,
    APP_STATUSES: APP_STATUSES,
    ROLES: ROLES,
    hasPerm: hasPerm,
    esc: esc,
    fmtPeso: fmtPeso,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    isoNow: isoNow,
    initials: initials,
    seedDB: seedDB,
    loadDB: loadDB,
    saveDB: saveDB,
    addLog: addLog,
    syncToMobile: syncToMobile,
    downloadCsv: downloadCsv
  };
})(window);

