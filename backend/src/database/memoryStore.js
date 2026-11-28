import bcrypt from 'bcryptjs';

// Pre-computed hash for 'admin123' so startup is instant
const DEFAULT_PASSWORD_HASH = bcrypt.hashSync('admin123', 10);

export class MemoryStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.academicLevels = [
      { id: 1, name_en: 'Ebtedayee (Primary)', name_bn: 'ইবতেদায়ী (প্রাথমিক)', code: 'EBT', description: 'Class 1 to Class 5', is_active: 1 },
      { id: 2, name_en: 'Dakhil (Secondary)', name_bn: 'দাখিল (মাধ্যমিক)', code: 'DAK', description: 'Class 6 to Class 10', is_active: 1 },
      { id: 3, name_en: 'Tahfizul Quran (Hifz)', name_bn: 'তাহফীজুল কুরআন (হিফজ)', code: 'HIFZ', description: 'Full Quran Memorization', is_active: 1 },
      { id: 4, name_en: 'Nazera Quran', name_bn: 'নাজেরা কুরআন', code: 'NAZ', description: 'Quran Recitation & Tajweed foundation', is_active: 1 },
    ];

    this.teachers = [
      {
        id: 1,
        teacher_id: 'MNA-T-2020-0001',
        full_name_en: 'Mowlana Abdul Halim',
        full_name_bn: 'মাওলানা আব্দুল হালিম',
        photo_url: null,
        phone: '01711223344',
        email: 'abdul.halim@mna-idm.edu.bd',
        address: 'Madrasha Staff Quarters, Road 4, Campus Area',
        qualifications: 'Dawra-e-Hadith (Kamil), M.A. in Islamic Studies',
        subject_specialization: 'Hadith Sharif & Fiqh',
        designation: 'Senior Head Mowlana & Vice Principal',
        faculty_name: 'Department of Arabic & Islamic Studies',
        joining_date: '2020-01-05',
        employment_status: 'active',
        notes: 'Lead researcher on Islamic Jurisprudence.'
      },
      {
        id: 2,
        teacher_id: 'MNA-T-2021-0002',
        full_name_en: 'Hafez Qari Nurul Islam',
        full_name_bn: 'হাফেজ ক্বারী নুরুল ইসলাম',
        photo_url: null,
        phone: '01819876543',
        email: 'nurul.islam@mna-idm.edu.bd',
        address: 'House 12, Ideal Colony, Madrasha Road',
        qualifications: 'Hafiz-ul-Quran, Sanad in 10 Qira\'at, Kamil (Qirat)',
        subject_specialization: 'Hifzul Quran & Tajweed',
        designation: 'Chief Hifz Preceptor (Hafiz-e-Kabir)',
        faculty_name: 'Faculty of Tahfizul Quran',
        joining_date: '2021-03-10',
        employment_status: 'active',
        notes: 'Over 15 years experience mentoring national Qirat winners.'
      },
      {
        id: 3,
        teacher_id: 'MNA-T-2022-0003',
        full_name_en: 'Mowlana Mohammad Shamsul Huda',
        full_name_bn: 'মাওলানা মোহাম্মদ শামসুল হুদা',
        photo_url: null,
        phone: '01912345678',
        email: 'shamsul.huda@mna-idm.edu.bd',
        address: 'Village: Uttarpara, Post: Madrasha Gate',
        qualifications: 'Kamil (Hadith), B.A. (Hons) in Arabic Language & Literature',
        subject_specialization: 'Arabic Grammar, Sarf & Nahu',
        designation: 'Senior Arabic Lecturer',
        faculty_name: 'Department of Arabic & Islamic Studies',
        joining_date: '2022-02-01',
        employment_status: 'active',
        notes: 'Expert in communicative Arabic.'
      },
      {
        id: 4,
        teacher_id: 'MNA-T-2022-0004',
        full_name_en: 'Mr. Rafiqul Hasan',
        full_name_bn: 'জনাব রফিকুল হাসান',
        photo_url: null,
        phone: '01671122334',
        email: 'rafiqul.hasan@mna-idm.edu.bd',
        address: 'Flat 4B, Green View Apt, Shantibag',
        qualifications: 'B.Sc (Hons), M.Sc in Mathematics, B.Ed',
        subject_specialization: 'General Mathematics & Higher Math',
        designation: 'Senior Science & Math Teacher',
        faculty_name: 'Department of General Education',
        joining_date: '2022-04-15',
        employment_status: 'active',
        notes: 'Lead instructor for Dakhil Math Board Exams.'
      },
      {
        id: 5,
        teacher_id: 'MNA-T-2023-0005',
        full_name_en: 'Ms. Fahmida Sultana',
        full_name_bn: 'মিসেস ফাহমিদা সুলতানা',
        photo_url: null,
        phone: '01552233445',
        email: 'fahmida.sultana@mna-idm.edu.bd',
        address: 'B-24, Teacher Residence, Madrasha Complex',
        qualifications: 'B.A. (Hons), M.A. in English Literature',
        subject_specialization: 'English 1st & 2nd Paper',
        designation: 'Lecturer in English Language',
        faculty_name: 'Department of General Education',
        joining_date: '2023-01-10',
        employment_status: 'active',
        notes: 'Directs the Madrasah English Debating & Vocabulary Club.'
      }
    ];

    this.classes = [
      {
        id: 1,
        class_code: 'CLS-HIFZ-01',
        name_en: 'Tahfizul Quran Group A',
        name_bn: 'তাহফীজুল কুরআন (গ্রুপ ক)',
        academic_level_id: 3,
        academic_year: '2026',
        class_teacher_id: 2,
        classroom: 'Darul Quran Hall 101',
        capacity: 35,
        status: 'active',
        notes: 'Advanced Quran memorization section.'
      },
      {
        id: 2,
        class_code: 'CLS-NAZ-01',
        name_en: 'Nazera Section A',
        name_bn: 'নাজেরা বিভাগ (ক)',
        academic_level_id: 4,
        academic_year: '2026',
        class_teacher_id: 2,
        classroom: 'Room 102, Ground Floor',
        capacity: 40,
        status: 'active',
        notes: 'Tajweed and Quran fluency foundation.'
      },
      {
        id: 3,
        class_code: 'CLS-DAK-09',
        name_en: 'Dakhil Class 9 (Science & General)',
        name_bn: 'দাখিল ৯ম শ্রেণি',
        academic_level_id: 2,
        academic_year: '2026',
        class_teacher_id: 4,
        classroom: 'Academic Building Room 301',
        capacity: 45,
        status: 'active',
        notes: 'Pre-Board Examination batch.'
      },
      {
        id: 4,
        class_code: 'CLS-DAK-10',
        name_en: 'Dakhil Class 10 (Board Candidate)',
        name_bn: 'দাখিল ১০ম শ্রেণি (পরীক্ষার্থী)',
        academic_level_id: 2,
        academic_year: '2026',
        class_teacher_id: 1,
        classroom: 'Academic Building Room 302',
        capacity: 45,
        status: 'active',
        notes: 'Dakhil Board Examination batch.'
      },
      {
        id: 5,
        class_code: 'CLS-EBT-05',
        name_en: 'Ebtedayee Class 5',
        name_bn: 'ইবতেদায়ী ৫ম শ্রেণি',
        academic_level_id: 1,
        academic_year: '2026',
        class_teacher_id: 3,
        classroom: 'Primary Block Room 201',
        capacity: 40,
        status: 'active',
        notes: 'Primary Completion Level.'
      }
    ];

    this.subjects = [
      // Class 1 (Tahfizul Quran Group A)
      {
        id: 1,
        subject_id_code: 'SUB-HIFZ-001',
        name_en: 'Quran Memorization & Revision (Dhor)',
        name_bn: 'হিফজ ও পুনরাবৃত্তি (দোড়)',
        subject_code: 'HIFZ-001',
        class_id: 1,
        assigned_teacher_id: 2,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Sabak, Sabki, and Amokhta evaluation.'
      },
      {
        id: 2,
        subject_id_code: 'SUB-HIFZ-002',
        name_en: 'Hifz Tajweed & Makhraj Rules',
        name_bn: 'হিফজ তাজবীদ ও মাখরাজ',
        subject_code: 'HIFZ-002',
        class_id: 1,
        assigned_teacher_id: 2,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Pronunciation and rules of recitation.'
      },
      {
        id: 3,
        subject_id_code: 'SUB-HIFZ-003',
        name_en: 'Daily Sunnah & Masayil',
        name_bn: 'দৈনন্দিন সুন্নত ও মাসআলা',
        subject_code: 'HIFZ-003',
        class_id: 1,
        assigned_teacher_id: 1,
        subject_type: 'core',
        status: 'active',
        notes: 'Fundamental rulings and prophetic manners.'
      },

      // Class 2 (Nazera Section A)
      {
        id: 4,
        subject_id_code: 'SUB-NAZ-001',
        name_en: 'Quran Nazera Tilawat',
        name_bn: 'কুরআন নাজেরা তিলাওয়াত',
        subject_code: 'NAZ-001',
        class_id: 2,
        assigned_teacher_id: 2,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Fluent sight-reading of the Holy Quran.'
      },
      {
        id: 5,
        subject_id_code: 'SUB-NAZ-002',
        name_en: 'Elementary Noorani Qaida & Tajweed',
        name_bn: 'নূরানী কায়দা ও তাজবীদ শিক্ষা',
        subject_code: 'NAZ-002',
        class_id: 2,
        assigned_teacher_id: 3,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Letter recognition and phonetic rules.'
      },

      // Class 3 (Dakhil Class 9)
      {
        id: 6,
        subject_id_code: 'SUB-QUR-101',
        name_en: 'Quran Mazid & Tajweed',
        name_bn: 'কুরআন মাজীদ ও তাজবীদ',
        subject_code: 'QUR-101',
        class_id: 3,
        assigned_teacher_id: 2,
        subject_type: 'core',
        status: 'active',
        notes: 'Compulsory core subject with practical oral recitation.'
      },
      {
        id: 7,
        subject_id_code: 'SUB-HAD-102',
        name_en: 'Hadith Sharif & Usulul Hadith',
        name_bn: 'হাদীস শরীফ ও উসূলে হাদীস',
        subject_code: 'HAD-102',
        class_id: 3,
        assigned_teacher_id: 1,
        subject_type: 'core',
        status: 'active',
        notes: 'Selected selections from Mishkat al-Masabih.'
      },
      {
        id: 8,
        subject_id_code: 'SUB-ARB-103',
        name_en: 'Arabic 1st Paper (Adab & Qawaid)',
        name_bn: 'আরবি ১ম পত্র (সাহিত্য ও ব্যাকরণ)',
        subject_code: 'ARB-103',
        class_id: 3,
        assigned_teacher_id: 3,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Classical Arabic prose, poetry and morphology.'
      },
      {
        id: 9,
        subject_id_code: 'SUB-MTH-104',
        name_en: 'General Mathematics',
        name_bn: 'সাধারণ গণিত',
        subject_code: 'MTH-104',
        class_id: 3,
        assigned_teacher_id: 4,
        subject_type: 'general',
        status: 'active',
        notes: 'National curriculum board mathematics.'
      },
      {
        id: 10,
        subject_id_code: 'SUB-ENG-105',
        name_en: 'English (Communicative & Grammar)',
        name_bn: 'ইংরেজি',
        subject_code: 'ENG-105',
        class_id: 3,
        assigned_teacher_id: 5,
        subject_type: 'general',
        status: 'active',
        notes: 'Reading, writing and conversational English.'
      },
      {
        id: 11,
        subject_id_code: 'SUB-FIQ-106',
        name_en: 'Al-Fiqh 1st Paper (Kuduri)',
        name_bn: 'আল-ফিকহ ১ম পত্র (কুদূরী)',
        subject_code: 'FIQ-106',
        class_id: 3,
        assigned_teacher_id: 1,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Islamic jurisprudence and Hanafi law.'
      },

      // Class 4 (Dakhil Class 10)
      {
        id: 12,
        subject_id_code: 'SUB-QUR-201',
        name_en: 'Quran Mazid & Tafsir (Jalalayn)',
        name_bn: 'কুরআন মাজীদ ও তাফসীর (জালালাইন)',
        subject_code: 'QUR-201',
        class_id: 4,
        assigned_teacher_id: 1,
        subject_type: 'core',
        status: 'active',
        notes: 'Tafsir study for board candidates.'
      },
      {
        id: 13,
        subject_id_code: 'SUB-ARB-202',
        name_en: 'Arabic 2nd Paper (Insha & Nahw)',
        name_bn: 'আরবি ২য় পত্র (ইনশা ও নাহু)',
        subject_code: 'ARB-202',
        class_id: 4,
        assigned_teacher_id: 3,
        subject_type: 'madrasah_specific',
        status: 'active',
        notes: 'Arabic essay writing and advanced grammar.'
      },
      {
        id: 14,
        subject_id_code: 'SUB-MTH-203',
        name_en: 'Higher Mathematics',
        name_bn: 'উচ্চতর গণিত',
        subject_code: 'MTH-203',
        class_id: 4,
        assigned_teacher_id: 4,
        subject_type: 'elective',
        status: 'active',
        notes: 'Geometry, calculus and coordinate math.'
      },
      {
        id: 15,
        subject_id_code: 'SUB-ENG-204',
        name_en: 'English 2nd Paper',
        name_bn: 'ইংরেজি ২য় পত্র',
        subject_code: 'ENG-204',
        class_id: 4,
        assigned_teacher_id: 5,
        subject_type: 'general',
        status: 'active',
        notes: 'Applied grammar and composition.'
      },

      // Class 5 (Ebtedayee Class 5)
      {
        id: 16,
        subject_id_code: 'SUB-EBT-301',
        name_en: 'Quran & Tajweed (Ebtedayee)',
        name_bn: 'কুরআন ও তাজবীদ (ইবতেদায়ী)',
        subject_code: 'EBT-301',
        class_id: 5,
        assigned_teacher_id: 3,
        subject_type: 'core',
        status: 'active',
        notes: 'Primary completion Quran syllabus.'
      },
      {
        id: 17,
        subject_id_code: 'SUB-EBT-302',
        name_en: 'Elementary Mathematics',
        name_bn: 'প্রাথমিক গণিত',
        subject_code: 'EBT-302',
        class_id: 5,
        assigned_teacher_id: 4,
        subject_type: 'general',
        status: 'active',
        notes: 'Primary Board Mathematics.'
      },
      {
        id: 18,
        subject_id_code: 'SUB-EBT-303',
        name_en: 'Elementary English',
        name_bn: 'প্রাথমিক ইংরেজি',
        subject_code: 'EBT-303',
        class_id: 5,
        assigned_teacher_id: 5,
        subject_type: 'general',
        status: 'active',
        notes: 'Ebtedayee board English.'
      }
    ];

    this.teacherClassAssignments = [
      // Teacher 1 (Mowlana Abdul Halim) -> Class 4 (Class Teacher), Class 3, Class 1
      { id: 1, teacher_id: 1, class_id: 4, role: 'class_teacher', academic_year: '2026' },
      { id: 2, teacher_id: 1, class_id: 3, role: 'subject_teacher', academic_year: '2026' },
      { id: 3, teacher_id: 1, class_id: 1, role: 'subject_teacher', academic_year: '2026' },

      // Teacher 2 (Hafez Qari Nurul Islam) -> Class 1 (Class Teacher), Class 2 (Class Teacher), Class 3
      { id: 4, teacher_id: 2, class_id: 1, role: 'class_teacher', academic_year: '2026' },
      { id: 5, teacher_id: 2, class_id: 2, role: 'class_teacher', academic_year: '2026' },
      { id: 6, teacher_id: 2, class_id: 3, role: 'subject_teacher', academic_year: '2026' },

      // Teacher 3 (Mowlana Mahbubur Rahman) -> Class 5 (Class Teacher), Class 4, Class 3, Class 2
      { id: 7, teacher_id: 3, class_id: 5, role: 'class_teacher', academic_year: '2026' },
      { id: 8, teacher_id: 3, class_id: 4, role: 'subject_teacher', academic_year: '2026' },
      { id: 9, teacher_id: 3, class_id: 3, role: 'subject_teacher', academic_year: '2026' },
      { id: 10, teacher_id: 3, class_id: 2, role: 'subject_teacher', academic_year: '2026' },

      // Teacher 4 (Mr. Tariqul Islam) -> Class 3 (Class Teacher), Class 4, Class 5
      { id: 11, teacher_id: 4, class_id: 3, role: 'class_teacher', academic_year: '2026' },
      { id: 12, teacher_id: 4, class_id: 4, role: 'subject_teacher', academic_year: '2026' },
      { id: 13, teacher_id: 4, class_id: 5, role: 'subject_teacher', academic_year: '2026' },

      // Teacher 5 (Ms. Fahmida Sultana) -> Class 3, Class 4, Class 5
      { id: 14, teacher_id: 5, class_id: 3, role: 'subject_teacher', academic_year: '2026' },
      { id: 15, teacher_id: 5, class_id: 4, role: 'subject_teacher', academic_year: '2026' },
      { id: 16, teacher_id: 5, class_id: 5, role: 'subject_teacher', academic_year: '2026' }
    ];

    this.families = [
      {
        id: 1,
        family_code: 'MNA-FAM-0001',
        family_name: 'Khan Family (Mohammadpur)',
        notes: 'Two siblings enrolled in Madrasah (Hifz & Dakhil 9th).'
      },
      {
        id: 2,
        family_code: 'MNA-FAM-0002',
        family_name: 'Chowdhury Family (Tejgaon)',
        notes: 'Active member of Madrasha Guardian Committee.'
      },
      {
        id: 3,
        family_code: 'MNA-FAM-0003',
        family_name: 'Ahmed Family (Dhanmondi)',
        notes: 'Primary guardian residing abroad; uncle is local emergency contact.'
      }
    ];

    this.guardians = [
      {
        id: 1,
        family_id: 1,
        full_name_en: 'Alhaj Mohammad Rafiqul Khan',
        full_name_bn: 'আলহাজ্ব মোহাম্মদ রফিকুল খান',
        relationship: 'Father',
        phone_primary: '01715566778',
        phone_secondary: '01815566778',
        email: 'rafiqul.khan@example.com',
        occupation: 'Business & Textile Exporter',
        address: 'House 45, Road 7, Mohammadpur, Dhaka',
        is_primary_contact: 1,
        is_emergency_contact: 1,
        emergency_priority: 'primary'
      },
      {
        id: 2,
        family_id: 1,
        full_name_en: 'Begum Rokeya Khan',
        full_name_bn: 'বেগম রোকেয়া খান',
        relationship: 'Mother',
        phone_primary: '01915566778',
        phone_secondary: null,
        email: 'rokeya.khan@example.com',
        occupation: 'Homemaker',
        address: 'House 45, Road 7, Mohammadpur, Dhaka',
        is_primary_contact: 0,
        is_emergency_contact: 1,
        emergency_priority: 'secondary'
      },
      {
        id: 3,
        family_id: 2,
        full_name_en: 'Advocate Shamsul Chowdhury',
        full_name_bn: 'এডভোকেট শামসুল চৌধুরী',
        relationship: 'Father',
        phone_primary: '01712233990',
        phone_secondary: '01612233990',
        email: 'shamsul.law@example.com',
        occupation: 'High Court Advocate',
        address: '22/A Green Road, Farmgate, Dhaka',
        is_primary_contact: 1,
        is_emergency_contact: 1,
        emergency_priority: 'primary'
      },
      {
        id: 4,
        family_id: 3,
        full_name_en: 'Mowlana Tariq Ahmed',
        full_name_bn: 'মাওলানা তারিক আহমেদ',
        relationship: 'Uncle (Local Guardian)',
        phone_primary: '01814455667',
        phone_secondary: null,
        email: 'tariq.ahmed@example.com',
        occupation: 'Islamic Scholar & Educator',
        address: '14 Lake Circus, Kalabagan, Dhaka',
        is_primary_contact: 1,
        is_emergency_contact: 1,
        emergency_priority: 'primary'
      }
    ];

    this.students = [
      {
        id: 1,
        student_id: 'MNA-S-2026-0001',
        family_id: 1,
        full_name_en: 'Abdullah Al-Mahmud Khan',
        full_name_bn: 'আবদুল্লাহ আল-মাহমুদ খান',
        photo_url: null,
        date_of_birth: '2011-05-14',
        gender: 'male',
        admission_date: '2024-01-01',
        current_status: 'active',
        current_class_id: 3,
        present_address: 'House 45, Road 7, Mohammadpur, Dhaka-1207',
        permanent_address: 'Village: Madhupur, Thana: Daudkandi, District: Cumilla',
        blood_group: 'A+',
        notes: 'Consistent top scorer in Quran recitation and math.'
      },
      {
        id: 2,
        student_id: 'MNA-S-2026-0002',
        family_id: 1,
        full_name_en: 'Abdur Rahman Khan',
        full_name_bn: 'আবদুর রহমান খান',
        photo_url: null,
        date_of_birth: '2014-08-22',
        gender: 'male',
        admission_date: '2025-01-05',
        current_status: 'active',
        current_class_id: 1,
        present_address: 'House 45, Road 7, Mohammadpur, Dhaka-1207',
        permanent_address: 'Village: Madhupur, Thana: Daudkandi, District: Cumilla',
        blood_group: 'O+',
        notes: 'Memorized 18 Paras of the Holy Quran.'
      },
      {
        id: 3,
        student_id: 'MNA-S-2026-0003',
        family_id: 2,
        full_name_en: 'Fatima Zohra Chowdhury',
        full_name_bn: 'ফাতিমা জোহরা চৌধুরী',
        photo_url: null,
        date_of_birth: '2010-11-02',
        gender: 'female',
        admission_date: '2023-01-02',
        current_status: 'active',
        current_class_id: 3,
        present_address: '22/A Green Road, Farmgate, Dhaka',
        permanent_address: 'Village: Gopalpur, District: Tangail',
        blood_group: 'B+',
        notes: 'First prize winner in National Dakhil English Essay Contest.'
      },
      {
        id: 4,
        student_id: 'MNA-S-2026-0004',
        family_id: 3,
        full_name_en: 'Hasan Al-Banna',
        full_name_bn: 'হাসান আল-বান্না',
        photo_url: null,
        date_of_birth: '2015-03-19',
        gender: 'male',
        admission_date: '2025-01-10',
        current_status: 'active',
        current_class_id: 2,
        present_address: '14 Lake Circus, Kalabagan, Dhaka',
        permanent_address: 'Village: Chhagalnaiya, District: Feni',
        blood_group: 'AB+',
        notes: 'Excellent Tajweed and Makhraj articulation.'
      },
      {
        id: 5,
        student_id: 'MNA-S-2026-0005',
        family_id: null,
        full_name_en: 'Zubair Ibn Awwam',
        full_name_bn: 'জুবায়ের ইবনে আউয়াম',
        photo_url: null,
        date_of_birth: '2009-09-12',
        gender: 'male',
        admission_date: '2022-01-05',
        current_status: 'active',
        current_class_id: 4,
        present_address: 'Madrasha Residential Hostel, Room 302',
        permanent_address: 'Village: Mirzapur, District: Bogura',
        blood_group: 'O+',
        notes: 'Class Representative for Dakhil 10th batch.'
      }
    ];

    this.studentGuardians = [
      { id: 1, student_id: 1, guardian_id: 1, is_primary: 1, is_emergency: 1 },
      { id: 2, student_id: 1, guardian_id: 2, is_primary: 0, is_emergency: 1 },
      { id: 3, student_id: 2, guardian_id: 1, is_primary: 1, is_emergency: 1 },
      { id: 4, student_id: 3, guardian_id: 3, is_primary: 1, is_emergency: 1 },
      { id: 5, student_id: 4, guardian_id: 4, is_primary: 1, is_emergency: 1 }
    ];

    this.classSchedules = [
      {
        id: 1,
        schedule_id_code: 'SCH-2026-0001',
        class_id: 3,
        subject_id: 1,
        teacher_id: 2,
        day_of_week: 'saturday',
        start_time: '08:00',
        end_time: '08:45',
        room_location: 'Room 301',
        academic_session: '2026',
        effective_start_date: '2026-01-01',
        effective_end_date: '2026-12-31',
        schedule_status: 'active',
        notes: 'First period Quran recitation & Tajweed.'
      },
      {
        id: 2,
        schedule_id_code: 'SCH-2026-0002',
        class_id: 3,
        subject_id: 2,
        teacher_id: 1,
        day_of_week: 'saturday',
        start_time: '08:50',
        end_time: '09:35',
        room_location: 'Room 301',
        academic_session: '2026',
        effective_start_date: '2026-01-01',
        effective_end_date: '2026-12-31',
        schedule_status: 'active',
        notes: 'Second period Hadith Sharif.'
      },
      {
        id: 3,
        schedule_id_code: 'SCH-2026-0003',
        class_id: 3,
        subject_id: 4,
        teacher_id: 4,
        day_of_week: 'saturday',
        start_time: '09:40',
        end_time: '10:25',
        room_location: 'Room 301',
        academic_session: '2026',
        effective_start_date: '2026-01-01',
        effective_end_date: '2026-12-31',
        schedule_status: 'active',
        notes: 'Third period General Mathematics.'
      },
      {
        id: 4,
        schedule_id_code: 'SCH-2026-0004',
        class_id: 3,
        subject_id: 5,
        teacher_id: 5,
        day_of_week: 'sunday',
        start_time: '08:00',
        end_time: '08:45',
        room_location: 'Room 301',
        academic_session: '2026',
        effective_start_date: '2026-01-01',
        effective_end_date: '2026-12-31',
        schedule_status: 'active',
        notes: 'English grammar & writing composition.'
      },
      {
        id: 5,
        schedule_id_code: 'SCH-2026-0005',
        class_id: 1,
        subject_id: 6,
        teacher_id: 2,
        day_of_week: 'saturday',
        start_time: '07:30',
        end_time: '10:00',
        room_location: 'Darul Quran Hall 101',
        academic_session: '2026',
        effective_start_date: '2026-01-01',
        effective_end_date: '2026-12-31',
        schedule_status: 'active',
        notes: 'Morning intensive Sabak & Dhor recitation.'
      }
    ];

    this.studentAssessments = [
      {
        id: 1,
        student_id: 1,
        class_id: 3,
        subject_id: 1,
        teacher_id: 2,
        term: 'midterm',
        assessment_type: 'exam',
        academic_year: '2026',
        assessment_name: 'Midterm Examination 2026',
        max_marks: 100,
        obtained_marks: 96,
        grade: 'A+',
        assessment_date: '2026-05-15',
        remarks: 'Exceptional recitation and deep understanding of Tajweed rules.'
      },
      {
        id: 2,
        student_id: 1,
        class_id: 3,
        subject_id: 4,
        teacher_id: 4,
        term: 'monthly_quiz',
        assessment_type: 'quiz',
        academic_year: '2026',
        assessment_name: 'February Class Quiz - Algebra & Geometry',
        max_marks: 25,
        obtained_marks: 24,
        grade: 'A+',
        assessment_date: '2026-02-20',
        remarks: 'Quick and accurate mathematical problem solving.'
      },
      {
        id: 3,
        student_id: 3,
        class_id: 3,
        subject_id: 5,
        teacher_id: 5,
        term: 'midterm',
        assessment_type: 'exam',
        academic_year: '2026',
        assessment_name: 'Midterm Examination 2026',
        max_marks: 100,
        obtained_marks: 92,
        grade: 'A+',
        assessment_date: '2026-05-18',
        remarks: 'Superb English essay and comprehension clarity.'
      },
      {
        id: 4,
        student_id: 2,
        class_id: 1,
        subject_id: 6,
        teacher_id: 2,
        term: 'first_term',
        assessment_type: 'oral_hifz',
        academic_year: '2026',
        assessment_name: 'Quarterly Hifz Evaluation (Para 15-18)',
        max_marks: 100,
        obtained_marks: 98,
        grade: 'Mumtaz (A+)',
        assessment_date: '2026-03-25',
        remarks: 'Flawless recall without hesitation or error.'
      }
    ];

    this.studentCertificates = [
      {
        id: 1,
        student_id: 1,
        title: 'National Madrasah Qirat Competition - 2nd Runner Up',
        certificate_type: 'Qirat Excellence',
        issue_date: '2025-11-20',
        issuing_authority: 'Bangladesh Madrasah Education Board',
        file_url: '/uploads/certificates/sample-cert-student.pdf',
        file_name: 'qirat_award_abdullah.pdf',
        file_size: 245000,
        notes: 'Awarded silver medal in regional recitation.'
      }
    ];

    this.studentDisciplinaryActions = [
      {
        id: 1,
        student_id: 5,
        action_date: '2026-02-10',
        incident_description: 'Unexcused absence during evening study hall (Motala).',
        action_taken: 'Verbal Counseling & Written Note in Discipline Ledger',
        punishment_status: 'resolved',
        action_taken_by: 'Mowlana Abdul Halim',
        notes: 'Student acknowledged negligence and made up missed study hours.'
      }
    ];

    this.teacherCertificates = [
      {
        id: 1,
        teacher_id: 2,
        title: 'Ijazah & Sanad in Ten Canonical Qira\'at',
        certificate_type: 'Sanad / Academic Credential',
        issue_date: '2018-06-15',
        issuing_authority: 'International Quranic Recitation Board, Cairo',
        file_url: '/uploads/certificates/sample-cert-teacher.pdf',
        file_name: 'ijazah_qari_nurul_islam.pdf',
        file_size: 480000,
        notes: 'Highest verified sanad connecting to Prophet (PBUH).'
      }
    ];

    this.teacherDisciplinaryActions = [];

    this.users = [
      {
        id: 1,
        username: 'admin',
        email: 'admin@mna-idm.edu.bd',
        password_hash: DEFAULT_PASSWORD_HASH,
        role: 'super_admin',
        teacher_id: null,
        student_id: null,
        full_name_en: 'System Administrator',
        full_name_bn: 'সিস্টেম অ্যাডমিনিস্ট্রেটর',
        phone: '01700000000',
        avatar_url: null,
        is_active: 1,
        last_login_at: new Date().toISOString()
      },
      {
        id: 2,
        username: 'teacher_halim',
        email: 'abdul.halim@mna-idm.edu.bd',
        password_hash: DEFAULT_PASSWORD_HASH,
        role: 'teacher',
        teacher_id: 1,
        student_id: null,
        full_name_en: 'Mowlana Abdul Halim',
        full_name_bn: 'মাওলানা আব্দুল হালিম',
        phone: '01711223344',
        avatar_url: null,
        is_active: 1,
        last_login_at: null
      },
      {
        id: 3,
        username: 'staff_office',
        email: 'office@mna-idm.edu.bd',
        password_hash: DEFAULT_PASSWORD_HASH,
        role: 'staff',
        teacher_id: null,
        student_id: null,
        full_name_en: 'Madrasha Office Assistant',
        full_name_bn: 'মাদ্রাসা অফিস সহকারী',
        phone: '01799887766',
        avatar_url: null,
        is_active: 1,
        last_login_at: null
      }
    ];

    this.auditLogs = [
      {
        id: 1,
        user_id: 1,
        username: 'admin',
        action: 'INIT',
        entity_type: 'SYSTEM',
        entity_id: 'SYSTEM_BOOT',
        details: { message: 'MNA-IDM Phase-1 System Initialized Successfully' },
        ip_address: '127.0.0.1',
        user_agent: 'System Engine',
        created_at: new Date().toISOString()
      }
    ];

    this.systemSettings = [
      { id: 1, setting_key: 'institution_name_en', setting_value: 'Mowlavi Nazir Ahmed Ideal Dakhil Madrasha', category: 'general' },
      { id: 2, setting_key: 'institution_name_bn', setting_value: 'মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা', category: 'general' },
      { id: 3, setting_key: 'institution_code', setting_value: 'MNA-IDM', category: 'general' },
      { id: 4, setting_key: 'eiin_number', setting_value: '131835', category: 'general' },
      { id: 5, setting_key: 'madrassa_type', setting_value: 'Dakhil (Co-education & Hifz Branch)', category: 'general' },
      { id: 6, setting_key: 'academic_session_current', setting_value: '2026', category: 'academic' },
      { id: 7, setting_key: 'default_language', setting_value: 'bn', category: 'localization' },
      { id: 8, setting_key: 'date_format', setting_value: 'DD/MM/YYYY', category: 'localization' },
      { id: 9, setting_key: 'time_format', setting_value: '12h', category: 'localization' }
    ];
  }
}

export const memoryStore = new MemoryStore();
